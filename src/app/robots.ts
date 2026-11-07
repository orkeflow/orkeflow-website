import type { MetadataRoute } from "next";
import { absoluteUrl, isIndexable } from "@/lib/site-config";

// Preview and local builds are never indexed. Production indexing requires
// NEXT_PUBLIC_SITE_ENV=production and a real NEXT_PUBLIC_SITE_URL.
export default function robots(): MetadataRoute.Robots {
  if (!isIndexable) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/panel", "/giris", "/auth/"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
