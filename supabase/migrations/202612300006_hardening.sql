create or replace function public.apply_inventory_movement(
  p_location_id uuid,
  p_grade_id uuid,
  p_movement_type text,
  p_quantity numeric,
  p_direction text,
  p_reference_type text default null,
  p_reference_id uuid default null,
  p_reason text default null
) returns uuid language plpgsql security definer set search_path=public as $$
declare
  v_stock public.stock%rowtype;
  v_movement_id uuid;
  v_movement_no text;
begin
  if p_quantity <= 0 then raise exception 'Movement quantity must be positive'; end;
  select * into v_stock from public.stock
  where location_id=p_location_id and grade_id=p_grade_id for update;
  if not found then
    if p_movement_type not in ('opening','purchase_inward','transfer_in','adjustment') then
      raise exception 'Stock record not found';
    end;
    insert into public.stock(location_id,grade_id,physical_qty) values(p_location_id,p_grade_id,0)
    returning * into v_stock;
  end;

  if p_direction='out' and p_quantity > greatest(
    v_stock.physical_qty - v_stock.reserved_qty - v_stock.allocated_qty - v_stock.do_qty - v_stock.dispatched_qty,
    0
  ) and p_movement_type not in ('reservation','allocation','do_issue','dispatch') then
    raise exception 'Insufficient available stock';
  end;

  if p_movement_type='reservation' then
    if p_direction='in' then raise exception 'Reservations must use outward direction'; end;
    update public.stock set reserved_qty=reserved_qty+p_quantity where id=v_stock.id;
  elsif p_movement_type='reservation_release' then
    update public.stock set reserved_qty=greatest(reserved_qty-p_quantity,0) where id=v_stock.id;
  elsif p_movement_type='allocation' then
    update public.stock set allocated_qty=allocated_qty+p_quantity where id=v_stock.id;
  elsif p_movement_type='allocation_release' then
    update public.stock set allocated_qty=greatest(allocated_qty-p_quantity,0) where id=v_stock.id;
  elsif p_movement_type='do_issue' then
    update public.stock set do_qty=do_qty+p_quantity where id=v_stock.id;
  elsif p_movement_type='do_cancel' then
    update public.stock set do_qty=greatest(do_qty-p_quantity,0) where id=v_stock.id;
  elsif p_movement_type='dispatch' then
    update public.stock set do_qty=greatest(do_qty-p_quantity,0),
      dispatched_qty=dispatched_qty+p_quantity where id=v_stock.id;
  elsif p_movement_type='dispatch_cancel' then
    update public.stock set dispatched_qty=greatest(dispatched_qty-p_quantity,0) where id=v_stock.id;
  elsif p_movement_type in ('opening','purchase_inward','transfer_in') then
    update public.stock set physical_qty=physical_qty+p_quantity where id=v_stock.id;
  elsif p_movement_type='adjustment' then
    if p_direction='in' then
      update public.stock set physical_qty=physical_qty+p_quantity where id=v_stock.id;
    else
      update public.stock set physical_qty=physical_qty-p_quantity where id=v_stock.id;
    end if;
  elsif p_movement_type='transfer_out' then
    update public.stock set physical_qty=physical_qty-p_quantity where id=v_stock.id;
  end if;

  v_movement_no := 'IMV-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(gen_random_uuid()::text,1,8));
  insert into public.inventory_movements(
    movement_no,location_id,grade_id,movement_type,quantity,direction,
    reference_type,reference_id,reason,created_by
  ) values (
    v_movement_no,p_location_id,p_grade_id,p_movement_type,p_quantity,p_direction,
    p_reference_type,p_reference_id,p_reason,auth.uid()
  ) returning id into v_movement_id;
  return v_movement_id;
end;
$$;

create or replace function public.complete_stock_transfer(p_transfer_id uuid)
returns void language plpgsql security definer set search_path=public as $$
declare v public.stock_transfers%rowtype;
begin
  select * into v from public.stock_transfers where id=p_transfer_id and status='in_transit' for update;
  if not found then raise exception 'Transfer not found or not in transit'; end;
  perform public.apply_inventory_movement(v.from_location_id,v.grade_id,'transfer_out',v.quantity,'out','stock_transfer',v.id,'Transfer out');
  perform public.apply_inventory_movement(v.to_location_id,v.grade_id,'transfer_in',v.quantity,'in','stock_transfer',v.id,'Transfer in');
  update public.stock_transfers set status='completed',transferred_at=now() where id=v.id;
end;
$$;

create or replace function public.allocate_payment(
  p_payment_id uuid,
  p_booking_id uuid default null,
  p_purchase_invoice_id uuid default null,
  p_amount numeric default null
) returns uuid language plpgsql security definer set search_path=public as $$
declare
  v_payment public.payments%rowtype;
  v_allocated numeric;
  v_amount numeric;
  v_id uuid;
begin
  if p_booking_id is null and p_purchase_invoice_id is null then raise exception 'Allocation target is required'; end;
  select * into v_payment from public.payments where id=p_payment_id for update;
  if not found then raise exception 'Payment not found'; end;
  select coalesce(sum(allocated_amount),0) into v_allocated
  from public.payment_allocations where payment_id=p_payment_id;
  v_amount := coalesce(p_amount,v_payment.amount-v_allocated);
  if v_amount <= 0 or v_allocated+v_amount > v_payment.amount then raise exception 'Payment allocation exceeds receipt amount'; end;
  insert into public.payment_allocations(payment_id,booking_id,purchase_invoice_id,allocated_amount)
  values(p_payment_id,p_booking_id,p_purchase_invoice_id,v_amount) returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id,role,full_name,phone,language)
  values(
    new.id,
    'customer',
    coalesce(new.raw_user_meta_data->>'full_name','Customer'),
    new.raw_user_meta_data->>'phone',
    coalesce(new.raw_user_meta_data->>'language','en')
  ) on conflict(id) do nothing;
  insert into public.customers(profile_id,code,name,phone,email)
  values(
    new.id,
    'CUS-'||upper(substr(new.id::text,1,8)),
    coalesce(new.raw_user_meta_data->>'full_name','Customer'),
    new.raw_user_meta_data->>'phone',
    new.email
  ) on conflict(profile_id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.inventory_movements enable row level security;
alter table public.stock_transfers enable row level security;
alter table public.payment_allocations enable row level security;
alter table public.gst_invoices enable row level security;
alter table public.credit_notes enable row level security;
alter table public.debit_notes enable row level security;
alter table public.documents enable row level security;

create policy inventory_staff on public.inventory_movements for all using(public.is_staff()) with check(public.is_staff());
create policy stock_transfer_staff on public.stock_transfers for all using(public.is_staff()) with check(public.is_staff());
create policy payment_alloc_staff on public.payment_allocations for all using(public.is_staff()) with check(public.is_staff());
create policy gst_invoice_staff on public.gst_invoices for all using(public.is_staff()) with check(public.is_staff());
create policy credit_note_staff on public.credit_notes for all using(public.is_staff()) with check(public.is_staff());
create policy debit_note_staff on public.debit_notes for all using(public.is_staff()) with check(public.is_staff());
create policy documents_staff on public.documents for all using(public.is_staff()) with check(public.is_staff());

create policy gst_invoices_customer on public.gst_invoices for select using (
  exists(select 1 from public.customers c where c.id=customer_id and c.profile_id=auth.uid()) or public.is_staff()
);
create policy credit_notes_customer on public.credit_notes for select using (
  exists(select 1 from public.customers c where c.id=customer_id and c.profile_id=auth.uid()) or public.is_staff()
);
create policy documents_owner on public.documents for select using (
  public.is_staff() or exists (
    select 1 from public.customers c
    where c.profile_id=auth.uid()
      and ((entity_type='customer' and entity_id=c.id)
        or (entity_type='booking' and exists(select 1 from public.bookings b where b.id=entity_id and b.customer_id=c.id)))
  )
);
