-- 003 · Programs model per review (mentor): card fields = short_info, detail fields = long_info.
-- One row per program in `programs` (unique id + unique slug); one row per language in
-- `program_translations` holding that program's short and long information.

do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'program_translations' and column_name = 'summary') then
    alter table public.program_translations rename column summary to short_info;
  end if;
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'program_translations' and column_name = 'overview') then
    alter table public.program_translations rename column overview to long_info;
  end if;
end;
$$;

comment on table public.programs is 'Training programs: one row per program. id and slug are unique.';
comment on column public.programs.slug is 'Unique URL key: /[lang]/programs/[slug]';
comment on table public.program_translations is 'Per-language content of a program (ka, en, ru).';
comment on column public.program_translations.short_info is 'Card text: shown on program cards (list pages).';
comment on column public.program_translations.long_info is 'Detail text: shown on the program page (by slug).';
