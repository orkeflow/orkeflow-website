import Link from "next/link";
import { PageHead } from "@/components/page-head";
import { CtaBand } from "@/components/cta-band";
import { BrandMark } from "@/components/brand-logo";
import { ArrowRight } from "@/components/icons";
import { aboutIntro, principles, team } from "@/content/about";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Hakkımızda",
  description:
    "Orkeflow'un yaklaşımı: teknik işi sadeleştirmek, süreci otomasyondan önce netleştirmek ve kontrolü ekipte tutmak.",
  path: "/hakkimizda",
});

export default function AboutPage() {
  return (
    <>
      <PageHead crumbs={[{ name: "Hakkımızda", path: "/hakkimizda" }]} title="Tekrar eden işi, kontrolü kaybetmeden akışa çeviriyoruz" lead={aboutIntro} />

      <section aria-labelledby="isim-baslik" className="section">
        <div className="shell grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-5">
              <BrandMark size={64} />
              <h2 id="isim-baslik" className="t-h2">
                Amblemdeki üç kol
              </h2>
            </div>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <p className="measure text-soft">
              Orkeflow amblemi, aynı merkezin etrafında birbirini izleyen üç koldan oluşur. Her kol, bir öncekinin
              bıraktığı yerden devam eder: bilgi akışa girer, işlenir ve sonuç bir sonraki adıma geçer. Turuncu bu
              hareketi, grafit ise akışı yönlendiren kontrolü taşır.
            </p>
            <p className="measure mt-5 text-soft">
              Ajanın akışın içinde, ama tek başına değil durması da bu yüzden. İşlerimizde ajan bir öneri hazırlar;
              karar ve onay, süreci yürüten ekipte kalır.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="ilkeler-baslik" className="section border-t border-rule">
        <div className="shell">
          <h2 id="ilkeler-baslik" className="t-h2">
            Çalışma ilkelerimiz
          </h2>
          <dl className="mt-12 border-t border-rule lg:mt-16">
            {principles.map((principle) => (
              <div key={principle.title} className="grid gap-3 border-b border-rule py-8 lg:grid-cols-12 lg:gap-8">
                <dt className="t-h3 flex items-start gap-3 lg:col-span-4">
                  <span aria-hidden="true" className="ring stage-in mt-[0.55rem]" />
                  {principle.title}
                </dt>
                <dd className="measure text-soft lg:col-span-7 lg:col-start-6">{principle.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {team.length > 0 ? (
        <section aria-labelledby="ekip-baslik" className="section border-t border-rule">
          <div className="shell">
            <h2 id="ekip-baslik" className="t-h2">
              Ekip
            </h2>
            <ul className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {team.map((member) => (
                <li key={member.name} className="border-t border-rule pt-6">
                  <p className="t-h3">{member.name}</p>
                  <p className="t-label mt-1">{member.role}</p>
                  {member.bio ? <p className="mt-3 text-mute">{member.bio}</p> : null}
                  {member.linkedin ? (
                    <p className="mt-3">
                      <a href={member.linkedin} rel="me noopener" target="_blank" className="link-quiet inline-flex min-h-11 items-center">
                        LinkedIn profili
                      </a>
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section aria-labelledby="referans-baslik" className="section border-t border-rule">
        <div className="shell grid gap-8 lg:grid-cols-12 lg:gap-8">
          <h2 id="referans-baslik" className="t-h2 lg:col-span-5">
            Neden burada müşteri logosu yok?
          </h2>
          <div className="lg:col-span-6 lg:col-start-7">
            <p className="measure text-soft">
              Yayımlamaya izin verilmiş bir müşteri çalışmamız olduğunda burada paylaşacağız. O zamana kadar
              referans, rakam veya logo göstermek yerine nasıl çalıştığımızı ve hangi işlere uygun olduğumuzu
              açıkça anlatmayı tercih ediyoruz.
            </p>
            <Link href="/cozumler" className="link-flow mt-6">
              <span className="link-flow__text">Örnek senaryoları inceleyin</span>
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      <CtaBand source="about" />
    </>
  );
}
