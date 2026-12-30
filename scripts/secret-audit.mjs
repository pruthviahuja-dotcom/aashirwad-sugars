import fs from "node:fs";
import path from "node:path";

const ignoredDirs=new Set(["node_modules",".next",".git","coverage","out","build"]);
const highRisk=[
  [/eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/,"JWT-like credential"],
  [/sb_secret_[A-Za-z0-9_-]+/,"Supabase secret"],
  [/whatsapp[_-]?token\s*[=:]\s*[^\s]+/i,"WhatsApp token"],
  [/smtp_(?:pass|password)\s*[=:]\s*[^\s]+/i,"SMTP password"],
  [/SUPABASE_SERVICE_ROLE_KEY\s*[=:]\s*[A-Za-z0-9_-]{20,}/i,"Supabase service role key"],
  [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,"Private key"],
];
const envFiles=[];
let findings=[];
function walk(dir){
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    if(entry.isDirectory()){
      if(!ignoredDirs.has(entry.name)) walk(path.join(dir,entry.name));
    } else {
      const file=path.join(dir,entry.name);
      if(/(^|\/)\.env($|\.)/.test(file)) envFiles.push(file);
      if(!/\.(?:png|jpg|jpeg|gif|ico|woff2?|pdf|lock|map)$/i.test(entry.name)){
        try{
          const text=fs.readFileSync(file,"utf8");
          for(const [pattern,label] of highRisk){
            if(pattern.test(text)) findings.push({file,label});
          }
        }catch{}
      }
    }
  }
}
walk(".");
if(envFiles.length) console.log(`Environment files present: ${envFiles.join(", ")}`);
console.log(`SECRET_FINDINGS=${findings.length}`);
for(const finding of findings) console.log(`${finding.file}: ${finding.label}`);
