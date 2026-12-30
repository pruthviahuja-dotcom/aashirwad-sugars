import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { demoMode } from "@/lib/demo";

export async function POST(request:NextRequest) {
  if(demoMode) return Response.json({answer:"Demonstration mode: AI is disabled to prevent suggesting or modifying real business data."});
  const supabase=await createClient();
  if(!supabase) return Response.json({error:"Supabase is not configured"}, {status:503});
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) return Response.json({error:"Authentication required"},{status:401});
  const {question}=await request.json();
  const text=String(question??"").toLowerCase();
  if(text.includes("stock")||text.includes("available")) {
    const {data:staff}=await supabase.rpc("is_staff");
    if(staff!==true) return Response.json({error:"Authorized staff access required"},{status:403});
    const {data}=await supabase.from("stock").select("physical_qty,reserved_qty,allocated_qty,do_qty,dispatched_qty");
    return Response.json({answer:"Current stock summary",data:data??[]});
  }
  if(text.includes("pending payment")||text.includes("outstanding")) {
    const {data:staff}=await supabase.rpc("is_staff");
    if(staff!==true) return Response.json({error:"Authorized staff access required"},{status:403});
    const {data}=await supabase.from("customer_outstanding").select("*").gt("outstanding",0);
    return Response.json({answer:"Customers with outstanding balances",data:data??[]});
  }
  if(text.includes("pending")&&(text.includes("dispatch")||text.includes("booking"))) {
    const {data:staff}=await supabase.rpc("is_staff");
    if(staff!==true) return Response.json({error:"Authorized staff access required"},{status:403});
    const {data}=await supabase.from("bookings").select("booking_no,status,payment_status,quantity,created_at").eq("status","approved");
    return Response.json({answer:"Approved bookings pending operational action",data:data??[]});
  }
  if(text.includes("purchase rate")||text.includes("best rate")) {
    const {data}=await supabase.from("rates").select("*,mills(name),grades(code)").eq("approved",true).order("price_per_quintal",{ascending:true}).limit(10);
    return Response.json({answer:"Approved purchase rates ordered from lowest",data:data??[]});
  }
  if(text.includes("sale")||text.includes("sales")) {
    const {data:staff}=await supabase.rpc("is_staff");
    if(staff!==true) return Response.json({error:"Authorized staff access required"},{status:403});
    const today=new Date().toISOString().slice(0,10);
    const {data}=await supabase.from("bookings").select("amount,gst_amount,status").gte("created_at",today).neq("status","cancelled");
    return Response.json({answer:"Today's sales summary",data:data??[]});
  }
  return Response.json({answer:"I can report stock, outstanding payments, pending dispatches, approved purchase rates and today's sales. I cannot modify financial or inventory records."});
}
