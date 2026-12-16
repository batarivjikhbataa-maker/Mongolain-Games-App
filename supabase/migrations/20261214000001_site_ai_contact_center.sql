-- Owner-managed site AI settings and contact-center access.
create table if not exists public.site_ai_settings (
  id smallint primary key default 1 check (id = 1),
  ai_enabled boolean not null default true,
  primary_provider text not null default 'gemini' check (primary_provider in ('gemini','openai')),
  fallback_provider text not null default 'openai' check (fallback_provider in ('gemini','openai','none')),
  gemini_fast_model text not null default 'gemini-4-hydrogen',
  gemini_standard_model text not null default 'gemini-4-hydrogen',
  gemini_complex_model text not null default 'gemini-4-hydrogen',
  openai_fast_model text not null default 'gpt-4o-mini',
  openai_standard_model text not null default 'gpt-4o-mini',
  openai_complex_model text not null default 'gpt-4o-mini',
  enable_web_search boolean not null default true,
  guest_daily_limit integer not null default 5 check (guest_daily_limit between 0 and 100),
  system_prompt text not null default '' check (char_length(system_prompt) <= 5000),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.site_ai_settings enable row level security;
grant select, insert, update on public.site_ai_settings to authenticated;
drop policy if exists "Owner manages site AI settings" on public.site_ai_settings;
create policy "Owner manages site AI settings" on public.site_ai_settings
for all to authenticated
using (public.is_staff(array['owner']))
with check (public.is_staff(array['owner']));
insert into public.site_ai_settings (id) values (1) on conflict (id) do nothing;

drop policy if exists "Staff update bug reports" on public.bug_reports;
create policy "Staff update bug reports" on public.bug_reports
for update to authenticated
using (public.is_staff(array['owner','admin','editor']))
with check (public.is_staff(array['owner','admin','editor']));

grant select, update on public.app_feedback to authenticated;
grant select, update on public.bug_reports to authenticated;
grant select, update on public.support_tickets to authenticated;
grant select, insert on public.support_ticket_replies to authenticated;
