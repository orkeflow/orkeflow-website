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

const PATH = "/whatsapp-siparis-asistani";
const DESCRIPTION =
  "Bayileriniz WhatsApp'tan nasıl yazıyorsa öyle sipariş verir. Asistan ürünü eşleştirir, stoğu kontrol eder, onaylanan siparişi numaralı kaydeder.";

export const metadata = pageMetadata({
  title: "WhatsApp Sipariş Otomasyonu: Toptancılar için Asistan",
  description: DESCRIPTION,
  path: PATH,
});

const serviceJsonLd = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: "WhatsApp Sipariş Asistanı",
  serviceType: "WhatsApp sipariş otomasyonu",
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
        crumbs={[{ name: "WhatsApp Sipariş Asistanı", path: PATH }]}
        title="WhatsApp Sipariş Asistanı"
        lead="Bayileriniz WhatsApp'tan nasıl yazıyorsa öyle sipariş verir. Asistan mesajı okur, ürünü listenizde bulur, stoğu ve iskontoyu hesaplar; bayi onayladığında sipariş numaralı olarak panelinize düşer."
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
        title="Siparişlerinizi WhatsApp'tan almaya devam edin, yazma işini asistana bırakın."
        text="Formda WhatsApp Sipariş Asistanı seçili gelir. Asistanın sizin işinize uyup uymadığını ilk görüşmede birlikte görelim."
        secondary={{ href: "/hizmetler/yapay-zeka-ajanlari", label: "Yapay zekâ ajanları" }}
      />
    </>
  );
}
