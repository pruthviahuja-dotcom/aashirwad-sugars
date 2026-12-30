import { NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { demoMode } from "@/lib/demo";
import { apiLocale,apiMessage } from "@/i18n/api";

async function staffClient() {
  const supabase=await createClient();
  if(!supabase) return null;
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) return null;
  const {data:staff}=await supabase.rpc("is_staff");
  if(staff!==true) return null;
  return supabase;
}

const ids=z.object({id:z.string().uuid()});

export async function POST(request:NextRequest,{params}:{params:Promise<{action:string}>}) {
  const {action}=await params;
  if(demoMode){const locale=apiLocale(request);return Response.json({error:apiMessage(locale,"demoReadOnly")},{status:403});}
  const supabase=await staffClient();
  if(!supabase) return Response.json({error:"Staff authentication required"},{status:403});
  const body=await request.json();
  let rpc:string;
  let args:Record<string,unknown>;
  switch(action) {
    case "approve_purchase_order":
    case "approve_booking":
    case "withdraw_rate":
    case "cancel_booking":
    case "issue_delivery_order": {
      const parsed=ids.safeParse(body);
      if(!parsed.success) return Response.json({error:"A valid id is required"},{status:400});
      rpc=action==="approve_purchase_order"?"approve_purchase_order":action==="approve_booking"?"approve_booking":action==="withdraw_rate"?"withdraw_rate":action==="cancel_booking"?"cancel_booking":"issue_delivery_order";
      args=Object.fromEntries([[action==="approve_purchase_order"?"p_purchase_order_id":action==="approve_booking"?"p_booking_id":action==="withdraw_rate"?"p_rate_id":"p_booking_id",parsed.data.id]]);
      break;
    }
    case "receive_purchase": {
      const parsed=z.object({purchaseOrderId:z.string().uuid(),locationId:z.string().uuid(),gradeId:z.string().uuid(),quantity:z.number().positive()}).safeParse(body);
      if(!parsed.success) return Response.json({error:"Invalid purchase receipt",details:parsed.error.flatten()}, {status:400});
      rpc="receive_purchase";
      args={p_purchase_order_id:parsed.data.purchaseOrderId,p_location_id:parsed.data.locationId,p_grade_id:parsed.data.gradeId,p_quantity:parsed.data.quantity};
      break;
    }
    case "complete_stock_transfer": {
      const parsed=ids.safeParse(body);if(!parsed.success)return Response.json({error:"A valid id is required"},{status:400});
      rpc="complete_stock_transfer";args={p_transfer_id:parsed.data.id};break;
    }
    case "allocate_payment": {
      const parsed=z.object({paymentId:z.string().uuid(),bookingId:z.string().uuid().optional(),purchaseInvoiceId:z.string().uuid().optional(),amount:z.number().positive().optional()}).safeParse(body);
      if(!parsed.success||(!parsed.data.bookingId&&!parsed.data.purchaseInvoiceId)) return Response.json({error:"A valid payment allocation is required"},{status:400});
      rpc="allocate_payment";args={p_payment_id:parsed.data.paymentId,p_booking_id:parsed.data.bookingId??null,p_purchase_invoice_id:parsed.data.purchaseInvoiceId??null,p_amount:parsed.data.amount??null};break;
    }
    case "process_broker_commission": {
      const parsed=z.object({bookingId:z.string().uuid()}).safeParse(body);if(!parsed.success)return Response.json({error:"A valid booking id is required"},{status:400});
      rpc="process_broker_commission";args={p_booking_id:parsed.data.bookingId};break;
    }
    case "record_dispatch_lifting": {
      const parsed=z.object({dispatchId:z.string().uuid(),grossWeight:z.number().nonnegative(),tareWeight:z.number().nonnegative(),actualQuantity:z.number().nonnegative()}).safeParse(body);
      if(!parsed.success)return Response.json({error:"Invalid weighbridge data",details:parsed.error.flatten()},{status:400});
      rpc="record_dispatch_lifting";args={p_dispatch_id:parsed.data.dispatchId,p_gross_weight:parsed.data.grossWeight,p_tare_weight:parsed.data.tareWeight,p_actual_quantity:parsed.data.actualQuantity};break;
    }
    case "reverse_journal_entry": {
      const parsed=ids.safeParse(body);if(!parsed.success)return Response.json({error:"A valid journal entry id is required"},{status:400});
      rpc="reverse_journal_entry";args={p_entry_id:parsed.data.id};break;
    }
    case "post_purchase_invoice_accounting":
    case "post_sales_invoice_accounting":
    case "post_supplier_payment":
    case "post_customer_receipt":
    case "post_freight_expense":
    case "post_broker_commission": {
      const parsed=ids.safeParse(body);if(!parsed.success)return Response.json({error:"A valid record id is required"},{status:400});
      rpc=action==="post_purchase_invoice_accounting"?"post_purchase_invoice_accounting":
        action==="post_sales_invoice_accounting"?"post_sales_invoice_accounting":
        action==="post_supplier_payment"?"post_supplier_payment":
        action==="post_customer_receipt"?"post_customer_receipt":
        action==="post_freight_expense"?"post_freight_expense":"post_broker_commission";
      args=Object.fromEntries([[rpc.startsWith("post_purchase")?"p_invoice_id":rpc.startsWith("post_sales")?"p_invoice_id":rpc==="post_supplier_payment"||rpc==="post_customer_receipt"?"p_payment_id":rpc==="post_freight_expense"?"p_dispatch_id":"p_commission_id",parsed.data.id]]);
      break;
    }
    default:return Response.json({error:"Unknown workflow action"},{status:404});
  }
  const {data,error}=await supabase.rpc(rpc,args);
  if(error)return Response.json({error:error.message},{status:422});
  return Response.json({status:"completed",data});
}
