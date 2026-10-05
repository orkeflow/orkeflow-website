import type { Database } from "@/lib/supabase/database.types";

export type AgentStatus = Database["public"]["Enums"]["agent_status"];

// Typed as a full Record so a new enum value in the database types fails typecheck until it gets a label.
export const AGENT_STATUS_LABEL: Record<AgentStatus, string> = {
  idle: "Boşta",
  working: "Çalışıyor",
  waiting_approval: "Onay bekliyor",
  blocked: "Engellendi",
  offline: "Çevrim dışı",
};
