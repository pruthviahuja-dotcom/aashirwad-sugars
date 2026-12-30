create or replace view public.trial_balance as
select a.id,a.code,a.name,a.account_type,
       coalesce(sum(jl.debit),0) as debit,
       coalesce(sum(jl.credit),0) as credit,
       case
         when a.account_type in ('asset','expense') then coalesce(sum(jl.debit-jl.credit),0)
         else coalesce(sum(jl.credit-jl.debit),0)
       end as balance
from public.accounts a
left join public.journal_lines jl on jl.account_id=a.id
left join public.journal_entries je on je.id=jl.journal_entry_id
where je.status='issued' or je.id is null
group by a.id,a.code,a.name,a.account_type;

create or replace view public.profit_and_loss as
select
  coalesce(sum(case when a.account_type='income' then jl.credit-jl.debit else 0 end),0) as income,
  coalesce(sum(case when a.account_type='expense' then jl.debit-jl.credit else 0 end),0) as expense,
  coalesce(sum(case when a.account_type='income' then jl.credit-jl.debit else 0 end),0)
  -coalesce(sum(case when a.account_type='expense' then jl.debit-jl.credit else 0 end),0) as net_profit
from public.accounts a
left join public.journal_lines jl on jl.account_id=a.id
left join public.journal_entries je on je.id=jl.journal_entry_id
where je.status='issued' or je.id is null;

create or replace view public.balance_sheet as
select a.account_type,a.code,a.name,
       case
         when a.account_type='asset' then coalesce(sum(jl.debit-jl.credit),0)
         else coalesce(sum(jl.credit-jl.debit),0)
       end as balance
from public.accounts a
left join public.journal_lines jl on jl.account_id=a.id
left join public.journal_entries je on je.id=jl.journal_entry_id
where a.account_type in ('asset','liability','equity')
and (je.status='issued' or je.id is null)
group by a.account_type,a.code,a.name;

create or replace view public.customer_ledger as
select b.id as booking_id,c.id as customer_id,c.code,c.name,
       b.created_at::date as entry_date,'Booking' as entry_type,
       b.booking_no as reference,b.amount+b.gst_amount as debit,0::numeric(14,2) as credit
from public.bookings b join public.customers c on c.id=b.customer_id
where b.status<> 'cancelled'
union all
select p.id,p.customer_id,c.code,c.name,p.paid_at::date,'Payment',p.receipt_no,
       0::numeric(14,2),p.amount
from public.payments p join public.customers c on c.id=p.customer_id
where p.status<>'cancelled';

create or replace view public.supplier_ledger as
select pi.id,pi.supplier_id,s.code,s.name,pi.invoice_date as entry_date,'Purchase Invoice' as entry_type,
       pi.invoice_no as reference,0::numeric(14,2) as debit,pi.amount+pi.gst_amount as credit
from public.purchase_invoices pi join public.suppliers s on s.id=pi.supplier_id
where pi.status<>'cancelled'
union all
select p.id,p.supplier_id,s.code,s.name,p.paid_at::date,'Supplier Payment',p.receipt_no,
       p.amount,0::numeric(14,2)
from public.payments p join public.suppliers s on s.id=p.supplier_id
where p.status<>'cancelled';

create or replace view public.mill_stock_report as
select m.id as mill_id,m.name as mill_name,g.id as grade_id,g.code as grade_code,
       coalesce(sum(s.physical_qty),0) as physical_qty,
       coalesce(sum(s.reserved_qty),0) as reserved_qty,
       coalesce(sum(s.allocated_qty),0) as allocated_qty,
       coalesce(sum(s.do_qty),0) as do_qty,
       coalesce(sum(s.dispatched_qty),0) as dispatched_qty
from public.mills m
join public.locations l on l.mill_id=m.id
join public.stock s on s.location_id=l.id
join public.grades g on g.id=s.grade_id
group by m.id,m.name,g.id,g.code;

create or replace view public.godown_stock_report as
select l.id as location_id,l.name as godown_name,g.id as grade_id,g.code as grade_code,
       s.physical_qty,s.reserved_qty,s.allocated_qty,s.do_qty,s.dispatched_qty,
       greatest(s.physical_qty-s.reserved_qty-s.allocated_qty-s.do_qty-s.dispatched_qty,0) as available_qty
from public.locations l
join public.stock s on s.location_id=l.id
join public.grades g on g.id=s.grade_id
where l.location_type='godown';
