import { describe, expect, it } from "vitest";
import type { Article } from "@/content/types";
import { blogPostingJsonLd, rssXml, trimDescription } from "@/lib/blog/seo";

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
});
