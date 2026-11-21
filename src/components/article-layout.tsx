import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Article, ArticleBlock } from "@/content/types";
import { topicLabels } from "@/content/blog-topics";
import { Breadcrumbs } from "./page-head";

function Block({ block }: { block: ArticleBlock }) {
  switch (block.type) {
    case "p":
      return <p>{block.text}</p>;
    case "h2":
      return <h2 id={block.id}>{block.text}</h2>;
    case "ul":
      return (
        <ul>
          {block.items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ol>
          {block.items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ol>
      );
    case "note":
      return (
        <aside className="note" aria-label={block.title}>
          <p className="font-medium text-ink">{block.title}</p>
          <p className="mt-2">{block.text}</p>
        </aside>
      );
    case "compare":
      return (
        <div className="overflow-x-auto" role="region" aria-label="Karşılaştırma tablosu" tabIndex={0}>
          <table className="compare min-w-[34rem]">
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">Ölçüt</span>
                </th>
                <th scope="col">{block.columns[0]}</th>
                <th scope="col">{block.columns[1]}</th>
              </tr>
            </thead>
            <tbody>
              {block.rows.map(([label, a, b], i) => (
                <tr key={i}>
                  <th scope="row">{label}</th>
                  <td>{a}</td>
                  <td>{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

export function ArticleLayout({ article, aside }: { article: Article; aside?: ReactNode }) {
  const toc = article.body.filter((b): b is Extract<ArticleBlock, { type: "h2" }> => b.type === "h2");
  return (
    <article>
      <header className="page-head">
        <div className="shell">
          <Breadcrumbs
            items={[
              { name: "Blog", path: "/blog" },
              { name: article.title, path: `/blog/${article.slug}` },
            ]}
          />
          <div className="mt-6 grid gap-8 lg:mt-10 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-9">
              <h1 className="t-h1 max-w-[22ch]">{article.title}</h1>
              <p className="t-lead measure mt-6">{article.summary}</p>
              <p className="t-label mt-6">
                <Link href={`/blog/konu/${article.topic}`} className="text-mute no-underline hover:text-ink">
                  {topicLabels[article.topic]}
                </Link>
                <span aria-hidden="true" className="mx-3 inline-block h-px w-4 align-middle bg-field" />
                {article.readingMinutes} dakikalık okuma
              </p>
              <p className="mt-6 text-[0.95rem] text-mute">
                <span>{article.author}</span>
                <time dateTime={article.publishedAt} className="ml-3">
                  {new Date(article.publishedAt).toLocaleDateString("tr-TR", { dateStyle: "long" })}
                </time>
                {article.updatedAt ? (
                  <span className="ml-3">
                    (güncellendi:{" "}
                    <time dateTime={article.updatedAt}>
                      {new Date(article.updatedAt).toLocaleDateString("tr-TR", { dateStyle: "long" })}
                    </time>
                    )
                  </span>
                ) : null}
              </p>
            </div>
          </div>
        </div>
      </header>

      {article.cover ? (
        <div className="shell">
          <Image
            src={article.cover}
            alt={`${article.title}: yazının özet görseli`}
            width={1536}
            height={1024}
            priority
            sizes="(min-width: 1024px) 75vw, 100vw"
            className="h-auto w-full rounded-lg border border-rule lg:w-9/12"
          />
        </div>
      ) : null}

      <div className="shell section grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-8">
        {toc.length > 1 ? (
          <nav aria-label="Yazının bölümleri" className="lg:col-span-3">
            <div className="lg:sticky lg:top-[calc(var(--header-h)+32px)]">
              <p className="t-label">Bu yazıda</p>
              <ol className="mt-3 border-t border-rule">
                {toc.map((h) => (
                  <li key={h.id} className="border-b border-rule">
                    <a href={`#${h.id}`} className="flex min-h-11 items-center py-2 text-[0.95rem] text-mute no-underline hover:text-ink">
                      {h.text}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>
        ) : null}
        <div className="prose-flow text-[1.0625rem] lg:col-span-8 lg:col-start-5 [&>*]:max-w-[68ch]">
          {article.body.map((block, index) => (
            <Block key={index} block={block} />
          ))}
        </div>
      </div>
      {article.sources.length > 0 ? (
        <section aria-labelledby="kaynaklar" className="shell -mt-8 pb-[var(--section-space)]">
          <div className="grid gap-4 border-t border-rule pt-8 lg:grid-cols-12 lg:gap-8">
            <h2 id="kaynaklar" className="t-label lg:col-span-3">Kaynaklar</h2>
            <ol className="grid gap-2 text-[0.95rem] text-mute lg:col-span-8 lg:col-start-5">
              {article.sources.map((s, i) => (
                <li key={i}>
                  <a href={s.url} rel="noopener" className="link-quiet">{s.name}</a>
                  <span className="ml-2">({s.date})</span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ) : null}
      {aside}
    </article>
  );
}
