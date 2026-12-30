# Test Coverage Report

## Passing local checks
- ESLint
- TypeScript
- Vitest business and integration unit tests
- Production build
- Chromium public/auth/workspace smoke tests

## Covered unit calculations
- GST
- Weighbridge net weight
- Available stock
- Credit exposure
- Payment allocation remainder
- Balanced/unbalanced journals
- Dispatch shortage and excess
- Reservation cancellation release
- Notification credential safety
- Health API
- Identical English/Hindi/Marathi translation key sets
- Core navigation and validation translations
- Hindi/Marathi fallback detection
- Browser language switching across public and rates pages
- Locale persistence after reload

## Requires live Supabase test project
- Authentication for all provisioned roles
- Direct RLS policy reads and writes
- Concurrent reservations
- RLS customer isolation
- RLS broker isolation
- Staff role permissions
- Journal balance enforcement
- Partial lifting
- Stock transfer reconciliation
- Payment allocation overpayment
- Database restore and backup validation
