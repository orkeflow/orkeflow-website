-- Lead pipeline, sub-project 1: leads from the site's project form and the agent runs over them.
-- Staff read everything through is_internal(); the site (service role) and the engine write.
create type public.pipeline_status as enum ('queued', 'running', 'succeeded', 'failed');
create type public.step_status as enum ('running', 'succeeded', 'failed', 'skipped');
create type public.pipeline_agent as enum ('intake', 'scout', 'analyst', 'builder');

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  request_id text not null unique,
  submission_id text not null unique,
  name text not null,
  email text not null,
  site text not null default '',
  need text not null,
  service text not null default '',
  source_page text,
  created_at timestamptz not null default now()
);
create index leads_created_at_idx on public.leads (created_at desc);

create table public.pipeline_runs (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  status public.pipeline_status not null default 'queued',
  error text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
create index pipeline_runs_lead_id_idx on public.pipeline_runs (lead_id, created_at desc);

create table public.pipeline_steps (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.pipeline_runs (id) on delete cascade,
  agent public.pipeline_agent not null,
  status public.step_status not null,
  output jsonb not null default '{}',
  error text,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  unique (run_id, agent)
);

create table public.lead_pages (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.pipeline_runs (id) on delete cascade,
  url text not null,
  title text not null default '',
  markdown text not null default '' check (char_length(markdown) <= 20000),
  created_at timestamptz not null default now()
);
create index lead_pages_run_id_idx on public.lead_pages (run_id);

alter table public.leads enable row level security;
alter table public.pipeline_runs enable row level security;
alter table public.pipeline_steps enable row level security;
alter table public.lead_pages enable row level security;

create policy leads_internal on public.leads for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));
create policy pipeline_runs_internal on public.pipeline_runs for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));
create policy pipeline_steps_internal on public.pipeline_steps for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));
create policy lead_pages_internal on public.lead_pages for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));

-- The form's single write: a lead and its first run together, so a lead never exists without a run.
create function public.create_lead_run(
  p_request_id text, p_submission_id text, p_name text, p_email text,
  p_site text, p_need text, p_service text, p_source_page text default null
) returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  v_lead uuid;
  v_run uuid;
begin
  insert into public.leads (request_id, submission_id, name, email, site, need, service, source_page)
  values (p_request_id, p_submission_id, p_name, p_email, p_site, p_need, p_service, p_source_page)
  returning id into v_lead;
  insert into public.pipeline_runs (lead_id) values (v_lead) returning id into v_run;
  return v_run;
end $$;

revoke execute on function public.create_lead_run(text, text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.create_lead_run(text, text, text, text, text, text, text, text) to service_role;
