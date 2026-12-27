-- Kirana only. Run once AFTER 002. Run the complete transaction in the Supabase SQL editor.
begin;
alter table public.bb_customers add column profile jsonb not null default '{}',
 add column credit_limit numeric(14,2) not null default 0 check(credit_limit>=0),
 add column opening_balance numeric(14,2) not null default 0 check(opening_balance>=0),
 add column archived boolean not null default false;
alter table public.bb_khata add column method text check(method in ('Cash','Card','UPI'));
create unique index bb_one_credit on public.bb_khata(shop_id,bill_id) where kind='credit';
alter table public.bb_loyalty add column visits integer not null default 0,
 add column coupons jsonb not null default '[]', add column events jsonb not null default '[]';
revoke insert,update on public.bb_customers from authenticated;
revoke update(name,mobile) on public.bb_customers from authenticated;

-- All account writes use the same shop lock and revision as inventory writes.
create function bb_private.account_bill(s uuid,b uuid,legacy boolean) returns void
language plpgsql security invoker set search_path='' as $$
declare
 r public.bb_bills%rowtype; c public.bb_customers%rowtype; l public.bb_loyalty%rowtype;
 coupon jsonb; idx int; event_time timestamptz; unlocked boolean:=false; vid text; outstanding numeric;
begin
 select * into strict r from public.bb_bills where shop_id=s and id=b;
 if r.customer_id is null then
   if not legacy and (r.discount<>0 or r.receipt->>'rewardCouponId' is not null) then raise exception 'Customer required for coupon'; end if;
   return;
 end if;
 select * into strict c from public.bb_customers where shop_id=s and id=r.customer_id;
 event_time:=r.created_at;
 if r.payment='credit' then
   if r.discount<>0 or r.receipt->>'rewardCouponId' is not null then raise exception 'No coupon on credit'; end if;
   select c.opening_balance+coalesce(sum(case when kind='credit' then amount else -amount end),0)
     into outstanding from public.bb_khata where shop_id=s and customer_id=c.id;
   if c.credit_limit>0 and outstanding+r.total>c.credit_limit then raise exception 'Credit limit exceeded'; end if;
   if r.total>0 then
     insert into public.bb_khata(shop_id,customer_id,bill_id,amount,kind,created_at)
       values(s,c.id,b,r.total,'credit',event_time);
   end if;
   return;
 end if;
 vid:=coalesce(nullif(r.receipt->>'visitId',''),b::text);
 insert into public.bb_loyalty(shop_id,customer_id) values(s,c.id) on conflict do nothing;
 select * into strict l from public.bb_loyalty where shop_id=s and customer_id=c.id for update;
 if exists(select 1 from jsonb_array_elements(l.events) x where x->>'visitId'=vid and x->>'type'='Star Earned') then
   if legacy then return; end if;
   raise exception 'Visit already counted';
 end if;
 if r.discount>0 or r.receipt->>'rewardCouponId' is not null then
   select value,(ordinality-1)::int into coupon,idx from jsonb_array_elements(l.coupons) with ordinality
    where value->>'status'='Available' and (legacy or value->>'id'=r.receipt->>'rewardCouponId')
    order by ordinality limit 1;
   if not legacy and (coupon is null or r.subtotal<2000 or r.discount<>100 or coupon->>'issuedVisitId'=vid) then
     raise exception 'Coupon unavailable or minimum purchase not met';
   end if;
   if coupon is not null then
     l.coupons:=jsonb_set(l.coupons,array[idx::text],coupon||jsonb_build_object('status','Redeemed','redeemedAt',event_time,'redeemedBillId',b));
     l.events:=l.events||jsonb_build_object('id',gen_random_uuid(),'type','Reward Redeemed','discount',r.discount,'amount',r.discount,'couponId',coupon->>'id','billId',b,'date',event_time);
   end if;
 end if;
 if r.total>0 then
   l.stars:=l.stars+1; l.visits:=l.visits+1;
   l.events:=l.events||jsonb_build_object('id',gen_random_uuid(),'type','Star Earned','billId',b,'visitId',vid,'amount',r.total,'date',event_time);
   if l.stars>=12 then
     unlocked:=true; l.stars:=l.stars-12;
     coupon:=jsonb_build_object('id',gen_random_uuid(),'status','Available','name','₹100 Discount','rewardType','discount',
       'rewardAmount',100,'minimumRedemptionAmount',2000,'issuedAt',event_time,'issuedBillId',b,'issuedVisitId',vid);
     l.coupons:=l.coupons||coupon;
     l.events:=l.events||jsonb_build_object('id',gen_random_uuid(),'type','Reward Unlocked','billId',b,'couponId',coupon->>'id','date',event_time);
   end if;
 end if;
 update public.bb_loyalty set stars=l.stars,visits=l.visits,coupons=l.coupons,events=l.events,updated_at=event_time where shop_id=s and customer_id=c.id;
 update public.bb_bills set receipt=receipt||jsonb_build_object('receiptStars',l.stars,'receiptUnlocked',unlocked) where shop_id=s and id=b;
end $$;
revoke execute on function bb_private.account_bill(uuid,uuid,boolean) from public,anon,authenticated;

-- Rebuild from existing Kirana cloud receipts only. Stop if this would merge non-empty ledgers.
do $$
declare x record;
begin
 if exists(select 1 from public.bb_shops s where s.business_type='kirana' and
    (exists(select 1 from public.bb_loyalty where shop_id=s.id) or exists(select 1 from public.bb_khata where shop_id=s.id)))
 then raise exception 'Existing Kirana ledger found. Review before migration.'; end if;
 for x in select b.shop_id,b.id from public.bb_bills b join public.bb_shops s on s.id=b.shop_id
   where s.business_type='kirana' and b.receipt is not null and b.customer_id is not null order by b.created_at,b.id
 loop perform bb_private.account_bill(x.shop_id,x.id,true); end loop;
end $$;

alter function bb_private.apply_inventory(uuid,bigint,text,jsonb) rename to inventory_v2;
revoke execute on function bb_private.inventory_v2(uuid,bigint,text,jsonb) from public,anon,authenticated;
create function bb_private.apply_inventory(p_shop uuid,p_revision bigint,p_action text,p_payload jsonb)
returns bigint language plpgsql security definer set search_path='' as $$
declare v bigint; c public.bb_customers%rowtype; due numeric; amt numeric; prior_name text;
begin
 select catalog_revision into v from public.bb_shops where id=p_shop and owner_id=auth.uid() and business_type='kirana' for update;
 if not found then raise exception 'Shop access denied' using errcode='42501'; end if;
 if v is distinct from p_revision then raise exception 'Shop changed. Reload before saving.'; end if;
 if p_action='customer' then
   if coalesce(trim(p_payload->>'name'),'')='' then raise exception 'Enter a name'; end if;
   insert into public.bb_customers(shop_id,id,mobile,name,profile,credit_limit,opening_balance,archived)
   values(p_shop,(p_payload->>'id')::uuid,p_payload->>'mobile',trim(p_payload->>'name'),
    jsonb_build_object('address',coalesce(p_payload->>'address',''),'notes',coalesce(p_payload->>'notes',''),'email',coalesce(p_payload->>'email','')),
    (p_payload->>'creditLimit')::numeric,(p_payload->>'openingBalance')::numeric,(p_payload->>'archived')::boolean)
   on conflict(shop_id,id) do update set name=excluded.name,profile=excluded.profile,credit_limit=excluded.credit_limit,
    opening_balance=excluded.opening_balance,archived=excluded.archived where bb_customers.mobile=excluded.mobile returning * into c;
   if not found then raise exception 'Mobile number is fixed for existing customers'; end if;
   select c.opening_balance+coalesce(sum(case when kind='credit' then amount else -amount end),0)
     into due from public.bb_khata where shop_id=p_shop and customer_id=c.id;
   if due<0 or (due>0 and c.archived) then raise exception 'Review outstanding balance'; end if;
 elsif p_action='repay' then
   select * into strict c from public.bb_customers where shop_id=p_shop and mobile=p_payload->>'mobile';
   select c.opening_balance+coalesce(sum(case when kind='credit' then amount else -amount end),0)
     into due from public.bb_khata where shop_id=p_shop and customer_id=c.id;
   amt:=(p_payload->>'amount')::numeric;
   if amt<=0 or amt<>round(amt,2) or amt>due or p_payload->>'method' is null then raise exception 'Check repayment amount or method'; end if;
   insert into public.bb_khata(shop_id,id,customer_id,kind,amount,method,note)
    values(p_shop,(p_payload->>'id')::uuid,c.id,'repayment',amt,p_payload->>'method',p_payload->>'notes');
 else
   if p_action='sale' then
     if p_payload->>'payment' is null or p_payload->>'payment' not in ('Cash','UPI','Card','Credit') then raise exception 'Check payment'; end if;
     select name into prior_name from public.bb_customers where shop_id=p_shop and mobile=p_payload->>'mobile';
   end if;
   v:=bb_private.inventory_v2(p_shop,p_revision,p_action,p_payload);
   if p_action='sale' then
     update public.bb_customers set name=coalesce(prior_name,name),archived=false where shop_id=p_shop and mobile=p_payload->>'mobile';
     perform bb_private.account_bill(p_shop,(p_payload->>'id')::uuid,false);
   end if;
   return v;
 end if;
 update public.bb_shops set catalog_revision=v+1 where id=p_shop;
 return v+1;
end $$;
revoke execute on function bb_private.apply_inventory(uuid,bigint,text,jsonb) from public,anon;
grant execute on function bb_private.apply_inventory(uuid,bigint,text,jsonb) to authenticated;
create or replace function public.bb_apply(p_shop uuid,p_revision bigint,p_action text,p_payload jsonb) returns bigint
language sql security invoker set search_path='' as $$
 select bb_private.apply_inventory(p_shop,p_revision,p_action,p_payload)
$$;

alter function public.bb_snapshot(uuid) rename to bb_snapshot_v2;
create function public.bb_snapshot(p_shop uuid) returns jsonb language sql stable security invoker set search_path='' as $$
 select public.bb_snapshot_v2(p_shop)||jsonb_build_object(
 'customers',coalesce((select jsonb_agg(jsonb_build_object('id',id,'shopId',shop_id,'mobile',mobile,'name',coalesce(name,'Customer'),
  'creditLimit',credit_limit,'openingBalance',opening_balance,'archived',archived,'createdAt',created_at,'email','','address','','notes','')||profile order by created_at)
  from public.bb_customers where shop_id=p_shop),'[]'),
 'loyalty',coalesce((select jsonb_agg(jsonb_build_object('mobile',c.mobile,'shopId',p_shop,'stars',l.stars,'totalVisits',l.visits,
  'coupons',l.coupons,'history',l.events)) from public.bb_loyalty l join public.bb_customers c on (c.shop_id,c.id)=(l.shop_id,l.customer_id)
  where l.shop_id=p_shop),'[]'),
 'payments',coalesce((select jsonb_agg(jsonb_build_object('id',k.id,'shopId',p_shop,'mobile',c.mobile,'method',k.method,'notes',k.note,
  'amount',k.amount,'date',k.created_at) order by k.created_at) from public.bb_khata k join public.bb_customers c on (c.shop_id,c.id)=(k.shop_id,k.customer_id)
  where k.shop_id=p_shop and k.kind='repayment'),'[]'))
$$;
revoke execute on function public.bb_snapshot(uuid),public.bb_apply(uuid,bigint,text,jsonb) from public,anon;
grant execute on function public.bb_snapshot(uuid),public.bb_apply(uuid,bigint,text,jsonb) to authenticated;
commit;
select 'Customers, rewards and Khata ready' as result;
