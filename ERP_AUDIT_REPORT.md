# ERP Audit Report

## 2026-12-30

### Implemented and audited
- Public website, authentication, rates and ERP dashboards
- Core customer, mill, supplier, stock, rate and booking tables
- Atomic approved-rate booking with minimum quantity, stock locking and unique reservation
- Cancellation reservation release
- Double-entry journal schema and deferred balance checking
- Reversal-entry database function
- Immutable inventory movement ledger
- Stock inward, outward, transfer and category movement function
- Payment allocation function
- GST invoice, credit note and debit note tables
- Document metadata storage
- Customer, staff and role-oriented RLS foundations
- Read-only, authenticated AI query API
- Notification adapter with credential-safe behavior

### Known operational blockers
- A Supabase project and credentials are required for live records.
- Migrations must be executed against the target database before testing live workflows.
- WhatsApp and SMTP providers require authorized credentials.
- GST, IRN, e-way and document numbering require company-approved configuration.
- No real production data is seeded.

### Residual implementation
- Operational CRUD workspaces now cover customers, mills, suppliers, grades, mill products, godowns, stock, stock transfers, procurement, bookings, accounting, dispatch, brokers, transporters, vehicles, quotations, enquiries and expenses.
- CSV exports are implemented for live and report datasets.
- Database-backed sales, purchase, dispatch, GST and broker report views are implemented.
- Workflow RPC APIs cover PO approval, booking approval/cancellation, DO issuance, purchase receipt, stock transfer completion, payment allocation, broker commission, dispatch lifting and journal reversal.
- Live data still requires Supabase credentials and migration application.
- Full Graphical analytics require live datasets.
- End-to-end permission tests require provisioned users and database instances.
- Backup and recovery procedures require Supabase project configuration.
