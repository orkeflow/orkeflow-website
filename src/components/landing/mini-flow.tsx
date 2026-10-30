"use client";

import { Fragment, type CSSProperties } from "react";
import { useInView } from "./reveal";

/**
 * A three-stop automation in miniature: a light runs along the links and
 * each stop flashes as it arrives. Loops only while the card is on screen.
 */
export function MiniFlow({ stops }: { stops: [string, string, string] }) {
  const { ref, inView } = useInView<HTMLDivElement>(0.3);

  return (
    <div
      ref={ref}
      data-inview={inView ? "true" : "false"}
      className="mini-flow mb-6 flex items-center"
      aria-label={stops.join(" → ")}
      role="img"
    >
      {stops.map((stop, i) => (
        <Fragment key={stop}>
          {i > 0 && (
            <span aria-hidden="true" className="mini-flow-link relative mx-1.5 h-px min-w-4 flex-1 bg-[#111111]/15">
              <span className="mini-flow-spark" style={{ "--i": i - 1 } as CSSProperties} />
            </span>
          )}
          <span
            aria-hidden="true"
            className="mini-flow-stop shrink-0 rounded-full border border-[#111111]/12 bg-[#FAF8F5] px-2.5 py-1 font-medium text-[0.68rem] uppercase tracking-wider text-[#111111]/65"
            style={{ "--i": i } as CSSProperties}
          >
            {stop}
          </span>
        </Fragment>
      ))}
    </div>
  );
}
