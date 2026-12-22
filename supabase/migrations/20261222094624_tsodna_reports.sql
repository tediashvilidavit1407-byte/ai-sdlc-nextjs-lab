-- Recorded from production (audit 2026-12-22 #1): applied 2026-12-22 09:46 UTC by the
-- separate "tsodna" quiz app (Vercel project tsodna), which shares this Supabase project
-- because both free-plan project slots are in use. Kept here so the repo matches the database.
-- Tsodna: anonymous error reports. Page can only call tsodna_report(); nobody can read via the API.
-- The owner reads rows in the Supabase dashboard (Table Editor -> tsodna_reports).
create table if not exists public.tsodna_reports (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  set_id text not null check (char_length(set_id) between 1 and 60),
  question_id text not null check (char_length(question_id) between 1 and 40),
  message text not null check (char_length(message) between 5 and 1000),
  app_version text check (char_length(app_version) <= 20),
  status text not null default 'new' check (status in ('new','fixed','rejected'))
);
comment on table public.tsodna_reports is 'Tsodna quiz: anonymous error reports about questions. No names, emails or IP addresses. Insert only through tsodna_report().';
alter table public.tsodna_reports enable row level security;
revoke all on public.tsodna_reports from anon, authenticated;
create index if not exists tsodna_reports_created_idx on public.tsodna_reports (created_at);

create or replace function public.tsodna_report(p_set text, p_question text, p_message text, p_version text default null, p_trap text default '')
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(p_trap,'') <> '' then return; end if;
  if p_question !~ '^[a-z0-9-]{1,40}$' or p_set !~ '^[a-z0-9-]{1,60}$' then
    raise exception 'bad input' using errcode = '22023';
  end if;
  if (select count(*) from public.tsodna_reports where created_at > now() - interval '1 day') >= 300 then
    raise exception 'daily limit' using errcode = '54000';
  end if;
  if (select count(*) from public.tsodna_reports where question_id = p_question and created_at > now() - interval '1 day') >= 20 then
    raise exception 'question limit' using errcode = '54000';
  end if;
  insert into public.tsodna_reports (set_id, question_id, message, app_version)
  values (p_set, p_question, left(btrim(p_message), 1000), left(p_version, 20));
end;
$$;
revoke all on function public.tsodna_report(text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.tsodna_report(text,text,text,text,text) to anon;
