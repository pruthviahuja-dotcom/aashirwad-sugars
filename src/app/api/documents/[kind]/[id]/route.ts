import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { documentPdf } from "@/lib/pdf";
import { demoMode,demoRecordSets } from "@/lib/demo";
import fs from "node:fs";
import path from "node:path";
import { apiLocale } from "@/i18n/api";

const kinds=new Set(["booking","purchase_order","delivery_order","gst_invoice","payment_receipt","customer_statement","broker_statement","dispatch"]);

function addDevanagariFont(doc:ReturnType<typeof documentPdf>) {
  try{
    const regular=fs.readFileSync(path.join(process.cwd(),"public/fonts/NotoSansDevanagari-Regular.ttf")).toString("base64");
    const bold=fs.readFileSync(path.join(process.cwd(),"public/fonts/NotoSansDevanagari-Bold.ttf")).toString("base64");
    doc.addFileToVFS("NotoSansDevanagari-Regular.ttf",regular);
    doc.addFont("NotoSansDevanagari-Regular.ttf","NotoSansDevanagari","normal");
    doc.addFileToVFS("NotoSansDevanagari-Bold.ttf",bold);
    doc.addFont("NotoSansDevanagari-Bold.ttf","NotoSansDevanagari","bold");
    doc.setFont("NotoSansDevanagari");
  }catch{}
  return doc;
}

export async function GET(_request:NextRequest,{params}:{params:Promise<{kind:string;id:string}>}) {
  const {kind,id}=await params;
  if(!kinds.has(kind)) return Response.json({error:"Unknown document kind"},{status:404});
  if(demoMode){
    const locale=apiLocale(_request);
    const titles={
      en:`${kind.replaceAll("_"," ").replace(/\b\w/g,v=>v.toUpperCase())} — Fictional Demo`,
      hi:`${kind==="booking"?"बुकिंग पुष्टि":kind==="purchase_order"?"खरीद आदेश":kind==="delivery_order"?"डिलीवरी ऑर्डर":kind==="gst_invoice"?"जीएसटी चालान":kind==="payment_receipt"?"भुगतान रसीद":kind==="customer_statement"?"ग्राहक विवरण":kind==="broker_statement"?"दलाल विवरण":"डिस्पैच दस्तावेज़"} — डेमो`,
      mr:`${kind==="booking"?"बुकिंग पुष्टीकरण":kind==="purchase_order"?"खरेदी ऑर्डर":kind==="delivery_order"?"डिलिव्हरी ऑर्डर":kind==="gst_invoice"?"जीएसटी पावती":kind==="payment_receipt"?"पेमेंट पावती":kind==="customer_statement"?"ग्राहक विवरण":kind==="broker_statement"?"दलाल विवरण":"डिस्पॅच दस्तऐवज"} — डेमो`,
    }[locale];
    const source=
      kind==="booking"?"bookings":
      kind==="purchase_order"?"purchase_orders":
      kind==="delivery_order"?"delivery_orders":
      kind==="gst_invoice"?"gst_invoices":
      kind==="payment_receipt"?"payments":
      kind==="customer_statement"?"customer_outstanding":
      kind==="broker_statement"?"broker_commission_report":
      "dispatches";
    const data=(demoRecordSets[source]??[]).find(row=>(row as Record<string,unknown>).id===id)??(demoRecordSets[source]??[])[0];
    if(!data)return Response.json({error:"Demo document source not found"},{status:404});
    const reference=String((data as Record<string,unknown>).booking_no??(data as Record<string,unknown>).po_no??(data as Record<string,unknown>).do_no??(data as Record<string,unknown>).dispatch_no??id);
    const rows=Object.entries(data as Record<string,unknown>).filter(([key])=>key!=="id").slice(0,30).map(([key,value])=>[key.replaceAll("_"," "),String(value??"")] as [string,string]);
    const doc=documentPdf(titles,reference,rows,locale);
    addDevanagariFont(doc);
    return new Response(doc.output("arraybuffer"),{headers:{"Content-Type":"application/pdf","Content-Disposition":`attachment; filename="demo-${kind}-${reference}.pdf"`}});
  }
  const supabase=await createClient();
  if(!supabase)return Response.json({error:"Supabase is not configured"},{status:503});
  const {data:{user}}=await supabase.auth.getUser();
  if(!user)return Response.json({error:"Authentication required"},{status:401});
  const {data:staff}=await supabase.rpc("is_staff");
  if(staff!==true)return Response.json({error:"Staff authorization required"},{status:403});
  let table="";
  let referenceField="";
  let idField="id";
  if(kind==="booking"){table="bookings";referenceField="booking_no";}
  if(kind==="purchase_order"){table="purchase_orders";referenceField="po_no";}
  if(kind==="delivery_order"){table="delivery_orders";referenceField="do_no";}
  if(kind==="gst_invoice"){table="gst_invoices";referenceField="invoice_no";}
  if(kind==="payment_receipt"){table="payments";referenceField="receipt_no";}
  if(kind==="customer_statement"){table="customer_outstanding";referenceField="code";}
  if(kind==="broker_statement"){table="broker_commission_report";referenceField="broker_name";idField="broker_id";}
  if(kind==="dispatch"){table="dispatch_report";referenceField="dispatch_no";}
  const {data,error}=await supabase.from(table).select("*").eq(idField,id).maybeSingle();
  if(error)return Response.json({error:error.message},{status:400});
  if(!data)return Response.json({error:"Document source not found"},{status:404});
  const reference=String(data[referenceField]??id);
  const rows=Object.entries(data).filter(([key])=>!["id","created_at","updated_at"].includes(key)).slice(0,30).map(([key,value])=>[key.replaceAll("_"," "),String(value??"")] as [string,string]);
  const locale=apiLocale(_request);
  const doc=documentPdf(kind.replaceAll("_"," ").replace(/\b\w/g,value=>value.toUpperCase()),reference,rows,locale);
  addDevanagariFont(doc);
  return new Response(doc.output("arraybuffer"),{headers:{
    "Content-Type":"application/pdf",
    "Content-Disposition":`attachment; filename="${kind}-${reference}.pdf"`
  }});
}
