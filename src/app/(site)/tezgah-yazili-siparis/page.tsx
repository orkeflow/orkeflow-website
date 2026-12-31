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
  "Bayileriniz Telegram'dan düğmelerle ya da yazarak sipariş verir. Stok ve iskonto hesaplanır, onaylanan sipariş numaralı kaydedilir ve size bildirilir.";

export const metadata = pageMetadata({
  title: "Toptancı Telegram Sipariş Botu: Tezgah Yazılı Sipariş",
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

const VIDEO = "/media/urunler/tezgah-yazili-siparis";
const VIDEO_SECONDS = 83;
const VIDEO_TRANSCRIPT = [
  "Bayileriniz siparişi mesajla yazıyor. Peki bu mesajları kim okuyup sisteme geçiriyor?",
  "Kısaltmalar, yazım hataları, elli yerine beş yüz yazılan miktarlar. Sabah herkes aynı anda yazıyor. Akşam gelen sipariş sabaha kadar bekliyor.",
  "Tezgah Yazılı Sipariş'te bayi yazmaz, seçer. Firmanızın Telegram botunda önce ürün grubuna, sonra ürüne dokunur. Ürünler ve fiyatlar sizin listenizden gelir.",
  "Miktarı hazır düğmelerden ya da rakam tuşlarından seçer. Stok yetmezse sistem bunu söyler. Stoktaki miktarı ya da yerine başka bir ürünü önerir.",
  "Bayi iskontolu özeti görür ve tek tuşla onaylar. Sipariş numarası hemen gelir. Aynı anda sizin telefonunuza bildirim düşer.",
  "Bildirimdeki düğmeyle siparişi onaylarsınız ya da sebebini seçip reddedersiniz. Bayiye haber kendiliğinden gider. Gün sonu raporu Telegram'a ya da e-postanıza gelir.",
  "Düzenli alan bayi, son siparişini tek düğmeyle tekrarlar. Bayi yalnızca sizin listenizden seçtiği için yanlış okunan ürün ya da belirsiz miktar olmaz.",
  "Bayi düğmeye bassın, sipariş hazır olsun. Tezgah Yazılı Sipariş. Orkeflow.",
];

const videoJsonLd = {
  "@context": "https://schema.org",
  "@type": "VideoObject",
  name: "Tezgah Yazılı Sipariş nasıl çalışır? | Orkeflow",
  description: DESCRIPTION,
  thumbnailUrl: absoluteUrl(`${VIDEO}.jpg`),
  contentUrl: absoluteUrl(`${VIDEO}.mp4`),
  uploadDate: "2026-12-07T12:00:00+03:00",
  duration: `PT${VIDEO_SECONDS}S`,
  inLanguage: "tr",
  transcript: VIDEO_TRANSCRIPT.join(" "),
};

export default function OrderAssistantPage() {
  const articles = postsByTopic("toptanci-siparis");
  return (
    <>
      <JsonLd data={serviceJsonLd} />
      <PageHead
        crumbs={[{ name: "Tezgah Yazılı Sipariş", path: PATH }]}
        title="Tezgah Yazılı Sipariş"
        lead="Bayileriniz siparişi işletmenizin kendi Telegram botundan verir: ürünü ve miktarı düğmelerle seçer ya da siparişini yazar. Stok ve iskonto hesaplanır; bayi onayladığında sipariş numaralı olarak panelinize düşer, size düğmeli bildirim gelir."
      >
        <p className="mt-6">
          <a href="https://tezgah.orkeflow.com/" className="btn btn-ghost">
            Tezgah&apos;ın kendi sayfasını açın
          </a>
        </p>
        <QuestionIndex blocks={productBlocks} />
      </PageHead>

      <section aria-labelledby="video-baslik" className="section border-b border-rule">
        <JsonLd data={videoJsonLd} />
        <div className="shell grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-6">
            <h2 id="video-baslik" className="t-h2">
              {VIDEO_SECONDS} saniyede Tezgah Yazılı Sipariş
            </h2>
            <p className="measure mt-6 text-mute">
              Bayinin Telegram&apos;da düğmelerle sipariş vermesi, size gelen bildirim ve gün sonu raporu. Sesli
              anlatım, yazılar videonun içinde. Video düğmeli siparişi gösterir; bayi isterse siparişini yazarak da
              verebilir.
            </p>
            <details className="mt-6 border-t border-rule pt-4">
              <summary className="cursor-pointer font-medium text-ink">Videonun metni</summary>
              <div className="mt-4 space-y-3 text-soft">
                {VIDEO_TRANSCRIPT.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </details>
          </div>
          <div className="lg:col-span-6">
            <video
              controls
              playsInline
              preload="metadata"
              poster={`${VIDEO}.jpg`}
              width={1080}
              height={1920}
              className="mx-auto aspect-[9/16] h-auto w-full max-w-[360px] rounded-[8px] border border-rule bg-surface"
            >
              <source src={`${VIDEO}.mp4`} type="video/mp4" />
              <track kind="captions" srcLang="tr" label="Türkçe" src={`${VIDEO}.vtt`} />
            </video>
          </div>
        </div>
      </section>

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
        title="Bayileriniz Telegram'dan sipariş versin, siz tek düğmeyle onaylayın."
        text="Formda Tezgah Yazılı Sipariş seçili gelir. Sistemin sizin işinize uyup uymadığını ilk görüşmede birlikte görelim."
        secondary={{ href: "/hizmetler/yapay-zeka-ajanlari", label: "Yapay zekâ ajanları" }}
      />
    </>
  );
}
