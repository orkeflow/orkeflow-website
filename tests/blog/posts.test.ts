import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getPost, loadPosts, posts, postsByTopic } from "@/lib/blog/posts";

function post(slug: string, publishedAt: string, extra: Record<string, unknown> = {}) {
  return {
    slug, title: slug, summary: "Özet.", topic: "otomasyon", author: "Orkeflow Ekibi", publishedAt,
    body: [{ type: "p", text: "metin" }], sources: [], related: [], relatedServices: [], ...extra,
  };
}

function dir(files: Record<string, unknown>) {
  const d = mkdtempSync(join(tmpdir(), "blog-"));
  for (const [name, data] of Object.entries(files)) writeFileSync(join(d, name), JSON.stringify(data));
  return d;
}

describe("loadPosts", () => {
  it("sorts newest first and breaks ties by slug", () => {
    const d = dir({
      "b.json": post("b", "2026-11-24"),
      "a.json": post("a", "2026-11-24"),
      "c.json": post("c", "2026-11-26"),
    });
    expect(loadPosts(d).map((p) => p.slug)).toEqual(["c", "a", "b"]);
  });

  it("drops related slugs that do not exist", () => {
    const d = dir({ "a.json": post("a", "2026-11-24", { related: ["b", "yok"] }), "b.json": post("b", "2026-11-20") });
    expect(loadPosts(d).find((p) => p.slug === "a")!.related).toEqual(["b"]);
  });

  it("dedupes related slugs, keeping the first occurrence", () => {
    const d = dir({
      "a.json": post("a", "2026-11-24", { related: ["c", "b", "c", "b"] }),
      "b.json": post("b", "2026-11-20"),
      "c.json": post("c", "2026-11-19"),
    });
    expect(loadPosts(d).find((p) => p.slug === "a")!.related).toEqual(["c", "b"]);
  });

  it("ignores files that are not .json", () => {
    const d = dir({ "a.json": post("a", "2026-11-24"), "README.md": "x" });
    expect(loadPosts(d)).toHaveLength(1);
  });

  it("fails on an invalid file", () => {
    const d = dir({ "a.json": post("a", "dün") });
    expect(() => loadPosts(d)).toThrow(/a\.json/);
  });
});

describe("loadPosts covers", () => {
  it("needs the cover file in the public folder", () => {
    const d = dir({ "a.json": post("a", "2026-11-01", { cover: "/media/blog/a.jpg" }) });
    const pub = mkdtempSync(join(tmpdir(), "pub-"));
    expect(() => loadPosts(d, pub)).toThrow(/cover file/);
    mkdirSync(join(pub, "media/blog"), { recursive: true });
    writeFileSync(join(pub, "media/blog/a.jpg"), "jpg");
    expect(loadPosts(d, pub)[0].cover).toBe("/media/blog/a.jpg");
  });
});

describe("loadPosts with broken JSON", () => {
  it("names the file when the JSON is malformed", () => {
    const d = dir({});
    writeFileSync(join(d, "a.json"), '{"slug":');
    expect(() => loadPosts(d)).toThrow(/a\.json/);
    expect(() => loadPosts(d)).toThrow(/invalid JSON/);
  });
});

describe("site content", () => {
  it("loads the migrated posts and finds them by slug and topic", () => {
    expect(posts.length).toBeGreaterThanOrEqual(3);
    expect(getPost("hangi-isler-otomasyona-uygundur")?.topic).toBe("otomasyon");
    expect(postsByTopic("yapay-zeka").map((p) => p.slug)).toContain("yapay-zeka-ajani-ve-kural-tabanli-otomasyon");
    expect(getPost("yok")).toBeUndefined();
  });
});
