import "server-only";
import { randomBytes } from "node:crypto";

// In-memory protections. They hold per server instance (per Worker isolate on Cloudflare),
// so a Cloudflare rate limiting rule on /api/lead is the real limit; this is the fallback.

const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;
const hits = new Map<string, number[]>();

export function rateLimit(key: string, now = Date.now()): { allowed: boolean; retryAfter: number } {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) {
    hits.set(key, recent);
    return { allowed: false, retryAfter: Math.ceil((WINDOW_MS - (now - recent[0])) / 1000) };
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    for (const [k, list] of hits) if (list.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
  }
  return { allowed: true, retryAfter: 0 };
}

/** Completed submissions by idempotency key → request id. */
const completed = new Map<string, string>();

export function rememberSubmission(submissionId: string, requestId: string) {
  completed.set(submissionId, requestId);
  if (completed.size > 2000) completed.delete(completed.keys().next().value!);
}

export function completedRequestId(submissionId: string) {
  return completed.get(submissionId) ?? null;
}

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/** Short, human-readable request id, e.g. ORK-20261003-7F3K9Q. */
export function createRequestId(now = new Date()) {
  const date = now.toISOString().slice(0, 10).replace(/-/g, "");
  const bytes = randomBytes(6);
  let suffix = "";
  for (const b of bytes) suffix += ALPHABET[b % ALPHABET.length];
  return `ORK-${date}-${suffix}`;
}

export function clientKey(headers: Headers) {
  // Cloudflare sets cf-connecting-ip to the real visitor address; it cannot be spoofed through the proxy.
  const cloudflare = headers.get("cf-connecting-ip")?.trim();
  if (cloudflare) return cloudflare;
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip") || "unknown";
}
