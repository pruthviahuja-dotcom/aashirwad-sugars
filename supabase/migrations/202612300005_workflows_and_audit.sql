alter table public.stock
  add constraint stock_reservations_not_greater_than_physical
  check (reserved_qty + allocated_qty + do_qty + dispatched_qty <= physical_qty);

create table public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  movement_no text unique not null,
  location_id uuid not null references public.locations(id),
  grade_id uuid not null references public.grades(id),
  movement_type text not null check (movement_type in (
    'opening','purchase_inward','transfer_in','transfer_out','adjustment',
    'reservation','reservation_release','allocation','allocation_release',
    'do_issue','do_cancel','dispatch','dispatch_cancel','reconciliation'
  )),
  quantity numeric(14,3) not null check (quantity <> 0),
  direction text not null check (direction in ('in','out')),
  reference_type text,
  reference_id uuid,
  reason text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create or replace function public.prevent_inventory_movement_update()
returns trigger language plpgsql as $$
begin
  raise exception 'Inventory movements are immutable';
end;
$$;
create trigger inventory_movements_immutable
before update or delete on public.inventory_movements
for each row execute function public.prevent_inventory_movement_update();

create table public.stock_transfers (
  id uuid primary key default gen_random_uuid(),
  transfer_no text unique not null,
  from_location_id uuid not null references public.locations(id),
  to_location_id uuid not null references public.locations(id),
  grade_id uuid not null references public.grades(id),
  quantity numeric(14,3) not null check (quantity > 0),
  status text not null default 'draft' check (status in ('draft','in_transit','completed','cancelled')),
  transferred_at timestamptz,
  created_at timestamptz not null default now(),
  check (from_location_id <> to_location_id)
);

create table public.payment_allocations (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id),
  booking_id uuid references public.bookings(id),
  purchase_invoice_id uuid references public.purchase_invoices(id),
  allocated_amount numeric(14,2) not null check (allocated_amount > 0),
  created_at timestamptz not null default now(),
  check (booking_id is not null or purchase_invoice_id is not null)
);

create table public.gst_invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_no text unique not null,
  customer_id uuid not null references public.customers(id),
  booking_id uuid references public.bookings(id),
  delivery_order_id uuid references public.delivery_orders(id),
  invoice_date date not null default current_date,
  place_of_supply text,
  taxable_amount numeric(14,2) not null check (taxable_amount >= 0),
  cgst_amount numeric(14,2) not null default 0,
  sgst_amount numeric(14,2) not null default 0,
  igst_amount numeric(14,2) not null default 0,
  total_amount numeric(14,2) not null,
  status document_status not null default 'draft',
  eway_bill_no text,
  irn text,
  created_at timestamptz not null default now()
);

create table public.credit_notes (
  id uuid primary key default gen_random_uuid(),
  note_no text unique not null,
  customer_id uuid not null references public.customers(id),
  gst_invoice_id uuid references public.gst_invoices(id),
  amount numeric(14,2) not null check (amount > 0),
  reason text not null,
  reversal_entry_id uuid references public.journal_entries(id),
  status document_status not null default 'draft',
  created_at timestamptz not null default now()
);

create table public.debit_notes (
  id uuid primary key default gen_random_uuid(),
  note_no text unique not null,
  supplier_id uuid not null references public.suppliers(id),
  purchase_invoice_id uuid references public.purchase_invoices(id),
  amount numeric(14,2) not null check (amount > 0),
  reason text not null,
  reversal_entry_id uuid references public.journal_entries(id),
  status document_status not null default 'draft',
  created_at timestamptz not null default now()
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid not null,
  document_type text not null,
  file_name text not null,
  storage_path text not null,
  mime_type text,
  uploaded_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.integration_config (
  id integer primary key default 1 check (id = 1),
  whatsapp_enabled boolean not null default false,
  email_enabled boolean not null default false,
  ai_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.integration_config(id) values (1) on conflict(id) do nothing;

create or replace function public.reverse_journal_entry(p_entry_id uuid)
returns uuid language plpgsql security definer set search_path=public as $$
declare
  v_entry public.journal_entries%rowtype;
  v_line public.journal_lines%rowtype;
  v_new_id uuid;
  v_new_no text;
begin
  select * into v_entry from public.journal_entries where id=p_entry_id and status='issued' for update;
  if not found then raise exception 'Journal entry not found or already reversed'; end;
  if v_entry.reversed_entry_id is not null then raise exception 'Journal entry already reversed'; end;
  v_new_no := 'REV-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(gen_random_uuid()::text,1,8));
  insert into public.journal_entries(entry_no,entry_date,description,reference_type,reference_id,status,created_by)
  values(v_new_no,current_date,'Reversal of ' || v_entry.entry_no,'journal_reversal',v_entry.id,'issued',auth.uid())
  returning id into v_new_id;
  for v_line in select * from public.journal_lines where journal_entry_id=p_entry_id loop
    insert into public.journal_lines(journal_entry_id,account_id,debit,credit)
    values(v_new_id,v_line.account_id,v_line.credit,v_line.debit);
  end loop;
  update public.journal_entries set reversed_entry_id=v_new_id,status='cancelled' where id=p_entry_id;
  return v_new_id;
end;
$$;
