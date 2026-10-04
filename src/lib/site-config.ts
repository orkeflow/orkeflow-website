// Central site configuration. Everything business-specific comes from
// environment variables so that no unverified contact detail ships by default.
// See .env.example in the project root for the full list.

function clean(value: string | undefined): string | undefined {
  const v = value?.trim();
  return v ? v : undefined;
}

const rawSiteUrl = clean(process.env.NEXT_PUBLIC_SITE_URL);

export type SiteEnvironment = "production" | "preview" | "development";

function resolveEnv(): SiteEnvironment {
  const explicit = clean(process.env.NEXT_PUBLIC_SITE_ENV);
  if (explicit === "production" || explicit === "preview" || explicit === "development") {
    return explicit;
  }
  return process.env.NODE_ENV === "production" ? "preview" : "development";
}

export const siteConfig = {
  name: "Orkeflow",
  positioning:
    "Orkeflow, tekrar eden işleri yapay zekâ ajanları ve otomasyonla birbirine bağlı iş akışlarına dönüştürür.",
  description:
    "Orkeflow; yapay zekâ ajanları, otomasyon ve entegrasyonlarla ekiplerin günlük işlerini birbirine bağlar.",
  locale: "tr_TR",
  /** Production base URL. Unset → localhost fallback and the site is not indexable. */
  siteUrl: rawSiteUrl ?? "http://localhost:3000",
  hasProductionUrl: Boolean(rawSiteUrl),
  environment: resolveEnv(),
  contact: {
    email: clean(process.env.NEXT_PUBLIC_CONTACT_EMAIL),
    phone: clean(process.env.NEXT_PUBLIC_CONTACT_PHONE),
    address: clean(process.env.NEXT_PUBLIC_CONTACT_ADDRESS),
  },
  social: {
    linkedin: clean(process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN),
    instagram: clean(process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM),
    x: clean(process.env.NEXT_PUBLIC_SOCIAL_X),
    youtube: clean(process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE),
  },
  /** Legal entity details; legal pages show a draft notice until these exist. */
  company: {
    legalName: clean(process.env.NEXT_PUBLIC_COMPANY_LEGAL_NAME),
    legalTextsApproved: process.env.NEXT_PUBLIC_LEGAL_TEXTS_APPROVED === "true",
  },
  analytics: {
    /** Measurement stays off until a provider and consent flow are decided. */
    enabled: process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === "true",
  },
} as const;

/** Indexing is allowed only on the real production deployment. */
export const isIndexable =
  siteConfig.environment === "production" && siteConfig.hasProductionUrl;

export function absoluteUrl(path = "/"): string {
  return new URL(path, siteConfig.siteUrl).toString();
}

const socialCandidates: [string, string | undefined][] = [
  ["LinkedIn", siteConfig.social.linkedin],
  ["Instagram", siteConfig.social.instagram],
  ["X", siteConfig.social.x],
  ["YouTube", siteConfig.social.youtube],
];

/** Only channels with a real address configured are shown. */
export const socialLinks = socialCandidates.filter(
  (entry): entry is [string, string] => Boolean(entry[1]),
);
