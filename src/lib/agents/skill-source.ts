// Where a skill is learned from, and what an agent keeps of it.
// The server only ever fetches URLs it builds itself from a validated GitHub owner/repo/path, never the
// address a user typed: no other host, port, credentials or redirects (no SSRF through the panel).

// aboutUrl: a repo's metadata, whose one-line description is the best overview of what it is.
export type SkillSource = { fetchUrl: string; accept: string; aboutUrl?: string };
export type SkillSummary = { overview: string; topics: Array<{ title: string; detail: string }> };

const OWNER = /^[A-Za-z0-9-]{1,39}$/;
const SEGMENT = /^[A-Za-z0-9._-]{1,100}$/;
const safeSegment = (s: string) => SEGMENT.test(s) && s !== "." && s !== "..";
const RAW = "application/vnd.github.raw";
const MAX_BYTES = 512 * 1024;
const TIMEOUT_MS = 8_000;

/** A GitHub repo (its README) or a .md file on GitHub; anything else is null. */
export function resolveSkillSource(input: string): SkillSource | null {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
  const parts = url.pathname.split("/").filter(Boolean);

  if (url.hostname === "github.com") {
    const [owner, rawRepo, kind, ...rest] = parts;
    const repo = rawRepo?.replace(/\.git$/, "");
    if (!owner || !repo || !OWNER.test(owner) || !safeSegment(repo)) return null;
    if (!kind) {
      const api = `https://api.github.com/repos/${owner}/${repo}`;
      return { fetchUrl: `${api}/readme`, accept: RAW, aboutUrl: api };
    }
    if (kind === "blob" && rest.length >= 2 && rest.every(safeSegment) && /\.md$/i.test(rest.at(-1)!)) {
      return { fetchUrl: `https://raw.githubusercontent.com/${owner}/${repo}/${rest.join("/")}`, accept: "text/plain" };
    }
    return null;
  }

  if (url.hostname === "raw.githubusercontent.com") {
    const [owner, repo, ...rest] = parts;
    if (!owner || !repo || !OWNER.test(owner) || !safeSegment(repo)) return null;
    if (rest.length < 2 || !rest.every(safeSegment) || !/\.md$/i.test(rest.at(-1)!)) return null;
    return { fetchUrl: `https://raw.githubusercontent.com/${owner}/${repo}/${rest.join("/")}`, accept: "text/plain" };
  }
  return null;
}

export type FetchedSource = { ok: true; text: string } | { ok: false; reason: string };

export async function fetchSkillSource(source: SkillSource): Promise<FetchedSource> {
  let res: Response;
  try {
    res = await fetch(source.fetchUrl, {
      headers: { Accept: source.accept, "User-Agent": "orkeflow-panel" },
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return { ok: false, reason: "Kaynağa ulaşılamadı." };
  }
  if (res.status === 404) return { ok: false, reason: "Kaynak bulunamadı (repo gizli ya da adres yanlış olabilir)." };
  if (!res.ok) return { ok: false, reason: "Kaynak okunamadı." };
  if (Number(res.headers.get("content-length") ?? 0) > MAX_BYTES) return { ok: false, reason: "Kaynak çok büyük." };
  const text = await res.text();
  if (text.length > MAX_BYTES) return { ok: false, reason: "Kaynak çok büyük." };
  return { ok: true, text };
}

/** The repo's GitHub description, or "" when there is none or it cannot be read: it is optional. */
export async function fetchRepoAbout(source: SkillSource): Promise<string> {
  if (!source.aboutUrl) return "";
  try {
    const res = await fetch(source.aboutUrl, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "orkeflow-panel" },
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return "";
    const body: unknown = await res.json();
    const description = (body as { description?: unknown })?.description;
    return typeof description === "string" ? clip(description.replace(/\s+/g, " ").trim(), 300) : "";
  } catch {
    return "";
  }
}

const SKIPPED = new Set(["table of contents", "contents", "toc", "içindekiler", "license", "lisans", "contributors", "star history"]);
const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s);

// Markdown inline syntax down to the words a reader sees.
function plain(line: string): string {
  return line
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/[`*_~]+/g, "")
    .replace(/^\s*(?:[-+]|\d+\.)\s+/, "")
    .replace(/^>\s?/, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** The document's title and opening paragraph, and its sections with the first paragraph of each. */
export function summarizeMarkdown(markdown: string, { top = 8 } = {}): SkillSummary {
  const lines = markdown.replace(/<!--[\s\S]*?-->/g, "").split(/\r?\n/);
  // Each block keeps only its first paragraph: `done` closes it at the first blank line after text.
  type Block = { title: string; text: string[]; done: boolean };
  const intro: Block = { title: "", text: [], done: false };
  const sections: Block[] = [];
  let current = intro;
  let title = "";
  let fenced = false;

  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    const heading = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      if (current.text.length) current.done = true;
      if (heading[1].length > 3) continue; // deeper headings belong to the section above
      const text = clip(plain(heading[2]), 80);
      if (heading[1] === "#") {
        title ||= text;
        continue;
      }
      current = { title: text, text: [], done: false };
      sections.push(current);
      continue;
    }
    // A horizontal rule (---, ***, ___) ends the paragraph for good.
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      if (current.text.length) current.done = true;
      continue;
    }
    const words = plain(line);
    // Blank lines and tables end a paragraph.
    if (!words || line.trim().startsWith("|")) {
      // "Install it like this:" says little alone; keep reading into the next paragraph.
      if (current.text.length && !current.text.at(-1)!.endsWith(":")) current.done = true;
      continue;
    }
    if (!current.done) current.text.push(words);
  }

  const seen = new Set<string>();
  const topics = [];
  for (const section of sections) {
    const key = section.title.toLocaleLowerCase("tr-TR");
    if (!section.title || seen.has(key) || SKIPPED.has(key)) continue;
    seen.add(key);
    topics.push({ title: section.title, detail: clip(section.text.join(" "), 300) });
    if (topics.length === top) break;
  }
  // Many READMEs open with badges or HTML only; then the first section's words say what it is.
  const opening = intro.text.join(" ") || topics.find((t) => t.detail)?.detail || "";
  const overview = clip([title, opening].filter(Boolean).join(": "), 300);
  return { overview, topics };
}
