// Analytics event contract (prd.md §9.6). Measurement is off by default:
// track() does nothing until NEXT_PUBLIC_ANALYTICS_ENABLED=true AND the
// visitor has granted consent. No third-party script is bundled; when a
// provider is chosen it reads events from window.dataLayer.
//
// Never pass names, e-mail addresses, phone numbers, free text or URLs
// with personal data. Only the whitelisted keys below are forwarded.

export type AnalyticsEvent =
  | "cta_project_click"
  | "service_view"
  | "scenario_view"
  | "video_play"
  | "workflow_example_complete"
  | "estimator_complete"
  | "lead_form_start"
  | "lead_form_submit_success"
  | "lead_form_submit_error";

type SafeProps = {
  source?: string;
  service?: string;
  scenario?: string;
  sample?: string;
  error?: string;
};

const ALLOWED_KEYS: (keyof SafeProps)[] = ["source", "service", "scenario", "sample", "error"];

export const CONSENT_COOKIE = "orkeflow_consent";
export type ConsentValue = "granted" | "denied";

export const analyticsEnabled = process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === "true";

export function readConsent(): ConsentValue | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${CONSENT_COOKIE}=(granted|denied)`));
  return (match?.[1] as ConsentValue | undefined) ?? null;
}

export function writeConsent(value: ConsentValue) {
  const maxAge = 60 * 60 * 24 * 180;
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${value}; Max-Age=${maxAge}; Path=/; SameSite=Lax${secure}`;
  window.dispatchEvent(new CustomEvent("orkeflow:consent", { detail: value }));
}

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

export function track(event: AnalyticsEvent, props: SafeProps = {}) {
  if (!analyticsEnabled || typeof window === "undefined") return;
  if (readConsent() !== "granted") return;
  const safe: Record<string, string> = {};
  for (const key of ALLOWED_KEYS) {
    const value = props[key];
    if (typeof value === "string" && value.length <= 64) safe[key] = value;
  }
  window.dataLayer = window.dataLayer ?? [];
  window.dataLayer.push({ event, ...safe });
}
