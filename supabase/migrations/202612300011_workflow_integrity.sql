alter table public.delivery_orders drop constraint if exists delivery_orders_booking_unique;
alter table public.delivery_orders add constraint delivery_orders_booking_unique unique(booking_id);

create or replace function public.cancel_booking(p_booking_id uuid)
returns void language plpgsql security definer set search_path=public as $$
declare v public.stock_reservations%rowtype;
begin
  select * into v from public.stock_reservations where booking_id=p_booking_id and released=false for update;
  if found then
    update public.stock set reserved_qty=greatest(reserved_qty-v.quantity,0)
    where location_id=v.location_id and grade_id=v.grade_id;
    update public.stock_reservations set released=true where id=v.id;
  end;
  update public.bookings set status='cancelled',cancelled_at=now() where id=p_booking_id;
  if not found then raise exception 'Booking not found'; end;
end;
$$;

create or replace function public.issue_delivery_order(p_booking_id uuid)
returns uuid language plpgsql security definer set search_path=public as $$
declare
  v_booking public.bookings%rowtype;
  v_reservation public.stock_reservations%rowtype;
  v_do_id uuid;
  v_do_no text;
begin
  select * into v_booking from public.bookings where id=p_booking_id for update;
  if not found then raise exception 'Booking not found'; end;
  if v_booking.status='cancelled' then raise exception 'Cancelled booking cannot receive a delivery order'; end;
  if exists(select 1 from public.delivery_orders where booking_id=p_booking_id and status='issued')
  then raise exception 'An issued delivery order already exists'; end;
  select * into v_reservation from public.stock_reservations where booking_id=p_booking_id and released=false;
  if not found then raise exception 'Booking stock reservation not found'; end;
  v_do_no := 'DO-' || to_char(now(),'YYMMDD') || '-' || upper(substr(gen_random_uuid()::text,1,8));
  insert into public.delivery_orders(do_no,booking_id,mill_id,location_id,quantity,valid_until)
  values(v_do_no,p_booking_id,v_booking.mill_id,v_reservation.location_id,v_booking.quantity,v_booking.lifting_deadline)
  returning id into v_do_id;
  perform public.apply_inventory_movement(v_reservation.location_id,v_reservation.grade_id,'do_issue',v_booking.quantity,'out','delivery_order',v_do_id,'Delivery order issued');
  return v_do_id;
end;
$$;

create or replace function public.record_dispatch_lifting(
  p_dispatch_id uuid,
  p_gross_weight numeric,
  p_tare_weight numeric,
  p_actual_quantity numeric
) returns void language plpgsql security definer set search_path=public as $$
declare
  v_dispatch public.dispatches%rowtype;
  v_booking public.bookings%rowtype;
  v_location uuid;
  v_net numeric;
begin
  if p_gross_weight < p_tare_weight then raise exception 'Gross weight cannot be lower than tare weight'; end;
  v_net := p_gross_weight-p_tare_weight;
  select * into v_dispatch from public.dispatches where id=p_dispatch_id for update;
  if not found then raise exception 'Dispatch not found'; end;
  if v_dispatch.status='dispatched' then raise exception 'Dispatch lifting already recorded'; end;
  select * into v_booking from public.bookings where id=v_dispatch.booking_id;
  select location_id into v_location from public.stock_reservations where booking_id=v_dispatch.booking_id and released=false;
  update public.dispatches
  set gross_weight=p_gross_weight,tare_weight=p_tare_weight,net_weight=v_net,
      actual_quantity=p_actual_quantity,status='dispatched',
      shortage_qty=greatest(v_booking.quantity-p_actual_quantity,0),
      excess_qty=greatest(p_actual_quantity-v_booking.quantity,0)
  where id=p_dispatch_id;
  if v_location is not null then
    perform public.apply_inventory_movement(v_location,(select grade_id from public.bookings where id=v_dispatch.booking_id),'dispatch',p_actual_quantity,'out','dispatch',p_dispatch_id,'Dispatch lifting');
  end;
end;
$$;
