-- BoloBill | Step 1. Run once in the intended Supabase project, as a single query.
-- An existing table with the same name aborts the transaction. No existing rows are imported.
begin;

create table public.bb_shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete restrict,
  business_type text not null check (business_type in ('kirana','barber','cafe')),
  shop_name text not null check (length(trim(shop_name)) between 1 and 150),
  owner_name text not null check (length(trim(owner_name)) between 1 and 150),
  mobile text not null check (mobile ~ '^[6-9][0-9]{9}$'),
  address text, city text, state text,
  pincode text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  gst text, upi text, logo text,
  language text not null default 'en' check (language in ('en','te','hi','ta','kn','ml','mr','bn','gu','or','pa')),
  created_at timestamptz not null default now()
);
create index bb_owner_idx on public.bb_shops(owner_id);

create table public.bb_customers (
  shop_id uuid references public.bb_shops(id), id uuid default gen_random_uuid(),
  name text, mobile text not null check (mobile ~ '^[6-9][0-9]{9}$'),
  created_at timestamptz not null default now(),
  primary key(shop_id,id), unique(shop_id,mobile)
);

-- Shared catalog for grocery products, services and cafe menu items. Prices in rupees.
create table public.bb_catalog (
  shop_id uuid references public.bb_shops(id), id uuid default gen_random_uuid(),
  kind text not null check (kind in ('product','service','menu')),
  name text not null check (trim(name) <> ''), telugu_name text, category text,
  sku text, barcode text, unit text not null,
  retail_price numeric(14,2) not null check(retail_price >= 0),
  wholesale_price numeric(14,2) check(wholesale_price >= 0),
  cost_price numeric(14,2) check(cost_price >= 0),
  stock numeric(16,4) check(stock >= 0), low_stock numeric(16,4) check(low_stock >= 0),
  duration_minutes integer check(duration_minutes > 0),
  reward_eligible boolean not null default false, archived boolean not null default false,
  created_at timestamptz not null default now(), primary key(shop_id,id)
);
create table public.bb_bills (
  shop_id uuid references public.bb_shops(id), id uuid default gen_random_uuid(),
  customer_id uuid, customer_name text, mobile text,
  subtotal numeric(14,2) not null check(subtotal >= 0),
  discount numeric(14,2) not null default 0 check(discount between 0 and subtotal),
  total numeric(14,2) generated always as (subtotal-discount) stored,
  payment text not null check(payment in ('cash','upi','card','credit')),
  created_at timestamptz not null default now(), primary key(shop_id,id),
  foreign key(shop_id,customer_id) references public.bb_customers(shop_id,id),
  check(payment <> 'credit' or customer_id is not null)
);
create index bb_sales_idx on public.bb_bills(shop_id,created_at desc);

create table public.bb_bill_items (
  shop_id uuid, bill_id uuid not null, id uuid default gen_random_uuid(), catalog_id uuid,
  name text not null, quantity numeric(16,4) not null check(quantity > 0),
  unit text not null, rate_unit text not null, rate numeric(14,2) not null check(rate >= 0),
  amount numeric(14,2) not null check(amount >= 0),
  primary key(shop_id,id),
  foreign key(shop_id,bill_id) references public.bb_bills(shop_id,id),
  foreign key(shop_id,catalog_id) references public.bb_catalog(shop_id,id)
);
create index bb_item_idx on public.bb_bill_items(shop_id,bill_id);
create table public.bb_stock_moves (
  shop_id uuid, id uuid default gen_random_uuid(), catalog_id uuid not null, bill_id uuid,
  quantity_change numeric(16,4) not null check(quantity_change <> 0), reason text not null,
  created_at timestamptz not null default now(), primary key(shop_id,id),
  foreign key(shop_id,catalog_id) references public.bb_catalog(shop_id,id),
  foreign key(shop_id,bill_id) references public.bb_bills(shop_id,id)
);
create table public.bb_loyalty (
  shop_id uuid, customer_id uuid, stars integer not null default 0 check(stars >= 0),
  updated_at timestamptz not null default now(), primary key(shop_id,customer_id),
  foreign key(shop_id,customer_id) references public.bb_customers(shop_id,id)
);
create table public.bb_khata (
  shop_id uuid, id uuid default gen_random_uuid(), customer_id uuid not null, bill_id uuid,
  kind text not null check(kind in ('credit','repayment')),
  amount numeric(14,2) not null check(amount > 0), note text,
  created_at timestamptz not null default now(), primary key(shop_id,id),
  foreign key(shop_id,customer_id) references public.bb_customers(shop_id,id),
  foreign key(shop_id,bill_id) references public.bb_bills(shop_id,id)
);

-- All eight tables are private to their owner. No anonymous database grants.
-- Only shop, customer and catalog editing are enabled in this first migration.
-- Billing, stock movements, rewards and credit ledger writes await transactional checkout.
do $policies$
declare
  t text;
  predicate text;
begin
  foreach t in array array['bb_shops','bb_customers','bb_catalog','bb_bills',
    'bb_bill_items','bb_stock_moves','bb_loyalty','bb_khata']
  loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    execute format('grant select on public.%I to authenticated',t);
    predicate := case when t='bb_shops' then 'owner_id = (select auth.uid())'
      else 'shop_id in (select id from public.bb_shops where owner_id = (select auth.uid()))' end;
    execute format('create policy owner_read on public.%I for select to authenticated using (%s)',t,predicate);
    if t in ('bb_shops','bb_customers','bb_catalog') then
      execute format('grant insert on public.%I to authenticated',t);
      execute format('create policy owner_insert on public.%I for insert to authenticated with check (%s)',t,predicate);
      execute format('create policy owner_edit on public.%I for update to authenticated using (%s) with check (%s)',t,predicate,predicate);
    end if;
  end loop;
end
$policies$;
grant update(shop_name,owner_name,mobile,address,city,state,pincode,gst,upi,logo,language)
  on public.bb_shops to authenticated;
grant update(name,mobile) on public.bb_customers to authenticated;
grant update(name,telugu_name,category,sku,barcode,unit,retail_price,wholesale_price,
  cost_price,low_stock,duration_minutes,reward_eligible,archived) on public.bb_catalog to authenticated;
commit;

select count(*) as tables_created, count(*) filter(where rowsecurity) as rls_enabled
from pg_tables where schemaname='public' and tablename in
('bb_shops','bb_customers','bb_catalog','bb_bills','bb_bill_items','bb_stock_moves','bb_loyalty','bb_khata');
