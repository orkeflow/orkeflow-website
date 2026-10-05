// Project request validation, shared by the browser form and the API route
// so both sides apply exactly the same rules (prd.md §7.7, §9.3).

export const LIMITS = {
  name: 120,
  email: 254,
  needMin: 20,
  need: 2000,
  source: 200,
} as const;

export type LeadInput = {
  name: string;
  email: string;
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

export const FIELD_ORDER: LeadField[] = ["name", "email", "need"];

export function validateLead(input: LeadInput): LeadErrors {
  const errors: LeadErrors = {};
  const name = input.name.trim();
  const email = input.email.trim();
  const need = input.need.trim();

  if (!name) errors.name = "Adınızı ve soyadınızı yazın.";
  else if (name.length > LIMITS.name) errors.name = `Ad soyad en fazla ${LIMITS.name} karakter olabilir.`;

  if (!email) errors.email = "E-posta adresinizi yazın.";
  else if (email.length > LIMITS.email || !EMAIL_RE.test(email))
    errors.email = "E-posta adresi ad@sirket.com biçiminde olmalı.";

  if (!need) errors.need = "Projenizi kısaca anlatın.";
  else if (need.length < LIMITS.needMin)
    errors.need = `Biraz daha ayrıntı ekleyin; en az ${LIMITS.needMin} karakter gerekli.`;
  else if (need.length > LIMITS.need) errors.need = `En fazla ${LIMITS.need} karakter yazabilirsiniz.`;

  return errors;
}
