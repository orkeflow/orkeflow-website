import "server-only";
import { createHmac } from "node:crypto";
import { appendFile, mkdir, readFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { serviceOptions } from "@/content/services";
import type { LeadEstimate } from "./schema";

// A validated, normalised project request ready for storage or delivery.
export type LeadRecord = {
  requestId: string;
  submissionId: string;
  createdAt: string;
  sourcePage: string | null;
  service: string;
  name: string;
  email: string;
  company: string;
  tools: string;
  need: string;
  phone: string;
  budget: string;
  estimate: LeadEstimate | null;
};

export type DeliveryMode = "file" | "webhook" | "resend" | "none";

export type DeliveryResult =
  | { ok: true; status: "stored" | "delivered"; reference?: string }
  | { ok: false; code: "not_configured" | "delivery_failed"; detail: string };

const isProduction = process.env.NODE_ENV === "production";

/** Which adapter handles requests. Secrets are read here, on the server only. */
export function resolveDeliveryMode(): DeliveryMode {
  const explicit = process.env.LEAD_DELIVERY?.trim();
  if (explicit === "webhook" && process.env.LEAD_WEBHOOK_URL && process.env.LEAD_WEBHOOK_SECRET) return "webhook";
  if (explicit === "resend" && process.env.RESEND_API_KEY && process.env.LEAD_EMAIL_TO && process.env.LEAD_EMAIL_FROM)
    return "resend";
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
    localFile: mode === "file",
    development: !isProduction,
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
    `Şirket: ${lead.company}`,
    `Telefon: ${lead.phone || "-"}`,
    `İlgilenilen hizmet: ${serviceLabel(lead.service)}`,
    `Mevcut araçlar: ${lead.tools || "-"}`,
    `Bütçe / zamanlama: ${lead.budget || "-"}`,
    "",
    "İhtiyaç:",
    lead.need,
  ];
  if (lead.estimate) {
    lines.push(
      "",
      `Ziyaretçinin eklediği tahmin: ayda ${lead.estimate.repeats} tekrar, ${lead.estimate.current} dk → ${lead.estimate.next} dk, yaklaşık ${lead.estimate.hours} saat/ay (varsayıma dayalı).`,
    );
  }
  return lines.join("\n");
}

/** Looks for an already stored submission (file mode) so retries are not duplicated. */
export async function findStoredSubmission(submissionId: string): Promise<string | null> {
  if (resolveDeliveryMode() !== "file") return null;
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
  const signature = createHmac("sha256", process.env.LEAD_WEBHOOK_SECRET!).update(body).digest("hex");
  const response = await fetch(process.env.LEAD_WEBHOOK_URL!, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Orkeflow-Signature": `sha256=${signature}`,
      "Idempotency-Key": lead.submissionId,
    },
    body,
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return { ok: false, code: "delivery_failed", detail: `webhook_status_${response.status}` };
  return { ok: true, status: "delivered" };
}

async function deliverWithResend(lead: LeadRecord): Promise<DeliveryResult> {
  const to = process.env.LEAD_EMAIL_TO!.split(",").map((s) => s.trim()).filter(Boolean);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": lead.submissionId,
    },
    body: JSON.stringify({
      from: process.env.LEAD_EMAIL_FROM,
      to,
      reply_to: lead.email,
      subject: `Yeni proje talebi ${lead.requestId}: ${lead.company}`,
      text: asText(lead),
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return { ok: false, code: "delivery_failed", detail: `resend_status_${response.status}` };
  // Provider acceptance is only confirmed when it returns a message id.
  const data = (await response.json().catch(() => null)) as { id?: string } | null;
  if (!data?.id) return { ok: false, code: "delivery_failed", detail: "resend_missing_id" };
  return { ok: true, status: "delivered", reference: data.id };
}

export async function deliverLead(lead: LeadRecord): Promise<DeliveryResult> {
  const mode = resolveDeliveryMode();
  try {
    switch (mode) {
      case "file":
        return await deliverToFile(lead);
      case "webhook":
        return await deliverToWebhook(lead);
      case "resend":
        return await deliverWithResend(lead);
      default:
        return { ok: false, code: "not_configured", detail: "no_delivery_adapter" };
    }
  } catch (error) {
    const name = error instanceof Error ? error.name : "unknown";
    return { ok: false, code: "delivery_failed", detail: `${mode}_${name}` };
  }
}
