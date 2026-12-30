create or replace function public.create_booking(
  p_customer_id uuid,
  p_mill_id uuid,
  p_grade_id uuid,
  p_location_id uuid,
  p_rate_id uuid,
  p_quantity numeric
) returns uuid language plpgsql security definer set search_path=public as $$
declare
  v_rate public.rates%rowtype;
  v_stock public.stock%rowtype;
  v_customer public.customers%rowtype;
  v_booking_id uuid;
  v_booking_no text;
  v_amount numeric;
  v_outstanding numeric;
begin
  select * into v_rate from public.rates where id=p_rate_id and mill_id=p_mill_id
    and grade_id=p_grade_id and approved=true and rate_date=current_date for update;
  if not found then raise exception 'Approved rate is not available'; end;
  if p_quantity < v_rate.min_booking_qty then raise exception 'Minimum booking quantity is %', v_rate.min_booking_qty; end;
  select * into v_customer from public.customers where id=p_customer_id;
  if not found then raise exception 'Customer not found'; end;
  select outstanding into v_outstanding from public.customer_outstanding where id=p_customer_id;
  v_amount := p_quantity*v_rate.price_per_quintal;
  if v_customer.credit_limit > 0 and coalesce(v_outstanding,0)+v_amount+v_amount*v_rate.gst_percent/100 > v_customer.credit_limit
  then raise exception 'Booking exceeds the customer credit limit'; end;
  select * into v_stock from public.stock
  where location_id=p_location_id and grade_id=p_grade_id for update;
  if not found then raise exception 'Stock record not found'; end;
  if v_stock.reserved_qty+v_stock.allocated_qty+v_stock.do_qty+v_stock.dispatched_qty+p_quantity > v_stock.physical_qty
  then raise exception 'Insufficient available stock'; end;
  v_booking_no := 'ASB-' || to_char(now(),'YYMMDD') || '-' || upper(substr(gen_random_uuid()::text,1,6));
  insert into public.bookings(
    booking_no,customer_id,mill_id,grade_id,rate_id,quantity,
    price_per_quintal,amount,gst_amount,payment_deadline,lifting_deadline,created_by
  ) values (
    v_booking_no,p_customer_id,p_mill_id,p_grade_id,p_rate_id,p_quantity,
    v_rate.price_per_quintal,v_amount,v_amount*v_rate.gst_percent/100,
    v_rate.payment_deadline,v_rate.lifting_deadline,auth.uid()
  ) returning id into v_booking_id;
  update public.stock set reserved_qty=reserved_qty+p_quantity where id=v_stock.id;
  insert into public.stock_reservations(booking_id,location_id,grade_id,quantity)
  values(v_booking_id,p_location_id,p_grade_id,p_quantity);
  return v_booking_id;
end;
$$;

alter table public.mills enable row level security;
alter table public.grades enable row level security;
alter table public.locations enable row level security;
alter table public.suppliers enable row level security;
alter table public.stock enable row level security;
alter table public.rates enable row level security;
alter table public.quotations enable row level security;
alter table public.purchase_orders enable row level security;
alter table public.purchase_order_items enable row level security;
alter table public.purchase_invoices enable row level security;
alter table public.bookings enable row level security;
alter table public.mill_products enable row level security;
alter table public.purchase_quotations enable row level security;
alter table public.purchase_receipts enable row level security;
alter table public.customer_enquiries enable row level security;
alter table public.expenses enable row level security;
alter table public.weighbridge_entries enable row level security;
alter table public.loading_slips enable row level security;
alter table public.brokers enable row level security;
alter table public.broker_commissions enable row level security;
alter table public.broker_settlements enable row level security;
alter table public.transporters enable row level security;
alter table public.vehicles enable row level security;
alter table public.dispatches enable row level security;

create policy mills_public on public.mills for select using(active=true or public.is_staff());
create policy mills_staff on public.mills for all using(public.is_staff()) with check(public.is_staff());
create policy grades_public on public.grades for select using(active=true or public.is_staff());
create policy grades_staff on public.grades for all using(public.is_staff()) with check(public.is_staff());
create policy locations_staff on public.locations for all using(public.is_staff()) with check(public.is_staff());
create policy suppliers_staff on public.suppliers for all using(public.is_staff()) with check(public.is_staff());
create policy stock_staff on public.stock for all using(public.is_staff()) with check(public.is_staff());
create policy quotations_staff on public.quotations for all using(public.is_staff()) with check(public.is_staff());
create policy po_staff on public.purchase_orders for all using(public.is_staff()) with check(public.is_staff());
create policy poi_staff on public.purchase_order_items for all using(public.is_staff()) with check(public.is_staff());
create policy pi_staff on public.purchase_invoices for all using(public.is_staff()) with check(public.is_staff());
create policy mill_products_staff on public.mill_products for all using(public.is_staff()) with check(public.is_staff());
create policy purchase_quotes_staff on public.purchase_quotations for all using(public.is_staff()) with check(public.is_staff());
create policy purchase_receipts_staff on public.purchase_receipts for all using(public.is_staff()) with check(public.is_staff());
create policy enquiries_staff on public.customer_enquiries for all using(public.is_staff()) with check(public.is_staff());
create policy expenses_staff on public.expenses for all using(public.is_staff()) with check(public.is_staff());
create policy weighbridge_staff on public.weighbridge_entries for all using(public.is_staff()) with check(public.is_staff());
create policy loading_slips_staff on public.loading_slips for all using(public.is_staff()) with check(public.is_staff());
create policy brokers_staff on public.brokers for all using(public.is_staff()) with check(public.is_staff());
create policy broker_comm_staff on public.broker_commissions for all using(public.is_staff()) with check(public.is_staff());
create policy broker_settle_staff on public.broker_settlements for all using(public.is_staff()) with check(public.is_staff());
create policy transporter_staff on public.transporters for all using(public.is_staff()) with check(public.is_staff());
create policy vehicle_staff on public.vehicles for all using(public.is_staff()) with check(public.is_staff());
create policy dispatch_staff on public.dispatches for all using(public.is_staff()) with check(public.is_staff());
create policy customers_staff on public.customers for all using(public.is_staff()) with check(public.is_staff());
create policy payments_staff on public.payments for all using(public.is_staff()) with check(public.is_staff());
create policy dos_staff on public.delivery_orders for all using(public.is_staff()) with check(public.is_staff());
create policy bookings_staff on public.bookings for all using(public.is_staff()) with check(public.is_staff());
create policy broker_own on public.brokers for select using(
  profile_id=auth.uid() or public.is_staff()
);
create policy broker_commissions_owner on public.broker_commissions for select using(
  exists(select 1 from public.brokers b where b.id=broker_id and b.profile_id=auth.uid()) or public.is_staff()
);
create policy broker_settlements_owner on public.broker_settlements for select using(
  exists(select 1 from public.brokers b where b.id=broker_id and b.profile_id=auth.uid()) or public.is_staff()
);

do $$
declare t text;
begin
  foreach t in array array[
    'mills','grades','locations','suppliers','stock','rates','quotations','purchase_orders',
    'purchase_order_items','purchase_invoices','bookings','mill_products','purchase_quotations',
    'purchase_receipts','customer_enquiries','expenses','weighbridge_entries','loading_slips',
    'brokers','broker_commissions','broker_settlements','transporters','vehicles','dispatches',
    'customers','payments','delivery_orders','gst_invoices','credit_notes','debit_notes'
  ] loop
    execute format('drop trigger if exists audit_%I on public.%I',t,t);
    execute format('create trigger audit_%I after insert or update or delete on public.%I for each row execute function public.log_audit_change()',t,t);
  end loop;
end;
$$;
