import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/page-head";
import { CtaBand } from "@/components/cta-band";
import { CtaLink } from "@/components/cta-link";
import { Faq } from "@/components/faq";
import { QuestionBlocks } from "@/components/question-blocks";
import { ScenarioRoutes } from "@/components/scenario-routes";
import { SampleSites } from "@/components/landing/sample-sites";
import { ServiceVideo } from "@/components/service-video";
import { TrackView } from "@/components/track-view";
import { ArrowRight } from "@/components/icons";
import { getService, services } from "@/content/services";
import { getScenario } from "@/content/scenarios";
import { getServiceVideo } from "@/content/service-videos";
import type { Scenario } from "@/content/types";
import { pageMetadata } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return services.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/hizmetler/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) return {};
  return pageMetadata({
    title: service.seoTitle ?? service.name,
    description: service.seoDescription ?? service.summary,
    path: `/hizmetler/${slug}`,
  });
}

export default async function ServicePage({ params }: PageProps<"/hizmetler/[slug]">) {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) notFound();

  const related = service.relatedScenarios
    .map((s) => getScenario(s))
    .filter((s): s is Scenario => Boolean(s));
  const formHref = `/?hizmet=${service.slug}#iletisim`;
  const video = getServiceVideo(service.slug);

  return (
    <>
      <TrackView event="service_view" service={service.slug} />
      <PageHead
        crumbs={[
          { name: "Hizmetler", path: "/hizmetler" },
          { name: service.name, path: `/hizmetler/${service.slug}` },
        ]}
        title={service.name}
        lead={service.summary}
        aside={
          <div className="lg:flex lg:justify-end">
            <CtaLink href={formHref} source="service-head" service={service.slug} className="btn btn-primary">
              Ücretsiz danışmanlık alın
              <ArrowRight size={18} />
            </CtaLink>
          </div>
        }
      />

      {video ? <ServiceVideo video={video} name={service.name} summary={service.summary} /> : null}

      {/* Who it is for and what it solves */}
      <section aria-label="Kimler için ve çözdüğü işler" className="section">
        <div className="shell grid gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <h2 className="t-h2">Kimler için uygun?</h2>
            <ul className="prose-flow mt-6 measure">
              {service.forWhom.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <h2 className="t-h2">Çözdüğü tekrar eden işler</h2>
            <ul className="mt-6 border-t border-rule">
              {service.problems.map((problem) => (
                <li key={problem} className="flex gap-4 border-b border-rule py-4 text-soft">
                  <span aria-hidden="true" className="ring stage-in mt-[0.55rem]" />
                  {problem}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Input → process → output examples */}
      <section aria-labelledby="ornekler-baslik" className="section border-t border-rule">
        <div className="shell">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-8">
            <h2 id="ornekler-baslik" className="t-h2 lg:col-span-6">
              Tipik girdi, işlem ve çıktı
            </h2>
            <p className="measure text-mute lg:col-span-5 lg:col-start-8">
              Aşağıdaki satırlar örnektir. Gerçek akış, keşifte sizin araçlarınız ve kurallarınızla birlikte
              tasarlanır.
            </p>
          </div>

          <div aria-hidden="true" className="mt-12 hidden grid-cols-12 gap-8 border-b border-rule pb-3 lg:mt-16 lg:grid">
            <span className="t-label col-span-4">Girdi</span>
            <span className="t-label col-span-4">İşlem</span>
            <span className="t-label col-span-4">Çıktı</span>
          </div>
          <ul className="mt-10 border-t border-rule lg:mt-0 lg:border-t-0">
            {service.examples.map((example) => (
              <li key={example.input} className="grid gap-4 border-b border-rule py-7 lg:grid-cols-12 lg:gap-8">
                <p className="lg:col-span-4">
                  <span className="t-label mb-1 flex items-center gap-2 lg:sr-only">
                    <span aria-hidden="true" className="ring stage-in" />
                    Girdi
                  </span>
                  <span className="text-ink">{example.input}</span>
                </p>
                <p className="lg:col-span-4">
                  <span className="t-label mb-1 flex items-center gap-2 lg:sr-only">
                    <span aria-hidden="true" className="ring ring-filled stage-process" />
                    İşlem
                  </span>
                  <span className="text-mute">{example.process}</span>
                </p>
                <p className="lg:col-span-4">
                  <span className="t-label mb-1 flex items-center gap-2 lg:sr-only">
                    <span aria-hidden="true" className="ring stage-agent" />
                    Çıktı
                  </span>
                  <span className="text-ink">{example.output}</span>
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {service.slug === "web-sitesi-olusturma" ? (
        <section aria-labelledby="ornek-siteler-baslik" className="section border-t border-rule">
          <div className="shell">
            <div className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-8">
              <h2 id="ornek-siteler-baslik" className="t-h2 lg:col-span-6">
                Örnek siteler
              </h2>
              <p className="measure text-mute lg:col-span-5 lg:col-start-8">
                Dört farklı sektör için hazırladığımız örnekler. Her biri yeni sekmede açılır.
              </p>
            </div>
            <div className="mt-12">
              <SampleSites />
            </div>
          </div>
        </section>
      ) : null}

      {/* Human approval + integrations note */}
      <section aria-labelledby="onay-baslik" className="border-y border-rule">
        <div className="grid lg:grid-cols-2">
          <div className="bg-surface">
            <div className="control-statement">
              <h2 id="onay-baslik" className="t-h2 max-w-[18ch]">
                İnsan onayı nerede gerekir?
              </h2>
              <p className="measure mt-6 text-soft">{service.humanApproval.intro}</p>
            </div>
          </div>
          <div className="control-points">
            <ul>
              {service.humanApproval.points.map((point) => (
                <li key={point} className="control-points__item flex gap-4 text-soft">
                  <span aria-hidden="true" className="ring stage-agent mt-[0.55rem]" />
                  {point}
                </li>
              ))}
            </ul>
            <p className="note mt-6 text-[0.98rem] text-soft">
              <strong className="font-medium text-ink">Entegrasyonlar keşifte doğrulanır.</strong> Kullandığınız
              araçlara nasıl bağlanılacağı, araçların erişim seçeneklerine bakılarak proje başlamadan önce
              kontrol edilir. Bir araçtan söz etmek, hazır bir bağlantı olduğu anlamına gelmez.
            </p>
          </div>
        </div>
      </section>

      {/* Scope and delivery example */}
      <section aria-labelledby="teslimat-baslik" className="section">
        <div className="shell">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-8">
            <h2 id="teslimat-baslik" className="t-h2 lg:col-span-6">
              Kapsam ve teslimat örneği
            </h2>
            <p className="measure text-mute lg:col-span-5 lg:col-start-8">
              Teslimatın içeriği ve süresi keşiften sonra yazılı olarak netleşir. Tipik bir proje şu çıktılarla
              tamamlanır:
            </p>
          </div>
          <ul className="mt-12 grid border-t border-rule sm:grid-cols-2 lg:mt-16 lg:grid-cols-4">
            {service.deliverables.map((item, index) => (
              <li
                key={item.title}
                className={`border-b border-rule py-8 sm:pr-6 lg:border-b-0 lg:px-6 ${
                  index === 0 ? "lg:pl-0" : "lg:border-l"
                } ${index % 2 === 1 ? "sm:border-l sm:pl-6" : ""}`}
              >
                <span aria-hidden="true" className="ring ring-lg stage-in" />
                <h3 className="t-h3 mt-4">{item.title}</h3>
                <p className="mt-2 text-[0.98rem] text-mute">{item.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {related.length > 0 ? (
        <section aria-labelledby="ilgili-senaryolar" className="section border-t border-rule">
          <div className="shell">
            <h2 id="ilgili-senaryolar" className="t-h2">
              İlgili örnek senaryolar
            </h2>
            <div className="mt-12">
              <ScenarioRoutes items={related} />
            </div>
          </div>
        </section>
      ) : null}

      {service.guide ? <QuestionBlocks blocks={service.guide} firstBorder /> : null}

      <section aria-labelledby="hizmet-sss" className="section border-t border-rule">
        <div className="shell grid gap-10 lg:grid-cols-12 lg:gap-8">
          <h2 id="hizmet-sss" className="t-h2 lg:col-span-4">
            {service.name} hakkında sorular
          </h2>
          <div className="lg:col-span-8">
            <Faq items={service.faqs} />
          </div>
        </div>
      </section>

      <CtaBand
        source={`service-${service.slug}`}
        service={service.slug}
        title="Bu hizmetin sizin sürecinizde nasıl işleyeceğini konuşalım."
        text="Form, seçtiğiniz hizmet işaretli olarak açılır; dilerseniz değiştirebilirsiniz."
        secondary={{ href: "/hizmetler", label: "Diğer hizmetler" }}
      />
    </>
  );
}
