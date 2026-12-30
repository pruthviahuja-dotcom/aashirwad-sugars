# Architecture

Next.js App Router modular monolith with Supabase PostgreSQL. Modules include public trading, auth, customers, suppliers/mills, procurement, inventory, rates, bookings, payments, delivery, transport, weighbridge, brokers, accounting, documents, analytics and notifications.

Financial and inventory mutations run as PostgreSQL transactions/functions. Supabase Auth handles identity and RLS handles authorization. Zod validates API input.
