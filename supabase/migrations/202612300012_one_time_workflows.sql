create table public.workflow_events (
  id uuid primary key default gen_random_uuid(),
  event_key text not null unique,
  event_type text not null,
  reference_type text,
  reference_id uuid,
  payload jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create or replace function public.post_workflow_journal(
  p_event_key text,
  p_entry_no text,
  p_entry_date date,
  p_description text,
  p_reference_type text,
  p_reference_id uuid,
  p_lines jsonb
) returns uuid language plpgsql security definer set search_path=public as $$
declare
  v_existing public.journal_entries%rowtype;
  v_entry_id uuid;
  v_line jsonb;
  v_debit numeric:=0;
  v_credit numeric:=0;
begin
  select je.* into v_existing
  from public.workflow_events we
  join public.journal_entries je on je.id=(we.payload->>'journal_entry_id')::uuid
  where we.event_key=p_event_key;
  if found then return v_existing.id; end;
  if jsonb_array_length(p_lines)<2 then raise exception 'A journal entry requires at least two lines'; end;
  insert into public.journal_entries(entry_no,entry_date,description,reference_type,reference_id,status,created_by)
  values(p_entry_no,p_entry_date,p_description,p_reference_type,p_reference_id,'issued',auth.uid())
  returning id into v_entry_id;
  for v_line in select * from jsonb_array_elements(p_lines) loop
    if coalesce((v_line->>'debit')::numeric,0)>0 and coalesce((v_line->>'credit')::numeric,0)>0
      or coalesce((v_line->>'debit')::numeric,0)=0 and coalesce((v_line->>'credit')::numeric,0)=0
    then raise exception 'Journal line must contain either debit or credit'; end;
    insert into public.journal_lines(journal_entry_id,account_id,debit,credit)
    values(v_entry_id,(v_line->>'account_id')::uuid,
      coalesce((v_line->>'debit')::numeric,0),
      coalesce((v_line->>'credit')::numeric,0));
    v_debit:=v_debit+coalesce((v_line->>'debit')::numeric,0);
    v_credit:=v_credit+coalesce((v_line->>'credit')::numeric,0);
  end loop;
  if v_debit<>v_credit then raise exception 'Journal entry does not balance'; end;
  insert into public.workflow_events(event_key,event_type,reference_type,reference_id,payload,created_by)
  values(p_event_key,'journal_posted',p_reference_type,p_reference_id,jsonb_build_object('journal_entry_id',v_entry_id),auth.uid());
  return v_entry_id;
end;
$$;

create or replace function public.post_purchase_invoice_accounting(p_invoice_id uuid)
returns uuid language plpgsql security definer set search_path=public as $$
declare
  v_invoice public.purchase_invoices%rowtype;
  v_inventory uuid;
  v_payable uuid;
  v_gst uuid;
  v_result uuid;
begin
  select * into v_invoice from public.purchase_invoices where id=p_invoice_id and status='issued';
  if not found then raise exception 'Purchase invoice not found or not issued'; end;
  select id into v_inventory from public.accounts where code='1400';
  select id into v_payable from public.accounts where code='2100';
  select id into v_gst from public.accounts where code='2300';
  if v_invoice.gst_amount>0 then
    v_result:=public.post_workflow_journal(
    'purchase_invoice:'||p_invoice_id::text,
    'JE-P-'||upper(substr(p_invoice_id::text,1,8)),
    v_invoice.invoice_date,
    'Purchase invoice posted',
    'purchase_invoice',p_invoice_id,
    jsonb_build_array(
      jsonb_build_object('account_id',v_inventory,'debit',v_invoice.amount),
      jsonb_build_object('account_id',v_gst,'debit',v_invoice.gst_amount),
      jsonb_build_object('account_id',v_payable,'credit',v_invoice.amount+v_invoice.gst_amount)
    ));
  else
    v_result:=public.post_workflow_journal(
    'purchase_invoice:'||p_invoice_id::text,
    'JE-P-'||upper(substr(p_invoice_id::text,1,8)),
    v_invoice.invoice_date,'Purchase invoice posted','purchase_invoice',p_invoice_id,
    jsonb_build_array(
      jsonb_build_object('account_id',v_inventory,'debit',v_invoice.amount),
      jsonb_build_object('account_id',v_payable,'credit',v_invoice.amount)
    ));
  end if;
  return v_result;
end;
$$;

create or replace function public.post_sales_invoice_accounting(p_invoice_id uuid)
returns uuid language plpgsql security definer set search_path=public as $$
declare
  v_invoice public.gst_invoices%rowtype;
  v_receivable uuid;
  v_sales uuid;
  v_cgst uuid;
  v_sgst uuid;
  v_igst uuid;
  v_result uuid;
begin
  select * into v_invoice from public.gst_invoices where id=p_invoice_id and status='issued';
  if not found then raise exception 'GST invoice not found or not issued'; end;
  select id into v_receivable from public.accounts where code='1300';
  select id into v_sales from public.accounts where code='4000';
  select id into v_cgst from public.accounts where code='2200';
  v_sgst:=v_cgst;
  v_igst:=v_cgst;
  v_result:=public.post_workflow_journal(
    'gst_invoice:'||p_invoice_id::text,
    'JE-S-'||upper(substr(p_invoice_id::text,1,8)),
    v_invoice.invoice_date,
    'GST sales invoice posted',
    'gst_invoice',p_invoice_id,
    jsonb_build_array(
      jsonb_build_object('account_id',v_receivable,'debit',v_invoice.total_amount),
      jsonb_build_object('account_id',v_sales,'credit',v_invoice.taxable_amount)
    )
    || case when v_invoice.cgst_amount>0 then jsonb_build_array(jsonb_build_object('account_id',v_cgst,'credit',v_invoice.cgst_amount)) else '[]'::jsonb end
    || case when v_invoice.sgst_amount>0 then jsonb_build_array(jsonb_build_object('account_id',v_sgst,'credit',v_invoice.sgst_amount)) else '[]'::jsonb end
    || case when v_invoice.igst_amount>0 then jsonb_build_array(jsonb_build_object('account_id',v_igst,'credit',v_invoice.igst_amount)) else '[]'::jsonb end
  );
  return v_result;
end;
$$;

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
  if p_quantity<=0 then raise exception 'Receipt quantity must be positive'; end;
  select * into v_po from public.purchase_orders where id=p_purchase_order_id for update;
  if not found then raise exception 'Purchase order not found'; end;
  if v_po.approval_status<> 'approved' then raise exception 'Purchase order is not approved'; end;
  v_receipt_no := 'GRN-'||upper(substr(p_purchase_order_id::text,1,8))||'-'||upper(substr(gen_random_uuid()::text,1,6));
  insert into public.purchase_receipts(receipt_no,purchase_order_id,location_id,grade_id,quantity,created_by)
  values(v_receipt_no,p_purchase_order_id,p_location_id,p_grade_id,p_quantity,auth.uid())
  returning id into v_receipt_id;
  perform public.apply_inventory_movement(p_location_id,p_grade_id,'purchase_inward',p_quantity,'in','purchase_receipt',v_receipt_id,'Purchase receipt');
  return v_receipt_id;
end;
$$;
