# Supabase Development/Test Setup

Use only a dedicated development or test Supabase project. Never apply test migrations or test credentials to production.

## 1. Create the project
1. Create a Supabase project clearly named `aashirwad-sugars-dev`.
2. Disable public signups if not required by the test configuration.
3. Configure password minimum length and email provider.
4. Create a server environment variable set outside source control.

## 2. Environment variables
Copy `.env.example` to `.env.local` for local development:

```text
NEXT_PUBLIC_SUPABASE_URL=https://<dev-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<development-anon-key>
SUPABASE_TEST_URL=https://<dev-project-ref>.supabase.co
SUPABASE_TEST_ANON_KEY=<development-anon-key>
SUPABASE_TEST_SERVICE_ROLE_KEY=<development-service-role-key>
SUPABASE_TEST_PASSWORD=<strong-test-only-password>
```

Do not add `SUPABASE_TEST_SERVICE_ROLE_KEY` or `SUPABASE_SERVICE_ROLE_KEY` to `NEXT_PUBLIC_*`. The service role must remain server-only. No real credentials are included in this repository.

Validate local configuration:

```bash
npm run env:validate
npm run migrations:validate
npm run supabase:test:verify
```

## 3. Migration order
Migrations are lexically ordered and must be applied once through Supabase CLI migration history:

1. `202612300001_core.sql` - extensions, core tables and enums
2. `202612300002_business.sql` - procurement, booking, payment, DO and logistics tables
3. `202612300003_accounting.sql` - accounting, bank and audit tables
4. `202612300004_security_and_functions.sql` - seed values, booking functions and RLS
5. `202612300005_workflows_and_audit.sql` - inventory movement and workflow tables
6. `202612300006_hardening.sql` - inventory function and role trigger hardening
7. `202612300007_operational_crud.sql` - operational master and document tables
8. `202612300008_workflow_services.sql` - journal and logistics workflow functions
9. `202612300009_crud_rls_and_credit.sql` - credit checking and CRUD RLS
10. `202612300010_procurement_and_reports.sql` - procurement workflow and report views
11. `202612300011_workflow_integrity.sql` - duplicate DO and dispatch integrity
12. `202612300012_one_time_workflows.sql` - idempotent accounting hooks
13. `202612300013_financial_workflows.sql` - supplier/customer/freight/broker postings
14. `202612300014_financial_and_stock_reports.sql` - ledgers and financial/stock reports
15. `202612300015_view_security.sql` - security-invoker report views and anon revocation

Do not run an old migration a second time outside migration history. Existing migrations use `CREATE`, so rerun SQL manually only if the database has no migration history and a fresh database is authorized.

## 4. Apply migrations
Install the Supabase CLI, authenticate and link a development project:

```bash
npx supabase login
npx supabase link --project-ref <development-ref>
npx supabase db push
```

This application uses migration files from `supabase/migrations`. Confirm the target project in the Supabase dashboard before any push.

## 5. Initial Super Admin
Create an authorized user in Supabase Auth, then update their profile role in SQL editor:

```sql
update public.profiles
set role = 'super_admin',
    full_name = 'Development Super Admin',
    active = true
where id = '<authorized-auth-user-uuid>';
```

The auth trigger creates the profile and a customer record. The service-role provisioning script updates all test role profiles and must only be used against a test project.

## 6. Test identities
Provision isolated test identities:

```bash
npm run supabase:test:provision
npm run supabase:test:verify
```

The script creates or updates test identities for:

- Super Admin
- Accounts Manager
- Sales Manager
- Inventory Manager
- Dispatch Manager
- Broker
- Customer

Use `SUPABASE_TEST_PASSWORD` only for test authentication. Never use this password in production.

## 7. Verification
Run:

```bash
npm run migrations:validate
npm run env:validate
npm run lint
npm run test
npm run build
npm run test:e2e
npm run supabase:test:verify
```

Live RLS/concurrency testing is blocked until authorized test credentials are supplied.
