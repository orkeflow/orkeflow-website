import "server-only";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { BlogTopic } from "@/content/blog-topics";
import { services } from "@/content/services";
import type { Article } from "@/content/types";
import { BlogPostError, parsePost } from "./validate";

const BLOG_DIR = join(process.cwd(), "src/content/blog");
const serviceSlugs = services.map((s) => s.slug);

function readJson(dir: string, file: string): unknown {
  try {
    return JSON.parse(readFileSync(join(dir, file), "utf8"));
  } catch (error) {
    throw new BlogPostError(file, `invalid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/** Reads and validates every post in `dir`. Any invalid file, or a cover that is not in
 * `publicDir`, stops the build. */
export function loadPosts(dir: string, publicDir = join(process.cwd(), "public")): Article[] {
  const loaded = readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => {
      const post = parsePost(readJson(dir, f), f, serviceSlugs);
      if (post.cover && !existsSync(join(publicDir, post.cover))) {
        throw new BlogPostError(f, `cover file ${post.cover} is missing`);
      }
      return post;
    });
  const known = new Set(loaded.map((p) => p.slug));
  return loaded
    .map((p) => ({ ...p, related: [...new Set(p.related)].filter((s) => s !== p.slug && known.has(s)) }))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug));
}

/** Every published post, newest first. */
export const posts: Article[] = loadPosts(BLOG_DIR);

export function getPost(slug: string): Article | undefined {
  return posts.find((p) => p.slug === slug);
}

export function postsByTopic(topic: BlogTopic): Article[] {
  return posts.filter((p) => p.topic === topic);
}
