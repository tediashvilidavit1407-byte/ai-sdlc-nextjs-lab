/**
 * True when a Supabase/PostgREST error says a triage column does not exist, i.e. the triage
 * migration (20261216120000_contact_triage.sql) has not been applied yet. Postgres reports
 * 42703 (undefined_column); PostgREST reports PGRST204 ("Could not find the 'x' column ...").
 */
export function isMissingColumnError(error: { code?: string; message?: string }): boolean {
  if (error.code === "42703" || error.code === "PGRST204") return true;
  return /could not find the .* column|column .* does not exist/i.test(error.message ?? "");
}
