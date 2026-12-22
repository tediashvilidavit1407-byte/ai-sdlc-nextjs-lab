-- Audit 2026-12-22 #3: rls_auto_enable() is the Supabase ensure_rls event-trigger function.
-- Event triggers fire without EXECUTE, so API roles never need it. Clears advisor 0028/0029.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
