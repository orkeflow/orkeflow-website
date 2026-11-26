// Packs every blog post into one module at build time. Cloudflare Workers have no disk to read
// src/content/blog from while serving, so the site imports this file instead (src/lib/blog/posts.ts).
// Validation stays in posts.ts; this only copies the raw text and notes which cover files exist.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

export function writeBlogIndex() {
  const dir = join(root, "src/content/blog");
  const entries = readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((file) => ({ file, text: readFileSync(join(dir, file), "utf8") }));
  const covers = [];
  for (const { text } of entries) {
    try {
      const cover = JSON.parse(text).cover;
      if (typeof cover === "string" && existsSync(join(root, "public", cover))) covers.push(cover);
    } catch {
      // Broken JSON is reported by posts.ts with the file name.
    }
  }
  writeFileSync(join(root, "src/content/blog-index.generated.json"), JSON.stringify({ entries, covers }) + "\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) writeBlogIndex();
