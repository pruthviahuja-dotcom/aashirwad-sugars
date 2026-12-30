export function GET() {
  return Response.json({
    service:"Aashirwad Sugars ERP",
    status:"operational",
    databaseConfigured:Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    demoMode:process.env.NEXT_PUBLIC_DEMO_MODE==="true"||(!process.env.NEXT_PUBLIC_SUPABASE_URL&&!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    timestamp:new Date().toISOString()
  });
}
