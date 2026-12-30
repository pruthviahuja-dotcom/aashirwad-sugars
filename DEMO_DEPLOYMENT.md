# Safe Public Demonstration Deployment

## Purpose
This deployment is read-only, uses fictional records and must not connect to a production Supabase project.

## Recommended setup
1. Push the repository to a private or public GitHub repository with your approval.
2. In Vercel, create a **Preview** project or dedicated **Demo** project.
3. Set `NEXT_PUBLIC_DEMO_MODE=true`.
4. Do not set `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_TEST_SERVICE_ROLE_KEY`, or any production Supabase variables.
5. Leave Supabase URL and anon-key variables unset for the demo. The application then automatically uses demo fallback data.
6. Deploy only after GitHub and Vercel review.

Demo mode:
- Displays a persistent “Demonstration Environment” banner.
- Uses clearly fictional customer, mill, supplier, stock, rate and transaction records.
- Blocks account creation, login, CRUD writes, workflow actions, booking creation, document mutation and AI modifications.
- Does not send WhatsApp or email messages.
- Does not execute financial transactions.

## GitHub
```bash
git init
git add .
git commit -m "Prepare Aashirwad Sugars demonstration"
git branch -M main
git remote add origin <your-approved-github-repository-url>
git push -u origin main
```

Do not run these commands until you authorize GitHub publication.

## Vercel
1. Import the authorized GitHub repository.
2. Framework: Next.js.
3. Build command: `npm run build`.
4. Install command: `npm install`.
5. Environment variable: `NEXT_PUBLIC_DEMO_MODE=true`.
6. Deploy to Preview or a dedicated Demo domain.

The application should not claim live Supabase or provider integration unless its test environment has been configured and successfully exercised.

## Verified demonstration checks
- Production build, ESLint, TypeScript and unit tests pass.
- Desktop, tablet and mobile viewport smoke tests pass.
- Public, authentication, dashboard and ERP workspace routes load.
- English, Hindi and Marathi language switching is hydration-safe.
- Demo workspaces display fictional records and reject mutations.
- Demo PDF endpoints return PDF documents for booking, purchase, DO, GST, receipt, customer, broker and dispatch documents.
- Secret audit reports zero findings.
- No production database or service-role key is required or contacted by demo mode.
