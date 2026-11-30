-- 002 · Mission Command principles as indexable pages + working contact form.

create table if not exists public.principles (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  sort_order  integer not null default 0,
  published   boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.principle_translations (
  principle_id    uuid not null references public.principles (id) on delete cascade,
  locale          text not null check (locale in ('ka', 'en', 'ru')),
  title           text not null,
  summary         text not null,
  overview        text not null,
  behaviours      jsonb not null default '[]'::jsonb,
  training        jsonb not null default '[]'::jsonb,
  seo_title       text not null,
  seo_description text not null,
  updated_at      timestamptz not null default now(),
  primary key (principle_id, locale)
);

create index if not exists principles_published_sort_idx on public.principles (published, sort_order);

drop trigger if exists principles_set_updated_at on public.principles;
create trigger principles_set_updated_at before update on public.principles
  for each row execute function public.set_updated_at();

drop trigger if exists principle_translations_set_updated_at on public.principle_translations;
create trigger principle_translations_set_updated_at before update on public.principle_translations
  for each row execute function public.set_updated_at();

alter table public.principles enable row level security;
alter table public.principle_translations enable row level security;

drop policy if exists "Published principles are public" on public.principles;
create policy "Published principles are public" on public.principles
  for select to anon, authenticated using (published = true);

drop policy if exists "Translations of published principles are public" on public.principle_translations;
create policy "Translations of published principles are public" on public.principle_translations
  for select to anon, authenticated
  using (exists (select 1 from public.principles p where p.id = principle_id and p.published = true));

grant select on public.principles, public.principle_translations to anon, authenticated;

-- Contact requests: anyone may submit, nobody may read through the public API.
create table if not exists public.contact_requests (
  id            uuid primary key default gen_random_uuid(),
  full_name     text not null check (char_length(full_name) between 2 and 120),
  organization  text check (organization is null or char_length(organization) <= 160),
  email         text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  message       text not null check (char_length(message) between 10 and 4000),
  program_slug  text,
  locale        text not null default 'ka' check (locale in ('ka', 'en', 'ru')),
  created_at    timestamptz not null default now()
);

alter table public.contact_requests enable row level security;

drop policy if exists "Anyone can submit a contact request" on public.contact_requests;
create policy "Anyone can submit a contact request" on public.contact_requests
  for insert to anon, authenticated with check (true);

grant insert on public.contact_requests to anon, authenticated;
