import Link from "next/link";
import type { CSSProperties } from "react";
import type { Scenario } from "@/content/types";
import { ArrowRight } from "./icons";

const stageForIndex = (index: number, total: number) =>
  index === 0 ? "stage-in" : index === total - 1 ? "stage-agent" : "stage-process";

/**
 * A scenario's chain on one connector: vertical on small screens, a
 * horizontal route with a ring per step from 768px.
 */
export function ScenarioChain({ steps }: { steps: string[] }) {
  return (
    <ol className="route route-h" style={{ "--n": steps.length } as CSSProperties}>
      {steps.map((step, index) => (
        <li key={step} className="route__stop">
          <span aria-hidden="true" className={`ring ${stageForIndex(index, steps.length)} route__ring`} />
          <span>{step}</span>
        </li>
      ))}
    </ol>
  );
}

/** Scenarios as ledger rows: title and trigger | summary and route | link. */
export function ScenarioRoutes({ items, headingLevel = 3 }: { items: Scenario[]; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <ul className="scenario-rows">
      {items.map((scenario) => (
        <li key={scenario.slug} className="scenario-row">
          <div className="scenario-row__lead">
            <Heading className="t-h3">
              <Link href={`/cozumler/${scenario.slug}`} className="routes__link">
                {scenario.title}
              </Link>
            </Heading>
            <p className="mt-2 text-[0.95rem] text-mute">
              <span className="t-label">Tetikleyici: </span>
              {scenario.trigger}
            </p>
            <p className="tag-example mt-4">
              Örnek senaryo<span className="sr-only">: gerçek bir müşteri çalışması değildir.</span>
            </p>
          </div>
          <div className="scenario-row__body">
            <p className="measure text-[#c4d0e0]">{scenario.summary}</p>
            <div className="mt-6">
              <ScenarioChain steps={scenario.chain} />
            </div>
            <span aria-hidden="true" className="routes__more">
              Senaryoyu incele
              <ArrowRight size={18} />
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
