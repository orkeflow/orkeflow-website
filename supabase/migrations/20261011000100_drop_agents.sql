-- The panel's agent office, skill library and agent memory are removed; a new system replaces them.
-- Projects, deliverables, client approvals and the lead pipeline stay.
drop table if exists public.agent_skills, public.skills, public.memories, public.reports,
  public.approvals, public.agent_tasks, public.activity_log, public.agents cascade;
drop type if exists public.skill_status, public.agent_status, public.task_status, public.approval_decision;
