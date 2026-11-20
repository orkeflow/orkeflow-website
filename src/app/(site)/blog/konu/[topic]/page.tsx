import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleList } from "@/components/article-list";
import { CtaBand } from "@/components/cta-band";
import { PageHead } from "@/components/page-head";
import { TopicNav } from "@/components/topic-nav";
import { blogTopics, isBlogTopic, topicLabels } from "@/content/blog-topics";
import { postsByTopic } from "@/lib/blog/posts";
import { pageMetadata } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return blogTopics.map((topic) => ({ topic }));
}

export async function generateMetadata({ params }: PageProps<"/blog/konu/[topic]">): Promise<Metadata> {
  const { topic } = await params;
  if (!isBlogTopic(topic)) return {};
  const meta = pageMetadata({
    title: `${topicLabels[topic]} yazıları`,
    description: `Orkeflow blogunda ${topicLabels[topic].toLocaleLowerCase("tr")} konusundaki yazılar: sorulan soruların sade ve kaynaklı cevapları.`,
    path: `/blog/konu/${topic}`,
  });
  // A topic with no posts is a thin page: keep it out of the index but let crawlers follow its links.
  return postsByTopic(topic).length === 0 ? { ...meta, robots: { index: false, follow: true } } : meta;
}

export default async function TopicPage({ params }: PageProps<"/blog/konu/[topic]">) {
  const { topic } = await params;
  if (!isBlogTopic(topic)) notFound();
  const items = postsByTopic(topic);
  return (
    <>
      <PageHead
        crumbs={[
          { name: "Blog", path: "/blog" },
          { name: topicLabels[topic], path: `/blog/konu/${topic}` },
        ]}
        title={`${topicLabels[topic]} yazıları`}
      />
      <section aria-label="Yazı listesi" className="section pt-12 lg:pt-16">
        <div className="shell">
          <TopicNav active={topic} />
          <div className="mt-10">
            {items.length > 0 ? (
              <ArticleList items={items} />
            ) : (
              <p className="t-h3 border-y border-rule py-14">Bu konuda henüz yazı yok.</p>
            )}
          </div>
        </div>
      </section>
      <CtaBand source={`blog-${topic}`} />
    </>
  );
}
