-- 008: site photos. Public bucket `site-media`; metadata in `media` (+ per-language alt text).
-- Admins upload and manage; everyone can read published photos.

create type public.media_placement as enum ('hero', 'gallery', 'program');

create table public.media (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null unique,
  width int not null check (width > 0),
  height int not null check (height > 0),
  blur_data_url text not null,
  placement public.media_placement not null default 'gallery',
  program_id uuid references public.programs(id) on delete set null,
  sort_order int not null default 0,
  published boolean not null default false,
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index media_published_idx on public.media (published, placement, sort_order);

create table public.media_translations (
  media_id uuid not null references public.media(id) on delete cascade,
  locale text not null check (locale in ('ka', 'en', 'ru')),
  alt text not null default '',
  caption text,
  primary key (media_id, locale)
);

alter table public.media enable row level security;
alter table public.media_translations enable row level security;

-- is_admin() is executable by `authenticated` only, so admin policies are scoped to that role.
create policy "Published media is public" on public.media
  for select to anon, authenticated using (published);
create policy "Admins manage media" on public.media
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Published media text is public" on public.media_translations
  for select to anon, authenticated using (
    exists (select 1 from public.media m where m.id = media_id and m.published)
  );
create policy "Admins manage media text" on public.media_translations
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on public.media, public.media_translations to anon, authenticated;
grant insert, update, delete on public.media, public.media_translations to authenticated;

-- Public bucket: optimised WebP files only (EXIF/GPS stripped on the server before upload).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 10485760, array['image/webp'])
on conflict (id) do update
  set public = true, file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "Admins upload site media" on storage.objects
  for insert to authenticated with check (bucket_id = 'site-media' and public.is_admin());
create policy "Admins delete site media" on storage.objects
  for delete to authenticated using (bucket_id = 'site-media' and public.is_admin());
-- Storage `remove` also needs SELECT on the object.
create policy "Admins read site media objects" on storage.objects
  for select to authenticated using (bucket_id = 'site-media' and public.is_admin());
