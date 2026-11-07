-- Agents and skills are added from the panel, so a skill records how it is learned:
--   source:   the panel reads the skill's GitHub README and keeps its topics as memories.
--   graphify: learned locally from a graphify run (`npm run agent:learn`); the panel never overwrites it.
alter table public.agent_skills
  add column learn_via text not null default 'source' check (learn_via in ('source', 'graphify'));

update public.agent_skills set learn_via = 'graphify' where skill_key = 'graphify';

-- `npm run agent:learn --agent <mascot_key>` finds an agent by its key, so a key names one agent only.
create unique index agents_mascot_key_key on public.agents (mascot_key);
