import { ArticleList } from "@/components/article-list";
import { OrderExamples } from "@/components/order-examples";
import { PageHead } from "@/components/page-head";
import { orderExamples } from "@/content/siparis-ornekleri";
import { postsByTopic } from "@/lib/blog/posts";
import { CtaBand } from "@/components/cta-band";
import { JsonLd } from "@/components/json-ld";
import { QuestionBlocks, QuestionIndex } from "@/components/question-blocks";
import { productBlocks } from "@/content/siparis-asistani";
import { absoluteUrl, siteConfig } from "@/lib/site-config";
import { pageMetadata } from "@/lib/seo";

const PATH = "/tezgah-yazili-siparis";
const DESCRIPTION =
  "Bayileriniz Telegram'dan, yazı yazmadan düğmelerle sipariş verir. Stok ve iskonto hesaplanır, onaylanan sipariş numaralı kaydedilir ve size bildirilir.";

export const metadata = pageMetadata({
  title: "Telegram Sipariş Botu: Toptancılar için Tezgah Yazılı Sipariş",
  description: DESCRIPTION,
  path: PATH,
});

const serviceJsonLd = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: "Tezgah Yazılı Sipariş",
  serviceType: "Telegram sipariş botu",
  description: DESCRIPTION,
  url: absoluteUrl(PATH),
  areaServed: { "@type": "Country", name: "Türkiye" },
  audience: { "@type": "BusinessAudience", name: "Toptancılar ve dağıtıcılar" },
  provider: { "@type": "Organization", name: siteConfig.name, url: absoluteUrl("/") },
};

export default function OrderAssistantPage() {
  const articles = postsByTopic("toptanci-siparis");
  return (
    <>
      <JsonLd data={serviceJsonLd} />
      <PageHead
        crumbs={[{ name: "Tezgah Yazılı Sipariş", path: PATH }]}
        title="Tezgah Yazılı Sipariş"
        lead="Bayileriniz siparişi işletmenizin kendi Telegram botundan, yazı yazmadan düğmelerle verir: önce grup, sonra ürün ve miktar. Stok ve iskonto hesaplanır; bayi onayladığında sipariş numaralı olarak panelinize düşer, size düğmeli bildirim gelir."
      >
        <QuestionIndex blocks={productBlocks} />
      </PageHead>

      <QuestionBlocks blocks={productBlocks} />

      <OrderExamples examples={orderExamples} />

      {articles.length > 0 ? (
        <section aria-labelledby="ilgili-yazilar" className="section border-t border-rule">
          <div className="shell">
            <h2 id="ilgili-yazilar" className="t-h2">
              Toptancı siparişleri üzerine yazılar
            </h2>
            <div className="mt-10">
              <ArticleList items={articles} headingLevel={3} />
            </div>
          </div>
        </section>
      ) : null}

      <CtaBand
        source="siparis-asistani"
        service="siparis-asistani"
        title="Bayileriniz yazmadan sipariş versin, siz tek düğmeyle onaylayın."
        text="Formda Tezgah Yazılı Sipariş seçili gelir. Sistemin sizin işinize uyup uymadığını ilk görüşmede birlikte görelim."
        secondary={{ href: "/hizmetler/yapay-zeka-ajanlari", label: "Yapay zekâ ajanları" }}
      />
    </>
  );
}
