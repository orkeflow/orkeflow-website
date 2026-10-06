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
