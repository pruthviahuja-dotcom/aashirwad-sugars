import { NextRequest, NextResponse } from "next/server";

const windows=new Map<string,{count:number;reset:number}>();

export function proxy(request:NextRequest) {
  if(!request.nextUrl.pathname.startsWith("/api/")) return NextResponse.next();
  const demoMode =
    process.env.NEXT_PUBLIC_DEMO_MODE==="true" ||
    (!process.env.NEXT_PUBLIC_SUPABASE_URL && !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if(demoMode) return NextResponse.next();
  const key=request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()??"anonymous";
  const now=Date.now();
  const current=windows.get(key);
  if(!current||current.reset<=now) {
    windows.set(key,{count:1,reset:now+60_000});
  } else {
    current.count++;
    if(current.count>120) return NextResponse.json({error:"Too many requests"},{status:429});
  }
  return NextResponse.next();
}

export const config={matcher:["/api/:path*"]};
