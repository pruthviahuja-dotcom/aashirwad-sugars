create table public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  po_no text unique not null,
  supplier_id uuid not null references public.suppliers(id),
  mill_id uuid references public.mills(id),
  status text not null default 'draft',
  total_amount numeric(14,2) not null default 0,
  created_at timestamptz not null default now()
);

create table public.purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  purchase_order_id uuid not null references public.purchase_orders(id) on delete cascade,
  grade_id uuid not null references public.grades(id),
  quantity numeric(14,3) not null check (quantity > 0),
  rate numeric(12,2) not null check (rate > 0)
);

create table public.purchase_invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_no text not null,
  supplier_id uuid not null references public.suppliers(id),
  purchase_order_id uuid references public.purchase_orders(id),
  invoice_date date not null default current_date,
  amount numeric(14,2) not null check (amount >= 0),
  gst_amount numeric(14,2) not null default 0,
  status document_status not null default 'draft'
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_no text unique not null,
  customer_id uuid not null references public.customers(id),
  mill_id uuid not null references public.mills(id),
  grade_id uuid not null references public.grades(id),
  rate_id uuid references public.rates(id),
  quotation_id uuid references public.quotations(id),
  broker_id uuid,
  quantity numeric(14,3) not null check (quantity > 0),
  price_per_quintal numeric(12,2) not null check (price_per_quintal >= 0),
  amount numeric(14,2) not null,
  gst_amount numeric(14,2) not null default 0,
  status booking_status not null default 'submitted',
  payment_status payment_status not null default 'unpaid',
  payment_deadline timestamptz,
  lifting_deadline timestamptz,
  cancelled_at timestamptz,
  cancellation_reason text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.stock_reservations (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  location_id uuid not null references public.locations(id),
  grade_id uuid not null references public.grades(id),
  quantity numeric(14,3) not null check (quantity > 0),
  released boolean not null default false,
  created_at timestamptz not null default now(),
  unique(booking_id)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  receipt_no text unique not null,
  customer_id uuid references public.customers(id),
  supplier_id uuid references public.suppliers(id),
  booking_id uuid references public.bookings(id),
  purchase_invoice_id uuid references public.purchase_invoices(id),
  amount numeric(14,2) not null check (amount > 0),
  payment_mode text not null,
  reference text,
  paid_at timestamptz not null default now(),
  status document_status not null default 'issued',
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  check ((customer_id is not null) <> (supplier_id is not null))
);

create table public.delivery_orders (
  id uuid primary key default gen_random_uuid(),
  do_no text unique not null,
  booking_id uuid not null references public.bookings(id),
  mill_id uuid not null references public.mills(id),
  location_id uuid references public.locations(id),
  quantity numeric(14,3) not null check (quantity > 0),
  valid_until timestamptz,
  status document_status not null default 'issued',
  created_at timestamptz not null default now()
);

create table public.transporters (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  gstin text,
  active boolean not null default true
);

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  transporter_id uuid references public.transporters(id),
  vehicle_no text not null unique,
  driver_name text,
  driver_phone text,
  active boolean not null default true
);

create table public.dispatches (
  id uuid primary key default gen_random_uuid(),
  dispatch_no text unique not null,
  booking_id uuid not null references public.bookings(id),
  delivery_order_id uuid references public.delivery_orders(id),
  vehicle_id uuid references public.vehicles(id),
  transporter_id uuid references public.transporters(id),
  arranged_by text not null default 'customer' check (arranged_by in ('customer','company')),
  loading_date date,
  gross_weight numeric(12,3),
  tare_weight numeric(12,3),
  net_weight numeric(12,3),
  actual_quantity numeric(14,3),
  freight_amount numeric(14,2) not null default 0,
  status text not null default 'scheduled',
  delivery_confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.brokers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id),
  code text unique,
  name text not null,
  phone text,
  commission_percent numeric(5,2) not null default 0 check (commission_percent >= 0),
  active boolean not null default true
);
alter table public.bookings add constraint bookings_broker_fk foreign key (broker_id) references public.brokers(id);

create table public.broker_commissions (
  id uuid primary key default gen_random_uuid(),
  broker_id uuid not null references public.brokers(id),
  booking_id uuid not null references public.bookings(id),
  base_amount numeric(14,2) not null,
  commission_percent numeric(5,2) not null,
  commission_amount numeric(14,2) not null,
  approved boolean not null default false,
  paid boolean not null default false,
  created_at timestamptz not null default now(),
  unique(broker_id, booking_id)
);
