import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { posts } from "@/lib/blog/posts";

describe("sitemap", () => {
  const entries = sitemap();
  const urls = entries.map((e) => e.url);

  it("lists the blog, its topics and every post, and drops /kaynaklar", () => {
    expect(urls.some((u) => u.endsWith("/blog"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/blog/konu/toptanci-siparis"))).toBe(true);
    expect(urls.some((u) => u.includes("/kaynaklar"))).toBe(false);
    for (const p of posts) expect(urls.some((u) => u.endsWith(`/blog/${p.slug}`))).toBe(true);
  });

  it("dates each post from the file, not the build", () => {
    for (const p of posts) {
      const e = entries.find((x) => x.url.endsWith(`/blog/${p.slug}`))!;
      expect(e.lastModified).toBe(p.updatedAt ?? p.publishedAt);
    }
  });
});
