-- Run once after BoloBill-01, 002 and 003. No existing shop or Kirana data is changed.
begin;
create table if not exists public.bb_business_state (
 shop_id uuid primary key references public.bb_shops(id) on delete restrict,
 revision bigint not null check (revision>0),
 records jsonb not null check(jsonb_typeof(records)='object'),
 updated_at timestamptz not null default now()
);
alter table public.bb_business_state enable row level security;
revoke all on public.bb_business_state from public,anon,authenticated;
drop policy if exists bb_owner_read on public.bb_business_state;
create policy bb_owner_read on public.bb_business_state for select to authenticated using (
 exists(select 1 from public.bb_shops s where s.id=shop_id and s.owner_id=(select auth.uid()) and s.business_type in ('barber','cafe'))
);
grant select on public.bb_business_state to authenticated;
create or replace function public.bb_business_read(p_shop uuid,p_head boolean default false)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('revision',coalesce(b.revision,0),'records',case when p_head then null else coalesce(b.records,'{}'::jsonb) end)
 from public.bb_shops s left join public.bb_business_state b on b.shop_id=s.id
 where s.id=p_shop and s.owner_id=auth.uid() and s.business_type in ('barber','cafe')
$$;
create or replace function public.bb_business_write(p_shop uuid,p_revision bigint,p_changes jsonb)
returns bigint language plpgsql security definer set search_path='' as $$
declare
 kind text; old_data jsonb; rev bigint; k text; a jsonb; r jsonb;
begin
 select business_type into kind from public.bb_shops where id=p_shop and owner_id=auth.uid()
 and business_type in ('barber','cafe') for update;
 if not found then raise exception 'Shop unavailable' using errcode='42501'; end if;
 select records,revision into old_data,rev from public.bb_business_state where shop_id=p_shop;
 old_data:=coalesce(old_data,'{}'); rev:=coalesce(rev,0);
 if rev is distinct from p_revision then raise exception 'Another device changed this shop. Reload before retrying.'; end if;
 if jsonb_typeof(p_changes) is distinct from 'object' or p_changes='{}' then raise exception 'Invalid changes'; end if;
 for k,a in select * from jsonb_each(p_changes) loop
  if k='settings' then
   if jsonb_typeof(a)<>'object' then raise exception 'Invalid settings'; end if;
   continue;
  end if;
  if not (k in ('customers','loyalty','payments','bills') or (kind='barber' and k='services')
     or (kind='cafe' and k in ('menu','tables','ingredients','movements'))) or jsonb_typeof(a)<>'array'
    then raise exception 'Invalid collection %',k; end if;
  if k in ('bills','movements','payments') and exists(
    select 1 from jsonb_array_elements(old_data->k) with ordinality x(v,n)
    where x.v is distinct from a->((x.n-1)::int)) then raise exception 'Recorded history cannot be overwritten'; end if;
  if k<>'loyalty' and (select count(distinct v->>'id') from jsonb_array_elements(a) x(v))<>jsonb_array_length(a)
    then raise exception 'Missing or duplicate record ID in %',k; end if;
  for r in select value from jsonb_array_elements(a) loop
   if jsonb_typeof(r)<>'object' or (r?'shopId' and (r->>'shopId') is distinct from p_shop::text)
     then raise exception 'Invalid shop record'; end if;
   if k='bills' and ((r->>'shopId') is distinct from p_shop::text or (r->>'businessType') is distinct from kind
      or jsonb_typeof(r->'items') is distinct from 'array' or jsonb_array_length(r->'items')=0
      or jsonb_typeof(r->'total') is distinct from 'number' or (r->>'total')::numeric<0
      or (r->>'total')::numeric<>round((r->>'subtotal')::numeric-coalesce((r->>'rewardDiscount')::numeric,0),2))
     then raise exception 'Invalid bill'; end if;
   if k='payments' and (jsonb_typeof(r->'amount') is distinct from 'number' or (r->>'amount')::numeric<=0)
     then raise exception 'Invalid repayment'; end if;
   if k='ingredients' and (r->>'stock')::numeric<0 then raise exception 'Negative stock'; end if;
  end loop;
 end loop;
 insert into public.bb_business_state(shop_id,revision,records) values(p_shop,rev+1,old_data||p_changes)
 on conflict(shop_id) do update set revision=excluded.revision,records=excluded.records,updated_at=now();
 return rev+1;
end $$;
revoke all on function public.bb_business_read(uuid,boolean),public.bb_business_write(uuid,bigint,jsonb) from public,anon;
grant execute on function public.bb_business_read(uuid,boolean),public.bb_business_write(uuid,bigint,jsonb) to authenticated;
commit;
