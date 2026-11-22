import Link from "next/link";
import { PageHead } from "@/components/page-head";
import { CtaBand } from "@/components/cta-band";
import { JsonLd } from "@/components/json-ld";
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
        <nav aria-label="Sayfa içeriği" className="mt-8">
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[0.95rem]">
            {productBlocks.map((block) => (
              <li key={block.id}>
                <Link href={`#${block.id}`} className="link-quiet inline-flex min-h-11 items-center">
                  {block.question}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </PageHead>

      {productBlocks.map((block, index) => (
        <section
          key={block.id}
          id={block.id}
          aria-labelledby={`${block.id}-baslik`}
          className={`section scroll-mt-24 ${index === 0 ? "" : "border-t border-rule"}`}
        >
          <div className="shell grid gap-8 lg:grid-cols-12 lg:gap-8">
            <h2 id={`${block.id}-baslik`} className="t-h2 lg:col-span-5">
              {block.question}
            </h2>
            <div className="prose-flow lg:col-span-7 [&>*]:max-w-[68ch]">
              {block.paragraphs.map((text) => (
                <p key={text}>{text}</p>
              ))}
              {block.list ? (
                block.id === "adim-adim" ? (
                  <ol>
                    {block.list.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ol>
                ) : (
                  <ul>
                    {block.list.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )
              ) : null}
              {block.after?.map((text) => (
                <p key={text}>{text}</p>
              ))}
              {block.source ? <p className="text-[0.9rem] text-mute">{block.source}</p> : null}
            </div>
          </div>
        </section>
      ))}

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
