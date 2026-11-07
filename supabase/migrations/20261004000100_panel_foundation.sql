-- Panel foundation: roles, client organisations, internal agent workspace, client deliverables.
-- Authorisation lives here (RLS); application checks are an extra layer, not the only one.

create type public.user_role as enum ('owner', 'team', 'client');
create type public.agent_status as enum ('idle', 'working', 'waiting_approval', 'blocked', 'offline');
create type public.task_status as enum ('todo', 'in_progress', 'waiting_approval', 'done', 'cancelled');
create type public.approval_decision as enum ('pending', 'approved', 'rejected');
create type public.project_status as enum ('active', 'paused', 'completed');
create type public.client_approval_status as enum ('pending', 'approved', 'changes_requested');

-- Organisations (client companies) ------------------------------------------
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  created_at timestamptz not null default now()
);

-- Profiles: one per auth user; the single source of truth for role ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '' check (char_length(full_name) <= 120),
  role public.user_role not null,
  org_id uuid references public.organizations (id) on delete restrict,
  created_at timestamptz not null default now(),
  -- Clients always belong to exactly one organisation; staff never do.
  constraint profiles_client_has_org check ((role = 'client') = (org_id is not null))
);
create index profiles_org_id_idx on public.profiles (org_id);

-- Role helpers. SECURITY DEFINER so policies can read profiles without recursing into its RLS.
create function public.app_role() returns public.user_role
language sql stable security definer set search_path = ''
as $$ select role from public.profiles where id = auth.uid() $$;

create function public.app_org() returns uuid
language sql stable security definer set search_path = ''
as $$ select org_id from public.profiles where id = auth.uid() $$;

create function public.is_internal() returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce((select role in ('owner', 'team') from public.profiles where id = auth.uid()), false) $$;

revoke execute on function public.app_role(), public.app_org(), public.is_internal() from public, anon;
grant execute on function public.app_role(), public.app_org(), public.is_internal() to authenticated;

-- Internal workspace ---------------------------------------------------------
create table public.agents (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  title text not null default '',
  mascot_key text not null,
  desk_slot smallint not null unique check (desk_slot between 0 and 15),
  status public.agent_status not null default 'idle',
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  status public.project_status not null default 'active',
  created_at timestamptz not null default now()
);
create index projects_org_id_idx on public.projects (org_id);

create table public.agent_tasks (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  detail text not null default '',
  status public.task_status not null default 'todo',
  due_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index agent_tasks_agent_id_idx on public.agent_tasks (agent_id);

create table public.approvals (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.agent_tasks (id) on delete cascade,
  requested_by uuid references public.profiles (id) on delete set null,
  decision public.approval_decision not null default 'pending',
  decided_by uuid references public.profiles (id) on delete set null,
  note text not null default '',
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index approvals_task_id_idx on public.approvals (task_id);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents (id) on delete cascade,
  task_id uuid references public.agent_tasks (id) on delete set null,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  body_md text not null default '',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index reports_agent_id_idx on public.reports (agent_id);

create table public.memories (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents (id) on delete cascade,
  key text not null check (char_length(btrim(key)) between 1 and 120),
  content text not null default '',
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (agent_id, key)
);

create table public.activity_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  agent_id uuid references public.agents (id) on delete set null,
  action text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Client-facing records (separate from internal approvals by design) -------
create table public.deliverables (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  url text check (url is null or url ~ '^https://'),
  delivered_at timestamptz not null default now()
);
create index deliverables_project_id_idx on public.deliverables (project_id);

create table public.client_approval_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  body text not null default '',
  status public.client_approval_status not null default 'pending',
  response_note text not null default '',
  responded_by uuid references public.profiles (id) on delete set null,
  responded_at timestamptz,
  created_at timestamptz not null default now()
);
create index client_approval_requests_project_id_idx on public.client_approval_requests (project_id);

-- Row level security ---------------------------------------------------------
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.agents enable row level security;
alter table public.agent_tasks enable row level security;
alter table public.approvals enable row level security;
alter table public.reports enable row level security;
alter table public.memories enable row level security;
alter table public.activity_log enable row level security;
alter table public.projects enable row level security;
alter table public.deliverables enable row level security;
alter table public.client_approval_requests enable row level security;

-- Internal tables: staff only, for every operation. Clients and anon match no policy.
create policy agents_internal on public.agents for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));
create policy agent_tasks_internal on public.agent_tasks for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));
create policy approvals_internal on public.approvals for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));
create policy reports_internal on public.reports for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));
create policy memories_internal on public.memories for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));
create policy activity_log_internal on public.activity_log for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));

-- Organisations: staff see all, a client sees its own; only the owner changes them.
create policy organizations_read on public.organizations for select to authenticated
  using ((select public.is_internal()) or id = (select public.app_org()));
create policy organizations_owner_write on public.organizations for all to authenticated
  using ((select public.app_role()) = 'owner') with check ((select public.app_role()) = 'owner');

-- Profiles: everyone reads their own row, staff read all. Only the owner edits,
-- and never their own row (no self-demotion, no lockout). Inserts go through the service role.
create policy profiles_read on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_internal()));
create policy profiles_owner_update on public.profiles for update to authenticated
  using ((select public.app_role()) = 'owner' and id <> (select auth.uid()))
  with check ((select public.app_role()) = 'owner' and id <> (select auth.uid()));

-- Client records: staff manage all; a client only reads rows of its own organisation.
create policy projects_read on public.projects for select to authenticated
  using ((select public.is_internal()) or org_id = (select public.app_org()));
create policy projects_internal_write on public.projects for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));

create policy deliverables_read on public.deliverables for select to authenticated
  using ((select public.is_internal()) or exists (
    select 1 from public.projects p where p.id = project_id and p.org_id = (select public.app_org())));
create policy deliverables_internal_write on public.deliverables for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));

create policy client_approval_requests_read on public.client_approval_requests for select to authenticated
  using ((select public.is_internal()) or exists (
    select 1 from public.projects p where p.id = project_id and p.org_id = (select public.app_org())));
create policy client_approval_requests_internal_write on public.client_approval_requests for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));
