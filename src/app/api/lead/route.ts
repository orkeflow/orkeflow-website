import { isServiceOption, serviceOptions } from "@/content/services";
import { LIMITS, normalizeSite, validateLead, type LeadInput } from "@/lib/lead/schema";
import { deliverLead, findStoredSubmission, resolveDeliveryMode, type LeadRecord } from "@/lib/lead/delivery";
import { clientKey, completedRequestId, createRequestId, rateLimit, rememberSubmission } from "@/lib/lead/guard";

// Gmail'e iki istek (jeton + gönderim), her biri bir kez tekrar deneniyor; platformun 10 sn sınırı yetmiyor.
export const maxDuration = 60;

const MAX_BODY_BYTES = 16 * 1024;
const MIN_FILL_MS = 2000;
const UUID_RE = /^[0-9a-f-]{16,64}$/i;

type ApiResult = { status: number; body: Record<string, unknown>; headers?: Record<string, string> };

const inflight = new Map<string, Promise<ApiResult>>();

function json({ status, body, headers }: ApiResult) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function str(value: unknown, max: number) {
  return typeof value === "string" ? value.slice(0, max * 2) : "";
}

// Logs carry ids and outcome codes only, never form contents or contact details.
function log(event: string, data: Record<string, string | number | boolean | null>) {
  console.info(JSON.stringify({ event, ...data }));
}

async function handle(payload: Record<string, unknown>): Promise<ApiResult> {
  const input: LeadInput = {
    name: str(payload.name, LIMITS.name),
    email: str(payload.email, LIMITS.email),
    site: str(payload.site, LIMITS.site),
    need: str(payload.need, LIMITS.need),
  };
  const service = str(payload.service, 64);

  const errors = validateLead(input);
  if (Object.keys(errors).length > 0) {
    return {
      status: 422,
      body: { ok: false, code: "validation", message: "Bazı alanlar eksik veya hatalı.", errors },
    };
  }
  if (!isServiceOption(service)) {
    return { status: 422, body: { ok: false, code: "validation", message: "İlgilendiğiniz hizmeti seçin." } };
  }
  if (payload.kvkk !== true) {
    return { status: 422, body: { ok: false, code: "validation", message: "KVKK aydınlatma metnini onaylayın." } };
  }
  // The form no longer asks for a description; the chosen service stands in so the e-mails stay readable.
  const serviceLabel = serviceOptions.find((o) => o.value === service)?.label ?? service;
  const need = input.need.trim() || `İlgilendiği hizmet: ${serviceLabel}`;

  const submissionId = str(payload.submissionId, 64);
  const known = completedRequestId(submissionId) ?? (await findStoredSubmission(submissionId));
  if (known) {
    log("lead_duplicate", { requestId: known });
    return { status: 200, body: { ok: true, requestId: known, duplicate: true } };
  }

  const source = str(payload.source, LIMITS.source);
  const record: LeadRecord = {
    requestId: createRequestId(),
    submissionId,
    createdAt: new Date().toISOString(),
    sourcePage: source.startsWith("/") ? source : null,
    service,
    name: input.name.trim(),
    email: input.email.trim(),
    site: normalizeSite(input.site) ?? "",
    need,
    phone: str(payload.phone, 32).trim(),
    kvkk: true,
  };

  const result = await deliverLead(record);
  const mode = resolveDeliveryMode();

  if (!result.ok) {
    log("lead_delivery_failed", { requestId: record.requestId, mode, code: result.code, detail: result.detail });
    if (result.code === "not_configured") {
      return {
        status: 503,
        body: {
          ok: false,
          code: "not_configured",
          message:
            "Proje formu henüz bir teslimat kanalına bağlanmadı; talebiniz kaydedilmedi. Girdiğiniz bilgiler bu sayfada duruyor.",
        },
      };
    }
    return {
      status: 502,
      body: {
        ok: false,
        code: "delivery_failed",
        message:
          "Talebiniz şu anda iletilemedi ve kaydedilmedi. Girdiğiniz bilgiler bu sayfada duruyor; birkaç dakika sonra tekrar deneyin.",
      },
    };
  }

  rememberSubmission(submissionId, record.requestId);
  log("lead_accepted", { requestId: record.requestId, mode, status: result.status });
  return { status: 201, body: { ok: true, requestId: record.requestId, status: result.status } };
}

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return json({ status: 415, body: { ok: false, code: "unsupported", message: "Geçersiz istek biçimi." } });
  }
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) {
    return json({ status: 413, body: { ok: false, code: "too_large", message: "Gönderilen içerik çok uzun." } });
  }

  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
    return json({ status: 413, body: { ok: false, code: "too_large", message: "Gönderilen içerik çok uzun." } });
  }

  let payload: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("shape");
    payload = parsed as Record<string, unknown>;
  } catch {
    return json({ status: 400, body: { ok: false, code: "bad_json", message: "Geçersiz istek biçimi." } });
  }

  const limit = rateLimit(clientKey(request.headers));
  if (!limit.allowed) {
    return json({
      status: 429,
      body: {
        ok: false,
        code: "rate_limited",
        message: "Kısa sürede çok sayıda gönderim yapıldı. Birkaç dakika sonra tekrar deneyin; bilgileriniz bu sayfada duruyor.",
      },
      headers: { "Retry-After": String(limit.retryAfter) },
    });
  }

  // Basic spam checks: hidden field must stay empty, form must not be submitted instantly.
  const startedAt = typeof payload.startedAt === "number" ? payload.startedAt : 0;
  if (str(payload.website, 200).trim() !== "" || !startedAt || Date.now() - startedAt < MIN_FILL_MS) {
    log("lead_rejected_spam_check", { reason: "honeypot_or_timing" });
    return json({
      status: 400,
      body: {
        ok: false,
        code: "rejected",
        message: "Gönderim doğrulanamadı. Birkaç saniye bekleyip tekrar deneyin.",
      },
    });
  }

  const submissionId = str(payload.submissionId, 64);
  if (!UUID_RE.test(submissionId)) {
    return json({ status: 400, body: { ok: false, code: "bad_request", message: "Geçersiz istek biçimi." } });
  }

  // Concurrent retries with the same key share one delivery.
  let pending = inflight.get(submissionId);
  if (!pending) {
    pending = handle(payload).finally(() => inflight.delete(submissionId));
    inflight.set(submissionId, pending);
  }
  return json(await pending);
}
