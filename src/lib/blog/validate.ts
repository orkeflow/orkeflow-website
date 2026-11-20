import { isBlogTopic } from "@/content/blog-topics";
import type { Article, ArticleBlock, ArticleSource, ServiceSlug } from "@/content/types";

export class BlogPostError extends Error {
  constructor(file: string, message: string) {
    super(`${file}: ${message}`);
    this.name = "BlogPostError";
  }
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const SOURCE_DATE = /^\d{4}(?:-\d{2}(?:-\d{2})?)?$/;
const KEYS = new Set([
  "slug", "title", "summary", "topic", "author", "publishedAt", "updatedAt",
  "body", "sources", "related", "relatedServices",
]);

type Raw = Record<string, unknown>;

function text(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function strings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(text);
}

function isoDate(value: unknown): value is string {
  return typeof value === "string" && ISO_DATE.test(value) && !Number.isNaN(Date.parse(value));
}

function block(raw: unknown, ids: Set<string>): ArticleBlock | string {
  if (!raw || typeof raw !== "object") return "must be an object";
  const b = raw as Raw;
  switch (b.type) {
    case "p":
      return text(b.text) ? { type: "p", text: b.text } : "p.text is empty";
    case "h2":
      if (!text(b.text)) return "h2.text is empty";
      if (typeof b.id !== "string" || !SLUG.test(b.id)) return "h2.id must be a slug";
      if (ids.has(b.id)) return `h2.id "${b.id}" is used twice`;
      ids.add(b.id);
      return { type: "h2", id: b.id, text: b.text };
    case "ul":
    case "ol":
      return strings(b.items) && b.items.length > 0 ? { type: b.type, items: b.items } : `${b.type}.items is empty`;
    case "note":
      return text(b.title) && text(b.text) ? { type: "note", title: b.title, text: b.text } : "note needs title and text";
    case "compare": {
      const cols = b.columns;
      const rows = b.rows;
      const okCols = Array.isArray(cols) && cols.length === 2 && cols.every(text);
      const okRows = Array.isArray(rows) && rows.length > 0 &&
        rows.every((r) => Array.isArray(r) && r.length === 3 && r.every(text));
      return okCols && okRows
        ? { type: "compare", columns: cols as [string, string], rows: rows as [string, string, string][] }
        : "compare needs 2 columns and rows of 3";
    }
    default:
      return `unknown block type "${String(b.type)}"`;
  }
}

function source(raw: unknown): ArticleSource | string {
  if (!raw || typeof raw !== "object") return "must be an object";
  const s = raw as Raw;
  if (!text(s.name)) return "name is empty";
  if (typeof s.url !== "string" || !/^https?:\/\//.test(s.url)) return "url must start with http(s)://";
  try {
    new URL(s.url);
  } catch {
    return "url is not valid";
  }
  if (typeof s.date !== "string" || !SOURCE_DATE.test(s.date)) return "date must be YYYY, YYYY-MM or YYYY-MM-DD";
  return { name: s.name, url: s.url, date: s.date };
}

function wordCount(body: ArticleBlock[]): number {
  const parts = body.flatMap((b) => {
    switch (b.type) {
      case "p":
      case "h2":
        return [b.text];
      case "ul":
      case "ol":
        return b.items;
      case "note":
        return [b.title, b.text];
      case "compare":
        return [...b.columns, ...b.rows.flat()];
    }
  });
  return parts.join(" ").split(/\s+/).filter(Boolean).length;
}

/** Validates one blog file. Throws BlogPostError naming the file and the field. */
export function parsePost(raw: unknown, file: string, serviceSlugs: readonly string[]): Article {
  const fail = (message: string): never => {
    throw new BlogPostError(file, message);
  };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) fail("must be a JSON object");
  const r = raw as Raw;

  for (const key of Object.keys(r)) if (!KEYS.has(key)) fail(`unknown field "${key}"`);

  const expectedSlug = file.replace(/^.*[\\/]/, "").replace(/\.json$/, "");
  if (typeof r.slug !== "string" || !SLUG.test(r.slug)) fail("slug must be lowercase ASCII words joined by -");
  if (r.slug !== expectedSlug) fail(`slug "${String(r.slug)}" must match the file name "${expectedSlug}"`);
  if (!text(r.title)) fail("title is empty");
  if (!text(r.summary)) fail("summary is empty");
  if (typeof r.topic !== "string" || !isBlogTopic(r.topic)) fail(`topic "${String(r.topic)}" is unknown`);
  if (!text(r.author)) fail("author is empty");
  if (!isoDate(r.publishedAt)) fail("publishedAt must be YYYY-MM-DD");
  if (r.updatedAt !== undefined) {
    if (!isoDate(r.updatedAt)) fail("updatedAt must be YYYY-MM-DD");
    if ((r.updatedAt as string) < (r.publishedAt as string)) fail("updatedAt is before publishedAt");
  }

  if (!Array.isArray(r.body) || r.body.length === 0) fail("body is empty");
  const ids = new Set<string>();
  const body = (r.body as unknown[]).map((b, i) => {
    const result = block(b, ids);
    return typeof result === "string" ? fail(`body[${i}]: ${result}`) : result;
  });

  if (!Array.isArray(r.sources)) fail("sources must be a list");
  const sources = (r.sources as unknown[]).map((s, i) => {
    const result = source(s);
    return typeof result === "string" ? fail(`sources[${i}]: ${result}`) : result;
  });

  if (!Array.isArray(r.related) || !r.related.every((s) => typeof s === "string")) fail("related must be a list of slugs");
  if (!strings(r.relatedServices)) fail("relatedServices must be a list");
  for (const s of r.relatedServices as string[]) {
    if (!serviceSlugs.includes(s)) fail(`relatedServices: "${s}" is not a service`);
  }

  return {
    slug: r.slug as string,
    title: r.title as string,
    summary: r.summary as string,
    topic: r.topic as Article["topic"],
    author: r.author as string,
    publishedAt: r.publishedAt as string,
    ...(r.updatedAt ? { updatedAt: r.updatedAt as string } : {}),
    readingMinutes: Math.max(1, Math.ceil(wordCount(body) / 200)),
    body,
    sources,
    related: r.related as string[],
    relatedServices: r.relatedServices as ServiceSlug[],
  };
}
