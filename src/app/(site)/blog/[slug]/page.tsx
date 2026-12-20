import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleLayout } from "@/components/article-layout";
import { ArticleList } from "@/components/article-list";
import { CtaBand } from "@/components/cta-band";
import { JsonLd } from "@/components/json-ld";
import { getPost, posts } from "@/lib/blog/posts";
import { getService } from "@/content/services";
import { topicGuides } from "@/content/blog-topics";
import type { Article } from "@/content/types";
import { blogPostingJsonLd, trimDescription } from "@/lib/blog/seo";
import { pageMetadata } from "@/lib/seo";

// Only published articles get a route; drafts and unknown slugs return 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return posts.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  const image = { url: `/blog/${slug}/opengraph-image`, width: 1200, height: 630, alt: post.title };
  const base = pageMetadata({
    title: post.title,
    description: trimDescription(post.summary),
    path: `/blog/${slug}`,
    type: "article",
    image,
  });
  // Search results cut titles past ~65 characters; long post titles drop the " | Orkeflow" suffix.
  const title = `${post.title} | Orkeflow`.length > 65 ? { absolute: post.title } : post.title;
  return {
    ...base,
    title,
    authors: [{ name: post.author }],
    openGraph: {
      ...base.openGraph,
      type: "article",
      images: [image],
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt ?? post.publishedAt,
    },
  };
}

export default async function ArticlePage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const article = getPost(slug);
  if (!article) notFound();

  const related = article.related
    .map((s) => getPost(s))
    .filter((a): a is Article => Boolean(a));
  const services = article.relatedServices.map((s) => getService(s)!).filter(Boolean);
  const guide = topicGuides[article.topic];
  const asideLinks = [
    ...(guide ? [guide] : []),
    ...services.map((s) => ({ href: `/hizmetler/${s.slug}`, label: s.name })),
  ];

  const jsonLd = blogPostingJsonLd(article);

  return (
    <>
      <JsonLd data={jsonLd} />
      <ArticleLayout
        article={article}
        aside={
          asideLinks.length > 0 ? (
            <div className="shell -mt-8 pb-[var(--section-space)]">
              <div className="grid gap-4 border-t border-rule pt-8 lg:grid-cols-12 lg:gap-8">
                <p className="t-label lg:col-span-3">İlgili sayfalar</p>
                <ul className="flex flex-wrap gap-x-6 gap-y-1 lg:col-span-8 lg:col-start-5">
                  {asideLinks.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="link-quiet inline-flex min-h-11 items-center">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null
        }
      />

      {related.length > 0 ? (
        <section aria-labelledby="ilgili-yazilar" className="section border-t border-rule">
          <div className="shell">
            <h2 id="ilgili-yazilar" className="t-h2">
              İlgili yazılar
            </h2>
            <div className="mt-10">
              <ArticleList items={related} headingLevel={3} />
            </div>
          </div>
        </section>
      ) : null}

      <CtaBand
        source={`article-${article.slug}`}
        service={article.relatedServices[0]}
        title="Bu yazıdaki soruları kendi sürecinize birlikte uygulayalım."
        text="Formda ilgili hizmet seçili olarak açılır. Sürecinizi birkaç cümleyle anlatmanız yeterli."
        secondary={{ href: "/blog", label: "Diğer yazılar" }}
      />
    </>
  );
}
