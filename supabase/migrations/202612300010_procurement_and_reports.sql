create or replace function public.approve_purchase_order(p_purchase_order_id uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
  update public.purchase_orders
  set approval_status='approved',approved_by=auth.uid(),approved_at=now(),status='approved'
  where id=p_purchase_order_id;
  if not found then raise exception 'Purchase order not found'; end;
end;
$$;

create or replace function public.approve_booking(p_booking_id uuid)
returns void language plpgsql security definer set search_path=public as $$
declare v public.bookings%rowtype;
begin
  select * into v from public.bookings where id=p_booking_id for update;
  if not found then raise exception 'Booking not found'; end;
  if v.status='cancelled' then raise exception 'Cancelled booking cannot be approved'; end;
  update public.bookings set status='approved' where id=p_booking_id;
end;
$$;

create or replace function public.withdraw_rate(p_rate_id uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
  update public.rates set approved=false where id=p_rate_id;
  if not found then raise exception 'Rate not found'; end;
end;
$$;

create or replace view public.daily_sales_report as
select date_trunc('day',created_at)::date as sale_date,
       count(*) filter(where status<> 'cancelled') as booking_count,
       coalesce(sum(amount) filter(where status<> 'cancelled'),0) as taxable_sales,
       coalesce(sum(gst_amount) filter(where status<> 'cancelled'),0) as gst_amount
from public.bookings
group by 1;

create or replace view public.purchase_report as
select pi.invoice_date,
       s.id as supplier_id,s.name as supplier_name,
       coalesce(sum(pi.amount),0) as purchase_amount,
       coalesce(sum(pi.gst_amount),0) as gst_amount
from public.purchase_invoices pi
join public.suppliers s on s.id=pi.supplier_id
where pi.status<>'cancelled'
group by pi.invoice_date,s.id,s.name;

create or replace view public.dispatch_report as
select d.id,d.dispatch_no,d.status,d.loading_date,
       d.actual_quantity,d.gross_weight,d.tare_weight,d.net_weight,
       d.shortage_qty,d.excess_qty,d.freight_amount,
       b.booking_no,c.name as customer_name,g.code as grade_code,m.name as mill_name
from public.dispatches d
join public.bookings b on b.id=d.booking_id
join public.customers c on c.id=b.customer_id
join public.grades g on g.id=b.grade_id
join public.mills m on m.id=b.mill_id;

create or replace view public.gst_report as
select customer_id,invoice_date,
       coalesce(sum(taxable_amount),0) as taxable_amount,
       coalesce(sum(cgst_amount),0) as cgst,
       coalesce(sum(sgst_amount),0) as sgst,
       coalesce(sum(igst_amount),0) as igst,
       coalesce(sum(total_amount),0) as total
from public.gst_invoices
where status<>'cancelled'
group by customer_id,invoice_date;

create or replace view public.broker_commission_report as
select br.id as broker_id,br.name as broker_name,
       count(bc.id) as booking_count,
       coalesce(sum(bc.commission_amount),0) as total_commission,
       coalesce(sum(bc.commission_amount) filter(where bc.paid),0) as paid_commission,
       coalesce(sum(bc.commission_amount) filter(where not bc.paid),0) as unpaid_commission
from public.brokers br
left join public.broker_commissions bc on bc.broker_id=br.id
group by br.id,br.name;
