import { posts } from "@/lib/blog/posts";
import { assertFeedOrigin, rssXml } from "@/lib/blog/seo";
import { siteConfig } from "@/lib/site-config";

export const dynamic = "force-static";

export function GET() {
  assertFeedOrigin(siteConfig);
  return new Response(rssXml(posts), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
