import Image from "next/image";
import Link from "next/link";
import { topicLabels } from "@/content/blog-topics";
import type { Article } from "@/content/types";
import { ArrowRight } from "./icons";

export function ArticleList({ items, headingLevel = 2 }: { items: Article[]; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <ul className="border-t border-rule">
      {items.map((article) => (
        <li key={article.slug} className="border-b border-rule">
          <Link
            href={`/blog/${article.slug}`}
            className="group grid gap-4 py-9 no-underline lg:grid-cols-12 lg:gap-8"
          >
            <div className="t-label lg:col-span-2 lg:pt-1.5">
              {topicLabels[article.topic]}
              <span className="block text-[0.875rem] font-normal">{article.readingMinutes} dakikalık okuma</span>
            </div>
            <div className="lg:col-span-8">
              <Heading className="text-[clamp(1.4rem,1.15rem+0.8vw,1.85rem)] font-medium leading-tight tracking-[-0.015em] text-ink transition-colors group-hover:text-cyan">
                {article.title}
              </Heading>
              <p className="measure mt-3 text-soft">{article.summary}</p>
            </div>
            {article.cover ? (
              <div aria-hidden="true" className="lg:col-span-2 lg:pt-1.5">
                <Image
                  src={article.cover}
                  alt={`${article.title} kapak görseli`}
                  width={1536}
                  height={1024}
                  sizes="(min-width: 1024px) 16vw, 100vw"
                  className="h-auto w-full max-w-md rounded-md border border-rule"
                />
              </div>
            ) : (
              <div aria-hidden="true" className="hidden justify-end lg:col-span-2 lg:flex lg:pt-1.5">
                <span className="inline-flex size-12 items-center justify-center rounded-full border border-field text-ink transition-colors group-hover:border-cyan group-hover:text-cyan">
                  <ArrowRight size={20} />
                </span>
              </div>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
