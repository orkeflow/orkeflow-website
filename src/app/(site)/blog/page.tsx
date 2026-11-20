import { PageHead } from "@/components/page-head";
import { ArticleList } from "@/components/article-list";
import { CtaBand } from "@/components/cta-band";
import { TopicNav } from "@/components/topic-nav";
import { posts } from "@/lib/blog/posts";
import { pageMetadata } from "@/lib/seo";

export const metadata = {
  ...pageMetadata({
    title: "Blog",
    description:
      "Toptancılar ve işletmeler için sipariş, otomasyon ve yapay zekâ üzerine sade, kaynaklı yazılar. Her yazı bir soruyu doğrudan cevaplar.",
    path: "/blog",
  }),
  alternates: { canonical: "/blog", types: { "application/rss+xml": "/blog/rss.xml" } },
};

export default function BlogPage() {
  return (
    <>
      <PageHead
        crumbs={[{ name: "Blog", path: "/blog" }]}
        title="İşletmeniz için otomasyon ve yapay zekâ yazıları"
        lead="Sipariş, tekrar eden işler ve yapay zekâ üzerine sorulan soruların sade cevapları. Her yazının sonunda kaynakları yer alır."
      />
      <section aria-label="Yazı listesi" className="section pt-12 lg:pt-16">
        <div className="shell">
          <TopicNav />
          <div className="mt-10">
            <ArticleList items={posts} />
          </div>
        </div>
      </section>
      <CtaBand
        source="blog"
        title="Okuduklarınızı kendi işinize uygulamak ister misiniz?"
        secondary={{ href: "/hizmetler/surec-danismanligi", label: "Süreç danışmanlığı" }}
      />
    </>
  );
}
