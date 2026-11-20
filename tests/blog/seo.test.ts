import { describe, expect, it } from "vitest";
import type { Article } from "@/content/types";
import { posts } from "@/lib/blog/posts";
import { absoluteUrl } from "@/lib/site-config";
import { assertFeedOrigin, blogPostingJsonLd, rssXml, trimDescription } from "@/lib/blog/seo";

const post: Article = {
  slug: "ornek", title: "Sipariş & stok: <ne> değişir?", summary: "Özet & ayrıntı.", topic: "toptanci-siparis",
  author: "Orkeflow Ekibi", publishedAt: "2026-11-24", updatedAt: "2026-11-26", readingMinutes: 7,
  body: [{ type: "p", text: "x" }], sources: [], related: [], relatedServices: [],
};

describe("trimDescription", () => {
  it("keeps short text as is", () => {
    expect(trimDescription("Kısa açıklama.")).toBe("Kısa açıklama.");
  });
  it("cuts at a word boundary and adds an ellipsis within the limit", () => {
    const long = "kelime ".repeat(40).trim();
    const out = trimDescription(long, 155);
    expect(out.length).toBeLessThanOrEqual(155);
    expect(out.endsWith("…")).toBe(true);
    expect(out.slice(0, -1).endsWith("kelime")).toBe(true);
  });
});

describe("blogPostingJsonLd", () => {
  it("describes the post as a BlogPosting by the organisation", () => {
    const ld = blogPostingJsonLd(post);
    expect(ld["@type"]).toBe("BlogPosting");
    expect(ld.headline).toBe(post.title);
    expect(ld.datePublished).toBe("2026-11-24");
    expect(ld.dateModified).toBe("2026-11-26");
    expect(ld.author).toEqual({ "@type": "Organization", name: "Orkeflow Ekibi" });
    expect(ld.inLanguage).toBe("tr-TR");
    expect(String(ld.mainEntityOfPage)).toMatch(/\/blog\/ornek$/);
    expect(String(ld.image)).toMatch(/\/blog\/ornek\/opengraph-image$/);
  });
  it("uses the publish date as modified date when there is no update", () => {
    expect(blogPostingJsonLd({ ...post, updatedAt: undefined }).dateModified).toBe("2026-11-24");
  });
});

describe("rssXml", () => {
  it("escapes XML characters and lists at most 20 items", () => {
    const many = Array.from({ length: 25 }, (_, i) => ({ ...post, slug: `y${i}` }));
    const xml = rssXml(many);
    expect(xml).toContain("Sipariş &amp; stok: &lt;ne&gt; değişir?");
    expect(xml.match(/<item>/g)).toHaveLength(20);
    expect(xml).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>/);
    expect(xml).toContain("<pubDate>Tue, 24 Nov 2026");
  });

  it("strips XML-illegal control characters instead of breaking the feed", () => {
    const xml = rssXml([{ ...post, title: "a\u0008b\u000Bc￾d", summary: "x\u0000y" }]);
    expect(xml).toContain("<title>abcd</title>");
    expect(xml).toContain("<description>xy</description>");
    expect(xml).not.toMatch(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/);
  });

  // The caller passes `posts`, which the loader sorts newest first; rssXml keeps the order it is given.
  it("keeps the input order and uses one canonical URL for link and guid", () => {
    const input = ["c", "a", "b"].map((slug) => ({ ...post, slug }));
    const items = rssXml(input).match(/<item>.*?<\/item>/g)!;
    expect(items).toHaveLength(3);
    items.forEach((item, i) => {
      const url = absoluteUrl(`/blog/${input[i].slug}`);
      expect(item).toContain(`<link>${url}</link>`);
      expect(item).toContain(`<guid isPermaLink="true">${url}</guid>`);
      expect(item.match(/<link>(.*?)<\/link>/)![1]).toBe(item.match(/<guid[^>]*>(.*?)<\/guid>/)![1]);
    });
  });

  it("lists the real posts newest first (pubDate never increases)", () => {
    const dates = [...rssXml(posts).matchAll(/<pubDate>(.*?)<\/pubDate>/g)].map((m) => Date.parse(m[1]));
    expect(dates.length).toBeGreaterThan(0);
    for (let i = 1; i < dates.length; i++) expect(dates[i]).toBeLessThanOrEqual(dates[i - 1]);
  });
});

describe("assertFeedOrigin", () => {
  it("throws in production without a configured site URL", () => {
    expect(() => assertFeedOrigin({ environment: "production", hasProductionUrl: false })).toThrow(
      "NEXT_PUBLIC_SITE_URL is required for the RSS feed in production",
    );
  });
  it("passes in production with a URL and in other environments without one", () => {
    expect(() => assertFeedOrigin({ environment: "production", hasProductionUrl: true })).not.toThrow();
    expect(() => assertFeedOrigin({ environment: "development", hasProductionUrl: false })).not.toThrow();
    expect(() => assertFeedOrigin({ environment: "preview", hasProductionUrl: false })).not.toThrow();
  });
});
