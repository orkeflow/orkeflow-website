// Project request validation, shared by the browser form and the API route
// so both sides apply exactly the same rules (prd.md §7.7, §9.3).

import { serviceOptions } from "@/content/services";

export const LIMITS = {
  name: 120,
  email: 254,
  company: 160,
  tools: 500,
  needMin: 20,
  need: 2000,
  phone: 30,
  budget: 300,
  source: 200,
} as const;

export const SERVICE_VALUES = serviceOptions.map((o) => o.value) as string[];

export type LeadInput = {
  name: string;
  email: string;
  company: string;
  service: string;
  tools: string;
  need: string;
  phone: string;
  budget: string;
};

export type LeadField = keyof LeadInput;

export type LeadEstimate = { repeats: number; current: number; next: number; hours: number };

/** Body sent to /api/lead. */
export type LeadPayload = LeadInput & {
  submissionId: string;
  startedAt: number;
  website: string; // honeypot, must stay empty
  source?: string;
  estimate?: LeadEstimate | null;
};

export type LeadErrors = Partial<Record<LeadField, string>>;

// Pragmatic e-mail check: something@domain.tld, no spaces. Personal domains are allowed.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// International phone: digits with optional +, spaces, dots, dashes, parentheses.
const PHONE_CHARS_RE = /^\+?[\d\s().-]+$/;

export const FIELD_ORDER: LeadField[] = ["name", "email", "company", "service", "tools", "need", "phone", "budget"];

export function validateLead(input: LeadInput): LeadErrors {
  const errors: LeadErrors = {};
  const name = input.name.trim();
  const email = input.email.trim();
  const company = input.company.trim();
  const need = input.need.trim();
  const phone = input.phone.trim();

  if (!name) errors.name = "Adınızı ve soyadınızı yazın.";
  else if (name.length > LIMITS.name) errors.name = `Ad soyad en fazla ${LIMITS.name} karakter olabilir.`;

  if (!email) errors.email = "İş e-posta adresinizi yazın.";
  else if (email.length > LIMITS.email || !EMAIL_RE.test(email))
    errors.email = "E-posta adresi ad@sirket.com biçiminde olmalı.";

  if (!company) errors.company = "Şirket veya organizasyon adını yazın.";
  else if (company.length > LIMITS.company)
    errors.company = `Şirket adı en fazla ${LIMITS.company} karakter olabilir.`;

  if (!input.service) errors.service = "İlgilendiğiniz hizmeti seçin.";
  else if (!SERVICE_VALUES.includes(input.service)) errors.service = "Listeden bir hizmet seçin.";

  if (input.tools.length > LIMITS.tools) errors.tools = `En fazla ${LIMITS.tools} karakter yazabilirsiniz.`;

  if (!need) errors.need = "Otomatikleştirmek istediğiniz süreci kısaca anlatın.";
  else if (need.length < LIMITS.needMin)
    errors.need = `Biraz daha ayrıntı ekleyin; en az ${LIMITS.needMin} karakter gerekli.`;
  else if (need.length > LIMITS.need) errors.need = `En fazla ${LIMITS.need} karakter yazabilirsiniz.`;

  if (phone) {
    const digits = phone.replace(/\D/g, "").length;
    if (phone.length > LIMITS.phone || !PHONE_CHARS_RE.test(phone) || digits < 7 || digits > 15)
      errors.phone = "Telefon numarası 7 ile 15 rakam arasında olmalı; +90 gibi ülke koduyla başlayabilir.";
  }

  if (input.budget.length > LIMITS.budget) errors.budget = `En fazla ${LIMITS.budget} karakter yazabilirsiniz.`;

  return errors;
}

export function isValidEstimate(value: unknown): value is LeadEstimate {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return ["repeats", "current", "next", "hours"].every(
    (k) => typeof v[k] === "number" && Number.isFinite(v[k] as number) && (v[k] as number) >= 0 && (v[k] as number) < 1e7,
  );
}
