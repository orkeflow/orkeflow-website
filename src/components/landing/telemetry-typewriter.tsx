"use client";

import { useEffect, useState } from "react";

const PHRASES = [
  "CRM kaydı oluşturuldu → lead skorlandı...",
  "Fatura kesildi → kargo bildirimi gönderildi...",
  "Destek talebi alındı → YZ yanıtı oluşturuldu...",
  "Haftalık rapor üretiliyor → e-posta gönderildi...",
  "Stok uyarısı → tedarikçiye sipariş açıldı...",
];

export function TelemetryTypewriter() {
  const [displayText, setDisplayText] = useState("");
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const currentPhrase = PHRASES[phraseIdx];
    let timer: NodeJS.Timeout;

    if (!isDeleting && displayText === currentPhrase) {
      timer = setTimeout(() => setIsDeleting(true), 2200);
    } else if (isDeleting && displayText === "") {
      setIsDeleting(false);
      setPhraseIdx((prev) => (prev + 1) % PHRASES.length);
    } else {
      const speed = isDeleting ? 30 : 60;
      timer = setTimeout(() => {
        setDisplayText((prev) =>
          isDeleting
            ? currentPhrase.substring(0, prev.length - 1)
            : currentPhrase.substring(0, prev.length + 1)
        );
      }, speed);
    }

    return () => clearTimeout(timer);
  }, [displayText, isDeleting, phraseIdx]);

  return (
    <div className="flex-1 rounded-xl border border-white/10 bg-[#141419] p-4 text-white shadow-inner mb-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="font-medium text-[0.65rem] uppercase tracking-widest text-white/40">
          Terminal Telemetri
        </span>
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#E6531D] animate-pulse" />
          <span className="font-medium text-[0.65rem] uppercase tracking-widest text-white/70">
            Canlı
          </span>
        </div>
      </div>
      <div className="min-h-[3.25rem] flex items-center font-medium text-sm leading-relaxed text-white/90">
        <span className="text-[#E6531D] mr-2">&gt;</span>
        <span>{displayText}</span>
        <span className="ml-1 inline-block h-4 w-1.5 bg-[#E6531D] animate-pulse align-middle" />
      </div>
    </div>
  );
}

