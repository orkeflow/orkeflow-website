import Link from "next/link";
import { processStages } from "@/content/home";
import { ArrowRight } from "./icons";

/** Compact home-page version: stage name and one-line summary, linking to /yaklasimimiz. */
export function ProcessSummary() {
  return (
    <section aria-labelledby="surec-baslik" className="section">
      <div className="shell">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-8">
          <h2 id="surec-baslik" className="t-h2 lg:col-span-6">
            Keşiften iyileştirmeye beş aşama
          </h2>
          <div className="lg:col-span-5 lg:col-start-8">
            <Link href="/yaklasimimiz" className="link-flow">
              <span className="link-flow__text">Yaklaşımımız</span>
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>

        <ol className="mt-12 grid border-t border-rule sm:grid-cols-2 lg:mt-16 lg:grid-cols-5">
          {processStages.map((stage, index) => (
            <li key={stage.name} className="border-b border-rule py-8 lg:border-b-0 lg:pr-8">
              <span className="t-label flex items-center gap-3">
                <span aria-hidden="true" className="ring text-cyan" />
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="t-h3 mt-4">{stage.name}</h3>
              <p className="mt-2 text-mute">{stage.summary}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Detailed vertical version for /yaklasimimiz: what happens, input, deliverable. */
export function ProcessDetail() {
  return (
    <ol className="process-detail">
      {processStages.map((stage, index) => (
        <li key={stage.name} className="process-detail__stage">
          <div className="process-detail__rail" aria-hidden="true">
            <span className="process-detail__num">
              <span>{index + 1}</span>
            </span>
          </div>
          <div className="grid gap-8 pb-14 lg:grid-cols-12 lg:gap-8 lg:pb-20">
            <div className="lg:col-span-5">
              <h2 className="t-h2">
                <span className="sr-only">{index + 1}. aşama: </span>
                {stage.name}
              </h2>
              <p className="t-lead mt-4 measure">{stage.summary}</p>
            </div>
            <div className="lg:col-span-7">
              <h3 className="t-label">Bu aşamada</h3>
              <ul className="prose-flow mt-3">
                {stage.whatHappens.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <dl className="mt-8 grid gap-6 border-t border-rule pt-6 sm:grid-cols-2">
                <div>
                  <dt className="t-label">Sizden</dt>
                  <dd className="mt-1.5 text-ink">{stage.fromYou}</dd>
                </div>
                <div>
                  <dt className="t-label">Çıktı</dt>
                  <dd className="mt-1.5 text-ink">{stage.deliverable}</dd>
                </div>
              </dl>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
