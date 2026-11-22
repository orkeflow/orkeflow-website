import Link from "next/link";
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
      <section aria-labelledby="blog-kimin-icin" className="section pt-0">
        <div className="shell">
          <div className="prose-flow [&>*]:max-w-[68ch]">
            <h2 id="blog-kimin-icin">Bu blog kimin için?</h2>
            <p>
              Yazılar; siparişlerini WhatsApp, telefon ya da e-postayla alan toptancılar, tekrar eden işlere zaman
              ayıran küçük ve orta ölçekli işletmeler ve yapay zekâyı işine nasıl katacağını merak eden işletme
              sahipleri için yazılır. Okumak için teknik bilgi gerekmez.
            </p>
            <p>
              Her yazı tek bir soruyu cevaplar. Bir sayı ya da iddia kullanıldığında kaynağı yazının sonunda
              gösterilir. Yeni yazıları <Link href="/blog/rss.xml">RSS akışından</Link> da takip edebilirsiniz.
            </p>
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
