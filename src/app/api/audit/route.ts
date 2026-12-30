import { createClient } from "@/lib/supabase/server";
import { demoMode } from "@/lib/demo";

export async function GET(request:Request) {
  if(demoMode) return Response.json({data:[
    {action:"demo-read",entity:"demo-data",entity_id:null,created_at:"2026-12-30T00:00:00Z",new_value:{message:"Fictional demonstration record"}},
  ]});
  const supabase=await createClient();
  if(!supabase)return Response.json({error:"Supabase is not configured"},{status:503});
  const {data:{user}}=await supabase.auth.getUser();
  if(!user)return Response.json({error:"Authentication required"},{status:401});
  const {data:staff}=await supabase.rpc("is_staff");
  if(staff!==true)return Response.json({error:"Staff authorization required"},{status:403});
  const url=new URL(request.url);
  const entity=url.searchParams.get("entity");
  let query=supabase.from("audit_logs").select("*").order("created_at",{ascending:false}).limit(100);
  if(entity)query=query.eq("entity",entity);
  const {data,error}=await query;
  if(error)return Response.json({error:error.message},{status:400});
  return Response.json({data:data??[]});
}
