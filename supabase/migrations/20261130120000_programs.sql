-- 001 · Training programs (ADR-0002). Public read of published programs; writes via service role only.

create table if not exists public.programs (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  code        text not null,
  icon        text not null default 'compass',
  sort_order  integer not null default 0,
  published   boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.program_translations (
  program_id      uuid not null references public.programs (id) on delete cascade,
  locale          text not null check (locale in ('ka', 'en', 'ru')),
  title           text not null,
  lead            text not null,
  summary         text not null,
  overview        text not null,
  outcomes        jsonb not null default '[]'::jsonb,
  modules         jsonb not null default '[]'::jsonb,
  format          jsonb not null default '{}'::jsonb,
  audience        jsonb not null default '[]'::jsonb,
  seo_title       text not null,
  seo_description text not null,
  updated_at      timestamptz not null default now(),
  primary key (program_id, locale)
);

create index if not exists programs_published_sort_idx on public.programs (published, sort_order);

create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists programs_set_updated_at on public.programs;
create trigger programs_set_updated_at before update on public.programs
  for each row execute function public.set_updated_at();

drop trigger if exists program_translations_set_updated_at on public.program_translations;
create trigger program_translations_set_updated_at before update on public.program_translations
  for each row execute function public.set_updated_at();

alter table public.programs enable row level security;
alter table public.program_translations enable row level security;

drop policy if exists "Published programs are public" on public.programs;
create policy "Published programs are public" on public.programs
  for select to anon, authenticated using (published = true);

drop policy if exists "Translations of published programs are public" on public.program_translations;
create policy "Translations of published programs are public" on public.program_translations
  for select to anon, authenticated
  using (exists (select 1 from public.programs p where p.id = program_id and p.published = true));

grant select on public.programs, public.program_translations to anon, authenticated;
