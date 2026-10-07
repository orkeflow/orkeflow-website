import "server-only";
import { signBody } from "./signing";

export type StartResult = { ok: true } | { ok: false; detail: string };

export function pipelineConfigured(): boolean {
  return Boolean(process.env.PIPELINE_START_URL && process.env.PIPELINE_WEBHOOK_SECRET);
}

/** Asks the engine to start a queued run. Only the run id leaves the site; the engine reads the lead from Supabase. */
export async function startRun(runId: string): Promise<StartResult> {
  if (!pipelineConfigured()) return { ok: false, detail: "pipeline_not_configured" };
  const body = JSON.stringify({ type: "orkeflow.pipeline.start", runId });
  try {
    const response = await fetch(process.env.PIPELINE_START_URL!, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Orkeflow-Signature": signBody(body, process.env.PIPELINE_WEBHOOK_SECRET!),
      },
      body,
      signal: AbortSignal.timeout(8000),
    });
    return response.ok ? { ok: true } : { ok: false, detail: `engine_status_${response.status}` };
  } catch (error) {
    return { ok: false, detail: `engine_${error instanceof Error ? error.name : "unknown"}` };
  }
}
