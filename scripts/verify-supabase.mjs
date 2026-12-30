import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";

for(const file of [".env.test",".env.local"]){
  if(!fs.existsSync(file)) continue;
  for(const line of fs.readFileSync(file,"utf8").split(/\r?\n/)){
    if(!line||line.startsWith("#")) continue;
    const index=line.indexOf("="); if(index<0) continue;
    const key=line.slice(0,index).trim(); const value=line.slice(index+1).trim();
    if(process.env[key]===undefined) process.env[key]=value;
  }
  break;
}

const url=process.env.SUPABASE_TEST_URL;
const anon=process.env.SUPABASE_TEST_ANON_KEY;
const password=process.env.SUPABASE_TEST_PASSWORD;
if(!url||!anon){
  console.log("SUPABASE_VERIFY=blocked");
  console.log("Set SUPABASE_TEST_URL and SUPABASE_TEST_ANON_KEY.");
  process.exit(0);
}
const supabase=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
const checks=[
 ["rates","select"],
 ["grades","select"],
 ["mills","select"],
];
for(const [table] of checks){
  const {error}=await supabase.from(table).select("id").limit(1);
  console.log(`${table}=${error?"error:"+error.message:"reachable"}`);
}
const {data:{session}}=await supabase.auth.getSession();
console.log(`anonymous_session=${session?"unexpected":"expected"}`);
if(password){
  for(const [role,email] of [
    ["super_admin","super.admin@test.aashirwad.local"],
    ["accounts","accounts@test.aashirwad.local"],
    ["sales","sales@test.aashirwad.local"],
    ["inventory","inventory@test.aashirwad.local"],
    ["dispatch","dispatch@test.aashirwad.local"],
    ["broker","broker@test.aashirwad.local"],
    ["customer","customer@test.aashirwad.local"],
  ]){
    const identity=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data,error}=await identity.auth.signInWithPassword({email,password});
    if(error){console.log(`${role}_auth=failed:${error.message}`);continue;}
    const {data:profile}=await identity.from("profiles").select("role").eq("id",data.user.id).maybeSingle();
    const {data:staff}=await identity.rpc("is_staff");
    console.log(`${role}_auth=authenticated`);
    console.log(`${role}_profile=${profile?.role??"missing"}`);
    console.log(`${role}_staff=${staff===true?"yes":"no"}`);
  }
}
