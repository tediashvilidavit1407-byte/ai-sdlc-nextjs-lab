-- Military ID consent, recorded by the administrator (Davit's decision, 2026-12-07).
-- The person gives consent to the administrator; the admin records when and by whom.
-- Admin-only: military_profiles is readable only by its owner and admins, never public.

alter table public.military_profiles
  add column if not exists id_consent_at timestamptz,
  add column if not exists id_consent_by uuid references auth.users (id) on delete set null;

comment on column public.military_profiles.id_consent_at is
  'When the administrator recorded the person''s consent to use their military ID photo for verification.';
comment on column public.military_profiles.id_consent_by is 'Administrator who recorded the consent.';

-- Admins may record or withdraw consent; nothing else on this table is writable from the API.
drop policy if exists "Admins record ID consent" on public.military_profiles;
create policy "Admins record ID consent" on public.military_profiles for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

grant update (id_consent_at, id_consent_by) on public.military_profiles to authenticated;
