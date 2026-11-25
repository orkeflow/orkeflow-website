import "server-only";
import { appendFile, mkdir, readFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { serviceOptions } from "@/content/services";
import { addLeadToNotion } from "./notion";
import { signBody } from "./signing";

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

export type DeliveryMode = "file" | "webhook" | "gmail" | "none";

export type DeliveryResult =
  | { ok: true; status: "stored" | "delivered"; reference?: string }
  | { ok: false; code: "not_configured" | "delivery_failed"; detail: string };

const isProduction = process.env.NODE_ENV === "production";

/** Which adapter handles requests. Secrets are read here, on the server only. */
export function resolveDeliveryMode(): DeliveryMode {
  const explicit = process.env.LEAD_DELIVERY?.trim();
  if (explicit === "webhook" && process.env.LEAD_WEBHOOK_URL && process.env.LEAD_WEBHOOK_SECRET) return "webhook";
  if (explicit === "gmail" && gmailToken() && process.env.LEAD_EMAIL_FROM) return "gmail";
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

/** Ziyaretçiye giden metin: talebin alındığını söyler ve verdiği bilgileri özetler. Sahibi gizli kopya (Bcc) alır. */
function asText(lead: LeadRecord) {
  const ilkAd = lead.name.trim().split(/\s+/)[0] || lead.name;
  const lines = [
    `Merhaba ${ilkAd},`,
    "",
    `Talebiniz bize ulaştı. Talep numaranız: ${lead.requestId}`,
    "En kısa sürede sizinle iletişime geçeceğiz.",
    "",
    "Bize verdiğiniz bilgiler:",
    `Ad soyad: ${lead.name}`,
    `E-posta: ${lead.email}`,
    ...(lead.phone ? [`Telefon: ${lead.phone}`] : []),
    ...(lead.site ? [`Web sitesi: ${lead.site}`] : []),
    ...(lead.service ? [`İlgilendiğiniz hizmet: ${serviceLabel(lead.service)}`] : []),
  ];
  // Ziyaretçi bir şey yazmadıysa talep alanı hizmet adıyla doldurulur; onu ikinci kez yazmayız.
  const varsayilanTalep = lead.service ? `İlgilendiği hizmet: ${serviceLabel(lead.service)}` : "";
  if (lead.need && lead.need !== varsayilanTalep) lines.push("", "Talebiniz:", lead.need);
  lines.push("", "Sorunuz olursa bu e-postayı yanıtlamanız yeterli.", "", "Orkeflow", "https://orkeflow.com");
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

// GMAIL_TOKEN_JSON is the info@orkeflow.com Google grant.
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

// Mail formu dolduran kişiye gider; LEAD_EMAIL_TO adresleri gizli kopya alır (ziyaretçi görmez).
function gmailRaw(lead: LeadRecord, from: string, bcc: string[]) {
  const subject = oneLine(`Talebiniz alındı: ${lead.requestId}`);
  const message = [
    `From: ${oneLine(from)}`,
    `To: ${oneLine(lead.email)}`,
    ...(bcc.length ? [`Bcc: ${bcc.map(oneLine).join(", ")}`] : []),
    `Subject: =?UTF-8?B?${b64(subject)}?=`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    b64(asText(lead)),
  ].join("\r\n");
  return Buffer.from(message, "utf8").toString("base64url");
}

// Google bazen ilk istekte yavaş kalıyor (canlıda 2026-11-26 gmail_TimeoutError); süre doluysa bir kez daha denenir.
async function fetchWithRetry(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
    } catch (error) {
      const name = error instanceof Error ? error.name : "";
      if (attempt === 0 && (name === "TimeoutError" || name === "AbortError")) continue;
      throw error;
    }
  }
}

async function deliverWithGmail(lead: LeadRecord): Promise<DeliveryResult> {
  const token = gmailToken()!;
  // LEAD_EMAIL_TO: gizli kopya alacak adresler (virgülle). Boşsa ya da adres içermiyorsa kopya gitmez.
  const to = (process.env.LEAD_EMAIL_TO ?? "").split(",").map((s) => s.trim()).filter((s) => s.includes("@"));
  const refreshed = await fetchWithRetry(token.token_uri || "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: token.client_id,
      client_secret: token.client_secret,
      refresh_token: token.refresh_token,
      grant_type: "refresh_token",
    }),
  }, 15000);
  if (!refreshed.ok) return { ok: false, code: "delivery_failed", detail: `gmail_token_${refreshed.status}` };
  const access = ((await refreshed.json().catch(() => null)) as { access_token?: string } | null)?.access_token;
  if (!access) return { ok: false, code: "delivery_failed", detail: "gmail_token_missing" };

  const response = await fetchWithRetry("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { Authorization: `Bearer ${access}`, "Content-Type": "application/json" },
    body: JSON.stringify({ raw: gmailRaw(lead, process.env.LEAD_EMAIL_FROM!, to) }),
  }, 20000);
  if (!response.ok) return { ok: false, code: "delivery_failed", detail: `gmail_status_${response.status}` };
  // Provider acceptance is only confirmed when it returns a message id.
  const data = (await response.json().catch(() => null)) as { id?: string } | null;
  if (!data?.id) return { ok: false, code: "delivery_failed", detail: "gmail_missing_id" };
  await addLeadToNotion(lead);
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
      case "gmail":
        return await deliverWithGmail(lead);
      default:
        return { ok: false, code: "not_configured", detail: "no_delivery_adapter" };
    }
  } catch (error) {
    const name = error instanceof Error ? error.name : "unknown";
    return { ok: false, code: "delivery_failed", detail: `${mode}_${name}` };
  }
}
