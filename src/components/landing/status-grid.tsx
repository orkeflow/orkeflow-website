"use client";

import type { CSSProperties } from "react";
import { useInView } from "./reveal";

const DAYS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

// 4 rows x 7 days = 28 cells
// boolean indicates if it's active / highlighted
const CELLS_ACTIVE = [
  true, false, true, true, false, true, false,
  false, true, false, true, true, false, true,
  true, true, false, false, true, true, false,
  false, false, true, true, false, false, true,
];

export function StatusGrid() {
  const { ref, seen, inView } = useInView<HTMLDivElement>(0.3);

  return (
    <div
      ref={ref}
      data-inview={inView ? "true" : "false"}
      className={`status-grid${seen ? " is-visible" : ""} flex-1 rounded-xl border border-[#111111]/10 bg-[#FAF8F5] p-4 mb-4`}
    >
      <div className="grid grid-cols-7 gap-1">
        {DAYS.map((day) => (
          <div
            key={day}
            className="mb-1 text-center font-medium text-[0.62rem] uppercase tracking-wider text-[#111111]/40"
          >
            {day}
          </div>
        ))}
        {CELLS_ACTIVE.map((isActive, i) => (
          <div
            key={i}
            style={{ "--i": i } as CSSProperties}
            className={`status-cell h-7 rounded-[4px] transition-all duration-300 ${
              isActive
                ? "is-active bg-[#E6531D] opacity-75 shadow-xs hover:opacity-100"
                : "bg-[#111111]/5"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

