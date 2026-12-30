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
const serviceRole=process.env.SUPABASE_TEST_SERVICE_ROLE_KEY;
const testPassword=process.env.SUPABASE_TEST_PASSWORD;
if(!url||!serviceRole||!testPassword){
  console.log("TEST_USERS=blocked");
  console.log("Set SUPABASE_TEST_URL, SUPABASE_TEST_SERVICE_ROLE_KEY and SUPABASE_TEST_PASSWORD before provisioning.");
  process.exit(0);
}
const supabase=createClient(url,serviceRole,{auth:{persistSession:false,autoRefreshToken:false}});
const users=[
 ["super_admin","super.admin@test.aashirwad.local","super_admin"],
 ["accounts","accounts@test.aashirwad.local","accounts"],
 ["sales","sales@test.aashirwad.local","sales"],
 ["inventory","inventory@test.aashirwad.local","warehouse"],
 ["dispatch","dispatch@test.aashirwad.local","transport"],
 ["broker","broker@test.aashirwad.local","broker"],
 ["customer","customer@test.aashirwad.local","customer"],
];
for(const [name,email,role] of users){
  const {data,error}=await supabase.auth.admin.createUser({
    email,password:testPassword,
    email_confirm:true,
    user_metadata:{full_name:`Test ${name}`,language:"en"},
  });
  if(error){
    if(error.message.toLowerCase().includes("already been registered")){
      const {data:list}=await supabase.auth.admin.listUsers();
      const existing=list?.users.find(user=>user.email===email);
      if(existing){
        await supabase.from("profiles").update({role,full_name:`Test ${name}`,active:true}).eq("id",existing.id);
        console.log(`${role}=existing`);
      } else console.log(`${role}=lookup_failed`);
    } else {
      console.log(`${role}=failed:${error.message}`);
    }
  } else {
    await supabase.from("profiles").update({role,full_name:`Test ${name}`,active:true}).eq("id",data.user.id);
    console.log(`${role}=created`);
  }
}
