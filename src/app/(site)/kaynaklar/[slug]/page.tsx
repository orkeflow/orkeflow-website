import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleLayout } from "@/components/article-layout";
import { ArticleList } from "@/components/article-list";
import { CtaBand } from "@/components/cta-band";
import { JsonLd } from "@/components/json-ld";
import { articles, getArticle } from "@/content/articles";
import { getService } from "@/content/services";
import type { Article } from "@/content/types";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl, siteConfig } from "@/lib/site-config";

// Only published articles get a route; drafts and unknown slugs return 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return articles.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/kaynaklar/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) return {};
  return pageMetadata({ title: article.title, description: article.summary, path: `/kaynaklar/${slug}`, type: "article" });
}

export default async function ArticlePage({ params }: PageProps<"/kaynaklar/[slug]">) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();

  const related = article.related
    .map((s) => getArticle(s))
    .filter((a): a is Article => Boolean(a));
  const services = article.relatedServices.map((s) => getService(s)!).filter(Boolean);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.summary,
    mainEntityOfPage: absoluteUrl(`/kaynaklar/${article.slug}`),
    inLanguage: "tr-TR",
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
      logo: { "@type": "ImageObject", url: absoluteUrl("/brand/orkeflow-logo-transparent.png") },
    },
    ...(article.author ? { author: { "@type": "Person", name: article.author } } : {}),
    ...(article.publishedAt ? { datePublished: article.publishedAt } : {}),
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <ArticleLayout
        article={article}
        aside={
          services.length > 0 ? (
            <div className="shell -mt-8 pb-[var(--section-space)]">
              <div className="grid gap-4 border-t border-rule pt-8 lg:grid-cols-12 lg:gap-8">
                <p className="t-label lg:col-span-3">İlgili hizmetler</p>
                <ul className="flex flex-wrap gap-x-6 gap-y-1 lg:col-span-8 lg:col-start-5">
                  {services.map((s) => (
                    <li key={s.slug}>
                      <Link href={`/hizmetler/${s.slug}`} className="link-quiet inline-flex min-h-11 items-center">
                        {s.name}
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
        secondary={{ href: "/kaynaklar", label: "Diğer yazılar" }}
      />
    </>
  );
}
