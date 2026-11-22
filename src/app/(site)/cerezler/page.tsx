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
            <p>Site reklam veya takip çerezi kullanmaz. Tarayıcıda yalnızca şunlar saklanabilir:</p>
            <ul>
              <li>
                <strong className="font-medium text-ink">Çerez tercihi (zorunlu):</strong> Çerez penceresinde bir
                seçim yaptığınızda, seçiminizi hatırlamak için 180 gün saklanır. Böylece pencere her ziyarette
                yeniden açılmaz.
              </li>
              <li>
                <strong className="font-medium text-ink">Ölçüm çerezleri (isteğe bağlı):</strong> Şu anda sitede
                çalışan bir ölçüm aracı yok. Bir araç eklendiğinde yalnızca izin verdiyseniz çalışır.
              </li>
            </ul>

            <h2 id="ucuncu-taraf">Üçüncü taraf hizmetler</h2>
            <p>
              Site; reklam, sosyal medya eklentisi veya üçüncü taraf takip kodu içermez. Yazı tipleri sitenin kendi
              sunucusundan yüklenir. Bir ölçüm aracı eklenirse adı, amacı ve sakladığı çerezler bu sayfada listelenecek
              ve ancak onayınızdan sonra çalışacaktır.
            </p>

            <h2 id="silme">Çerezleri tarayıcınızdan nasıl silebilirsiniz?</h2>
            <p>
              Tarayıcınızda saklanan bilgileri istediğiniz zaman silebilirsiniz. Chrome, Edge, Firefox ve Safari&apos;de
              bu ayar gizlilik ya da site verileri bölümündedir; orkeflow.com için kayıtlı verileri tek başına ya da
              diğer sitelerle birlikte temizleyebilirsiniz. Silme işleminden sonra site, çerez tercihinizi bir sonraki
              ziyaretinizde yeniden sorar.
            </p>
            <p>
              Tarayıcınızı çerezleri tamamen reddedecek şekilde de ayarlayabilirsiniz. Sitenin herkese açık sayfaları
              çerez olmadan da eksiksiz çalışır; yalnızca çerez tercihiniz hatırlanmaz ve pencere her ziyarette yeniden
              açılır.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
