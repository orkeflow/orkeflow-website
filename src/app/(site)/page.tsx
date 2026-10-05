import type { Metadata } from "next";
import Link from "next/link";
import { HeroFilm } from "@/components/hero-film";
import { WorkloadLedger } from "@/components/home/workload-ledger";
import { ServiceSummary } from "@/components/home/service-summary";
import { ControlSection } from "@/components/home/control-section";
import { ProcessSummary } from "@/components/process-steps";
import { CtaBand } from "@/components/cta-band";
import { CtaLink } from "@/components/cta-link";
import { JsonLd } from "@/components/json-ld";
import { ArrowRight } from "@/components/icons";
import { organizationJsonLd } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: { absolute: "Orkeflow | Yapay zekâ ajanları ve iş akışı otomasyonu" },
  description: siteConfig.description,
  alternates: { canonical: "/" },
  openGraph: {
    title: "Orkeflow | Yapay zekâ ajanları ve iş akışı otomasyonu",
    description: siteConfig.description,
    url: "/",
  },
};

export default function HomePage() {
  return (
    <>
      <JsonLd data={organizationJsonLd()} />

      {/* 1. Opening: value proposition, actions, and the brand film in its own frame */}
      <section aria-labelledby="hero-baslik" className="shell pb-[var(--section-space)] pt-10 lg:pt-16">
        <div className="grid gap-x-8 lg:grid-cols-12">
          <h1 id="hero-baslik" className="t-display lg:col-span-10 xl:col-span-9">
            Tekrarlayan işleri akıllı akışlara dönüştürün.
          </h1>

          <div className="mt-7 lg:col-span-4 lg:mt-12">
            <p className="t-lead max-w-[36ch]">
              Orkeflow; yapay zekâ ajanları, otomasyon ve entegrasyonlarla ekiplerin günlük işlerini
              birbirine bağlar.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row lg:flex-col lg:items-start xl:flex-row">
              <CtaLink href="/iletisim" source="home-hero" className="btn btn-primary">
                Projenizi anlatın
                <ArrowRight size={18} />
              </CtaLink>
              <Link href="/cozumler" className="btn btn-ghost">
                Çözümleri inceleyin
              </Link>
            </div>
          </div>

          <div className="mt-10 lg:col-span-8 lg:mt-12">
            <HeroFilm />
          </div>
        </div>
      </section>

      {/* 2. The repeated work this solves */}
      <WorkloadLedger />

      {/* 3. Services */}
      <ServiceSummary />

      {/* 4. Control and sustainability */}
      <ControlSection />

      {/* 5. How a project runs */}
      <ProcessSummary />

      {/* 6. Closing call to action */}
      <CtaBand source="home-final" />
    </>
  );
}
