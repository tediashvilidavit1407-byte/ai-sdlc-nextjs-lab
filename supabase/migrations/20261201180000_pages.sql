-- 004 · Static page content in the database, same model as programs:
-- `pages` (unique id + unique slug) -> `page_translations` (short_info / long_info per language)
-- `page_items` (rows that belong to a page: approach steps, formats, audience) -> `page_item_translations`.

create table if not exists public.pages (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  published   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.page_translations (
  page_id         uuid not null references public.pages (id) on delete cascade,
  locale          text not null check (locale in ('ka', 'en', 'ru')),
  eyebrow         text not null default '',
  title           text not null,
  short_info      text not null default '',
  long_info       text not null default '',
  seo_title       text not null default '',
  seo_description text not null default '',
  updated_at      timestamptz not null default now(),
  primary key (page_id, locale)
);

create table if not exists public.page_items (
  id          uuid primary key default gen_random_uuid(),
  page_id     uuid not null references public.pages (id) on delete cascade,
  key         text not null check (key ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind        text not null,
  icon        text,
  sort_order  integer not null default 0,
  unique (page_id, key)
);

create table if not exists public.page_item_translations (
  item_id     uuid not null references public.page_items (id) on delete cascade,
  locale      text not null check (locale in ('ka', 'en', 'ru')),
  title       text not null,
  short_info  text not null default '',
  primary key (item_id, locale)
);

create index if not exists page_items_page_sort_idx on public.page_items (page_id, kind, sort_order);

drop trigger if exists pages_set_updated_at on public.pages;
create trigger pages_set_updated_at before update on public.pages
  for each row execute function public.set_updated_at();

drop trigger if exists page_translations_set_updated_at on public.page_translations;
create trigger page_translations_set_updated_at before update on public.page_translations
  for each row execute function public.set_updated_at();

alter table public.pages enable row level security;
alter table public.page_translations enable row level security;
alter table public.page_items enable row level security;
alter table public.page_item_translations enable row level security;

drop policy if exists "Published pages are public" on public.pages;
create policy "Published pages are public" on public.pages
  for select to anon, authenticated using (published = true);

drop policy if exists "Translations of published pages are public" on public.page_translations;
create policy "Translations of published pages are public" on public.page_translations
  for select to anon, authenticated
  using (exists (select 1 from public.pages p where p.id = page_id and p.published = true));

drop policy if exists "Items of published pages are public" on public.page_items;
create policy "Items of published pages are public" on public.page_items
  for select to anon, authenticated
  using (exists (select 1 from public.pages p where p.id = page_id and p.published = true));

drop policy if exists "Item translations of published pages are public" on public.page_item_translations;
create policy "Item translations of published pages are public" on public.page_item_translations
  for select to anon, authenticated
  using (exists (
    select 1 from public.page_items i join public.pages p on p.id = i.page_id
    where i.id = item_id and p.published = true
  ));

grant select on public.pages, public.page_translations, public.page_items, public.page_item_translations
  to anon, authenticated;

comment on table public.pages is 'Static site pages (home, approach, formats, contact, programs, principles): one row per page.';
comment on column public.page_translations.short_info is 'Lead / summary text of the page.';
comment on column public.page_translations.long_info is 'Longer body text of the page (optional).';
comment on table public.page_items is 'Repeating rows of a page, e.g. approach steps, formats, audience.';
