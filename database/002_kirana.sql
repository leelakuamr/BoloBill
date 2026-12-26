-- Run once, after the eight BoloBill tables. No existing rows are imported or removed.
begin;
alter table public.bb_shops add column catalog_revision bigint not null default 0;
alter table public.bb_catalog add column aliases text, add column supplier text, add column expiry_date date,
 alter column stock type numeric(22,9);
alter table public.bb_stock_moves add column details jsonb, alter column quantity_change type numeric(22,9);
alter table public.bb_bills add column receipt jsonb;
alter table public.bb_bill_items alter column quantity type numeric(22,9);
-- Stop bypassing revision checks with direct product writes. Read access uses existing RLS.
revoke insert,update on public.bb_catalog from authenticated;
revoke update(name,telugu_name,category,sku,barcode,unit,retail_price,wholesale_price,
 cost_price,low_stock,duration_minutes,reward_eligible,archived) on public.bb_catalog from authenticated;

create function public.bb_snapshot(p_shop uuid) returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('revision',s.catalog_revision,
 'products',coalesce((select jsonb_agg(jsonb_build_object(
 'id',c.id,'shopId',c.shop_id,'name',c.name,'teluguName',coalesce(c.telugu_name,''),
 'aliases',coalesce(c.aliases,''),'category',coalesce(c.category,'Others'),'sku',coalesce(c.sku,''),
 'barcode',coalesce(c.barcode,''),'unit',c.unit,'retailPrice',c.retail_price,'costPrice',coalesce(c.cost_price,0),
 'wholesalePrice',c.wholesale_price,'stock',coalesce(c.stock,0),'lowStock',coalesce(c.low_stock,0),
 'expiryDate',coalesce(c.expiry_date::text,''),'supplier',coalesce(c.supplier,''),'archived',c.archived)
 order by c.created_at,c.id) from public.bb_catalog c where c.shop_id=s.id and c.kind='product'),'[]'),
 'moves',coalesce((select jsonb_agg(m.details order by m.created_at,m.id) from public.bb_stock_moves m
 where m.shop_id=s.id and m.details is not null),'[]'),
 'bills',coalesce((select jsonb_agg(b.receipt order by b.created_at,b.id) from public.bb_bills b
 where b.shop_id=s.id and b.receipt is not null),'[]'))
 from public.bb_shops s where s.id=p_shop and s.owner_id=(select auth.uid()) and s.business_type='kirana'
$$;

create schema if not exists bb_private;
revoke all on schema bb_private from public,anon,authenticated;
grant usage on schema bb_private to authenticated;
-- Keep this schema out of the API's exposed schema list.
create function bb_private.apply_inventory(p_shop uuid,p_revision bigint,p_action text,p_payload jsonb)
returns bigint language plpgsql security definer set search_path='' as $$
declare
 v bigint; p jsonb; c public.bb_catalog%rowtype; k uuid; old numeric; qty numeric; delta numeric;
 reason text; mt text; bid uuid; cust uuid; sub numeric:=0; disc numeric; amount numeric;
 factors jsonb:='{"kg":1000,"g":1,"L":1000,"ml":1,"piece":1,"dozen":12,"packet":1}';
 groups_map jsonb:='{"kg":"w","g":"w","L":"v","ml":"v","piece":"n","dozen":"n","packet":"p"}';
 u text; ru text; rate numeric; line_qty numeric; cents numeric; lines jsonb;
begin
 select catalog_revision into v from public.bb_shops where id=p_shop and owner_id=auth.uid()
 and business_type='kirana' for update;
 if not found then raise exception 'Shop access denied' using errcode='42501'; end if;
 if p_revision is distinct from v then raise exception 'Stock changed on another device. Reopen the page before saving.'; end if;
 if p_action='sale' then
   bid:=(p_payload->>'id')::uuid;
   if exists(select 1 from public.bb_bills where shop_id=p_shop and id=bid) then raise exception 'Bill already saved. Check Sales.'; end if;
   if (p_payload->>'shopId')::uuid is distinct from p_shop then raise exception 'Wrong shop'; end if;
   if nullif(p_payload->>'mobile','') is not null then
     insert into public.bb_customers(shop_id,mobile,name) values(p_shop,p_payload->>'mobile',p_payload->>'customer')
     on conflict(shop_id,mobile) do update set name=case when excluded.name='Walk-in Customer' then bb_customers.name else excluded.name end returning id into cust;
   end if;
   disc:=(p_payload->>'rewardDiscount')::numeric;
   insert into public.bb_bills(shop_id,id,customer_id,customer_name,mobile,subtotal,discount,payment,receipt)
   values(p_shop,bid,cust,p_payload->>'customer',p_payload->>'mobile',(p_payload->>'subtotal')::numeric,disc,lower(p_payload->>'payment'),p_payload);
   lines:=p_payload->'items';
 elsif p_action='import' then
   if v<>0 or exists(select 1 from public.bb_catalog where shop_id=p_shop and kind='product') then raise exception 'Cloud catalog already initialized'; end if;
   lines:=p_payload;
 elsif p_action in ('product','stock') then lines:=jsonb_build_array(p_payload);
 else raise exception 'Unknown operation'; end if;
 if jsonb_typeof(lines) is distinct from 'array' or jsonb_array_length(lines)=0 then raise exception 'Missing items'; end if;
 for p in select value from jsonb_array_elements(lines) loop
   k:=(case when p_action in ('sale','stock') then p->>'productId' else p->>'id' end)::uuid;
   select * into c from public.bb_catalog where shop_id=p_shop and id=k and kind='product' for update;
   old:=coalesce(c.stock,0);
   if p_action in ('product','import') then
     if (p->>'shopId')::uuid is distinct from p_shop or not(factors ? (p->>'unit')) or (p->>'retailPrice')::numeric<=0 then raise exception 'Invalid product'; end if;
     if c.id is not null and (p_action='import' or (c.unit<>p->>'unit' and old<>0)) then raise exception 'Duplicate product or unit change with stock'; end if;
     insert into public.bb_catalog(shop_id,id,kind,name,telugu_name,aliases,category,sku,barcode,unit,retail_price,wholesale_price,cost_price,stock,low_stock,supplier,expiry_date,archived)
     values(p_shop,k,'product',p->>'name',p->>'teluguName',p->>'aliases',p->>'category',p->>'sku',p->>'barcode',p->>'unit',
     (p->>'retailPrice')::numeric,nullif(p->>'wholesalePrice','')::numeric,coalesce(nullif(p->>'costPrice','')::numeric,0),
     coalesce(nullif(p->>'stock','')::numeric,0),nullif(p->>'lowStock','')::numeric,p->>'supplier',nullif(p->>'expiryDate','')::date,coalesce((p->>'archived')::boolean,false))
     on conflict(shop_id,id) do update set name=excluded.name,telugu_name=excluded.telugu_name,aliases=excluded.aliases,category=excluded.category,
     sku=excluded.sku,barcode=excluded.barcode,unit=excluded.unit,retail_price=excluded.retail_price,wholesale_price=excluded.wholesale_price,
     cost_price=excluded.cost_price,stock=excluded.stock,low_stock=excluded.low_stock,supplier=excluded.supplier,expiry_date=excluded.expiry_date,archived=excluded.archived
     where bb_catalog.kind='product' returning * into c;
     if not found then raise exception 'Product ID conflict'; end if;
     mt:='Adjustment'; reason:='Catalog '||p_action; qty:=c.stock;
   else
     if k is not null and (c.id is null or c.archived) then raise exception 'Product unavailable'; end if;
     if p_action='stock' then
       qty:=(p->>'quantity')::numeric; mt:=p->>'type'; reason:=trim(p->>'reason');
       if k is null or qty is null or qty<0 or coalesce(reason,'')='' or mt is null or mt not in ('Stock In','Stock Out','Adjustment') then raise exception 'Invalid stock change'; end if;
       delta:=case mt when 'Stock In' then qty when 'Stock Out' then -qty else qty-old end;
     else
       u:=p->>'unit'; ru:=p->>'rateUnit'; line_qty:=(p->>'quantity')::numeric; rate:=(p->>'rate')::numeric;
       if (groups_map->>u) is null or (groups_map->>u) is distinct from (groups_map->>ru) or line_qty<=0 or rate<0 or rate<>round(rate,2)
         or (k is not null and c.unit<>ru) then raise exception 'Check item units and price'; end if;
       qty:=round(line_qty*(factors->>u)::numeric/(factors->>ru)::numeric,9);
       cents:=round(qty*rate*100); amount:=floor(cents/100)+case when mod(cents,100)>10 then 1 else 0 end;
       if qty<=0 or amount is distinct from (p->>'amount')::numeric then raise exception 'Review line amount'; end if;
       sub:=sub+amount;
       insert into public.bb_bill_items(shop_id,bill_id,catalog_id,name,quantity,unit,rate_unit,rate,amount)
       values(p_shop,bid,k,p->>'name',line_qty,u,ru,rate,amount);
       if k is null then continue; end if;
       mt:='Sale'; delta:=-qty; reason:='Sale | Bill: '||bid;
     end if;
     if old+delta<0 then raise exception 'Insufficient stock'; end if;
     update public.bb_catalog set stock=old+delta where shop_id=p_shop and id=k returning * into c;
   end if;
   if c.stock<>old then
     insert into public.bb_stock_moves(shop_id,catalog_id,bill_id,quantity_change,reason,details)
     values(p_shop,k,bid,c.stock-old,reason,jsonb_build_object('id',gen_random_uuid(),'shopId',p_shop,'productId',k,'billId',bid,
      'productName',c.name,'unit',c.unit,'oldStock',old,'newStock',c.stock,'change',c.stock-old,'type',mt,'quantity',qty,'reason',reason,'date',now()));
   end if;
 end loop;
 if p_action='sale' and (sub is distinct from (p_payload->>'subtotal')::numeric or sub-disc is distinct from (p_payload->>'total')::numeric) then raise exception 'Review bill total'; end if;
 update public.bb_shops set catalog_revision=v+1 where id=p_shop;
 return v+1;
end $$;
create function public.bb_apply(p_shop uuid,p_revision bigint,p_action text,p_payload jsonb) returns bigint
language sql security invoker set search_path='' as $$
 select bb_private.apply_inventory(p_shop,p_revision,p_action,p_payload)
$$;
revoke execute on function public.bb_snapshot(uuid),public.bb_apply(uuid,bigint,text,jsonb),bb_private.apply_inventory(uuid,bigint,text,jsonb) from public,anon;
grant execute on function public.bb_snapshot(uuid),public.bb_apply(uuid,bigint,text,jsonb),bb_private.apply_inventory(uuid,bigint,text,jsonb) to authenticated;
commit;
select 'Kirana sync ready' as result;
