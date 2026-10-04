import { PageHead } from "@/components/page-head";
import { ProcessDetail } from "@/components/process-steps";
import { CtaBand } from "@/components/cta-band";
import { TimeEstimator } from "@/components/time-estimator";
import { Faq } from "@/components/faq";
import { homeFaqs } from "@/content/home";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Yaklaşımımız",
  description:
    "Keşif, akış tasarımı, pilot ve doğrulama, devreye alma, izleme ve iyileştirme: her aşamada sizden beklenen girdi ve teslim edilen çıktı.",
  path: "/yaklasimimiz",
});

export default function ApproachPage() {
  return (
    <>
      <PageHead
        crumbs={[{ name: "Yaklaşımımız", path: "/yaklasimimiz" }]}
        title="Keşiften iyileştirmeye beş aşama"
        lead="Her otomasyon projesi aynı sırayla ilerler: süreci anlamak, akışı tasarlamak, küçük bir kapsamda denemek, günlük kullanıma almak ve izlemek. Her aşamada sizden neye ihtiyaç duyduğumuz ve sonunda ne teslim ettiğimiz bellidir."
      />

      <section aria-label="Aşamalar" className="section">
        <div className="shell">
          <ProcessDetail />
        </div>
      </section>

      <section aria-labelledby="sure-baslik" className="section border-t border-rule">
        <div className="shell grid gap-8 lg:grid-cols-12 lg:gap-8">
          <h2 id="sure-baslik" className="t-h2 lg:col-span-5">
            Süre ve fiyat neden en başta verilmiyor?
          </h2>
          <div className="lg:col-span-6 lg:col-start-7">
            <p className="measure text-[#c4d0e0]">
              Bir akışın ne kadar sürede kurulacağı; bağlanacak araçlara, istisnaların sayısına ve onay adımlarına
              bağlıdır. Bunlar keşif aşamasında netleşir. Kapsamı görmeden verilen bir süre veya fiyat, ya gereğinden
              yüksek olur ya da proje ilerledikçe değişir.
            </p>
            <p className="measure mt-5 text-[#c4d0e0]">
              Bu yüzden keşiften sonra kapsamı, gereken erişimleri ve pilot için başarı ölçütünü yazılı olarak
              paylaşırız. Süre ve maliyet bu yazılı kapsam üzerinden konuşulur.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="tahmin-baslik" className="section border-t border-rule">
        <div className="shell grid gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <h2 id="tahmin-baslik" className="t-h2">
              Bir işin size ayda kaç saate mal olduğunu hesaplayın
            </h2>
            <p className="measure mt-5 text-mute">
              Tekrar eden tek bir işi düşünün ve üç değeri girin. Hesap yalnızca zamanı gösterir; parasal bir
              değer veya garanti içermez.
            </p>
          </div>
          <div className="lg:col-span-7">
            <TimeEstimator />
          </div>
        </div>
      </section>

      <section aria-labelledby="sss-baslik" className="section border-t border-rule">
        <div className="shell grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <h2 id="sss-baslik" className="t-h2">
              Sık sorulan sorular
            </h2>
            <p className="measure mt-5 text-mute">
              Yanıtını bulamadığınız bir soru varsa formda yazabilirsiniz.
            </p>
          </div>
          <div className="lg:col-span-8">
            <Faq items={homeFaqs} />
          </div>
        </div>
      </section>

      <CtaBand source="approach" secondary={{ href: "/hizmetler", label: "Hizmetleri inceleyin" }} />
    </>
  );
}
