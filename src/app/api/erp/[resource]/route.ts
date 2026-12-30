import { NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { demoMode,demoRecordSets } from "@/lib/demo";
import { apiLocale,apiMessage } from "@/i18n/api";

const allowed = new Set([
  "customers","mills","suppliers","grades","mill_products","locations","purchase_orders",
  "purchase_order_items","purchase_invoices","purchase_quotations","purchase_receipts",
  "stock","stock_transfers","inventory_movements","rates","quotations","customer_enquiries",
  "bookings","payments","payment_allocations","delivery_orders","dispatches","transporters",
  "vehicles","weighbridge_entries","loading_slips","brokers","broker_commissions",
  "broker_settlements","expenses","accounts","journal_entries","journal_lines","gst_invoices",
  "credit_notes","debit_notes","documents","daily_sales_report","purchase_report","dispatch_report","gst_report","broker_commission_report","customer_outstanding","available_stock","trial_balance","profit_and_loss","balance_sheet","customer_ledger","supplier_ledger","mill_stock_report","godown_stock_report"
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

export async function GET(request:NextRequest,{params}:{params:Promise<{resource:string}>}) {
  const {resource}=await params;
  if(!allowed.has(resource)) return Response.json({error:"Unknown ERP resource"},{status:404});
  if(demoMode){
    const url=new URL(request.url);
    const page=Math.max(1,Number(url.searchParams.get("page")??1));
    const pageSize=Math.min(100,Math.max(1,Number(url.searchParams.get("pageSize")??20)));
    const search=url.searchParams.get("search")?.trim().toLowerCase();
    let data=(demoRecordSets[resource]??[]).slice();
    if(search)data=data.filter(row=>Object.values(row as Record<string,unknown>).some(value=>String(value??"").toLowerCase().includes(search)));
    const total=data.length;
    return Response.json({data:data.slice((page-1)*pageSize,page*pageSize),page,pageSize,total});
  }
  const supabase=await createClient();
  if(!supabase) return Response.json({error:"Supabase is not configured"},{status:503});
  const reports=new Set(["daily_sales_report","purchase_report","dispatch_report","gst_report","broker_commission_report","customer_outstanding","available_stock","trial_balance","profit_and_loss","balance_sheet","customer_ledger","supplier_ledger","mill_stock_report","godown_stock_report"]);
  if(reports.has(resource)) {
    const {data:{user}}=await supabase.auth.getUser();
    if(!user) return Response.json({error:"Authentication required"},{status:401});
    const {data:staff}=await supabase.rpc("is_staff");
    if(staff!==true) return Response.json({error:"Staff authorization required"},{status:403});
  }
  const url=new URL(request.url);
  const page=Math.max(1,Number(url.searchParams.get("page")??1));
  const pageSize=Math.min(100,Math.max(1,Number(url.searchParams.get("pageSize")??20)));
  const search=url.searchParams.get("search")?.trim();
  let query=supabase.from(resource).select("*",{count:"exact"}).range((page-1)*pageSize,page*pageSize-1);
  if(resource==="rates") query=query.order("rate_date",{ascending:false});
  if(search) {
    const searchFields:Record<string,string[]>={
      customers:["name","code","gstin","phone"],
      mills:["name","code","location","gstin"],
      suppliers:["name","code","gstin","phone"],
      grades:["code","name"],
      mill_products:["product_code"],
      locations:["name","code","address"],
      purchase_orders:["po_no","status"],
      purchase_quotations:["quotation_no","status"],
      purchase_receipts:["receipt_no","status"],
      stock_transfers:["transfer_no","status"],
      rates:["created_at"],
      bookings:["booking_no","status","payment_status"],
      customer_enquiries:["enquiry_no","contact_name","contact_phone","status"],
      dispatches:["dispatch_no","status"],
      transporters:["name","phone","gstin"],
      vehicles:["vehicle_no","driver_name","driver_phone"],
      brokers:["name","code","phone"],
      expenses:["expense_no","category","description"],
      gst_invoices:["invoice_no","status"],
    };
    const fields=searchFields[resource];
    if(fields?.length) query=query.or(fields.map(field=>`${field}.ilike.%${search}%`).join(","));
  }
  const {data,count,error}=await query;
  if(error) return Response.json({error:error.message},{status:400});
  return Response.json({data:data??[],page,pageSize,total:count??0});
}

export async function POST(request:NextRequest,{params}:{params:Promise<{resource:string}>}) {
  const {resource}=await params;
  if(!allowed.has(resource)) return Response.json({error:"Unknown ERP resource"},{status:404});
  if(demoMode){const locale=apiLocale(request);return Response.json({error:apiMessage(locale,"demoReadOnly")},{status:403});}
  const supabase=await staffClient();
  if(!supabase) return Response.json({error:"Staff authentication required"},{status:403});
  const body=await request.json();
  const parsed=z.record(z.string(),z.unknown()).safeParse(body);
  if(!parsed.success) return Response.json({error:"Invalid payload"},{status:400});
  const {data,error}=await supabase.from(resource).insert(parsed.data).select().single();
  if(error) return Response.json({error:error.message},{status:422});
  return Response.json({data,status:"created"},{status:201});
}
