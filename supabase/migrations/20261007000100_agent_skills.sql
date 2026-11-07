-- Agent skills: what each agent has been given and whether it has learned it yet.
-- What an agent learned from a skill lives in public.memories, keyed "<skill_key>:<topic>".

create type public.skill_status as enum ('learning', 'learned');

create table public.agent_skills (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents (id) on delete cascade,
  skill_key text not null check (skill_key ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  source_url text check (source_url is null or source_url ~ '^https://'),
  status public.skill_status not null default 'learning',
  learned_at timestamptz,
  created_at timestamptz not null default now(),
  unique (agent_id, skill_key), -- also serves lookups by agent_id
  constraint agent_skills_learned_has_date check ((status = 'learned') = (learned_at is not null))
);

-- Internal like the rest of the agent workspace: staff only, for every operation.
alter table public.agent_skills enable row level security;
create policy agent_skills_internal on public.agent_skills for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));
