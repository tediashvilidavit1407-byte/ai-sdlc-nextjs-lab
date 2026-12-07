-- Audit wave 2: DATA-004 (Supabase performance advisor).
-- No data changes: indexes for foreign keys, and RLS policies rewritten so auth.uid(),
-- is_admin() and is_approved() run once per query instead of once per row.
-- Policy names, roles and meaning stay the same.

-- ---------------------------------------------------------------------------------------------
-- 1. Covering indexes for foreign keys (unindexed_foreign_keys)
-- ---------------------------------------------------------------------------------------------
create index if not exists audit_log_actor_idx on public.audit_log (actor_id);
create index if not exists media_program_idx on public.media (program_id);
create index if not exists media_uploaded_by_idx on public.media (uploaded_by);
create index if not exists military_profiles_id_consent_by_idx on public.military_profiles (id_consent_by);
create index if not exists module_principles_principle_idx on public.module_principles (principle_id);
create index if not exists principle_programs_program_idx on public.principle_programs (program_id);
create index if not exists profiles_reviewed_by_idx on public.profiles (reviewed_by);
create index if not exists program_trainers_trainer_idx on public.program_trainers (trainer_id);
create index if not exists testimonials_program_idx on public.testimonials (program_id);

-- ---------------------------------------------------------------------------------------------
-- 2. Evaluate auth helpers once per statement (auth_rls_initplan)
-- ---------------------------------------------------------------------------------------------
alter policy "Own profile or admin" on public.profiles
  using (id = (select auth.uid()) or (select public.is_admin()));
alter policy "Admins review profiles" on public.profiles
  using ((select public.is_admin())) with check ((select public.is_admin()));
alter policy "Own military data or admin" on public.military_profiles
  using (user_id = (select auth.uid()) or (select public.is_admin()));
alter policy "Admins read audit log" on public.audit_log
  using ((select public.is_admin()));
alter policy "Admins write audit log" on public.audit_log
  with check ((select public.is_admin()) and actor_id = (select auth.uid()));

alter policy "Approved members read" on public.module_principles
  using ((select public.is_approved()));
alter policy "Approved members read" on public.program_modules
  using ((select public.is_approved()) and exists (
    select 1 from public.programs p where p.id = program_modules.program_id and p.published));
alter policy "Approved members read" on public.program_outcomes
  using ((select public.is_approved()) and exists (
    select 1 from public.programs p where p.id = program_outcomes.program_id and p.published));
alter policy "Approved members read" on public.program_audiences
  using ((select public.is_approved()) and exists (
    select 1 from public.programs p where p.id = program_audiences.program_id and p.published));
alter policy "Approved members read" on public.program_private_translations
  using ((select public.is_approved()) and exists (
    select 1 from public.programs p where p.id = program_private_translations.program_id and p.published));
alter policy "Approved members read" on public.program_module_translations
  using ((select public.is_approved()) and exists (
    select 1 from public.program_modules m join public.programs p on p.id = m.program_id
    where m.id = program_module_translations.module_id and p.published));
alter policy "Approved members read" on public.program_outcome_translations
  using ((select public.is_approved()) and exists (
    select 1 from public.program_outcomes o join public.programs p on p.id = o.program_id
    where o.id = program_outcome_translations.outcome_id and p.published));
alter policy "Approved members read" on public.program_audience_translations
  using ((select public.is_approved()) and exists (
    select 1 from public.program_audiences a join public.programs p on p.id = a.program_id
    where a.id = program_audience_translations.audience_id and p.published));

-- ---------------------------------------------------------------------------------------------
-- 3. One SELECT policy per role on media (multiple_permissive_policies)
--    anon: published only. Signed in: published, or everything for admins. Admin writes unchanged.
-- ---------------------------------------------------------------------------------------------
alter policy "Published media is public" on public.media to anon;
drop policy if exists "Admins manage media" on public.media;
drop policy if exists "Signed-in read media" on public.media;
create policy "Signed-in read media" on public.media for select to authenticated
  using (published or (select public.is_admin()));
drop policy if exists "Admins insert media" on public.media;
create policy "Admins insert media" on public.media for insert to authenticated
  with check ((select public.is_admin()));
drop policy if exists "Admins update media" on public.media;
create policy "Admins update media" on public.media for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "Admins delete media" on public.media;
create policy "Admins delete media" on public.media for delete to authenticated
  using ((select public.is_admin()));

alter policy "Published media text is public" on public.media_translations to anon;
drop policy if exists "Admins manage media text" on public.media_translations;
drop policy if exists "Signed-in read media text" on public.media_translations;
create policy "Signed-in read media text" on public.media_translations for select to authenticated
  using ((select public.is_admin()) or exists (
    select 1 from public.media m where m.id = media_translations.media_id and m.published));
drop policy if exists "Admins insert media text" on public.media_translations;
create policy "Admins insert media text" on public.media_translations for insert to authenticated
  with check ((select public.is_admin()));
drop policy if exists "Admins update media text" on public.media_translations;
create policy "Admins update media text" on public.media_translations for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "Admins delete media text" on public.media_translations;
create policy "Admins delete media text" on public.media_translations for delete to authenticated
  using ((select public.is_admin()));
