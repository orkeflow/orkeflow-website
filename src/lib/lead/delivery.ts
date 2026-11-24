import "server-only";
import { appendFile, mkdir, readFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { serviceOptions } from "@/content/services";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { signBody } from "@/lib/pipeline/signing";
import { pipelineConfigured, startRun } from "@/lib/pipeline/start";

// A validated, normalised project request ready for storage or delivery.
export type LeadRecord = {
  requestId: string;
  submissionId: string;
  createdAt: string;
  sourcePage: string | null;
  service: string; // the chosen service; empty on requests from the old form
  name: string;
  email: string;
  site: string; // empty when not given
  need: string;
  phone?: string;
  kvkk?: boolean; // true when the KVKK aydınlatma metni box was ticked
};

export type DeliveryMode = "file" | "webhook" | "gmail" | "pipeline" | "none";

export type DeliveryResult =
  | { ok: true; status: "stored" | "delivered"; reference?: string }
  | { ok: false; code: "not_configured" | "delivery_failed"; detail: string };

const isProduction = process.env.NODE_ENV === "production";

/** Which adapter handles requests. Secrets are read here, on the server only. */
export function resolveDeliveryMode(): DeliveryMode {
  const explicit = process.env.LEAD_DELIVERY?.trim();
  if (explicit === "pipeline" && pipelineConfigured() && isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY)
    return "pipeline";
  if (explicit === "webhook" && process.env.LEAD_WEBHOOK_URL && process.env.LEAD_WEBHOOK_SECRET) return "webhook";
  if (explicit === "gmail" && gmailToken() && process.env.LEAD_EMAIL_TO && process.env.LEAD_EMAIL_FROM) return "gmail";
  if (explicit === "file" && (!isProduction || process.env.LEAD_FILE_ALLOW_PRODUCTION === "true")) return "file";
  // Development default: a real local record so the success state is truthful.
  if (!explicit && !isProduction) return "file";
  return "none";
}

/** Safe, secret-free description of the delivery setup for the UI. */
export function deliveryStatus() {
  const mode = resolveDeliveryMode();
  return {
    mode,
    configured: mode !== "none",
  };
}

// Always inside <app>/.data/; only the file name is configurable.
function leadFilePath() {
  const name = basename(process.env.LEAD_FILE_NAME?.trim() || "leads.jsonl");
  return join(process.cwd(), ".data", name);
}

function serviceLabel(value: string) {
  return serviceOptions.find((o) => o.value === value)?.label ?? value;
}

function asText(lead: LeadRecord) {
  const lines = [
    `Talep kimliği: ${lead.requestId}`,
    `Oluşturma zamanı: ${lead.createdAt}`,
    `Kaynak sayfa: ${lead.sourcePage ?? "-"}`,
    "",
    `Ad soyad: ${lead.name}`,
    `E-posta: ${lead.email}`,
    ...(lead.phone ? [`Telefon: ${lead.phone}`] : []),
    ...(lead.site ? [`Web sitesi: ${lead.site}`] : []),
    ...(lead.service ? [`İlgilendiği hizmet: ${serviceLabel(lead.service)}`] : []),
    ...(lead.kvkk ? ["KVKK aydınlatma metni onayı: Evet"] : []),
    "",
    "Talep:",
    lead.need,
  ];
  return lines.join("\n");
}

/** Looks for an already stored submission (file mode) so retries are not duplicated. */
export async function findStoredSubmission(submissionId: string): Promise<string | null> {
  const mode = resolveDeliveryMode();
  if (mode === "pipeline") {
    const { data } = await createSupabaseAdminClient()
      .from("leads")
      .select("request_id")
      .eq("submission_id", submissionId)
      .maybeSingle();
    return data?.request_id ?? null;
  }
  if (mode !== "file") return null;
  try {
    const content = await readFile(leadFilePath(), "utf8");
    for (const line of content.split("\n")) {
      if (!line.includes(submissionId)) continue;
      const parsed = JSON.parse(line) as Partial<LeadRecord>;
      if (parsed.submissionId === submissionId && parsed.requestId) return parsed.requestId;
    }
  } catch {
    // No file yet.
  }
  return null;
}

async function deliverToFile(lead: LeadRecord): Promise<DeliveryResult> {
  const file = leadFilePath();
  await mkdir(dirname(file), { recursive: true });
  await appendFile(file, `${JSON.stringify(lead)}\n`, "utf8");
  return { ok: true, status: "stored", reference: lead.requestId };
}

async function deliverToWebhook(lead: LeadRecord): Promise<DeliveryResult> {
  const body = JSON.stringify({ type: "orkeflow.lead.created", lead });
  const response = await fetch(process.env.LEAD_WEBHOOK_URL!, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Orkeflow-Signature": signBody(body, process.env.LEAD_WEBHOOK_SECRET!),
      "Idempotency-Key": lead.submissionId,
    },
    body,
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return { ok: false, code: "delivery_failed", detail: `webhook_status_${response.status}` };
  return { ok: true, status: "delivered" };
}

type GmailToken = { client_id: string; client_secret: string; refresh_token: string; token_uri?: string };

// GMAIL_TOKEN_JSON is the info@orkeflow.com Google grant (same shape as the agent centre's).
function gmailToken(): GmailToken | null {
  try {
    const t = JSON.parse(process.env.GMAIL_TOKEN_JSON ?? "") as Partial<GmailToken>;
    return t.client_id && t.client_secret && t.refresh_token ? (t as GmailToken) : null;
  } catch {
    return null;
  }
}

const oneLine = (value: string) => value.replace(/[\r\n]+/g, " ").trim();
const b64 = (value: string) => Buffer.from(value, "utf8").toString("base64");

function gmailRaw(lead: LeadRecord, from: string, to: string[]) {
  const subject = oneLine(`Yeni proje talebi ${lead.requestId}: ${lead.name}`);
  const message = [
    `From: ${oneLine(from)}`,
    `To: ${to.map(oneLine).join(", ")}`,
    `Reply-To: ${oneLine(lead.email)}`,
    `Subject: =?UTF-8?B?${b64(subject)}?=`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    b64(asText(lead)),
  ].join("\r\n");
  return Buffer.from(message, "utf8").toString("base64url");
}

async function deliverWithGmail(lead: LeadRecord): Promise<DeliveryResult> {
  const token = gmailToken()!;
  const to = process.env.LEAD_EMAIL_TO!.split(",").map((s) => s.trim()).filter(Boolean);
  const refreshed = await fetch(token.token_uri || "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: token.client_id,
      client_secret: token.client_secret,
      refresh_token: token.refresh_token,
      grant_type: "refresh_token",
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!refreshed.ok) return { ok: false, code: "delivery_failed", detail: `gmail_token_${refreshed.status}` };
  const access = ((await refreshed.json().catch(() => null)) as { access_token?: string } | null)?.access_token;
  if (!access) return { ok: false, code: "delivery_failed", detail: "gmail_token_missing" };

  const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { Authorization: `Bearer ${access}`, "Content-Type": "application/json" },
    body: JSON.stringify({ raw: gmailRaw(lead, process.env.LEAD_EMAIL_FROM!, to) }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return { ok: false, code: "delivery_failed", detail: `gmail_status_${response.status}` };
  // Provider acceptance is only confirmed when it returns a message id.
  const data = (await response.json().catch(() => null)) as { id?: string } | null;
  if (!data?.id) return { ok: false, code: "delivery_failed", detail: "gmail_missing_id" };
  await storeLeadCopy(lead);
  return { ok: true, status: "delivered", reference: data.id };
}

// The e-mail is the delivery; this copy only feeds /panel/talepler. A failure is logged by request
// id and never turns a sent e-mail into an error. No run is opened: nothing processes it.
async function storeLeadCopy(lead: LeadRecord): Promise<void> {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  try {
    const { error } = await createSupabaseAdminClient().from("leads").insert({
      request_id: lead.requestId,
      submission_id: lead.submissionId,
      name: lead.name,
      email: lead.email,
      site: lead.site,
      need: lead.need,
      service: lead.service,
      source_page: lead.sourcePage,
      phone: lead.phone || null,
    });
    // 23505: the same submission was already stored by an earlier attempt.
    if (error && error.code !== "23505")
      console.info(JSON.stringify({ event: "lead_copy_failed", requestId: lead.requestId, code: error.code }));
  } catch (error) {
    console.info(JSON.stringify({ event: "lead_copy_failed", requestId: lead.requestId, code: error instanceof Error ? error.name : "unknown" }));
  }
}

// The lead counts as received once it is stored with its queued run. Starting the engine is best
// effort: a run the engine never heard of waits on /panel/talepler for a restart.
async function deliverToPipeline(lead: LeadRecord): Promise<DeliveryResult> {
  const { data: runId, error } = await createSupabaseAdminClient().rpc("create_lead_run", {
    p_request_id: lead.requestId,
    p_submission_id: lead.submissionId,
    p_name: lead.name,
    p_email: lead.email,
    p_site: lead.site,
    p_need: lead.need,
    p_service: lead.service,
    p_source_page: lead.sourcePage ?? undefined,
    p_phone: lead.phone || undefined,
  });
  if (error || typeof runId !== "string")
    return { ok: false, code: "delivery_failed", detail: `pipeline_store_${error?.code ?? "no_run"}` };
  const started = await startRun(runId);
  if (!started.ok) console.info(JSON.stringify({ event: "pipeline_start_deferred", runId, detail: started.detail }));
  return { ok: true, status: "stored", reference: runId };
}

export async function deliverLead(lead: LeadRecord): Promise<DeliveryResult> {
  const mode = resolveDeliveryMode();
  try {
    switch (mode) {
      case "file":
        return await deliverToFile(lead);
      case "webhook":
        return await deliverToWebhook(lead);
      case "gmail":
        return await deliverWithGmail(lead);
      case "pipeline":
        return await deliverToPipeline(lead);
      default:
        return { ok: false, code: "not_configured", detail: "no_delivery_adapter" };
    }
  } catch (error) {
    const name = error instanceof Error ? error.name : "unknown";
    return { ok: false, code: "delivery_failed", detail: `${mode}_${name}` };
  }
}
