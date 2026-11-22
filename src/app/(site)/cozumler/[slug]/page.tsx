import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/page-head";
import { CtaBand } from "@/components/cta-band";
import { ScenarioFilm } from "@/components/scenario-film";
import { WorkflowExample } from "@/components/workflow-example";
import { TrackView } from "@/components/track-view";
import { ArrowRight } from "@/components/icons";
import { getScenario, scenarios, teamLabels } from "@/content/scenarios";
import { getService } from "@/content/services";
import { pageMetadata } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return scenarios.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/cozumler/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const scenario = getScenario(slug);
  if (!scenario) return {};
  return pageMetadata({
    title: `${scenario.title}: örnek senaryo`,
    description: scenario.summary,
    path: `/cozumler/${slug}`,
  });
}

// Which interactive sample matches each scenario (operations has none).
const sampleFor: Record<string, string | undefined> = {
  "satis-ve-crm": "teklif",
  "musteri-destegi": "kargo",
  "e-ticaret": "adres",
};

function Stage({
  name,
  tone,
  children,
}: {
  name: string;
  tone: "in" | "process" | "agent";
  children: ReactNode;
}) {
  const toneClass = tone === "in" ? "stage-in" : tone === "process" ? "stage-process" : "stage-agent";
  return (
    <li className="scenario-stage">
      <span aria-hidden="true" className="scenario-stage__rail">
        <span className={`ring ring-lg ${toneClass}`} />
      </span>
      <div className="grid gap-4 pb-12 lg:grid-cols-12 lg:gap-8 lg:pb-16">
        <h2 className="t-h3 lg:col-span-4">{name}</h2>
        <div className="lg:col-span-8">{children}</div>
      </div>
    </li>
  );
}

export default async function ScenarioPage({ params }: PageProps<"/cozumler/[slug]">) {
  const { slug } = await params;
  const scenario = getScenario(slug);
  if (!scenario) notFound();
  const sample = sampleFor[scenario.slug];
  const relatedServices = scenario.services.map((s) => getService(s)!).filter(Boolean);

  return (
    <>
      <TrackView event="scenario_view" scenario={scenario.slug} />
      <PageHead
        crumbs={[
          { name: "Çözümler", path: "/cozumler" },
          { name: scenario.title, path: `/cozumler/${scenario.slug}` },
        ]}
        title={scenario.title}
        lead={scenario.summary}
        aside={
          <div className="border-t border-rule pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <p className="t-label">Ekip</p>
            <p className="mt-1 text-ink">{teamLabels[scenario.team]}</p>
            <p className="t-label mt-5">İlgili hizmetler</p>
            <ul className="mt-1">
              {relatedServices.map((service) => (
                <li key={service.slug}>
                  <Link href={`/hizmetler/${service.slug}`} className="link-quiet inline-flex min-h-11 items-center">
                    {service.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        }
      >
        <p className="tag-example mt-6">
          Örnek senaryo
          <span className="sr-only">: gerçek bir müşteri çalışması değildir.</span>
        </p>
      </PageHead>

      <section aria-label={`${scenario.title} senaryo filmi`} className="section pb-0 pt-12 lg:pt-16">
        <div className="shell">
          <ScenarioFilm slug={scenario.slug} title={scenario.title} description={scenario.filmDescription} />
        </div>
      </section>

      <section aria-label="Senaryonun akışı" className="section pt-12 lg:pt-16">
        <div className="shell">
          <p className="note mb-14 max-w-[70ch] text-[0.98rem] text-soft">
            Bu bir örnek senaryodur; gerçek bir müşteri projesini veya sonucunu anlatmaz. Kendi sürecinizde
            adımlar, araçlar ve onay noktaları keşif aşamasında birlikte belirlenir.
          </p>
          <ol className="scenario-stages">
            <Stage name="Bugün nerede sorun yaşanıyor?" tone="in">
              <p className="measure text-soft">{scenario.problem}</p>
            </Stage>
            <Stage name="Akışı ne başlatır?" tone="in">
              <p className="measure text-soft">{scenario.trigger}</p>
            </Stage>
            <Stage name="Veri hangi adımlardan geçer?" tone="process">
              <ol className="border-t border-rule">
                {scenario.dataFlow.map((step, index) => (
                  <li key={step.name} className="grid gap-1 border-b border-rule py-4 sm:grid-cols-[12rem_1fr] sm:gap-6">
                    <span className="flex items-center gap-3 font-medium text-ink">
                      <span className="t-label w-5" aria-hidden="true">
                        {index + 1}
                      </span>
                      {step.name}
                    </span>
                    <span className="text-mute">{step.detail}</span>
                  </li>
                ))}
              </ol>
            </Stage>
            <Stage name="Yapay zekâ ajanı neyi değerlendirir?" tone="agent">
              <p className="measure text-soft">{scenario.agentEvaluation}</p>
            </Stage>
            <Stage name="İnsan onayı nerede devreye girer?" tone="agent">
              <p className="measure text-soft">{scenario.humanApproval}</p>
            </Stage>
            <Stage name="Onaydan sonra ne yapılır?" tone="agent">
              <p className="measure text-soft">{scenario.action}</p>
            </Stage>
            <Stage name="Akış neyi değiştirmeyi hedefler?" tone="agent">
              <ul className="prose-flow measure">
                {scenario.expected.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p className="mt-5 text-[0.95rem] text-mute">
                Bunlar akışın tasarlanma amacıdır, ölçülmüş bir sonuç değildir. Başarı ölçütleri pilot öncesinde
                birlikte belirlenir.
              </p>
            </Stage>
          </ol>
        </div>
      </section>

      {sample ? (
        <section aria-labelledby="senaryo-ornek" className="section bg-surface">
          <div className="shell">
            <h2 id="senaryo-ornek" className="t-h2">
              Bu senaryodaki bir talebi adım adım izleyin
            </h2>
            <div className="mt-12">
              <WorkflowExample initialSampleId={sample} />
            </div>
          </div>
        </section>
      ) : null}

      <section aria-labelledby="diger-senaryolar" className="section border-t border-rule">
        <div className="shell">
          <h2 id="diger-senaryolar" className="t-h2">
            Diğer örnek senaryolar
          </h2>
          <ul className="mt-10 border-t border-rule">
            {scenarios
              .filter((s) => s.slug !== scenario.slug)
              .map((s) => (
                <li key={s.slug} className="border-b border-rule">
                  <Link
                    href={`/cozumler/${s.slug}`}
                    className="group flex min-h-16 items-center justify-between gap-6 py-4 no-underline"
                  >
                    <span>
                      <span className="t-h3 block text-ink group-hover:text-cyan">{s.title}</span>
                      <span className="mt-1 block text-[0.98rem] text-mute">{s.chain.join(", ")}</span>
                    </span>
                    <ArrowRight size={20} className="shrink-0 text-ink transition group-hover:translate-x-1 group-hover:text-cyan" />
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      </section>

      <CtaBand
        source={`scenario-${scenario.slug}`}
        service={scenario.services[0]}
        title="Benzer bir işi sizin araçlarınızla konuşalım."
        text="Formda bu senaryoya en yakın hizmet seçili olarak gelir; kendi sürecinizi anlatarak değiştirebilirsiniz."
        secondary={{ href: "/cozumler", label: "Tüm senaryolar" }}
      />
    </>
  );
}
