
-- =====================================================================
-- ENUMS
-- =====================================================================
create type public.app_role as enum ('admin', 'client', 'pending');
create type public.order_status as enum ('pending','confirmed','packed','shipped','delivered','cancelled');
create type public.po_status as enum ('draft','ordered','received','cancelled');
create type public.product_status as enum ('active','draft','archived');

-- =====================================================================
-- PROFILES
-- =====================================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  phone text,
  company text,
  address text,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- =====================================================================
-- ROLES
-- =====================================================================
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.is_admin(_user_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = 'admin')
$$;

-- =====================================================================
-- AUTO-CREATE PROFILE ON SIGNUP
-- =====================================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone, company)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'phone',
    new.raw_user_meta_data->>'company'
  );
  insert into public.user_roles (user_id, role) values (new.id, 'pending');
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
-- VERIFICATION CODES
-- =====================================================================
create table public.verification_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  max_uses int not null default 1,
  used_count int not null default 0,
  expires_at timestamptz,
  note text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.verification_codes enable row level security;

-- Redeem function: validates and marks usage; promotes user to client
create or replace function public.redeem_verification_code(_code text)
returns boolean
language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid;
  v_max int;
  v_used int;
  v_exp timestamptz;
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select id, max_uses, used_count, expires_at
    into v_id, v_max, v_used, v_exp
    from public.verification_codes
    where lower(code) = lower(_code)
    for update;

  if v_id is null then return false; end if;
  if v_exp is not null and v_exp < now() then return false; end if;
  if v_used >= v_max then return false; end if;

  update public.verification_codes set used_count = used_count + 1 where id = v_id;

  -- Promote to client
  delete from public.user_roles where user_id = v_uid and role = 'pending';
  insert into public.user_roles (user_id, role) values (v_uid, 'client')
    on conflict (user_id, role) do nothing;
  update public.profiles set status = 'verified' where id = v_uid;

  return true;
end;
$$;

-- =====================================================================
-- CATEGORIES, PRODUCTS, SERVICES
-- =====================================================================
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  parent text,
  sort_order int default 0,
  created_at timestamptz not null default now(),
  unique (name, parent)
);
alter table public.categories enable row level security;

create table public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  name text not null,
  category text,
  subcategory text,
  brand text,
  description text,
  price numeric(12,2) not null default 0,
  cost numeric(12,2) not null default 0,
  currency text not null default 'USD',
  stock int not null default 0,
  reorder_level int not null default 0,
  unit text,
  size_volume text,
  chemical_type text,
  compatibility text,
  supplier_id uuid,
  image_url text,
  status product_status not null default 'active',
  tags text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.products enable row level security;
create index on public.products (status);
create index on public.products (category);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  category text,
  description text,
  duration_min int,
  price numeric(12,2) not null default 0,
  currency text not null default 'USD',
  requires_visit boolean not null default true,
  status text not null default 'active',
  created_at timestamptz not null default now()
);
alter table public.services enable row level security;

-- =====================================================================
-- SUPPLIERS + PURCHASE ORDERS
-- =====================================================================
create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  contact_person text,
  email text,
  phone text,
  address text,
  country text,
  payment_terms text,
  lead_time_days int,
  notes text,
  created_at timestamptz not null default now()
);
alter table public.suppliers enable row level security;

alter table public.products
  add constraint products_supplier_fk foreign key (supplier_id) references public.suppliers(id) on delete set null;

create table public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  po_number text not null unique,
  supplier_id uuid references public.suppliers(id) on delete set null,
  status po_status not null default 'draft',
  expected_at date,
  received_at timestamptz,
  notes text,
  total numeric(12,2) not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.purchase_orders enable row level security;

create table public.purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  po_id uuid not null references public.purchase_orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity int not null,
  unit_cost numeric(12,2) not null default 0
);
alter table public.purchase_order_items enable row level security;

-- =====================================================================
-- CLIENT ORDERS + CART
-- =====================================================================
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  status order_status not null default 'pending',
  shipping_address text,
  notes text,
  payment_method text,
  subtotal numeric(12,2) not null default 0,
  tax numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  currency text not null default 'USD',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.orders enable row level security;

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  sku text,
  quantity int not null,
  unit_price numeric(12,2) not null default 0
);
alter table public.order_items enable row level security;

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity int not null default 1,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);
alter table public.cart_items enable row level security;

-- =====================================================================
-- STOCK MOVEMENTS
-- =====================================================================
create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  delta int not null,
  reason text not null,
  ref_type text,
  ref_id uuid,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.stock_movements enable row level security;

-- =====================================================================
-- SETTINGS
-- =====================================================================
create table public.settings (
  id int primary key default 1,
  company_name text default 'Finewater',
  currency text default 'USD',
  tax_rate numeric(5,2) default 0,
  contact_email text,
  contact_phone text,
  address text,
  updated_at timestamptz not null default now(),
  check (id = 1)
);
alter table public.settings enable row level security;
insert into public.settings (id) values (1) on conflict do nothing;

-- =====================================================================
-- RLS POLICIES
-- =====================================================================

-- profiles
create policy "users view own profile" on public.profiles for select using (auth.uid() = id);
create policy "users update own profile" on public.profiles for update using (auth.uid() = id);
create policy "admins view all profiles" on public.profiles for select using (public.is_admin(auth.uid()));
create policy "admins update all profiles" on public.profiles for update using (public.is_admin(auth.uid()));

-- user_roles
create policy "users view own roles" on public.user_roles for select using (auth.uid() = user_id);
create policy "admins manage roles" on public.user_roles for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

-- verification_codes (admin-only)
create policy "admins manage codes" on public.verification_codes for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

-- categories: public read, admin write
create policy "public read categories" on public.categories for select using (true);
create policy "admins manage categories" on public.categories for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

-- products: public read of active + admin all
create policy "public read active products" on public.products for select using (status = 'active' or public.is_admin(auth.uid()));
create policy "admins manage products" on public.products for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

-- services
create policy "public read active services" on public.services for select using (status = 'active' or public.is_admin(auth.uid()));
create policy "admins manage services" on public.services for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

-- suppliers (admin only)
create policy "admins manage suppliers" on public.suppliers for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

-- purchase orders
create policy "admins manage POs" on public.purchase_orders for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create policy "admins manage PO items" on public.purchase_order_items for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

-- orders
create policy "users view own orders" on public.orders for select using (auth.uid() = user_id);
create policy "users create own orders" on public.orders for insert with check (auth.uid() = user_id and public.has_role(auth.uid(), 'client'));
create policy "admins view all orders" on public.orders for select using (public.is_admin(auth.uid()));
create policy "admins update orders" on public.orders for update using (public.is_admin(auth.uid()));

-- order_items
create policy "users view own order items" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
);
create policy "users insert own order items" on public.order_items for insert with check (
  exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
);
create policy "admins manage order items" on public.order_items for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

-- cart
create policy "users manage own cart" on public.cart_items for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- stock movements (admin only)
create policy "admins manage stock" on public.stock_movements for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

-- settings
create policy "public read settings" on public.settings for select using (true);
create policy "admins update settings" on public.settings for update using (public.is_admin(auth.uid()));

-- =====================================================================
-- STORAGE BUCKET
-- =====================================================================
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "public read product images" on storage.objects for select using (bucket_id = 'product-images');
create policy "admins upload product images" on storage.objects for insert
  with check (bucket_id = 'product-images' and public.is_admin(auth.uid()));
create policy "admins update product images" on storage.objects for update
  using (bucket_id = 'product-images' and public.is_admin(auth.uid()));
create policy "admins delete product images" on storage.objects for delete
  using (bucket_id = 'product-images' and public.is_admin(auth.uid()));

-- =====================================================================
-- SEED CATEGORIES
-- =====================================================================
insert into public.categories (name, parent) values
  ('Chemicals', null), ('Equipment', null), ('Cleaning', null), ('Accessories', null), ('Safety', null),
  ('Sanitizers','Chemicals'),('Balancers','Chemicals'),('Algaecides','Chemicals'),
  ('Pumps','Equipment'),('Filters','Equipment'),('Heaters','Equipment'),
  ('Manual','Cleaning'),('Automatic','Cleaning'),
  ('Covers','Accessories'),('Lighting','Accessories'),
  ('Alarms','Safety'),('Fences','Safety')
on conflict do nothing;
