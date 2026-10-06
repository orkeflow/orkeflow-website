import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchRepoAbout, fetchSkillSource, resolveSkillSource, summarizeMarkdown } from "@/lib/agents/skill-source";

describe("resolveSkillSource", () => {
  it("reads a repo through its README endpoint", () => {
    expect(resolveSkillSource("https://github.com/Graphify-Labs/graphify")).toEqual({
      fetchUrl: "https://api.github.com/repos/Graphify-Labs/graphify/readme",
      accept: "application/vnd.github.raw",
      aboutUrl: "https://api.github.com/repos/Graphify-Labs/graphify",
    });
    expect(resolveSkillSource("https://github.com/o/r.git")?.fetchUrl).toBe("https://api.github.com/repos/o/r/readme");
  });

  it("reads a markdown file on GitHub from raw.githubusercontent.com", () => {
    const raw = "https://raw.githubusercontent.com/o/r/main/docs/SKILL.md";
    expect(resolveSkillSource("https://github.com/o/r/blob/main/docs/SKILL.md")?.fetchUrl).toBe(raw);
    expect(resolveSkillSource(raw)?.fetchUrl).toBe(raw);
  });

  it.each([
    "http://github.com/o/r",
    "https://evil.test/o/r",
    "https://github.com.evil.test/o/r",
    "https://user:pw@github.com/o/r",
    "https://github.com:8443/o/r",
    "https://github.com/o",
    "https://github.com/o/r/issues",
    "https://github.com/o/r/blob/main/app.ts",
    "https://github.com/o/r/blob/main/../../x.md",
    "https://github.com/o/r/blob/main/%2e%2e/x.md",
    "https://raw.githubusercontent.com/o/r/main/x.txt",
    "not a url",
    "",
  ])("refuses %s", (url) => {
    expect(resolveSkillSource(url)).toBeNull();
  });
});

describe("fetchSkillSource", () => {
  afterEach(() => vi.unstubAllGlobals());
  const source = { fetchUrl: "https://api.github.com/repos/o/r/readme", accept: "application/vnd.github.raw" };

  it("fetches only the URL it built, without following redirects", async () => {
    const fetch = vi.fn(async () => new Response("# Başlık"));
    vi.stubGlobal("fetch", fetch);
    expect(await fetchSkillSource(source)).toEqual({ ok: true, text: "# Başlık" });
    expect(fetch).toHaveBeenCalledWith(source.fetchUrl, expect.objectContaining({ redirect: "error" }));
  });

  it("explains a missing source, an error and an oversized body in Turkish", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 })));
    expect(await fetchSkillSource(source)).toMatchObject({ ok: false, reason: expect.stringContaining("bulunamadı") });
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("redirect"); }));
    expect(await fetchSkillSource(source)).toEqual({ ok: false, reason: "Kaynağa ulaşılamadı." });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("x".repeat(600 * 1024))));
    expect(await fetchSkillSource(source)).toEqual({ ok: false, reason: "Kaynak çok büyük." });
  });
});

describe("fetchRepoAbout", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("reads a repo's description from the GitHub API", async () => {
    const fetch = vi.fn(async () => Response.json({ description: "  Turns code\ninto a graph. " }));
    vi.stubGlobal("fetch", fetch);
    expect(await fetchRepoAbout(resolveSkillSource("https://github.com/o/r")!)).toBe("Turns code into a graph.");
    expect(fetch).toHaveBeenCalledWith("https://api.github.com/repos/o/r", expect.objectContaining({ redirect: "error" }));
  });

  it("is optional: a file source, a failure or no description give an empty string", async () => {
    const fetch = vi.fn(async () => Response.json({ description: null }));
    vi.stubGlobal("fetch", fetch);
    expect(await fetchRepoAbout(resolveSkillSource("https://github.com/o/r/blob/main/a.md")!)).toBe("");
    expect(fetch).not.toHaveBeenCalled();
    expect(await fetchRepoAbout(resolveSkillSource("https://github.com/o/r")!)).toBe("");
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    expect(await fetchRepoAbout(resolveSkillSource("https://github.com/o/r")!)).toBe("");
  });
});

describe("summarizeMarkdown", () => {
  const readme = [
    "<!-- badges -->",
    "# Graphify",
    "[![CI](https://x/badge.svg)](https://x)",
    "",
    "Turns **code** into a [knowledge graph](https://x).",
    "Second line of the intro.",
    "",
    "Ignored second paragraph.",
    "## Table of Contents",
    "- [Install](#install)",
    "## Install",
    "```bash",
    "## not a heading",
    "pip install graphifyy",
    "```",
    "Run `graphify extract .` in the repo.",
    "#### Deep detail",
    "ignored",
    "## Install",
    "duplicate",
    "### Query",
    "| a | b |",
    "## License",
    "MIT",
  ].join("\n");

  it("keeps the title and opening paragraph as the overview", () => {
    expect(summarizeMarkdown(readme).overview).toBe("Graphify: Turns code into a knowledge graph. Second line of the intro.");
  });

  it("keeps each section's first paragraph, skipping code, tables, contents, licence and repeats", () => {
    expect(summarizeMarkdown(readme).topics).toEqual([
      { title: "Install", detail: "Run graphify extract . in the repo." },
      { title: "Query", detail: "" },
    ]);
  });

  it("falls back to the first section when the title has no paragraph of its own", () => {
    expect(summarizeMarkdown("# Tool\n<p align=center><img src=x></p>\n## Intro\nDoes a thing.").overview).toBe("Tool: Does a thing.");
  });

  it("reads past a paragraph that ends with a colon", () => {
    const md = "## Install\nRun this once:\n\n```\npip install x\n```\nThen open the report.\n\nNot this.";
    expect(summarizeMarkdown(md).topics[0].detail).toBe("Run this once: Then open the report.");
  });

  it("does not take a horizontal rule for text", () => {
    expect(summarizeMarkdown("## Kurulum\nŞunu çalıştırın:\n\n---\n\n## Sonra\nmetin").topics[0].detail).toBe("Şunu çalıştırın:");
  });

  it("stops at the requested number of topics", () => {
    const md = Array.from({ length: 12 }, (_, i) => `## Konu ${i}\nmetin`).join("\n");
    expect(summarizeMarkdown(md, { top: 3 }).topics.map((t) => t.title)).toEqual(["Konu 0", "Konu 1", "Konu 2"]);
  });

  it("has nothing to say about an empty document", () => {
    expect(summarizeMarkdown("")).toEqual({ overview: "", topics: [] });
  });
});
