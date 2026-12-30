# Database Design

Normalized tables cover mills, grades, locations, stock, rates, customers, suppliers, procurement, bookings, reservations, payments, delivery orders, transport, dispatch, brokers, accounting and audit.

Stock reservations are unique per booking. `create_booking` locks the rate and stock row, validates minimum quantity and available stock, and creates the reservation atomically.

Journal lines enforce debit/credit shape and a deferred trigger detects unbalanced entries.
