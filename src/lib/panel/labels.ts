import type { Role } from "@/lib/auth/access";
import type { Database } from "@/lib/supabase/database.types";

export type AgentStatus = Database["public"]["Enums"]["agent_status"];
export type SkillStatus = Database["public"]["Enums"]["skill_status"];

export const SKILL_STATUS_LABEL: Record<SkillStatus, string> = {
  learning: "Öğreniyor",
  learned: "Öğrendi",
};

// Typed as a full Record so a new enum value in the database types fails typecheck until it gets a label.
export const AGENT_STATUS_LABEL: Record<AgentStatus, string> = {
  idle: "Boşta",
  working: "Çalışıyor",
  waiting_approval: "Onay bekliyor",
  blocked: "Engellendi",
  offline: "Çevrim dışı",
};

// Same pattern for the three account roles, so the sidebar, the invite form and the role forms
// cannot drift apart: every role has exactly one label, and a new role fails typecheck until it gets one.
export const ROLE_LABEL: Record<Role, string> = {
  owner: "Ajans sahibi",
  team: "Ekip",
  client: "Müşteri",
};

export type PipelineStatus = Database["public"]["Enums"]["pipeline_status"];
export type StepStatus = Database["public"]["Enums"]["step_status"];
export type PipelineAgent = Database["public"]["Enums"]["pipeline_agent"];

export const PIPELINE_STATUS_LABEL: Record<PipelineStatus, string> = {
  queued: "Sırada",
  running: "Çalışıyor",
  succeeded: "Tamamlandı",
  failed: "Başarısız",
};

export const STEP_STATUS_LABEL: Record<StepStatus, string> = {
  running: "Çalışıyor",
  succeeded: "Tamam",
  failed: "Hata",
  skipped: "Atlandı",
};

export const PIPELINE_AGENT_LABEL: Record<PipelineAgent, string> = {
  intake: "Giriş ve doğrulama",
  scout: "Keşif ve tarama",
  analyst: "Süreç analisti",
  builder: "Prototip üretici",
};
