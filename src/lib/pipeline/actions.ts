"use server";

import { revalidatePath } from "next/cache";
import { INTERNAL_ROLES } from "@/lib/auth/access";
import type { FormState } from "@/lib/auth/actions";
import { userWithRole } from "@/lib/auth/dal";
import { isUuid } from "@/lib/agents/validation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { startRun } from "./start";

// Runs as the signed-in user, so the pipeline_runs RLS policy (staff only) applies on top of the role check.
const DENIED: FormState = { error: "Bu işlem için yetkiniz yok." };
// The engine's run_pipeline timeout is 30 minutes; a run "running" longer than this was killed without
// a chance to record it, and may be started again.
const STALE_MS = 35 * 60_000;

/** Starts a lead's pipeline again: a run the engine never picked up is re-sent, otherwise a new run is queued. */
export async function restartRun(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await userWithRole(INTERNAL_ROLES))) return DENIED;
  const leadId = String(formData.get("leadId") ?? "");
  if (!isUuid(leadId)) return { error: "Talep bulunamadı." };

  const supabase = await createSupabaseServerClient();
  const { data: latest, error: readError } = await supabase
    .from("pipeline_runs")
    .select("id, status, created_at, started_at")
    .eq("lead_id", leadId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (readError) return { error: "Çalışma okunamadı. Tekrar deneyin." };

  if (latest?.status === "running" && Date.now() - Date.parse(latest.started_at ?? latest.created_at) < STALE_MS)
    return { error: "Bu talep için bir çalışma zaten sürüyor." };

  let runId = latest?.status === "queued" ? latest.id : null;
  if (!runId) {
    const { data: created, error } = await supabase.from("pipeline_runs").insert({ lead_id: leadId }).select("id").single();
    if (error || !created) return { error: "Yeni çalışma oluşturulamadı. Tekrar deneyin." };
    runId = created.id;
  }

  const started = await startRun(runId);
  revalidatePath("/panel/talepler");
  revalidatePath("/panel/talepler/[id]", "page");
  if (!started.ok) return { error: "Motor şu anda yanıt vermiyor; çalışma sırada bekliyor." };
  return { notice: "Çalışma başlatıldı." };
}
