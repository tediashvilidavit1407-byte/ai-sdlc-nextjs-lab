-- 006 · Program content behind login (defence in depth: the database itself refuses to hand
-- private program content to anonymous visitors, whatever the app or API does).
--
-- Public (anon):          programs, program_translations card/teaser columns only.
-- Private (authenticated): long_info, delivery_info, modules, outcomes, audiences, module links.

-- 1. program_translations: column-level privileges for anon (teaser columns only)
revoke select on public.program_translations from anon;
grant select (program_id, locale, title, lead, short_info, seo_title, seo_description, updated_at)
  on public.program_translations to anon;
grant select on public.program_translations to authenticated;

-- 2. Child rows of programs: authenticated users only
do $$
declare t text;
begin
  foreach t in array array[
    'program_modules', 'program_module_translations',
    'program_outcomes', 'program_outcome_translations',
    'program_audiences', 'program_audience_translations',
    'module_principles'
  ] loop
    execute format('revoke select on public.%I from anon', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('drop policy if exists "Public read" on public.%I', t);
    execute format('drop policy if exists "Members read" on public.%I', t);
  end loop;
end;
$$;

create policy "Members read" on public.program_modules for select to authenticated
  using (exists (select 1 from public.programs p where p.id = program_id and p.published));
create policy "Members read" on public.program_module_translations for select to authenticated
  using (exists (select 1 from public.program_modules m join public.programs p on p.id = m.program_id
                 where m.id = module_id and p.published));
create policy "Members read" on public.program_outcomes for select to authenticated
  using (exists (select 1 from public.programs p where p.id = program_id and p.published));
create policy "Members read" on public.program_outcome_translations for select to authenticated
  using (exists (select 1 from public.program_outcomes o join public.programs p on p.id = o.program_id
                 where o.id = outcome_id and p.published));
create policy "Members read" on public.program_audiences for select to authenticated
  using (exists (select 1 from public.programs p where p.id = program_id and p.published));
create policy "Members read" on public.program_audience_translations for select to authenticated
  using (exists (select 1 from public.program_audiences a join public.programs p on p.id = a.program_id
                 where a.id = audience_id and p.published));
create policy "Members read" on public.module_principles for select to authenticated using (true);

comment on column public.program_translations.long_info is 'Private: readable by authenticated users only (column privileges).';
comment on table public.program_modules is 'Private: modules are readable by authenticated users only.';
