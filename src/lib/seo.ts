import type { Metadata } from "next";
import { absoluteUrl, siteConfig } from "./site-config";
import { team } from "@/content/about";

export type OgImage = { url: string; width: number; height: number; alt: string };

// Site-wide share card (src/app/opengraph-image.tsx). Pages that set their own openGraph object
// replace the parent's, so every page has to name the image explicitly.
export const defaultOgImage: OgImage = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "Orkeflow: Tekrarlayan işleri akıllı akışlara dönüştürün.",
};

export function pageMetadata({
  title,
  description,
  path,
  type = "website",
  image = defaultOgImage,
}: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  image?: OgImage;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} | ${siteConfig.name}`,
      description,
      url: path,
      type,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      images: [image],
    },
    twitter: { card: "summary_large_image", images: [image.url] },
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: absoluteUrl("/"),
    inLanguage: "tr",
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function organizationJsonLd() {
  const sameAs = Object.values(siteConfig.social).filter(Boolean);
  const founder = team.find((m) => m.role === "Kurucu");
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.name,
    url: absoluteUrl("/"),
    logo: absoluteUrl("/brand/orkeflow-emblem-512.png"),
    description: siteConfig.positioning,
    ...(siteConfig.contact.email ? { email: siteConfig.contact.email } : {}),
    ...(siteConfig.contact.phone ? { telephone: siteConfig.contact.phone } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    ...(founder
      ? {
          founder: {
            "@type": "Person",
            name: founder.name,
            jobTitle: founder.role,
            ...(founder.linkedin ? { sameAs: [founder.linkedin] } : {}),
          },
        }
      : {}),
  };
}
