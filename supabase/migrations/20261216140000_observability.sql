-- Spec 010 / ADR-0005: observability. Additive only; nothing existing is changed.
-- Stores a sanitized, deduplicated error log and CSP violation summaries, so problems can be looked
-- at for days (Vercel Hobby keeps runtime logs for about an hour). No request bodies, user ids,
-- IP addresses, cookies, full URLs with queries or stack traces are stored. Writes happen only
-- through the service role; admins read through RLS.

-- ---------------------------------------------------------------------------------------------
-- Application errors, one row per day and distinct error.
-- ---------------------------------------------------------------------------------------------
create table if not exists public.app_errors (
  id          bigint generated always as identity primary key,
  day         date not null default ((now() at time zone 'utc')::date),
  kind        text not null check (kind in ('server', 'client')),
  route       text not null check (char_length(route) between 1 and 200),
  name        text not null check (char_length(name) between 1 and 60),
  digest      text not null default '' check (char_length(digest) <= 60),
  message     text not null default '' check (char_length(message) <= 200),
  count       integer not null default 1 check (count >= 1),
  first_seen  timestamptz not null default now(),
  last_seen   timestamptz not null default now(),
  unique (day, kind, route, name, digest)
);

comment on table public.app_errors is 'Sanitized application errors, deduplicated per day. No stack traces, request bodies, user ids, IP addresses or query strings. Rows older than 30 days are deleted by observability_cleanup().';
comment on column public.app_errors.day is 'UTC day the error was seen; part of the deduplication key.';
comment on column public.app_errors.kind is 'server (onRequestError) or client (error boundary reported through /api/client-error).';
comment on column public.app_errors.route is 'Route pattern such as /[lang]/programs/[slug]; dynamic ids are replaced by [id].';
comment on column public.app_errors.name is 'Error class name, for example TypeError.';
comment on column public.app_errors.digest is 'Next.js error digest (a hash) used to match server logs; empty when there is none.';
comment on column public.app_errors.message is 'First line of the message with e-mail addresses, phone numbers, tokens, UUIDs and query strings removed, at most 200 characters.';
comment on column public.app_errors.count is 'How many times this error happened on this day.';
comment on column public.app_errors.first_seen is 'First occurrence on this day.';
comment on column public.app_errors.last_seen is 'Latest occurrence.';

create index if not exists app_errors_last_seen_idx on public.app_errors (last_seen desc);

alter table public.app_errors enable row level security;

drop policy if exists "Admins read app errors" on public.app_errors;
create policy "Admins read app errors" on public.app_errors for select to authenticated
  using ((select public.is_admin()));

-- Default Supabase grants are broad; keep only what is needed (least privilege, SEC-010).
revoke all on public.app_errors from anon, authenticated;
grant select on public.app_errors to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Content Security Policy violations, one row per day, directive, blocked host and page.
-- ---------------------------------------------------------------------------------------------
create table if not exists public.csp_violations (
  id            bigint generated always as identity primary key,
  day           date not null default ((now() at time zone 'utc')::date),
  directive     text not null check (char_length(directive) between 1 and 60),
  blocked_host  text not null check (char_length(blocked_host) <= 100),
  page_path     text not null check (char_length(page_path) <= 200),
  count         integer not null default 1 check (count >= 1),
  first_seen    timestamptz not null default now(),
  last_seen     timestamptz not null default now(),
  unique (day, directive, blocked_host, page_path)
);

comment on table public.csp_violations is 'Summaries of CSP violation reports, deduplicated per day. Host only and page path without query. Rows older than 30 days are deleted by observability_cleanup().';
comment on column public.csp_violations.day is 'UTC day of the report; part of the deduplication key.';
comment on column public.csp_violations.directive is 'Effective directive, for example script-src.';
comment on column public.csp_violations.blocked_host is 'Host of the blocked resource, or a keyword such as inline, eval, data or blob. Never a full URL.';
comment on column public.csp_violations.page_path is 'Path of the page that reported the violation, without query or fragment; ids replaced by [id].';
comment on column public.csp_violations.count is 'Number of reports for this combination on this day.';
comment on column public.csp_violations.first_seen is 'First report on this day.';
comment on column public.csp_violations.last_seen is 'Latest report.';

create index if not exists csp_violations_last_seen_idx on public.csp_violations (last_seen desc);

alter table public.csp_violations enable row level security;

drop policy if exists "Admins read csp violations" on public.csp_violations;
create policy "Admins read csp violations" on public.csp_violations for select to authenticated
  using ((select public.is_admin()));

revoke all on public.csp_violations from anon, authenticated;
grant select on public.csp_violations to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Remembers when the daily cleanup last ran. Service role only.
-- ---------------------------------------------------------------------------------------------
create table if not exists public.observability_state (
  key    text primary key check (char_length(key) <= 60),
  value  timestamptz not null
);

comment on table public.observability_state is 'Small key/timestamp store for observability housekeeping, for example the last cleanup run. Service role only.';
comment on column public.observability_state.key is 'Name of the housekeeping job, for example last_cleanup.';
comment on column public.observability_state.value is 'When the job last ran.';

alter table public.observability_state enable row level security;
revoke all on public.observability_state from anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Records one application error (upsert with a counter). Refuses new distinct rows past 500 a day.
-- Returns true when the error was recorded.
-- ---------------------------------------------------------------------------------------------
create or replace function public.log_app_error(
  p_kind text,
  p_route text,
  p_name text,
  p_digest text,
  p_message text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  today   date := (now() at time zone 'utc')::date;
  v_route text := left(coalesce(nullif(p_route, ''), '/'), 200);
  v_name  text := left(coalesce(nullif(p_name, ''), 'Error'), 60);
  v_digest text := left(coalesce(p_digest, ''), 60);
  v_msg   text := left(coalesce(p_message, ''), 200);
  updated integer;
begin
  if p_kind is null or p_kind not in ('server', 'client') then
    return false;
  end if;

  -- Known error of today: just count it.
  update public.app_errors
     set count = count + 1, last_seen = now()
   where day = today and kind = p_kind and route = v_route and name = v_name and digest = v_digest;
  get diagnostics updated = row_count;
  if updated > 0 then
    return true;
  end if;

  -- New distinct error: bounded per day so an error storm cannot fill the table.
  if (select count(*) from public.app_errors where day = today) >= 500 then
    return false;
  end if;

  insert into public.app_errors as e (day, kind, route, name, digest, message)
  values (today, p_kind, v_route, v_name, v_digest, v_msg)
  on conflict (day, kind, route, name, digest) do update
    set count = e.count + 1, last_seen = now();
  return true;
end;
$$;

comment on function public.log_app_error(text, text, text, text, text) is 'Upserts one sanitized application error for today and counts repeats. Refuses new distinct rows once 500 exist for the day. Callable by the service role only.';

revoke execute on function public.log_app_error(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.log_app_error(text, text, text, text, text) to service_role;

-- ---------------------------------------------------------------------------------------------
-- Records one CSP violation summary (upsert with a counter), same daily cap.
-- ---------------------------------------------------------------------------------------------
create or replace function public.log_csp_violation(
  p_directive text,
  p_blocked_host text,
  p_page_path text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  today    date := (now() at time zone 'utc')::date;
  v_dir    text := left(coalesce(nullif(p_directive, ''), 'unknown'), 60);
  v_host   text := left(coalesce(p_blocked_host, ''), 100);
  v_path   text := left(coalesce(p_page_path, ''), 200);
  updated  integer;
begin
  update public.csp_violations
     set count = count + 1, last_seen = now()
   where day = today and directive = v_dir and blocked_host = v_host and page_path = v_path;
  get diagnostics updated = row_count;
  if updated > 0 then
    return true;
  end if;

  if (select count(*) from public.csp_violations where day = today) >= 500 then
    return false;
  end if;

  insert into public.csp_violations as c (day, directive, blocked_host, page_path)
  values (today, v_dir, v_host, v_path)
  on conflict (day, directive, blocked_host, page_path) do update
    set count = c.count + 1, last_seen = now();
  return true;
end;
$$;

comment on function public.log_csp_violation(text, text, text) is 'Upserts one CSP violation summary (directive, blocked host, page path) for today and counts repeats. Refuses new distinct rows once 500 exist for the day. Callable by the service role only.';

revoke execute on function public.log_csp_violation(text, text, text) from public, anon, authenticated;
grant execute on function public.log_csp_violation(text, text, text) to service_role;

-- ---------------------------------------------------------------------------------------------
-- Retention: app_errors and csp_violations 30 days, bot_events 180 days. Runs at most once a day:
-- the first caller of the day claims the run atomically, the others return false immediately.
-- ---------------------------------------------------------------------------------------------
create or replace function public.observability_cleanup()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  claimed text;
begin
  insert into public.observability_state as s (key, value)
  values ('last_cleanup', now())
  on conflict (key) do update set value = now()
    where s.value < now() - interval '1 day'
  returning s.key into claimed;

  if claimed is null then
    return false;
  end if;

  delete from public.app_errors where last_seen < now() - interval '30 days';
  delete from public.csp_violations where last_seen < now() - interval '30 days';
  delete from public.bot_events where created_at < now() - interval '180 days';
  return true;
end;
$$;

comment on function public.observability_cleanup() is 'Deletes app_errors and csp_violations older than 30 days and bot_events older than 180 days. Runs at most once per day (returns false when it already ran). Callable by the service role only.';

revoke execute on function public.observability_cleanup() from public, anon, authenticated;
grant execute on function public.observability_cleanup() to service_role;
