-- Apply after 004. One automatic attempt per bill, across sessions.
begin;
create table if not exists public.bb_wa_attempts(
 shop_id uuid references public.bb_shops(id) on delete restrict,
 bill_id uuid not null, requested_by uuid not null, consent_checked_at timestamptz not null default now(),
 primary key(shop_id,bill_id)
);
alter table public.bb_wa_attempts enable row level security;
revoke all on public.bb_wa_attempts from public,anon,authenticated;
create or replace function public.bb_wa_claim(p_shop uuid,p_bill uuid,p_consent boolean,p_expected_mobile text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.bb_shops%rowtype; b jsonb;
begin
 if p_consent is not true then raise exception 'Consent required'; end if;
 select * into s from public.bb_shops where id=p_shop and owner_id=auth.uid();
 if not found then raise exception 'Shop unavailable'; end if;
 if s.business_type='kirana' then
  select receipt||jsonb_build_object('mobile',mobile,'total',total,'payment',payment) into b
   from public.bb_bills where shop_id=p_shop and id=p_bill and receipt is not null;
 else
  select x into b from public.bb_business_state d cross join lateral jsonb_array_elements(d.records->'bills') x
   where d.shop_id=p_shop and x->>'id'=p_bill::text and x->>'shopId'=p_shop::text;
 end if;
 if b is null or coalesce(b->>'mobile','') !~ '^[6-9][0-9]{9}$' or (b->>'mobile') is distinct from p_expected_mobile
  or b->>'status' in ('Cancelled','Refunded') then raise exception 'Invalid receipt'; end if;
 insert into public.bb_wa_attempts(shop_id,bill_id,requested_by) values(p_shop,p_bill,auth.uid()) on conflict do nothing;
 if not found then return jsonb_build_object('duplicate',true); end if;
 return jsonb_build_object('shop',s.shop_name,'mobile',b->>'mobile','total',b->'total','payment',b->>'payment',
 'stars',b->'receiptStars','unlocked',b->'receiptUnlocked');
end $$;
revoke all on function public.bb_wa_claim(uuid,uuid,boolean,text) from public,anon;
grant execute on function public.bb_wa_claim(uuid,uuid,boolean,text) to authenticated;
commit;
