"use client";

import { useEffect, useState } from "react";

interface ShufflerItem {
  tag: string;
  desc: string;
  isAccent?: boolean;
}

const ITEMS: ShufflerItem[] = [
  {
    tag: "Müşteri Asistanı",
    desc: "7/24 sorulara cevap veren, sipariş takibi yapan akıllı chatbot",
    isAccent: true,
  },
  {
    tag: "Veri Analisti",
    desc: "Raporları otomatik çıkaran, trendleri yakalayan YZ ajanı",
  },
  {
    tag: "Satış Robotu",
    desc: "Lead'leri skorlayan, takibi otomatik yapan satış asistanı",
  },
];

export function DiagnosticShuffler() {
  const [items, setItems] = useState(ITEMS);

  useEffect(() => {
    const interval = setInterval(() => {
      setItems((prev) => {
        const [first, ...rest] = prev;
        return [...rest, first];
      });
    }, 3200);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative h-36 w-full" style={{ perspective: 1000 }}>
      {items.map((item, idx) => {
        let styleClass = "";
        if (idx === 0) {
          styleClass =
            "z-30 translate-y-0 scale-100 opacity-100 shadow-sm border-[#111111]/15 bg-[#F5F3EE]";
        } else if (idx === 1) {
          styleClass =
            "z-20 translate-y-3 scale-[0.95] opacity-60 border-[#111111]/10 bg-[#FAF8F5]";
        } else {
          styleClass =
            "z-10 translate-y-6 scale-[0.9] opacity-30 border-[#111111]/10 bg-[#FAF8F5]";
        }

        return (
          <div
            key={item.tag}
            className={`absolute inset-0 rounded-xl border p-4 transition-all duration-500 ease-out ${styleClass}`}
          >
            <div className="mb-2 flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  item.isAccent ? "bg-[#E6531D]" : "bg-[#111111]/30"
                }`}
              />
              <span className="font-medium text-[0.7rem] uppercase tracking-wider text-[#111111]/60">
                {item.tag}
              </span>
            </div>
            <p className="font-medium text-sm text-[#111111] leading-snug">
              {item.desc}
            </p>
          </div>
        );
      })}
    </div>
  );
}

