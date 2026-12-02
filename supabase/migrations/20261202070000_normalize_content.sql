-- 005 · Move all remaining dynamic content into proper tables (mentor model: unique id + slug,
-- short_info / long_info), add relations, site settings and empty tables for trainers,
-- sessions, testimonials and FAQ. Data is copied from the existing JSON columns before they are dropped.

-- ---------------------------------------------------------------------------------------------
-- 1. Program modules, outcomes and audiences as rows
-- ---------------------------------------------------------------------------------------------
create table if not exists public.program_modules (
  id          uuid primary key default gen_random_uuid(),
  program_id  uuid not null references public.programs (id) on delete cascade,
  slug        text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  sort_order  integer not null default 0,
  unique (program_id, slug)
);
create table if not exists public.program_module_translations (
  module_id   uuid not null references public.program_modules (id) on delete cascade,
  locale      text not null check (locale in ('ka', 'en', 'ru')),
  title       text not null,
  short_info  text not null default '',
  long_info   text not null default '',
  primary key (module_id, locale)
);

create table if not exists public.program_outcomes (
  id          uuid primary key default gen_random_uuid(),
  program_id  uuid not null references public.programs (id) on delete cascade,
  sort_order  integer not null default 0,
  unique (program_id, sort_order)
);
create table if not exists public.program_outcome_translations (
  outcome_id  uuid not null references public.program_outcomes (id) on delete cascade,
  locale      text not null check (locale in ('ka', 'en', 'ru')),
  text        text not null,
  primary key (outcome_id, locale)
);

create table if not exists public.program_audiences (
  id          uuid primary key default gen_random_uuid(),
  program_id  uuid not null references public.programs (id) on delete cascade,
  sort_order  integer not null default 0,
  unique (program_id, sort_order)
);
create table if not exists public.program_audience_translations (
  audience_id uuid not null references public.program_audiences (id) on delete cascade,
  locale      text not null check (locale in ('ka', 'en', 'ru')),
  text        text not null,
  primary key (audience_id, locale)
);

-- Structured format fields (null = "by arrangement")
alter table public.programs add column if not exists duration_days  integer check (duration_days > 0);
alter table public.programs add column if not exists group_size_min integer check (group_size_min > 0);
alter table public.programs add column if not exists group_size_max integer check (group_size_max > 0);
alter table public.programs add column if not exists course_mode    text not null default 'onsite'
  check (course_mode in ('onsite', 'online', 'blended'));
alter table public.program_translations add column if not exists delivery_info text not null default '';

-- Copy data out of the JSON columns (only while they still exist)
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public'
             and table_name = 'program_translations' and column_name = 'modules') then

    insert into public.program_modules (program_id, slug, sort_order)
    select t.program_id, coalesce(m->>'slug', 'module-' || ord), ord
    from public.program_translations t, jsonb_array_elements(t.modules) with ordinality as x(m, ord)
    where t.locale = 'en'
    on conflict (program_id, slug) do update set sort_order = excluded.sort_order;

    insert into public.program_module_translations (module_id, locale, title, short_info)
    select pm.id, t.locale, m->>'title', coalesce(m->>'text', '')
    from public.program_translations t, jsonb_array_elements(t.modules) with ordinality as x(m, ord)
    join public.program_modules pm on pm.sort_order = x.ord
    where pm.program_id = t.program_id
    on conflict (module_id, locale) do update set title = excluded.title, short_info = excluded.short_info;

    insert into public.program_outcomes (program_id, sort_order)
    select t.program_id, ord
    from public.program_translations t, jsonb_array_elements_text(t.outcomes) with ordinality as x(v, ord)
    where t.locale = 'en'
    on conflict (program_id, sort_order) do nothing;

    insert into public.program_outcome_translations (outcome_id, locale, text)
    select po.id, t.locale, x.v
    from public.program_translations t, jsonb_array_elements_text(t.outcomes) with ordinality as x(v, ord)
    join public.program_outcomes po on po.sort_order = x.ord
    where po.program_id = t.program_id
    on conflict (outcome_id, locale) do update set text = excluded.text;

    insert into public.program_audiences (program_id, sort_order)
    select t.program_id, ord
    from public.program_translations t, jsonb_array_elements_text(t.audience) with ordinality as x(v, ord)
    where t.locale = 'en'
    on conflict (program_id, sort_order) do nothing;

    insert into public.program_audience_translations (audience_id, locale, text)
    select pa.id, t.locale, x.v
    from public.program_translations t, jsonb_array_elements_text(t.audience) with ordinality as x(v, ord)
    join public.program_audiences pa on pa.sort_order = x.ord
    where pa.program_id = t.program_id
    on conflict (audience_id, locale) do update set text = excluded.text;

    update public.program_translations set delivery_info = coalesce(format->>'delivery', '');

    alter table public.program_translations drop column modules;
    alter table public.program_translations drop column outcomes;
    alter table public.program_translations drop column audience;
    alter table public.program_translations drop column format;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 2. Relations (were constants in code)
-- ---------------------------------------------------------------------------------------------
create table if not exists public.module_principles (
  module_id    uuid not null references public.program_modules (id) on delete cascade,
  principle_id uuid not null references public.principles (id) on delete cascade,
  primary key (module_id, principle_id)
);
create table if not exists public.principle_programs (
  principle_id uuid not null references public.principles (id) on delete cascade,
  program_id   uuid not null references public.programs (id) on delete cascade,
  primary key (principle_id, program_id)
);

insert into public.module_principles (module_id, principle_id)
select pm.id, pr.id
from (values
  ('philosophy-and-doctrine', 'competence'),
  ('philosophy-and-doctrine', 'mutual-trust'),
  ('commanders-intent', 'commanders-intent'),
  ('mission-orders-and-shared-understanding', 'mission-orders'),
  ('mission-orders-and-shared-understanding', 'shared-understanding'),
  ('disciplined-initiative-and-risk', 'disciplined-initiative'),
  ('disciplined-initiative-and-risk', 'risk-acceptance'),
  ('building-cohesion-and-trust', 'mutual-trust')
) as m(module_slug, principle_slug)
join public.program_modules pm on pm.slug = m.module_slug
join public.principles pr on pr.slug = m.principle_slug
on conflict do nothing;

insert into public.principle_programs (principle_id, program_id)
select pr.id, p.id from public.principles pr cross join public.programs p
where p.slug = 'mission-command'
on conflict do nothing;

-- ---------------------------------------------------------------------------------------------
-- 3. Site settings (single row) — brand, tagline, contacts, coordinates
-- ---------------------------------------------------------------------------------------------
create table if not exists public.site_settings (
  id          boolean primary key default true check (id),
  email       text,
  phone       text,
  coordinates text,
  socials     jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);
create table if not exists public.site_settings_translations (
  locale      text primary key check (locale in ('ka', 'en', 'ru')),
  brand_name  text not null,
  tagline     text not null default '',
  address     text
);

-- ---------------------------------------------------------------------------------------------
-- 4. Empty tables for content Davit will provide: trainers, sessions, testimonials, FAQ
-- ---------------------------------------------------------------------------------------------
create table if not exists public.trainers (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  photo_url   text,
  sort_order  integer not null default 0,
  published   boolean not null default false
);
create table if not exists public.trainer_translations (
  trainer_id  uuid not null references public.trainers (id) on delete cascade,
  locale      text not null check (locale in ('ka', 'en', 'ru')),
  name        text not null,
  role        text not null default '',
  short_info  text not null default '',
  long_info   text not null default '',
  primary key (trainer_id, locale)
);
create table if not exists public.program_trainers (
  program_id  uuid not null references public.programs (id) on delete cascade,
  trainer_id  uuid not null references public.trainers (id) on delete cascade,
  primary key (program_id, trainer_id)
);

create table if not exists public.sessions (
  id          uuid primary key default gen_random_uuid(),
  program_id  uuid not null references public.programs (id) on delete cascade,
  starts_on   date not null,
  ends_on     date,
  course_mode text not null default 'onsite' check (course_mode in ('onsite', 'online', 'blended')),
  seats_total integer check (seats_total > 0),
  status      text not null default 'scheduled' check (status in ('scheduled', 'full', 'cancelled', 'completed')),
  published   boolean not null default false,
  check (ends_on is null or ends_on >= starts_on)
);
create table if not exists public.session_translations (
  session_id  uuid not null references public.sessions (id) on delete cascade,
  locale      text not null check (locale in ('ka', 'en', 'ru')),
  city        text not null,
  venue       text not null default '',
  primary key (session_id, locale)
);
create index if not exists sessions_program_start_idx on public.sessions (program_id, starts_on);

create table if not exists public.testimonials (
  id          uuid primary key default gen_random_uuid(),
  program_id  uuid references public.programs (id) on delete set null,
  sort_order  integer not null default 0,
  published   boolean not null default false
);
create table if not exists public.testimonial_translations (
  testimonial_id uuid not null references public.testimonials (id) on delete cascade,
  locale         text not null check (locale in ('ka', 'en', 'ru')),
  quote          text not null,
  author         text not null,
  role           text not null default '',
  primary key (testimonial_id, locale)
);

create table if not exists public.faqs (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category    text not null default 'general',
  sort_order  integer not null default 0,
  published   boolean not null default false
);
create table if not exists public.faq_translations (
  faq_id      uuid not null references public.faqs (id) on delete cascade,
  locale      text not null check (locale in ('ka', 'en', 'ru')),
  question    text not null,
  answer      text not null,
  primary key (faq_id, locale)
);

-- ---------------------------------------------------------------------------------------------
-- 5. Row Level Security: public read of published content only; writes via service role
-- ---------------------------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'program_modules', 'program_module_translations', 'program_outcomes', 'program_outcome_translations',
    'program_audiences', 'program_audience_translations', 'module_principles', 'principle_programs',
    'site_settings', 'site_settings_translations', 'trainers', 'trainer_translations', 'program_trainers',
    'sessions', 'session_translations', 'testimonials', 'testimonial_translations', 'faqs', 'faq_translations'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('drop policy if exists "Public read" on public.%I', t);
  end loop;
end;
$$;

-- Children of programs: readable when the program is published
create policy "Public read" on public.program_modules for select to anon, authenticated
  using (exists (select 1 from public.programs p where p.id = program_id and p.published));
create policy "Public read" on public.program_module_translations for select to anon, authenticated
  using (exists (select 1 from public.program_modules m join public.programs p on p.id = m.program_id
                 where m.id = module_id and p.published));
create policy "Public read" on public.program_outcomes for select to anon, authenticated
  using (exists (select 1 from public.programs p where p.id = program_id and p.published));
create policy "Public read" on public.program_outcome_translations for select to anon, authenticated
  using (exists (select 1 from public.program_outcomes o join public.programs p on p.id = o.program_id
                 where o.id = outcome_id and p.published));
create policy "Public read" on public.program_audiences for select to anon, authenticated
  using (exists (select 1 from public.programs p where p.id = program_id and p.published));
create policy "Public read" on public.program_audience_translations for select to anon, authenticated
  using (exists (select 1 from public.program_audiences a join public.programs p on p.id = a.program_id
                 where a.id = audience_id and p.published));
create policy "Public read" on public.module_principles for select to anon, authenticated using (true);
create policy "Public read" on public.principle_programs for select to anon, authenticated using (true);
create policy "Public read" on public.site_settings for select to anon, authenticated using (true);
create policy "Public read" on public.site_settings_translations for select to anon, authenticated using (true);
create policy "Public read" on public.trainers for select to anon, authenticated using (published);
create policy "Public read" on public.trainer_translations for select to anon, authenticated
  using (exists (select 1 from public.trainers x where x.id = trainer_id and x.published));
create policy "Public read" on public.program_trainers for select to anon, authenticated using (true);
create policy "Public read" on public.sessions for select to anon, authenticated using (published);
create policy "Public read" on public.session_translations for select to anon, authenticated
  using (exists (select 1 from public.sessions x where x.id = session_id and x.published));
create policy "Public read" on public.testimonials for select to anon, authenticated using (published);
create policy "Public read" on public.testimonial_translations for select to anon, authenticated
  using (exists (select 1 from public.testimonials x where x.id = testimonial_id and x.published));
create policy "Public read" on public.faqs for select to anon, authenticated using (published);
create policy "Public read" on public.faq_translations for select to anon, authenticated
  using (exists (select 1 from public.faqs x where x.id = faq_id and x.published));

comment on table public.program_modules is 'Modules of a program: one row per module; slug unique within the program.';
comment on table public.site_settings is 'Single row of site-wide settings (contacts, coordinates, socials).';
comment on table public.trainers is 'Trainers/instructors. Hidden on the site until published.';
comment on table public.sessions is 'Scheduled runs of a program (dates, city, seats). Hidden until published.';
comment on table public.testimonials is 'Client testimonials. Hidden until published.';
comment on table public.faqs is 'Frequently asked questions. Hidden until published.';
