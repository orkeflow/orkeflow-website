import type { Role } from "@/lib/auth/access";
import type { Database } from "@/lib/supabase/database.types";

// Typed as full Records so the sidebar, the invite form and the role forms cannot drift apart:
// every role (and enum value) has exactly one label, and a new one fails typecheck until it gets one.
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
