import { PageHead } from "@/components/page-head";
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

      <CtaBand
        source="siparis-asistani"
        service="yapay-zeka-ajanlari"
        title="Siparişlerinizi WhatsApp'tan almaya devam edin, yazma işini asistana bırakın."
        text="Ürün ve bayi düzeninizi birkaç cümleyle anlatın. Asistanın sizin işinize uyup uymadığını ilk görüşmede birlikte görelim."
        secondary={{ href: "/hizmetler/yapay-zeka-ajanlari", label: "Yapay zekâ ajanları" }}
      />
    </>
  );
}
