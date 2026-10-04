import { Suspense } from "react";
import { PageHead } from "@/components/page-head";
import { ResourceFilter } from "@/components/resource-filter";
import { ArticleList } from "@/components/article-list";
import { CtaBand } from "@/components/cta-band";
import { articles } from "@/content/articles";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Kaynaklar",
  description:
    "Otomasyona hangi işlerin uygun olduğu, yapay zekâ ajanı ile kural tabanlı otomasyonun farkı ve bir akışa başlamadan önce netleştirilmesi gerekenler üzerine yazılar.",
  path: "/kaynaklar",
});

export default function ResourcesPage() {
  return (
    <>
      <PageHead
        crumbs={[{ name: "Kaynaklar", path: "/kaynaklar" }]}
        title="Otomasyonu teknik olmayan bir dille anlatan yazılar"
        lead="Bir otomasyon projesine başlamadan önce sorulması gereken sorular, kavramlar arasındaki farklar ve somut örnekler. Yazılar eğitim amaçlıdır; kendi süreciniz için birlikte bakmak isterseniz formu kullanabilirsiniz."
      />
      <section aria-label="Yazı listesi" className="section pt-12 lg:pt-16">
        <div className="shell">
          <Suspense fallback={<ArticleList items={articles} />}>
            <ResourceFilter items={articles} />
          </Suspense>
        </div>
      </section>
      <CtaBand
        source="resources"
        title="Okuduklarınızı kendi sürecinize uygulamak ister misiniz?"
        secondary={{ href: "/hizmetler/surec-danismanligi", label: "Süreç danışmanlığı" }}
      />
    </>
  );
}
