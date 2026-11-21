import type { Article } from "@/content/types";
import { absoluteUrl, siteConfig } from "@/lib/site-config";

/** Meta descriptions are cut at a word boundary so search results never show half a word. */
export function trimDescription(text: string, max = 155): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const atWord = cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,.;:–-]+$/, "");
  return `${atWord}…`;
}

export function blogPostingJsonLd(post: Article): Record<string, unknown> {
  const url = absoluteUrl(`/blog/${post.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.summary,
    mainEntityOfPage: url,
    url,
    image: post.cover
      ? [absoluteUrl(post.cover), absoluteUrl(`/blog/${post.slug}/opengraph-image`)]
      : absoluteUrl(`/blog/${post.slug}/opengraph-image`),
    inLanguage: "tr-TR",
    datePublished: post.publishedAt,
    dateModified: post.updatedAt ?? post.publishedAt,
    author: { "@type": "Organization", name: post.author },
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
      logo: { "@type": "ImageObject", url: absoluteUrl("/brand/orkeflow-emblem-512.png") },
    },
  };
}

/** Escapes text for XML and drops characters XML 1.0 forbids, so one bad character cannot break the feed. */
function xml(text: string): string {
  return text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** The feed's absolute links need a real origin; a production build without one would publish preview URLs. */
export function assertFeedOrigin(config: { environment: string; hasProductionUrl: boolean }): void {
  if (config.environment === "production" && !config.hasProductionUrl) {
    throw new Error("NEXT_PUBLIC_SITE_URL is required for the RSS feed in production");
  }
}

/**
 * RSS 2.0 feed of the first 20 items, in the order given. Callers pass `posts`, which the loader
 * sorts newest first. The LinkedIn company line reads this on Thursdays.
 */
export function rssXml(items: Article[]): string {
  const entries = items.slice(0, 20).map((p) => {
    const url = absoluteUrl(`/blog/${p.slug}`);
    return [
      "<item>",
      `<title>${xml(p.title)}</title>`,
      `<link>${url}</link>`,
      `<guid isPermaLink="true">${url}</guid>`,
      `<description>${xml(p.summary)}</description>`,
      `<category>${p.topic}</category>`,
      `<pubDate>${new Date(`${p.publishedAt}T06:00:00Z`).toUTCString()}</pubDate>`,
      "</item>",
    ].join("");
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0"><channel>',
    `<title>${xml(siteConfig.name)} Blog</title>`,
    `<link>${absoluteUrl("/blog")}</link>`,
    "<description>Sipariş, otomasyon ve yapay zekâ üzerine yazılar.</description>",
    "<language>tr-TR</language>",
    ...entries,
    "</channel></rss>",
  ].join("\n");
}
