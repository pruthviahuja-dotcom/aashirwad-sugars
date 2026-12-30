# Production Readiness

## Supabase test environment
- Use [SUPABASE_SETUP.md](SUPABASE_SETUP.md) for project creation, migration order and test identities.
- The environment is verified locally only by `npm run migrations:validate` and `npm run env:validate`.
- Live Supabase verification is blocked until `SUPABASE_TEST_URL`, `SUPABASE_TEST_ANON_KEY`, `SUPABASE_TEST_SERVICE_ROLE_KEY` and `SUPABASE_TEST_PASSWORD` are supplied in a test-only environment.

## Public demonstration
- Use [DEMO_DEPLOYMENT.md](DEMO_DEPLOYMENT.md).
- Set only `NEXT_PUBLIC_DEMO_MODE=true`.
- Do not set production or test Supabase service-role variables on the public demo deployment.
- Fictional sample data is supplied in [src/lib/demo.ts](src/lib/demo.ts).
- Mutating API routes reject demo requests.

## Authorized deployment steps
1. Create the Supabase project.
2. Store all secrets only in Vercel/Supabase server environment configuration.
3. Apply migrations in filename order through the Supabase migration runner.
4. Verify RLS policies using test identities for every role.
5. Configure company GST, financial year and document numbering.
6. Configure approved WhatsApp and SMTP providers.
7. Run migrations, tests and production build.
8. Obtain explicit authorization before production deployment or real transactions.

## Backup and recovery
- Enable Supabase point-in-time recovery in the hosted project.
- Schedule logical backups outside the application runtime.
- Restore to a temporary project and validate row counts, balances and journal sums.
- Test least one booking reservation and reversal after restoration.

## Monitoring
- Deploy health endpoint monitoring.
- Capture Next.js/Vercel error logs.
- Capture Supabase database and auth logs.
- Alert on HTTP 5xx, database errors, negative stock and unbalanced journals.
- Never log secrets or complete customer documents.
