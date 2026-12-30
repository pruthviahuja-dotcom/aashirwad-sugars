create or replace function public.post_journal(
  p_entry_no text,
  p_entry_date date,
  p_description text,
  p_reference_type text,
  p_reference_id uuid,
  p_lines jsonb
) returns uuid language plpgsql security definer set search_path=public as $$
declare
  v_entry_id uuid;
  v_line jsonb;
  v_debit numeric;
  v_credit numeric;
begin
  v_debit := 0;
  v_credit := 0;
  if jsonb_array_length(p_lines) < 2 then raise exception 'A journal entry requires at least two lines'; end;
  insert into public.journal_entries(entry_no,entry_date,description,reference_type,reference_id,status,created_by)
  values(p_entry_no,p_entry_date,p_description,p_reference_type,p_reference_id,'issued',auth.uid())
  returning id into v_entry_id;
  for v_line in select * from jsonb_array_elements(p_lines) loop
    if (coalesce((v_line->>'debit')::numeric,0) > 0) = (coalesce((v_line->>'credit')::numeric,0) > 0)
    then raise exception 'Journal line must contain debit or credit, not both'; end;
    insert into public.journal_lines(journal_entry_id,account_id,debit,credit)
    values(
      v_entry_id,
      (v_line->>'account_id')::uuid,
      coalesce((v_line->>'debit')::numeric,0),
      coalesce((v_line->>'credit')::numeric,0)
    );
    v_debit := v_debit + coalesce((v_line->>'debit')::numeric,0);
    v_credit := v_credit + coalesce((v_line->>'credit')::numeric,0);
  end loop;
  if v_debit <> v_credit then raise exception 'Journal entry does not balance'; end;
  return v_entry_id;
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
  v_net numeric;
begin
  if p_gross_weight < p_tare_weight then raise exception 'Gross weight cannot be lower than tare weight'; end;
  v_net := p_gross_weight-p_tare_weight;
  select * into v_dispatch from public.dispatches where id=p_dispatch_id for update;
  if not found then raise exception 'Dispatch not found'; end;
  update public.dispatches
  set gross_weight=p_gross_weight,tare_weight=p_tare_weight,net_weight=v_net,
      actual_quantity=p_actual_quantity,status='dispatched'
  where id=p_dispatch_id;
  update public.dispatches
  set shortage_qty=greatest((select quantity from public.bookings b where b.id=v_dispatch.booking_id)-p_actual_quantity,0),
      excess_qty=greatest(p_actual_quantity-(select quantity from public.bookings b where b.id=v_dispatch.booking_id),0)
  where id=p_dispatch_id;
end;
$$;

create or replace function public.process_broker_commission(p_booking_id uuid)
returns uuid language plpgsql security definer set search_path=public as $$
declare
  v_booking public.bookings%rowtype;
  v_broker public.brokers%rowtype;
  v_amount numeric;
  v_id uuid;
begin
  select * into v_booking from public.bookings where id=p_booking_id;
  if not found or v_booking.broker_id is null then raise exception 'Booking or broker not found'; end;
  select * into v_broker from public.brokers where id=v_booking.broker_id;
  v_amount := v_booking.amount*v_broker.commission_percent/100;
  insert into public.broker_commissions(broker_id,booking_id,base_amount,commission_percent,commission_amount)
  values(v_broker.id,p_booking_id,v_booking.amount,v_broker.commission_percent,v_amount)
  on conflict(broker_id,booking_id) do update
  set base_amount=excluded.base_amount,commission_percent=excluded.commission_percent,
      commission_amount=excluded.commission_amount
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.log_audit_change()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.audit_logs(actor_id,action,entity,entity_id,old_value,new_value)
  values(auth.uid(),lower(tg_op),tg_table_name,
    case
      when tg_op='DELETE' then nullif(to_jsonb(OLD)->>'id','')::uuid
      else nullif(to_jsonb(NEW)->>'id','')::uuid
    end,
    case when tg_op='DELETE' then to_jsonb(OLD) else null end,
    case when tg_op='DELETE' then null else to_jsonb(NEW) end);
  return coalesce(NEW,OLD);
end;
$$;

