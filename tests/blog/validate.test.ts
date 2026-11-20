import { describe, expect, it } from "vitest";
import { BlogPostError, parsePost } from "@/lib/blog/validate";

const services = ["is-akisi-otomasyonu", "yapay-zeka-ajanlari"] as const;

function valid(overrides: Record<string, unknown> = {}) {
  return {
    slug: "ornek-yazi",
    title: "Örnek yazı nasıl yazılır?",
    summary: "Kısa bir özet.",
    topic: "otomasyon",
    author: "Orkeflow Ekibi",
    publishedAt: "2026-11-24",
    body: [
      { type: "p", text: "bir iki üç dört beş" },
      { type: "h2", id: "neden", text: "Neden?" },
      { type: "ul", items: ["a", "b"] },
    ],
    sources: [{ name: "TÜİK", url: "https://data.tuik.gov.tr/", date: "2026-03" }],
    related: [],
    relatedServices: ["is-akisi-otomasyonu"],
    ...overrides,
  };
}

describe("parsePost", () => {
  it("accepts a valid post and computes readingMinutes", () => {
    const post = parsePost(valid(), "ornek-yazi.json", services);
    expect(post.slug).toBe("ornek-yazi");
    expect(post.readingMinutes).toBe(1);
  });

  it("computes reading time at 200 words per minute, rounded up", () => {
    const words = Array.from({ length: 401 }, () => "kelime").join(" ");
    const post = parsePost(valid({ body: [{ type: "p", text: words }] }), "ornek-yazi.json", services);
    expect(post.readingMinutes).toBe(3);
  });

  it.each([
    ["slug differs from file name", valid(), "baska.json", /slug/],
    ["slug with Turkish letters", valid({ slug: "örnek" }), "örnek.json", /slug/],
    ["unknown topic", valid({ topic: "baslangic" }), "ornek-yazi.json", /topic/],
    ["empty title", valid({ title: " " }), "ornek-yazi.json", /title/],
    ["bad date", valid({ publishedAt: "24.11.2026" }), "ornek-yazi.json", /publishedAt/],
    ["updatedAt before publishedAt", valid({ updatedAt: "2026-11-01" }), "ornek-yazi.json", /updatedAt/],
    ["unknown service", valid({ relatedServices: ["yok"] }), "ornek-yazi.json", /relatedServices/],
    ["empty body", valid({ body: [] }), "ornek-yazi.json", /body/],
    ["unknown block type", valid({ body: [{ type: "img", src: "x" }] }), "ornek-yazi.json", /body\[0\]/],
    ["duplicate h2 id", valid({ body: [{ type: "h2", id: "a", text: "A" }, { type: "h2", id: "a", text: "B" }] }), "ornek-yazi.json", /id/],
    ["source without https", valid({ sources: [{ name: "X", url: "ftp://x", date: "2026" }] }), "ornek-yazi.json", /sources\[0\]/],
    ["source with bad date", valid({ sources: [{ name: "X", url: "https://x.com", date: "dün" }] }), "ornek-yazi.json", /sources\[0\]/],
    ["status field is not allowed", valid({ status: "draft" }), "ornek-yazi.json", /status/],
  ])("rejects: %s", (_name, raw, file, message) => {
    expect(() => parsePost(raw, file, services)).toThrow(BlogPostError);
    expect(() => parsePost(raw, file, services)).toThrow(message);
  });

  it("accepts a Windows-style file path", () => {
    expect(parsePost(valid(), "C:\\x\\ornek-yazi.json", services).slug).toBe("ornek-yazi");
  });

  it("names the file in the error", () => {
    expect(() => parsePost(valid({ topic: "x" }), "ornek-yazi.json", services)).toThrow(/ornek-yazi\.json/);
  });
});
