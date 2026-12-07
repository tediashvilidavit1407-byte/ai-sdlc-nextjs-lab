/**
 * Audit decision D (2026-12-07): new registration is closed until the launch blockers
 * (privacy policy and consent, ID-photo protection, spam protection, backups) are fixed.
 * Sign-ups are also switched off in Supabase Auth; this flag shows a notice on the page and
 * makes the server action refuse direct POSTs. Set to true in a reviewed PR to reopen.
 */
export const REGISTRATION_OPEN = false;
