import fs from "node:fs";

const file = fs.existsSync(".env.local") ? ".env.local" : fs.existsSync(".env.test") ? ".env.test" : null;
if (!file) {
  console.log("ENV_STATUS=missing");
  console.log("Create .env.local from .env.example. No credentials are required to build or run local smoke tests.");
  process.exit(0);
}

const text = fs.readFileSync(file, "utf8");
const values = Object.fromEntries(text.split(/\r?\n/).filter(Boolean).filter(line => !line.startsWith("#")).map(line => {
  const index = line.indexOf("=");
  return [line.slice(0, index), line.slice(index + 1)];
}));

for (const key of ["NEXT_PUBLIC_SUPABASE_URL","NEXT_PUBLIC_SUPABASE_ANON_KEY"]) {
  if (!values[key]) console.log(`${key}=missing`);
  else console.log(`${key}=configured`);
}
console.log(`SUPABASE_SERVICE_ROLE_KEY=${values.SUPABASE_SERVICE_ROLE_KEY ? "configured_server_only" : "missing_optional_for_browser_auth"}`);
console.log(`WHATSAPP=${values.WHATSAPP_API_URL && values.WHATSAPP_API_TOKEN ? "configured" : "not_configured"}`);
console.log(`SMTP=${values.SMTP_HOST && values.SMTP_USER && values.SMTP_PASS ? "configured" : "not_configured"}`);
