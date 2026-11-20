import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { blogTopics } from "@/content/blog-topics";
import { posts, postsByTopic } from "@/lib/blog/posts";

describe("sitemap", () => {
  const entries = sitemap();
  const urls = entries.map((e) => e.url);

  it("lists the blog, its topics and every post, and drops /kaynaklar", () => {
    expect(urls.some((u) => u.endsWith("/blog"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/blog/konu/otomasyon"))).toBe(true);
    expect(urls.some((u) => u.includes("/kaynaklar"))).toBe(false);
    for (const p of posts) expect(urls.some((u) => u.endsWith(`/blog/${p.slug}`))).toBe(true);
  });

  it("lists a topic page only when the topic has posts", () => {
    const topicUrls = urls.filter((u) => u.includes("/blog/konu/"));
    for (const u of topicUrls) {
      const topic = blogTopics.find((t) => u.endsWith(`/blog/konu/${t}`));
      expect(topic, u).toBeDefined();
      expect(postsByTopic(topic!).length, u).toBeGreaterThanOrEqual(1);
    }
    for (const t of blogTopics.filter((x) => postsByTopic(x).length === 0)) {
      expect(urls.some((u) => u.endsWith(`/blog/konu/${t}`))).toBe(false);
    }
  });

  it("dates each post from the file, not the build", () => {
    for (const p of posts) {
      const e = entries.find((x) => x.url.endsWith(`/blog/${p.slug}`))!;
      expect(e.lastModified).toBe(p.updatedAt ?? p.publishedAt);
    }
  });
});
