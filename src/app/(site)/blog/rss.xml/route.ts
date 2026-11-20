import { posts } from "@/lib/blog/posts";
import { rssXml } from "@/lib/blog/seo";

export const dynamic = "force-static";

export function GET() {
  return new Response(rssXml(posts), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
