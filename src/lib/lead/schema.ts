// Project request validation, shared by the browser form and the API route
// so both sides apply exactly the same rules (prd.md §7.7, §9.3).

export const LIMITS = {
  name: 120,
  email: 254,
  needMin: 20,
  need: 2000,
  site: 200,
  source: 200,
} as const;

export type LeadInput = {
  name: string;
  email: string;
  site: string; // optional
  need: string;
};

export type LeadField = keyof LeadInput;

/** Body sent to /api/lead. */
export type LeadPayload = LeadInput & {
  submissionId: string;
  startedAt: number;
  website: string; // honeypot, must stay empty
  source?: string;
  service?: string; // context from ?hizmet=, not a visible field
};

export type LeadErrors = Partial<Record<LeadField, string>>;

// Pragmatic e-mail check: something@domain.tld, no spaces. Personal domains are allowed.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const FIELD_ORDER: LeadField[] = ["name", "email", "site", "need"];

/**
 * Optional website: "" when empty, a normalised http(s) URL when valid, null otherwise.
 * "ornek.com" is accepted and stored as "https://ornek.com/".
 */
export function normalizeSite(value: string): string | null {
  const site = value.trim();
  if (!site) return "";
  if (/\s/.test(site)) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(site) ? site : `https://${site}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!/^[^.]+(\.[^.]+)+$/.test(url.hostname)) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function validateLead(input: LeadInput): LeadErrors {
  const errors: LeadErrors = {};
  const name = input.name.trim();
  const email = input.email.trim();
  const need = input.need.trim();
  const site = input.site.trim();

  if (!name) errors.name = "Adınızı ve soyadınızı yazın.";
  else if (name.length > LIMITS.name) errors.name = `Ad soyad en fazla ${LIMITS.name} karakter olabilir.`;

  if (!email) errors.email = "E-posta adresinizi yazın.";
  else if (email.length > LIMITS.email || !EMAIL_RE.test(email))
    errors.email = "E-posta adresi ad@sirket.com biçiminde olmalı.";

  if (site.length > LIMITS.site) errors.site = `Web adresi en fazla ${LIMITS.site} karakter olabilir.`;
  else if (normalizeSite(site) === null) errors.site = "Web adresi ornek.com ya da https://ornek.com biçiminde olmalı.";

  if (!need) errors.need = "Projenizi kısaca anlatın.";
  else if (need.length < LIMITS.needMin)
    errors.need = `Biraz daha ayrıntı ekleyin; en az ${LIMITS.needMin} karakter gerekli.`;
  else if (need.length > LIMITS.need) errors.need = `En fazla ${LIMITS.need} karakter yazabilirsiniz.`;

  return errors;
}
