-- Audit wave 2: SEC-001, SEC-010 and the SEC-002 follow-up (least privilege).
-- RLS stays on every table; this removes the broad default grants underneath it,
-- so a missing or wrong policy can no longer expose writes on its own.

-- ---------------------------------------------------------------------------------------------
-- SEC-001: SECURITY DEFINER helpers are not callable without a session; trigger functions by
-- no API role at all (triggers do not need EXECUTE to fire).
-- rls_auto_enable() is a Supabase platform event trigger (auto-enables RLS on new tables): kept.
-- ---------------------------------------------------------------------------------------------
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.is_approved() from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_approved() to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- SEC-010: start from zero for the API roles, then grant only what the site uses.
-- (Revoking table privileges also drops column-level grants; those are re-granted below.)
-- service_role is not touched.
-- ---------------------------------------------------------------------------------------------
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- Public content: read-only for everyone (RLS still shows only published rows).
grant select on
  public.programs, public.program_translations, public.program_trainers,
  public.principles, public.principle_translations, public.principle_programs,
  public.pages, public.page_translations, public.page_items, public.page_item_translations,
  public.site_settings, public.site_settings_translations,
  public.trainers, public.trainer_translations,
  public.sessions, public.session_translations,
  public.testimonials, public.testimonial_translations,
  public.faqs, public.faq_translations,
  public.media, public.media_translations
to anon, authenticated;

-- Members-only program details (RLS: approved members).
grant select on
  public.program_modules, public.program_module_translations,
  public.program_outcomes, public.program_outcome_translations,
  public.program_audiences, public.program_audience_translations,
  public.module_principles, public.program_private_translations
to authenticated;

-- Accounts and admin (RLS: own row or admin).
grant select on public.profiles, public.military_profiles to authenticated;
grant update (role, status, status_reason, reviewed_by, reviewed_at) on public.profiles to authenticated;
grant select, insert on public.audit_log to authenticated;

-- Admin photo library (RLS: admins only for writes).
grant insert, update, delete on public.media, public.media_translations to authenticated;

-- ---------------------------------------------------------------------------------------------
-- SEC-002 follow-up: the contact form now writes through the server (service role) after
-- validation and the honeypot, so the public API no longer accepts direct inserts.
-- ---------------------------------------------------------------------------------------------
drop policy if exists "Anyone can submit a contact request" on public.contact_requests;
