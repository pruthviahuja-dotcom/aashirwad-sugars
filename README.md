# Aashirwad Sugars

Professional sugar trading ERP and customer booking platform built with Next.js, TypeScript, Supabase and PostgreSQL.

## Setup
1. Copy `.env.example` to `.env.local`.
2. Create a Supabase project.
3. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and optionally `SUPABASE_SERVICE_ROLE_KEY`.
4. Apply `supabase/migrations` through Supabase CLI or SQL editor.
5. Run `npm install && npm run dev`.

## Quality
```bash
npm run lint
npm run test
npm run build
```

No production credentials or financial values are invented.
