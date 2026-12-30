create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  account_type text not null check (account_type in ('asset','liability','equity','income','expense')),
  parent_id uuid references public.accounts(id),
  active boolean not null default true
);

create table public.accounting_periods (
  id uuid primary key default gen_random_uuid(),
  start_date date not null,
  end_date date not null,
  closed boolean not null default false,
  unique(start_date, end_date)
);

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  entry_no text unique not null,
  entry_date date not null default current_date,
  description text,
  reference_type text,
  reference_id uuid,
  reversed_entry_id uuid references public.journal_entries(id),
  status document_status not null default 'issued',
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.journal_lines (
  id uuid primary key default gen_random_uuid(),
  journal_entry_id uuid not null references public.journal_entries(id) on delete cascade,
  account_id uuid not null references public.accounts(id),
  debit numeric(14,2) not null default 0 check (debit >= 0),
  credit numeric(14,2) not null default 0 check (credit >= 0),
  check ((debit > 0 and credit = 0) or (credit > 0 and debit = 0))
);

create or replace view public.customer_outstanding as
  select c.id, c.code, c.name, c.credit_limit,
         coalesce(sum(case when b.payment_status <> 'paid' then b.amount + b.gst_amount else 0 end), 0) as outstanding
  from public.customers c
  left join public.bookings b on b.customer_id = c.id and b.status <> 'cancelled'
  group by c.id, c.code, c.name, c.credit_limit;

create table public.bank_accounts (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id),
  name text not null,
  account_number text,
  ifsc text,
  active boolean not null default true
);

create table public.bank_reconciliation (
  id uuid primary key default gen_random_uuid(),
  bank_account_id uuid not null references public.bank_accounts(id),
  statement_date date not null,
  opening_balance numeric(14,2) not null,
  closing_balance numeric(14,2) not null,
  reconciled boolean not null default false,
  reconciled_at timestamptz
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action text not null,
  entity text not null,
  entity_id uuid,
  old_value jsonb,
  new_value jsonb,
  ip_address inet,
  created_at timestamptz not null default now()
);
