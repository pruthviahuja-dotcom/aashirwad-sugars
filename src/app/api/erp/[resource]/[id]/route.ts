import { NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { demoMode } from "@/lib/demo";
import { apiLocale,apiMessage } from "@/i18n/api";

const allowed = new Set([
  "customers","mills","suppliers","grades","mill_products","locations","purchase_orders",
  "purchase_order_items","purchase_invoices","purchase_quotations","purchase_receipts",
  "stock","stock_transfers","inventory_movements","rates","quotations","customer_enquiries",
  "bookings","payments","payment_allocations","delivery_orders","dispatches","transporters",
  "vehicles","weighbridge_entries","loading_slips","brokers","broker_commissions",
  "broker_settlements","expenses","accounts","journal_entries","journal_lines","gst_invoices",
  "credit_notes","debit_notes","documents"
]);

async function staffClient() {
  const supabase=await createClient();
  if(!supabase) return null;
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) return null;
  const {data:staff}=await supabase.rpc("is_staff");
  if(staff!==true) return null;
  return supabase;
}

export async function PATCH(request:NextRequest,{params}:{params:Promise<{resource:string;id:string}>}) {
  const {resource,id}=await params;
  if(!allowed.has(resource)) return Response.json({error:"Unknown ERP resource"},{status:404});
  if(demoMode){const locale=apiLocale(request);return Response.json({error:apiMessage(locale,"demoReadOnly")},{status:403});}
  const supabase=await staffClient();
  if(!supabase) return Response.json({error:"Staff authentication required"},{status:403});
  const parsed=z.record(z.string(),z.unknown()).safeParse(await request.json());
  if(!parsed.success) return Response.json({error:"Invalid payload"},{status:400});
  const immutable=new Set(["inventory_movements","journal_entries","journal_lines"]);
  if(immutable.has(resource)) return Response.json({error:"This financial or inventory record cannot be edited; use an approved reversal or correcting transaction"},{status:409});
  const {data,error}=await supabase.from(resource).update(parsed.data).eq("id",id).select().single();
  if(error) return Response.json({error:error.message},{status:422});
  return Response.json({data});
}

export async function DELETE(_request:NextRequest,{params}:{params:Promise<{resource:string;id:string}>}) {
  const {resource,id}=await params;
  if(!allowed.has(resource)) return Response.json({error:"Unknown ERP resource"},{status:404});
  if(demoMode){const locale=apiLocale(_request);return Response.json({error:apiMessage(locale,"demoReadOnly")},{status:403});}
  const supabase=await staffClient();
  if(!supabase) return Response.json({error:"Staff authentication required"},{status:403});
  const immutable=new Set(["inventory_movements","journal_entries","journal_lines","payments","payment_allocations"]);
  if(immutable.has(resource)) return Response.json({error:"This record cannot be deleted"},{status:409});
  const result=await supabase.from(resource).select("*").eq("id",id).single();
  if(result.error) return Response.json({error:result.error.message},{status:404});
  if(Object.prototype.hasOwnProperty.call(result.data,"active")) {
    const {data,error}=await supabase.from(resource).update({active:false}).eq("id",id).select().single();
    if(error) return Response.json({error:error.message},{status:422});
    return Response.json({data,status:"archived"});
  }
  const {error}=await supabase.from(resource).delete().eq("id",id);
  if(error) return Response.json({error:error.message},{status:422});
  return Response.json({status:"deleted"});
}
