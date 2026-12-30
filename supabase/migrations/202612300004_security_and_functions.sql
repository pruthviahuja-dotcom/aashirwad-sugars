insert into public.grades(code, name) values
('S30','S30'), ('S1','S1'), ('S2','S2'), ('M30','M30')
on conflict (code) do nothing;

insert into public.accounts(code,name,account_type) values
('1000','Assets','asset'), ('1100','Cash','asset'), ('1200','Bank','asset'),
('1300','Accounts Receivable','asset'), ('1400','Inventory','asset'),
('2000','Liabilities','liability'), ('2100','Accounts Payable','liability'),
('2200','GST Payable','liability'), ('2300','GST Receivable','liability'),
('3000','Capital','equity'), ('4000','Sales','income'), ('4100','Other Income','income'),
('5000','Cost of Sales','expense'), ('5100','Freight Expense','expense'),
('5200','Broker Commission Expense','expense'), ('5300','Administrative Expense','expense')
on conflict(code) do nothing;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path=public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('super_admin','admin','accounts','sales','warehouse','transport')
  );
$$;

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
  v_booking_id uuid;
  v_booking_no text;
  v_amount numeric;
begin
  select * into v_rate from public.rates where id=p_rate_id and mill_id=p_mill_id
    and grade_id=p_grade_id and approved=true and rate_date=current_date
    for update;
  if not found then raise exception 'Approved rate is not available'; end;
  if p_quantity < v_rate.min_booking_qty then raise exception 'Minimum booking quantity is %', v_rate.min_booking_qty; end;

  select * into v_stock
  from public.stock
  where location_id=p_location_id and grade_id=p_grade_id
  for update;
  if not found then raise exception 'Stock record not found'; end;
  if v_stock.reserved_qty + v_stock.allocated_qty + v_stock.do_qty + v_stock.dispatched_qty + p_quantity > v_stock.physical_qty
  then raise exception 'Insufficient available stock'; end;

  v_amount := p_quantity * v_rate.price_per_quintal;
  v_booking_no := 'ASB-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(gen_random_uuid()::text,1,6));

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

create or replace function public.cancel_booking(p_booking_id uuid)
returns void language plpgsql security definer set search_path=public as $$
declare v public.stock_reservations%rowtype;
begin
  select * into v from public.stock_reservations where booking_id=p_booking_id and released=false for update;
  if not found then return; end;
  update public.stock set reserved_qty=reserved_qty-v.quantity
  where location_id=v.location_id and grade_id=v.grade_id;
  update public.stock_reservations set released=true where id=v.id;
  update public.bookings set status='cancelled',cancelled_at=now() where id=p_booking_id;
end;
$$;

create or replace function public.check_journal_balance()
returns trigger language plpgsql as $$
declare v_debit numeric; v_credit numeric;
begin
  if TG_OP='DELETE' then
    select coalesce(sum(debit),0),coalesce(sum(credit),0)
    into v_debit,v_credit from public.journal_lines where journal_entry_id=OLD.journal_entry_id;
  else
  select coalesce(sum(debit),0),coalesce(sum(credit),0)
  into v_debit,v_credit from public.journal_lines where journal_entry_id=NEW.journal_entry_id;
  end if;
  if v_debit <> v_credit then raise exception 'Journal entry does not balance: debit %, credit %',v_debit,v_credit; end;
  return coalesce(NEW,OLD);
end;
$$;
create constraint trigger journal_balance_check
after insert or update or delete on public.journal_lines
deferrable initially deferred for each row execute function public.check_journal_balance();

alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.rates enable row level security;
alter table public.bookings enable row level security;
alter table public.payments enable row level security;
alter table public.delivery_orders enable row level security;
alter table public.audit_logs enable row level security;

create policy profiles_own on public.profiles for select using (id=auth.uid() or public.is_staff());
create policy customers_own on public.customers for select using (profile_id=auth.uid() or public.is_staff());
create policy customers_self_update on public.customers for update using (profile_id=auth.uid());
create policy rates_public on public.rates for select using (approved=true);
create policy rates_staff on public.rates for all using(public.is_staff()) with check(public.is_staff());
create policy bookings_own on public.bookings for select using (
  exists(select 1 from public.customers c where c.id=customer_id and c.profile_id=auth.uid()) or public.is_staff()
);
create policy payments_own on public.payments for select using (
  exists(select 1 from public.customers c where c.id=customer_id and c.profile_id=auth.uid()) or public.is_staff()
);
create policy dos_own on public.delivery_orders for select using (
  exists(select 1 from public.bookings b join public.customers c on c.id=b.customer_id
         where b.id=booking_id and c.profile_id=auth.uid()) or public.is_staff()
);
create policy audit_staff on public.audit_logs for select using(public.is_staff());
