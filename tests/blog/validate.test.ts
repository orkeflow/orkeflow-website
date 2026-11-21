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
    ["cover outside /media/blog", valid({ cover: "/brand/x.jpg" }), "ornek-yazi.json", /cover/],
    ["cover named after another post", valid({ cover: "/media/blog/baska.jpg" }), "ornek-yazi.json", /cover/],
  ])("rejects: %s", (_name, raw, file, message) => {
    expect(() => parsePost(raw, file, services)).toThrow(BlogPostError);
    expect(() => parsePost(raw, file, services)).toThrow(message);
  });

  it("keeps a cover at /media/blog/<slug>.jpg", () => {
    expect(parsePost(valid({ cover: "/media/blog/ornek-yazi.jpg" }), "ornek-yazi.json", services).cover)
      .toBe("/media/blog/ornek-yazi.jpg");
    expect(parsePost(valid(), "ornek-yazi.json", services).cover).toBeUndefined();
  });

  it("accepts a Windows-style file path", () => {
    expect(parsePost(valid(), "C:\\x\\ornek-yazi.json", services).slug).toBe("ornek-yazi");
  });

  it("names the file in the error", () => {
    expect(() => parsePost(valid({ topic: "x" }), "ornek-yazi.json", services)).toThrow(/ornek-yazi\.json/);
  });
});

describe("parsePost: reserved heading ids", () => {
  it.each(["kaynaklar", "ilgili-yazilar", "icerik", "cta-ust", "cta-1"])("rejects h2.id %s", (id) => {
    const raw = valid({ body: [{ type: "p", text: "x" }, { type: "h2", id, text: "A" }] });
    expect(() => parsePost(raw, "ornek-yazi.json", services)).toThrow(`body[1]: h2.id "${id}" is reserved`);
  });
  it("still accepts ordinary ids", () => {
    const raw = valid({ body: [{ type: "h2", id: "ilgili", text: "A" }] });
    expect(parsePost(raw, "ornek-yazi.json", services).body).toHaveLength(1);
  });
});

describe("parsePost: XML-illegal control characters", () => {
  const bad = "metin\u0008sonu";
  it.each([
    ["title", { title: bad }, /title contains a control character/],
    ["summary", { summary: bad }, /summary contains a control character/],
    ["p text", { body: [{ type: "p", text: bad }] }, /body\[0\]\.p\.text contains/],
    ["h2 text", { body: [{ type: "h2", id: "a", text: bad }] }, /body\[0\]\.h2\.text contains/],
    ["list item", { body: [{ type: "ul", items: ["ok", bad] }] }, /body\[0\]\.ul\.items\[1\] contains/],
    ["note", { body: [{ type: "note", title: "t", text: "a\u000Bb" }] }, /body\[0\]\.note\.text contains/],
    ["compare cell", { body: [{ type: "compare", columns: ["a", "b"], rows: [["x", "y", "a\u001Fb"]] }] }, /compare\.rows\[0\]\[2\] contains/],
    ["source name", { sources: [{ name: "a￾b", url: "https://x.com", date: "2026" }] }, /sources\[0\]\.name contains/],
  ])("rejects in %s and names the file", (_n, override, message) => {
    expect(() => parsePost(valid(override), "ornek-yazi.json", services)).toThrow(BlogPostError);
    expect(() => parsePost(valid(override), "ornek-yazi.json", services)).toThrow(message);
    expect(() => parsePost(valid(override), "ornek-yazi.json", services)).toThrow(/ornek-yazi\.json/);
  });
  it("allows tab, newline and normal Turkish text", () => {
    const raw = valid({ body: [{ type: "p", text: "satır\n\tşğüöçı İ" }] });
    expect(() => parsePost(raw, "ornek-yazi.json", services)).not.toThrow();
  });
});

describe("parsePost: dates and lengths", () => {
  it.each(["2026-02-31", "2026-13-01", "2026-00-10", "2026-04-31"])("rejects the impossible date %s", (d) => {
    expect(() => parsePost(valid({ publishedAt: d }), "ornek-yazi.json", services)).toThrow(/publishedAt/);
    expect(() => parsePost(valid({ updatedAt: d }), "ornek-yazi.json", services)).toThrow(/updatedAt/);
  });
  it("accepts a real leap day", () => {
    expect(parsePost(valid({ publishedAt: "2028-02-29" }), "ornek-yazi.json", services).publishedAt).toBe("2028-02-29");
  });
  it("caps the title at 110 characters", () => {
    expect(parsePost(valid({ title: "a".repeat(110) }), "ornek-yazi.json", services).title).toHaveLength(110);
    expect(() => parsePost(valid({ title: "a".repeat(111) }), "ornek-yazi.json", services)).toThrow(/title is longer than 110/);
  });
  it("caps the summary at 400 characters", () => {
    expect(parsePost(valid({ summary: "a".repeat(400) }), "ornek-yazi.json", services).summary).toHaveLength(400);
    expect(() => parsePost(valid({ summary: "a".repeat(401) }), "ornek-yazi.json", services)).toThrow(/summary is longer than 400/);
  });
});

describe("parsePost: duplicates", () => {
  it("dedupes relatedServices", () => {
    const raw = valid({ relatedServices: ["is-akisi-otomasyonu", "yapay-zeka-ajanlari", "is-akisi-otomasyonu"] });
    expect(parsePost(raw, "ornek-yazi.json", services).relatedServices).toEqual(["is-akisi-otomasyonu", "yapay-zeka-ajanlari"]);
  });
});
