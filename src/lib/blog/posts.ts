import "server-only";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { BlogTopic } from "@/content/blog-topics";
import { services } from "@/content/services";
import type { Article } from "@/content/types";
import blogIndex from "@/content/blog-index.generated.json";
import { BlogPostError, parsePost } from "./validate";

const serviceSlugs = services.map((s) => s.slug);

type PostFile = { file: string; text: string };

function readJson({ file, text }: PostFile): unknown {
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new BlogPostError(file, `invalid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/** Validates every post file. Any invalid file, or a cover that does not exist, stops the build. */
export function buildPosts(files: PostFile[], coverExists: (cover: string) => boolean): Article[] {
  const loaded = files.map((f) => {
    const post = parsePost(readJson(f), f.file, serviceSlugs);
    if (post.cover && !coverExists(post.cover)) {
      throw new BlogPostError(f.file, `cover file ${post.cover} is missing`);
    }
    return post;
  });
  const known = new Set(loaded.map((p) => p.slug));
  return loaded
    .map((p) => ({ ...p, related: [...new Set(p.related)].filter((s) => s !== p.slug && known.has(s)) }))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug));
}

/** Reads and validates every post in `dir` from disk, checking covers against `publicDir`. */
export function loadPosts(dir: string, publicDir = join(process.cwd(), "public")): Article[] {
  const files = readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((file) => ({ file, text: readFileSync(join(dir, file), "utf8") }));
  return buildPosts(files, (cover) => existsSync(join(publicDir, cover)));
}

/** Every published post, newest first. Read from the build-time index (scripts/blog-index.mjs),
 * because the Cloudflare Worker that serves the site has no disk to read the post files from. */
const knownCovers = new Set(blogIndex.covers);
export const posts: Article[] = buildPosts(blogIndex.entries, (cover) => knownCovers.has(cover));

export function getPost(slug: string): Article | undefined {
  return posts.find((p) => p.slug === slug);
}

export function postsByTopic(topic: BlogTopic): Article[] {
  return posts.filter((p) => p.topic === topic);
}
