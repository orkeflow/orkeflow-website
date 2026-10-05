import { PageHead } from "@/components/page-head";
import { LegalDraftNotice } from "@/components/legal-draft-notice";
import { CookiePreferences } from "@/components/cookie-preferences";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Çerez tercihleri",
  description: "Orkeflow web sitesinin kullandığı çerezler, tarayıcı depolaması ve ölçüm tercihleri.",
  path: "/cerezler",
});

export default function CookiesPage() {
  return (
    <>
      <PageHead
        crumbs={[{ name: "Çerez tercihleri", path: "/cerezler" }]}
        title="Çerez tercihleri"
        lead="Sitenin tarayıcınızda neyi, neden sakladığını ve tercihlerinizi nasıl değiştirebileceğinizi burada bulabilirsiniz."
      />
      <section className="section pt-12 lg:pt-16">
        <div className="shell grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="prose-flow lg:col-span-8 [&>*]:max-w-[68ch]">
            <LegalDraftNotice />

            <h2 id="tercihler">Tercihleriniz</h2>
            <CookiePreferences />

            <h2 id="kullanilanlar">Şu anda kullanılanlar</h2>
            <p>Site, varsayılan olarak çerez kullanmaz. Tarayıcıda yalnızca şunlar saklanabilir:</p>
            <ul>
              <li>
                <strong className="font-medium text-ink">Oturum depolaması (sessionStorage):</strong> Zaman kazanımı
                hesaplayıcısında “Bu tahmini proje formuna ekle” düğmesine bastığınızda, girdiğiniz üç sayı ve sonuç
                form sayfasına taşınmak için saklanır. Sekmeyi kapattığınızda silinir; formdan da kaldırabilirsiniz.
              </li>
              <li>
                <strong className="font-medium text-ink">Ölçüm tercihi çerezi:</strong> Yalnızca bir ölçüm aracı
                etkinleştirildiğinde ve bir seçim yaptığınızda, seçiminizi hatırlamak için 180 gün saklanır.
              </li>
            </ul>

            <h2 id="ucuncu-taraf">Üçüncü taraf hizmetler</h2>
            <p>
              Site; reklam, sosyal medya eklentisi veya üçüncü taraf takip kodu içermez. Yazı tipleri sitenin kendi
              sunucusundan yüklenir. Bir ölçüm aracı eklenirse adı, amacı ve sakladığı çerezler bu sayfada listelenecek
              ve ancak onayınızdan sonra çalışacaktır.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
