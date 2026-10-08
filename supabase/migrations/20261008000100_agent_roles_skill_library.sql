-- Hiring an agent the way AgentSpace (github.com/Muratify/agentspace) hires an employee: a name, a
-- role it owns, a definition of done that produces evidence, the engine it runs on and the folder it
-- works in. Engine and workspace are labels only: this site never starts an agent.
-- One agent holds the lead seat: the one goals are handed to and that splits the work.
alter table public.agents
  add column owns text not null default '' check (char_length(owns) <= 300),
  add column definition_of_done text[] not null default '{}' check (cardinality(definition_of_done) <= 8),
  add column engine text not null default 'any' check (engine in ('claude-code', 'codex', 'any')),
  add column workspace text not null default '' check (char_length(workspace) <= 200),
  add column is_lead boolean not null default false;

create unique index agents_one_lead on public.agents ((true)) where is_lead;

-- The skill library: a skill is written once (a SKILL.md: name, a description that says *when* to
-- use it, steps, and a "done means" list) and given to any number of agents.
create table public.skills (
  id uuid primary key default gen_random_uuid(),
  skill_key text not null unique check (skill_key ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  description text not null check (char_length(btrim(description)) between 1 and 500),
  body_md text not null default '' check (char_length(body_md) <= 50000),
  done_means text[] not null default '{}' check (cardinality(done_means) <= 12),
  source_url text check (source_url is null or source_url ~ '^https://'),
  license text not null default '' check (char_length(license) <= 40),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.skills enable row level security;
create policy skills_internal on public.skills for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));

-- An agent's copy of a library skill points back at it, so "Yeniden öğret" reads the latest text.
-- Rows learned from a GitHub source or graphify keep skill_id null.
alter table public.agent_skills
  add column skill_id uuid references public.skills (id) on delete cascade;
create index agent_skills_skill_id_idx on public.agent_skills (skill_id);

alter table public.agent_skills drop constraint agent_skills_learn_via_check;
alter table public.agent_skills
  add constraint agent_skills_learn_via_check check (learn_via in ('source', 'graphify', 'library')),
  add constraint agent_skills_library_has_skill check ((learn_via = 'library') = (skill_id is not null));
