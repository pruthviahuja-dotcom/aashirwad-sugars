# Security

- Supabase Auth and PostgreSQL RLS protect records.
- Staff access is role-gated by profile role.
- Customer policies restrict records to their profile.
- Booking mutations run through database functions.
- API payloads use Zod validation.
- AI is read-only and rejects unauthenticated access.
- Keep service-role keys only on server deployment environments.
