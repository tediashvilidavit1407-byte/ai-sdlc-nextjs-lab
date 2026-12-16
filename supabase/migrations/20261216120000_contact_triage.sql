-- Spec 009 / ADR-0004, PR B: deterministic triage of contact requests. Additive only.
-- The columns are nullable: rows created before this migration stay untriaged (the admin inbox
-- computes the same values on the fly for them). Inserts stay server-only (service role); admins
-- already have select on the whole table (20261207200000_contact_requests_admin.sql, table-level
-- grant), so no new grants are needed for these columns.

alter table public.contact_requests
  add column if not exists category text
    check (category in ('program_inquiry', 'registration', 'partnership', 'media', 'other')),
  add column if not exists priority text
    check (priority in ('high', 'normal')),
  add column if not exists detected_lang text
    check (detected_lang in ('ka', 'en', 'ru'));

comment on column public.contact_requests.category is 'Topic of the request found by the deterministic classifier: program_inquiry, registration, partnership, media or other. Null for rows created before triage existed.';
comment on column public.contact_requests.priority is 'high when an organisation or a program is named or the request is about a partnership, otherwise normal. Null for old rows.';
comment on column public.contact_requests.detected_lang is 'Language of the message text by script (ka, en or ru); may differ from the page language in locale. Null for old rows.';

-- Open-request count for the admin nav badge and the default "open" inbox list.
create index if not exists contact_requests_open_idx
  on public.contact_requests (created_at desc)
  where handled_at is null;
