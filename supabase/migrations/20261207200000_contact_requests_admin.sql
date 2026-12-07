-- Admin inbox for contact requests: admins read them and mark them handled.
-- Inserts stay server-only (service role, see 20261207170000_least_privilege.sql).

alter table public.contact_requests add column if not exists handled_at timestamptz;
comment on column public.contact_requests.handled_at is 'When an administrator marked the request as handled.';

create index if not exists contact_requests_created_idx on public.contact_requests (created_at desc);

drop policy if exists "Admins read contact requests" on public.contact_requests;
create policy "Admins read contact requests" on public.contact_requests for select to authenticated
  using ((select public.is_admin()));

drop policy if exists "Admins mark contact requests handled" on public.contact_requests;
create policy "Admins mark contact requests handled" on public.contact_requests for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

grant select on public.contact_requests to authenticated;
grant update (handled_at) on public.contact_requests to authenticated;
