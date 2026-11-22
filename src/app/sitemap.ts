import type { MetadataRoute } from "next";
import { services } from "@/content/services";
import { scenarios } from "@/content/scenarios";
import { posts, postsByTopic } from "@/lib/blog/posts";
import { blogTopics } from "@/content/blog-topics";
import { absoluteUrl } from "@/lib/site-config";

// Only real, published routes. Drafts and the 404 page are never listed.
export default function sitemap(): MetadataRoute.Sitemap {
  const staticPaths = [
    "/",
    "/whatsapp-siparis-asistani",
    "/isletmeler-icin-yapay-zeka",
    "/claude-ile-is-otomasyonu",
    "/chatgpt-openai-entegrasyonu",
    "/hizmetler",
    "/cozumler",
    "/yaklasimimiz",
    "/hakkimizda",
    "/blog",
    "/gizlilik",
    "/cerezler",
  ];
  return [
    ...staticPaths.map((path) => ({ url: absoluteUrl(path) })),
    ...services.map((s) => ({ url: absoluteUrl(`/hizmetler/${s.slug}`) })),
    ...scenarios.map((s) => ({ url: absoluteUrl(`/cozumler/${s.slug}`) })),
    ...blogTopics
      .filter((t) => postsByTopic(t).length > 0)
      .map((t) => ({ url: absoluteUrl(`/blog/konu/${t}`) })),
    ...posts.map((p) => ({
      url: absoluteUrl(`/blog/${p.slug}`),
      lastModified: p.updatedAt ?? p.publishedAt,
    })),
  ];
}
