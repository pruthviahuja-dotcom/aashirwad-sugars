import fs from "node:fs";
import path from "node:path";

const dir="supabase/migrations";
if(!fs.existsSync(dir)){console.error("Missing migrations directory");process.exit(1);}
const files=fs.readdirSync(dir).filter(file=>file.endsWith(".sql")).sort();
const duplicateNames=new Map();
for(const file of files){
  const key=file.replace(/^\d+_/, "");
  duplicateNames.set(key,(duplicateNames.get(key)||0)+1);
}
const required=[
 "202612300001_core.sql",
 "202612300002_business.sql",
 "202612300003_accounting.sql",
 "202612300004_security_and_functions.sql",
];
for(const file of required){
  if(!files.includes(file)){console.error(`Missing required migration: ${file}`);process.exit(1);}
}
const content=files.map(file=>`${file}\n${fs.readFileSync(path.join(dir,file),"utf8")}`).join("\n");
if(/\bTRUNCATE\b|\bDROP\s+(DATABASE|SCHEMA)\b|DELETE\s+FROM\s+public\./i.test(content)){
  console.error("Destructive SQL detected");process.exit(1);
}
console.log(`MIGRATION_COUNT=${files.length}`);
console.log("MIGRATION_ORDER:");
for(const file of files) console.log(`  ${file}`);
console.log("DESTRUCTIVE_SQL=none_detected");
