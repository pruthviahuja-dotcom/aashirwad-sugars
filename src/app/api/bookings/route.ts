import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { demoMode } from "@/lib/demo";

const schema=z.object({
  customerId:z.string().uuid(),
  millId:z.string().uuid(),
  gradeId:z.string().uuid(),
  locationId:z.string().uuid(),
  rateId:z.string().uuid(),
  quantity:z.number().positive()
});

export async function POST(request:NextRequest) {
  if(demoMode) return Response.json({error:"Demonstration mode is read-only. No real bookings can be created."},{status:403});
  const parsed=schema.safeParse(await request.json());
  if(!parsed.success) return Response.json({error:"Invalid booking payload",details:parsed.error.flatten()}, {status:400});
  const supabase=await createClient();
  if(!supabase) return Response.json({error:"Supabase is not configured"}, {status:503});
  const {data,error}=await supabase.rpc("create_booking",{
    p_customer_id:parsed.data.customerId,p_mill_id:parsed.data.millId,p_grade_id:parsed.data.gradeId,
    p_location_id:parsed.data.locationId,p_rate_id:parsed.data.rateId,p_quantity:parsed.data.quantity
  });
  if(error) return Response.json({error:error.message},{status:422});
  return Response.json({bookingId:data,status:"submitted"},{status:201});
}
