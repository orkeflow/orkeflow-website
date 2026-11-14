import Link from "next/link";
import { PageHead } from "@/components/page-head";
import { CtaBand } from "@/components/cta-band";
import { ArrowRight } from "@/components/icons";
import { getService, services } from "@/content/services";
import type { ServiceSlug } from "@/content/types";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Hizmetler",
  description:
    "Yapay zekâ ajanları, iş akışı otomasyonu, entegrasyonlar, raporlama ve süreç danışmanlığı. Hangi hizmetin ihtiyacınıza uyduğunu bulun.",
  path: "/hizmetler",
});

const needs: { need: string; service: ServiceSlug }[] = [
  { need: "Gelen talepleri biri tek tek okuyup ilgili kişiye dağıtıyor.", service: "yapay-zeka-ajanlari" },
  { need: "Bir iş, bir kişiden diğerine geçerken hatırlatmalarla ilerliyor.", service: "is-akisi-otomasyonu" },
  { need: "Aynı bilgiyi birkaç farklı araca elle giriyoruz.", service: "entegrasyonlar" },
  { need: "Her hafta veya ay aynı raporu baştan hazırlıyoruz.", service: "raporlama" },
  { need: "Web sitemiz yok ya da eski; müşteri bizi internette bulamıyor.", service: "web-sitesi-olusturma" },
  { need: "Neyi otomatikleştireceğimizden henüz emin değiliz.", service: "surec-danismanligi" },
];

export default function ServicesPage() {
  return (
    <>
      <PageHead
        crumbs={[{ name: "Hizmetler", path: "/hizmetler" }]}
        title="Tekrar eden işi doğru yere bağlayan altı hizmet"
        lead="Her proje, hangi işin otomatikleşeceğini ve hangisinin insanda kalacağını birlikte belirlemekle başlar. Kapsam ihtiyaca göre çıkarılır; sabit paket veya fiyat listesi yoktur."
      />

      <section aria-labelledby="ihtiyac-baslik" className="section">
        <div className="shell">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-8">
            <h2 id="ihtiyac-baslik" className="t-h2 lg:col-span-6">
              Hangisiyle başlamalı?
            </h2>
            <p className="measure text-mute lg:col-span-5 lg:col-start-8">
              Bugün yaşadığınız duruma en yakın cümleyi bulun. Birden fazlası size uyuyorsa formda “Henüz emin
              değilim” seçeneğini işaretleyebilirsiniz.
            </p>
          </div>

          <ul className="mt-12 border-t border-rule lg:mt-16">
            {needs.map((row) => {
              const service = getService(row.service)!;
              return (
                <li key={row.service} className="border-b border-rule">
                  <Link
                    href={`/hizmetler/${service.slug}`}
                    className="group grid gap-3 py-7 no-underline lg:grid-cols-12 lg:items-center lg:gap-8"
                  >
                    <span className="text-[1.125rem] text-[#c4d0e0] lg:col-span-6">{row.need}</span>
                    <span aria-hidden="true" className="hidden items-center lg:col-span-2 lg:flex">
                      <span className="ring stage-in" />
                      <span className="h-px flex-1 bg-rule transition-colors duration-200 group-hover:bg-blue" />
                      <span className="ring stage-agent" />
                    </span>
                    <span className="flex items-center justify-between gap-4 lg:col-span-4">
                      <span className="t-h3 text-ink transition-colors group-hover:text-cyan">
                        <span className="sr-only">Önerilen başlangıç: </span>
                        {service.name}
                      </span>
                      <ArrowRight size={20} className="shrink-0 text-ink transition group-hover:translate-x-1 group-hover:text-cyan" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section aria-labelledby="tum-hizmetler" className="section border-t border-rule">
        <div className="shell">
          <h2 id="tum-hizmetler" className="t-h2">
            Hizmetlerin tamamı
          </h2>
          <div className="mt-12 grid gap-x-8 lg:mt-16 lg:grid-cols-2">
            {services.map((service, index) => (
              <article
                key={service.slug}
                className={`border-t border-rule py-10 ${index % 2 === 1 ? "lg:border-l lg:pl-8" : "lg:pr-8"} ${
                  index === services.length - 1 && services.length % 2 === 1 ? "lg:col-span-2 lg:pr-0" : ""
                }`}
              >
                <h3 className="text-[clamp(1.5rem,1.2rem+0.9vw,2rem)] font-medium leading-tight tracking-[-0.015em]">
                  <Link href={`/hizmetler/${service.slug}`} className="no-underline hover:text-cyan">
                    {service.name}
                  </Link>
                </h3>
                <p className="measure mt-4 text-[#c4d0e0]">{service.summary}</p>
                <h4 className="t-label mt-6">Kimler için</h4>
                <ul className="prose-flow mt-2 measure text-[0.98rem]">
                  {service.forWhom.slice(0, 2).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <Link href={`/hizmetler/${service.slug}`} className="link-flow mt-6">
                  <span className="link-flow__text">{service.name} ayrıntıları</span>
                  <ArrowRight size={18} />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <CtaBand source="services-list" />
    </>
  );
}
