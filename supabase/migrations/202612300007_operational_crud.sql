create table public.mill_products (
  id uuid primary key default gen_random_uuid(),
  mill_id uuid not null references public.mills(id),
  grade_id uuid not null references public.grades(id),
  product_code text,
  purchase_rate numeric(12,2),
  selling_rate numeric(12,2),
  min_order_qty numeric(14,3) not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(mill_id,grade_id)
);

create table public.purchase_quotations (
  id uuid primary key default gen_random_uuid(),
  quotation_no text unique not null,
  supplier_id uuid not null references public.suppliers(id),
  mill_id uuid references public.mills(id),
  grade_id uuid not null references public.grades(id),
  quantity numeric(14,3) not null check(quantity>0),
  rate numeric(12,2) not null check(rate>0),
  valid_until date,
  status text not null default 'draft',
  created_at timestamptz not null default now()
);

create table public.purchase_receipts (
  id uuid primary key default gen_random_uuid(),
  receipt_no text unique not null,
  purchase_order_id uuid references public.purchase_orders(id),
  purchase_invoice_id uuid references public.purchase_invoices(id),
  location_id uuid not null references public.locations(id),
  grade_id uuid not null references public.grades(id),
  quantity numeric(14,3) not null check(quantity>0),
  received_at timestamptz not null default now(),
  status text not null default 'received',
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.customer_enquiries (
  id uuid primary key default gen_random_uuid(),
  enquiry_no text unique not null,
  customer_id uuid references public.customers(id),
  mill_id uuid references public.mills(id),
  grade_id uuid references public.grades(id),
  quantity numeric(14,3),
  contact_name text,
  contact_phone text,
  message text,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  expense_no text unique not null,
  expense_date date not null default current_date,
  category text not null,
  amount numeric(14,2) not null check(amount>0),
  description text,
  account_id uuid references public.accounts(id),
  payment_mode text,
  status document_status not null default 'issued',
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.weighbridge_entries (
  id uuid primary key default gen_random_uuid(),
  entry_no text unique not null,
  dispatch_id uuid references public.dispatches(id),
  vehicle_no text,
  gross_weight numeric(12,3) check(gross_weight>=0),
  tare_weight numeric(12,3) check(tare_weight>=0),
  net_weight numeric(12,3),
  recorded_at timestamptz not null default now(),
  status text not null default 'recorded',
  created_at timestamptz not null default now()
);

create table public.loading_slips (
  id uuid primary key default gen_random_uuid(),
  slip_no text unique not null,
  dispatch_id uuid references public.dispatches(id),
  vehicle_id uuid references public.vehicles(id),
  quantity numeric(14,3) not null check(quantity>0),
  loading_at timestamptz,
  status text not null default 'issued',
  created_at timestamptz not null default now()
);

create table public.broker_settlements (
  id uuid primary key default gen_random_uuid(),
  settlement_no text unique not null,
  broker_id uuid not null references public.brokers(id),
  amount numeric(14,2) not null check(amount>0),
  settlement_date date not null default current_date,
  reference text,
  status text not null default 'approved',
  created_at timestamptz not null default now()
);

alter table public.purchase_orders add column if not exists approval_status text not null default 'draft';
alter table public.purchase_orders add column if not exists quotation_id uuid references public.purchase_quotations(id);
alter table public.purchase_orders add column if not exists approved_by uuid references public.profiles(id);
alter table public.purchase_orders add column if not exists approved_at timestamptz;

alter table public.dispatches add column if not exists shortage_qty numeric(14,3) default 0;
alter table public.dispatches add column if not exists excess_qty numeric(14,3) default 0;
alter table public.dispatches add column if not exists loading_slip_no text;

create or replace function public.receive_purchase(
  p_purchase_order_id uuid,
  p_location_id uuid,
  p_grade_id uuid,
  p_quantity numeric
) returns uuid language plpgsql security definer set search_path=public as $$
declare
  v_po public.purchase_orders%rowtype;
  v_receipt_id uuid;
  v_receipt_no text;
begin
  select * into v_po from public.purchase_orders where id=p_purchase_order_id for update;
  if not found then raise exception 'Purchase order not found'; end;
  if v_po.approval_status <> 'approved' then raise exception 'Purchase order is not approved'; end;
  v_receipt_no := 'GRN-' || to_char(now(),'YYMMDD') || '-' || upper(substr(gen_random_uuid()::text,1,8));
  insert into public.purchase_receipts(receipt_no,purchase_order_id,location_id,grade_id,quantity,created_by)
  values(v_receipt_no,p_purchase_order_id,p_location_id,p_grade_id,p_quantity,auth.uid())
  returning id into v_receipt_id;
  perform public.apply_inventory_movement(p_location_id,p_grade_id,'purchase_inward',p_quantity,'in','purchase_receipt',v_receipt_id,'Purchase receipt');
  return v_receipt_id;
end;
$$;
