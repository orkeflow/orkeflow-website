import Link from "next/link";
import { PageHead } from "@/components/page-head";
import { LegalDraftNotice } from "@/components/legal-draft-notice";
import { pageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

export const metadata = pageMetadata({
  title: "Gizlilik bilgilendirmesi",
  description: "Orkeflow iletişim formuyla toplanan bilgiler ve KVKK aydınlatma metni.",
  path: "/gizlilik",
});

export default function PrivacyPage() {
  const { company, contact } = siteConfig;
  return (
    <>
      <PageHead
        crumbs={[{ name: "Gizlilik bilgilendirmesi", path: "/gizlilik" }]}
        title="Gizlilik ve KVKK aydınlatma metni"
        lead="Bu sayfa, sitede hangi bilgilerin neden toplandığını ve nasıl kullanıldığını sade bir dille anlatır."
      />
      <section className="section pt-12 lg:pt-16">
        <div className="shell grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="prose-flow lg:col-span-8 [&>*]:max-w-[68ch]">
            <LegalDraftNotice />

            <h2 id="kvkk">KVKK Aydınlatma Metni</h2>
            <p>
              6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında, iletişim formunu doldurduğunuzda hangi
              bilgilerinizin toplandığını, ne için kullanıldığını ve haklarınızı bu sayfanın aşağıdaki bölümlerinde
              bulabilirsiniz. Formdaki onay kutusu bu metne bağlanır.
            </p>

            <h2 id="sorumlu">Veri sorumlusu</h2>
            <p>
              {company.legalName
                ? `${company.legalName}.`
                : "Veri sorumlusunun unvanı ve adresi yayın öncesinde bu bölüme eklenecektir."}{" "}
              {contact.email ? `Gizlilikle ilgili sorularınız için: ${contact.email}.` : null}
            </p>

            <h2 id="toplanan">İletişim formuyla toplanan bilgiler</h2>
            <p>
              <Link href="/#iletisim">İletişim formunu</Link> doldurduğunuzda yalnızca formda gördüğünüz alanları
              alırız:
            </p>
            <ul>
              <li>Zorunlu: ad soyad, telefon, e-posta ve ilgilendiğiniz hizmet.</li>
              <li>Bu aydınlatma metnini okuduğunuza dair onayınız.</li>
              <li>Teknik olarak: talebin oluşturulma zamanı, formun gönderildiği sayfa ve bir talep numarası.</li>
            </ul>
            <p>
              Formda parola, erişim anahtarı veya müşterilerinize ait kişisel veri istemiyoruz; lütfen bu tür bilgileri
              yazmayın.
            </p>

            <h2 id="amac">Bilgileri ne için kullanırız?</h2>
            <p>
              Bilgileri yalnızca talebinizi değerlendirmek ve size bu talep hakkında geri dönmek için kullanırız.
              Form bilgileri pazarlama listelerine eklenmez ve ölçüm araçlarına gönderilmez.
            </p>

            <h2 id="iletim">Bilgiler nereye iletilir?</h2>
            <p>
              Talepler, sitenin yapılandırılmış teslimat kanalına iletilir: bir e-posta gönderim hizmeti veya şirketin
              kullandığı bir iş akışı aracı. Kullanılan hizmet sağlayıcının adı ve bilgilerin saklandığı yer, teslimat
              kanalı kesinleştiğinde bu bölümde belirtilecektir.
            </p>

            <h2 id="saklama">Saklama süresi</h2>
            <p>
              Talepler, değerlendirme ve olası proje görüşmesi için gerekli olduğu süre boyunca saklanır. Kesin saklama
              süresi, şirketin veri işleme politikası onaylandığında burada yer alacaktır.
            </p>

            <h2 id="olcum">Ölçüm ve çerezler</h2>
            <p>
              Site şu anda ölçüm veya reklam amaçlı çerez kullanmıyor. Ayrıntılar ve tercihler için{" "}
              <Link href="/cerezler">çerez tercihleri</Link> sayfasına bakabilirsiniz.
            </p>

            <h2 id="haklar">Haklarınız</h2>
            <p>
              Hakkınızda tutulan bilgilere erişmek, düzeltilmesini veya silinmesini istemek için bize yazabilirsiniz.
              Başvuru yöntemi ve ilgili mevzuat kapsamındaki haklarınızın tam listesi, metin onaylandığında bu bölüme
              eklenecektir.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
