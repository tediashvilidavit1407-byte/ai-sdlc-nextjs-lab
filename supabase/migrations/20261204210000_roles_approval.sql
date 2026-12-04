-- 007 · User roles and admin approval.
-- Roles: general (individual / organization), military (verified with service details + ID card photo),
-- admin (Davit; never self-assignable). Every new account starts as `pending`; private content opens
-- only after an admin approves it — enforced here in the database, not only in the app.
-- `portal` prepares one shared database for the current military portal and a future civil portal.

-- ---------------------------------------------------------------------------------------------
-- 1. Types and tables
-- ---------------------------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('general', 'military', 'admin');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.account_kind as enum ('individual', 'organization');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.approval_status as enum ('pending', 'approved', 'rejected', 'suspended');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id                uuid primary key references auth.users (id) on delete cascade,
  role              public.user_role not null default 'general',
  account_kind      public.account_kind,
  portal            text not null default 'military' check (portal in ('military', 'civil')),
  full_name         text not null default '',
  phone             text,
  organization_name text,
  contact_position  text,
  locale            text not null default 'ka' check (locale in ('ka', 'en', 'ru')),
  status            public.approval_status not null default 'pending',
  status_reason     text,
  reviewed_by       uuid references auth.users (id) on delete set null,
  reviewed_at       timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists profiles_status_created_idx on public.profiles (status, created_at desc);

-- Sensitive military verification data: readable only by the owner and admins.
create table if not exists public.military_profiles (
  user_id        uuid primary key references public.profiles (id) on delete cascade,
  rank           text not null,
  unit           text not null,
  position       text not null,
  service_email  text,
  id_card_path   text,
  created_at     timestamptz not null default now()
);

-- Who did what, for accountability (append-only for admins).
create table if not exists public.audit_log (
  id             bigint generated always as identity primary key,
  actor_id       uuid references auth.users (id) on delete set null,
  target_user_id uuid references auth.users (id) on delete set null,
  action         text not null,
  details        jsonb not null default '{}'::jsonb,
  created_at     timestamptz not null default now()
);
create index if not exists audit_log_target_idx on public.audit_log (target_user_id, created_at desc);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------------------------
-- 2. Helper functions (security definer: callable from RLS without recursion)
-- ---------------------------------------------------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and status = 'approved'
  );
$$;

create or replace function public.is_approved() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and status = 'approved'
  );
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.is_approved() from public;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_approved() to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 3. New users get a pending profile automatically. The role comes from sign-up metadata but can
--    only ever be 'general' or 'military' — 'admin' is never accepted from the client.
-- ---------------------------------------------------------------------------------------------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  requested text := meta->>'account_type';
  r public.user_role := case when requested = 'military' then 'military'::public.user_role
                             else 'general'::public.user_role end;
begin
  insert into public.profiles (id, role, account_kind, full_name, phone, organization_name, contact_position, locale)
  values (
    new.id,
    r,
    case when r = 'general' then
      (case when meta->>'account_kind' = 'organization' then 'organization' else 'individual' end)::public.account_kind
    end,
    left(coalesce(meta->>'full_name', ''), 120),
    nullif(left(coalesce(meta->>'phone', ''), 40), ''),
    nullif(left(coalesce(meta->>'organization_name', ''), 160), ''),
    nullif(left(coalesce(meta->>'contact_position', ''), 120), ''),
    case when meta->>'locale' in ('ka', 'en', 'ru') then meta->>'locale' else 'ka' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Profiles for accounts that already existed before this migration.
insert into public.profiles (id, full_name, status)
select u.id, coalesce(u.raw_user_meta_data->>'full_name', ''), 'pending'
from auth.users u
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------------------------
-- 4. Row Level Security
-- ---------------------------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.military_profiles enable row level security;
alter table public.audit_log enable row level security;

revoke all on public.profiles, public.military_profiles, public.audit_log from anon;
grant select on public.profiles, public.military_profiles to authenticated;
grant update (role, status, status_reason, reviewed_by, reviewed_at) on public.profiles to authenticated;
grant select, insert on public.audit_log to authenticated;

drop policy if exists "Own profile or admin" on public.profiles;
create policy "Own profile or admin" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "Admins review profiles" on public.profiles;
create policy "Admins review profiles" on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Own military data or admin" on public.military_profiles;
create policy "Own military data or admin" on public.military_profiles for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Admins read audit log" on public.audit_log;
create policy "Admins read audit log" on public.audit_log for select to authenticated
  using (public.is_admin());
drop policy if exists "Admins write audit log" on public.audit_log;
create policy "Admins write audit log" on public.audit_log for insert to authenticated
  with check (public.is_admin() and actor_id = auth.uid());

-- ---------------------------------------------------------------------------------------------
-- 5. Private program content: only APPROVED users (was: any authenticated user).
--    long_info / delivery_info move to their own table so row policies can apply to them.
-- ---------------------------------------------------------------------------------------------
create table if not exists public.program_private_translations (
  program_id    uuid not null references public.programs (id) on delete cascade,
  locale        text not null check (locale in ('ka', 'en', 'ru')),
  long_info     text not null default '',
  delivery_info text not null default '',
  primary key (program_id, locale)
);

do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public'
             and table_name = 'program_translations' and column_name = 'long_info') then
    insert into public.program_private_translations (program_id, locale, long_info, delivery_info)
    select program_id, locale, long_info, delivery_info from public.program_translations
    on conflict (program_id, locale) do update
      set long_info = excluded.long_info, delivery_info = excluded.delivery_info;
    alter table public.program_translations drop column long_info;
    alter table public.program_translations drop column delivery_info;
  end if;
end;
$$;

-- program_translations now only holds public columns again
grant select on public.program_translations to anon, authenticated;

alter table public.program_private_translations enable row level security;
revoke all on public.program_private_translations from anon;
grant select on public.program_private_translations to authenticated;

do $$
declare t text;
begin
  foreach t in array array[
    'program_private_translations',
    'program_modules', 'program_module_translations',
    'program_outcomes', 'program_outcome_translations',
    'program_audiences', 'program_audience_translations',
    'module_principles'
  ] loop
    execute format('drop policy if exists "Members read" on public.%I', t);
    execute format('drop policy if exists "Approved members read" on public.%I', t);
  end loop;
end;
$$;

create policy "Approved members read" on public.program_private_translations for select to authenticated
  using (public.is_approved() and exists (select 1 from public.programs p where p.id = program_id and p.published));
create policy "Approved members read" on public.program_modules for select to authenticated
  using (public.is_approved() and exists (select 1 from public.programs p where p.id = program_id and p.published));
create policy "Approved members read" on public.program_module_translations for select to authenticated
  using (public.is_approved() and exists (select 1 from public.program_modules m join public.programs p on p.id = m.program_id
                                          where m.id = module_id and p.published));
create policy "Approved members read" on public.program_outcomes for select to authenticated
  using (public.is_approved() and exists (select 1 from public.programs p where p.id = program_id and p.published));
create policy "Approved members read" on public.program_outcome_translations for select to authenticated
  using (public.is_approved() and exists (select 1 from public.program_outcomes o join public.programs p on p.id = o.program_id
                                          where o.id = outcome_id and p.published));
create policy "Approved members read" on public.program_audiences for select to authenticated
  using (public.is_approved() and exists (select 1 from public.programs p where p.id = program_id and p.published));
create policy "Approved members read" on public.program_audience_translations for select to authenticated
  using (public.is_approved() and exists (select 1 from public.program_audiences a join public.programs p on p.id = a.program_id
                                          where a.id = audience_id and p.published));
create policy "Approved members read" on public.module_principles for select to authenticated
  using (public.is_approved());

-- ---------------------------------------------------------------------------------------------
-- 6. Private storage for military ID card photos (uploads happen server-side with the service role)
-- ---------------------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('military-ids', 'military-ids', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins read military ID photos" on storage.objects;
create policy "Admins read military ID photos" on storage.objects for select to authenticated
  using (bucket_id = 'military-ids' and public.is_admin());

comment on table public.profiles is 'One row per user: role, portal, approval status. Created by trigger on sign-up.';
comment on table public.military_profiles is 'Sensitive: military verification data. Owner and admins only.';
comment on table public.audit_log is 'Admin actions on users (approve, reject, suspend, role change).';
comment on table public.program_private_translations is 'Private program texts: approved users only.';
