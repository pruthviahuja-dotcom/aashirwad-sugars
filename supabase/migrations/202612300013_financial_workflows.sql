create or replace function public.post_supplier_payment(p_payment_id uuid)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_payment public.payments%rowtype; v_bank uuid; v_payable uuid; v_result uuid;
begin
  select * into v_payment from public.payments where id=p_payment_id and supplier_id is not null;
  if not found then raise exception 'Supplier payment not found'; end;
  select id into v_bank from public.accounts where code='1200';
  select id into v_payable from public.accounts where code='2100';
  v_result:=public.post_workflow_journal(
    'supplier_payment:'||p_payment_id::text,'JE-SP-'||upper(substr(p_payment_id::text,1,8)),
    v_payment.paid_at::date,'Supplier payment posted','payment',p_payment_id,
    jsonb_build_array(
      jsonb_build_object('account_id',v_payable,'debit',v_payment.amount),
      jsonb_build_object('account_id',v_bank,'credit',v_payment.amount)));
  return v_result;
end;
$$;

create or replace function public.post_customer_receipt(p_payment_id uuid)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_payment public.payments%rowtype; v_bank uuid; v_receivable uuid; v_result uuid;
begin
  select * into v_payment from public.payments where id=p_payment_id and customer_id is not null;
  if not found then raise exception 'Customer payment not found'; end;
  select id into v_bank from public.accounts where code='1200';
  select id into v_receivable from public.accounts where code='1300';
  v_result:=public.post_workflow_journal(
    'customer_receipt:'||p_payment_id::text,'JE-CR-'||upper(substr(p_payment_id::text,1,8)),
    v_payment.paid_at::date,'Customer receipt posted','payment',p_payment_id,
    jsonb_build_array(
      jsonb_build_object('account_id',v_bank,'debit',v_payment.amount),
      jsonb_build_object('account_id',v_receivable,'credit',v_payment.amount)));
  return v_result;
end;
$$;

create or replace function public.post_freight_expense(p_dispatch_id uuid)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_dispatch public.dispatches%rowtype; v_expense uuid; v_bank uuid; v_result uuid;
begin
  select * into v_dispatch from public.dispatches where id=p_dispatch_id;
  if not found then raise exception 'Dispatch not found'; end;
  if v_dispatch.freight_amount<=0 then raise exception 'Freight amount must be positive'; end;
  select id into v_expense from public.accounts where code='5100';
  select id into v_bank from public.accounts where code='1200';
  v_result:=public.post_workflow_journal(
    'freight_dispatch:'||p_dispatch_id::text,'JE-F-'||upper(substr(p_dispatch_id::text,1,8)),
    coalesce(v_dispatch.loading_date,current_date),'Freight expense posted','dispatch',p_dispatch_id,
    jsonb_build_array(
      jsonb_build_object('account_id',v_expense,'debit',v_dispatch.freight_amount),
      jsonb_build_object('account_id',v_bank,'credit',v_dispatch.freight_amount)));
  return v_result;
end;
$$;

create or replace function public.post_broker_commission(p_commission_id uuid)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_commission public.broker_commissions%rowtype; v_expense uuid; v_payable uuid; v_result uuid;
begin
  select * into v_commission from public.broker_commissions where id=p_commission_id;
  if not found then raise exception 'Broker commission not found'; end;
  select id into v_expense from public.accounts where code='5200';
  select id into v_payable from public.accounts where code='2100';
  v_result:=public.post_workflow_journal(
    'broker_commission:'||p_commission_id::text,'JE-B-'||upper(substr(p_commission_id::text,1,8)),
    current_date,'Broker commission payable','broker_commission',p_commission_id,
    jsonb_build_array(
      jsonb_build_object('account_id',v_expense,'debit',v_commission.commission_amount),
      jsonb_build_object('account_id',v_payable,'credit',v_commission.commission_amount)));
  return v_result;
end;
$$;
