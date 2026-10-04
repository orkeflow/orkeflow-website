import type { MetadataRoute } from "next";
import { services } from "@/content/services";
import { scenarios } from "@/content/scenarios";
import { articles } from "@/content/articles";
import { absoluteUrl } from "@/lib/site-config";

// Only real, published routes. Drafts and the 404 page are never listed.
export default function sitemap(): MetadataRoute.Sitemap {
  const staticPaths = [
    "/",
    "/hizmetler",
    "/cozumler",
    "/yaklasimimiz",
    "/hakkimizda",
    "/kaynaklar",
    "/iletisim",
    "/gizlilik",
    "/cerezler",
  ];
  return [
    ...staticPaths.map((path) => ({ url: absoluteUrl(path) })),
    ...services.map((s) => ({ url: absoluteUrl(`/hizmetler/${s.slug}`) })),
    ...scenarios.map((s) => ({ url: absoluteUrl(`/cozumler/${s.slug}`) })),
    ...articles.map((a) => ({
      url: absoluteUrl(`/kaynaklar/${a.slug}`),
      ...(a.publishedAt ? { lastModified: a.publishedAt } : {}),
    })),
  ];
}
