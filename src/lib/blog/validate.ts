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
const RESERVED_IDS = new Set(["kaynaklar", "ilgili-yazilar", "icerik"]);
/** Characters XML 1.0 cannot carry; one of them breaks the whole RSS feed. */
const XML_ILLEGAL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/;
const TITLE_MAX = 110;
const SUMMARY_MAX = 400;
const KEYS = new Set([
  "slug", "title", "summary", "topic", "author", "publishedAt", "updatedAt", "cover",
  "body", "sources", "related", "relatedServices",
]);

type Raw = Record<string, unknown>;

/** The only place a post's cover may live; the blog writer commits it there before the post. */
export function coverPath(slug: string): string {
  return `/media/blog/${slug}.jpg`;
}

function text(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function strings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(text);
}

function isoDate(value: unknown): value is string {
  if (typeof value !== "string" || !ISO_DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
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
      if (RESERVED_IDS.has(b.id) || b.id.startsWith("cta-")) return `h2.id "${b.id}" is reserved`;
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

/** Every text field a reader or the RSS feed can see, with its field name for error messages. */
function textFields(r: Raw, body: ArticleBlock[], sources: ArticleSource[]): [string, string][] {
  const out: [string, string][] = [["title", r.title as string], ["summary", r.summary as string]];
  body.forEach((b, i) => {
    const at = `body[${i}]`;
    switch (b.type) {
      case "p":
      case "h2":
        out.push([`${at}.${b.type}.text`, b.text]);
        break;
      case "ul":
      case "ol":
        b.items.forEach((item, j) => out.push([`${at}.${b.type}.items[${j}]`, item]));
        break;
      case "note":
        out.push([`${at}.note.title`, b.title], [`${at}.note.text`, b.text]);
        break;
      case "compare":
        b.columns.forEach((c, j) => out.push([`${at}.compare.columns[${j}]`, c]));
        b.rows.forEach((row, j) => row.forEach((c, k) => out.push([`${at}.compare.rows[${j}][${k}]`, c])));
        break;
    }
  });
  sources.forEach((s, i) => out.push([`sources[${i}].name`, s.name]));
  return out;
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
  if ((r.title as string).length > TITLE_MAX) fail(`title is longer than ${TITLE_MAX} characters`);
  if (!text(r.summary)) fail("summary is empty");
  if ((r.summary as string).length > SUMMARY_MAX) fail(`summary is longer than ${SUMMARY_MAX} characters`);
  if (typeof r.topic !== "string" || !isBlogTopic(r.topic)) fail(`topic "${String(r.topic)}" is unknown`);
  if (!text(r.author)) fail("author is empty");
  if (!isoDate(r.publishedAt)) fail("publishedAt must be YYYY-MM-DD");
  if (r.updatedAt !== undefined) {
    if (!isoDate(r.updatedAt)) fail("updatedAt must be YYYY-MM-DD");
    if ((r.updatedAt as string) < (r.publishedAt as string)) fail("updatedAt is before publishedAt");
  }

  if (r.cover !== undefined && r.cover !== coverPath(r.slug as string)) {
    fail(`cover must be "${coverPath(r.slug as string)}"`);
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

  for (const [field, value] of textFields(r, body, sources)) {
    if (XML_ILLEGAL.test(value)) fail(`${field} contains a control character that is not allowed`);
  }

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
    ...(r.cover ? { cover: r.cover as string } : {}),
    readingMinutes: Math.max(1, Math.ceil(wordCount(body) / 200)),
    body,
    sources,
    related: r.related as string[],
    relatedServices: [...new Set(r.relatedServices as string[])] as ServiceSlug[],
  };
}
