-- Spec 009 / ADR-0004, PR A: site bot statistics and rate limiting. Additive only.
-- No chat text and no IP address is stored anywhere. Inserts happen only through the service role.

-- ---------------------------------------------------------------------------------------------
-- Anonymous usage statistics (what was asked about, never the text).
-- ---------------------------------------------------------------------------------------------
create table if not exists public.bot_events (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  locale      text not null check (locale in ('ka', 'en', 'ru')),
  intent      text not null check (intent ~ '^[a-z_]{1,40}$'),
  route       text not null check (route in ('rule', 'llm', 'handoff')),
  latency_ms  integer check (latency_ms >= 0)
);

comment on table public.bot_events is 'Anonymous site bot statistics: one row per answered message. Contains no chat text and no IP address.';
comment on column public.bot_events.locale is 'Language of the page the visitor used: ka, en or ru.';
comment on column public.bot_events.intent is 'Matched intent id (for example programs, pricing, unknown), never the visitor''s words.';
comment on column public.bot_events.route is 'How the answer was produced: rule (deterministic router), llm (language model fallback) or handoff (offered the contact form).';
comment on column public.bot_events.latency_ms is 'Server time spent answering, in milliseconds.';

create index if not exists bot_events_created_idx on public.bot_events (created_at desc);

alter table public.bot_events enable row level security;

drop policy if exists "Admins read bot events" on public.bot_events;
create policy "Admins read bot events" on public.bot_events for select to authenticated
  using ((select public.is_admin()));

-- Default Supabase grants are broad; keep only what is needed (least privilege, SEC-010).
revoke all on public.bot_events from anon, authenticated;
grant select on public.bot_events to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Rate limit counters, keyed by a salted hash (never the IP itself). Service role only.
-- ---------------------------------------------------------------------------------------------
create table if not exists public.bot_rate (
  key_hash      text primary key check (char_length(key_hash) = 64),
  window_start  timestamptz not null,
  hits          integer not null
);

comment on table public.bot_rate is 'Site bot rate limit counters. key_hash is an HMAC of the client address and the UTC date, so it cannot be reversed and rotates daily. Rows older than one day are deleted on each hit.';
comment on column public.bot_rate.key_hash is 'Hex HMAC-SHA256 of client address and UTC date (64 characters).';
comment on column public.bot_rate.window_start is 'Start of the current counting window.';
comment on column public.bot_rate.hits is 'Messages counted in the current window.';

alter table public.bot_rate enable row level security;
revoke all on public.bot_rate from anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Counts one message and says whether it is still within the limit.
-- ---------------------------------------------------------------------------------------------
create or replace function public.bot_rate_hit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_hits integer;
begin
  delete from public.bot_rate where window_start < now() - interval '1 day';

  insert into public.bot_rate as r (key_hash, window_start, hits)
  values (p_key, now(), 1)
  on conflict (key_hash) do update
    set window_start = case
          when r.window_start < now() - make_interval(secs => p_window_seconds) then now()
          else r.window_start
        end,
        hits = case
          when r.window_start < now() - make_interval(secs => p_window_seconds) then 1
          else r.hits + 1
        end
  returning r.hits into current_hits;

  return current_hits <= p_limit;
end;
$$;

comment on function public.bot_rate_hit(text, integer, integer) is 'Counts one site bot message for a hashed client key and returns true while the key is within p_limit messages per p_window_seconds. Callable by the service role only.';

revoke execute on function public.bot_rate_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.bot_rate_hit(text, integer, integer) to service_role;
