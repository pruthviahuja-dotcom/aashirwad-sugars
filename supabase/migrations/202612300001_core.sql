create extension if not exists pgcrypto;

create type app_role as enum ('super_admin','admin','accounts','sales','warehouse','transport','broker','customer');
create type stock_location_type as enum ('mill','godown');
create type booking_status as enum ('draft','submitted','approved','cancelled','completed');
create type payment_status as enum ('unpaid','partial','paid','refunded');
create type document_status as enum ('draft','issued','cancelled');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role app_role not null default 'customer',
  full_name text not null,
  phone text,
  language text not null default 'en',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.company_settings (
  id integer primary key default 1 check (id = 1),
  name text not null,
  gstin text,
  address text,
  phone text,
  email text,
  financial_year_start date,
  booking_prefix text not null default 'ASB',
  do_prefix text not null default 'ASDO',
  invoice_prefix text not null default 'ASINV',
  updated_at timestamptz not null default now()
);
insert into public.company_settings(name) values ('Aashirwad Sugars');

create table public.mills (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text unique,
  location text,
  state text,
  gstin text,
  supplier_id uuid,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.grades (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  active boolean not null default true
);

create table public.locations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text unique,
  location_type stock_location_type not null,
  mill_id uuid references public.mills(id),
  address text,
  active boolean not null default true
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id),
  code text unique,
  name text not null,
  phone text,
  email text,
  gstin text,
  pan text,
  billing_address text,
  shipping_address text,
  credit_limit numeric(14,2) not null default 0 check (credit_limit >= 0),
  credit_days integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text unique,
  phone text,
  gstin text,
  address text,
  active boolean not null default true
);
alter table public.mills add constraint mills_supplier_fk foreign key (supplier_id) references public.suppliers(id);

create table public.stock (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations(id),
  grade_id uuid not null references public.grades(id),
  physical_qty numeric(14,3) not null default 0 check (physical_qty >= 0),
  reserved_qty numeric(14,3) not null default 0 check (reserved_qty >= 0),
  allocated_qty numeric(14,3) not null default 0 check (allocated_qty >= 0),
  do_qty numeric(14,3) not null default 0 check (do_qty >= 0),
  dispatched_qty numeric(14,3) not null default 0 check (dispatched_qty >= 0),
  unique(location_id, grade_id)
);
create or replace view public.available_stock as
  select id, location_id, grade_id, physical_qty,
         greatest(physical_qty - reserved_qty - allocated_qty - do_qty - dispatched_qty, 0) as available_qty
  from public.stock;

create table public.rates (
  id uuid primary key default gen_random_uuid(),
  mill_id uuid not null references public.mills(id),
  grade_id uuid not null references public.grades(id),
  rate_date date not null default current_date,
  price_per_quintal numeric(12,2) not null check (price_per_quintal > 0),
  gst_percent numeric(5,2) not null default 0,
  min_booking_qty numeric(14,3) not null default 0 check (min_booking_qty >= 0),
  available_qty numeric(14,3) not null default 0 check (available_qty >= 0),
  payment_deadline timestamptz,
  lifting_deadline timestamptz,
  approved boolean not null default false,
  approved_by uuid references public.profiles(id),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique(mill_id, grade_id, rate_date)
);

create table public.quotations (
  id uuid primary key default gen_random_uuid(),
  quotation_no text unique not null,
  customer_id uuid references public.customers(id),
  mill_id uuid references public.mills(id),
  grade_id uuid references public.grades(id),
  quantity numeric(14,3) not null check (quantity > 0),
  price_per_quintal numeric(12,2) not null,
  valid_until timestamptz,
  status text not null default 'draft',
  created_at timestamptz not null default now()
);
