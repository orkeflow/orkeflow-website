import { Suspense } from "react";
import { PageHead } from "@/components/page-head";
import { ScenarioFilter } from "@/components/scenario-filter";
import { ScenarioRoutes } from "@/components/scenario-routes";
import { CtaBand } from "@/components/cta-band";
import { scenarios } from "@/content/scenarios";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Çözüm senaryoları",
  description:
    "Satış ve CRM, müşteri desteği, e-ticaret ve operasyon raporlaması için örnek otomasyon senaryoları. Ekip ve hizmete göre filtreleyin.",
  path: "/cozumler",
});

export default function SolutionsPage() {
  return (
    <>
      <PageHead
        crumbs={[{ name: "Çözümler", path: "/cozumler" }]}
        title="Örnek çözüm senaryoları"
        lead="Henüz yayımlanmış bir müşteri çalışmamız yok. Bu sayfadaki dört senaryo, sık karşılaşılan işlerin bir akışta nasıl ele alınabileceğini gösteren örneklerdir. Her biri, mevcut problemden başlayıp insan onayına ve aksiyona kadar ilerler."
      />

      <section aria-label="Senaryo listesi" className="section pt-12 lg:pt-16">
        <div className="shell">
          {/* Without JavaScript (or before hydration) the full list is shown. */}
          <Suspense fallback={<ScenarioRoutes items={scenarios} headingLevel={2} />}>
            <ScenarioFilter />
          </Suspense>
        </div>
      </section>

      <CtaBand
        source="solutions-list"
        title="Sizin süreciniz bu örneklerden farklı mı?"
        text="Çoğu zaman öyledir. Sürecinizi kendi kelimelerinizle anlatın; hangi kısmının akışa uygun olduğuna birlikte bakalım."
        secondary={{ href: "/hizmetler", label: "Hizmetleri inceleyin" }}
      />
    </>
  );
}
