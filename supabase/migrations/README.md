# Supabase migrations

All future PostgreSQL schema and policy changes must be versioned as Supabase migration files in this directory. Do not apply ad-hoc production SQL. No migration or database has been created in Phase 1. Before adding credential-related records, review the data model, strict owner-scoped RLS policies, ciphertext-only payload design, and policy tests.
