"use client";

import { analyticsEnabled, writeConsent } from "@/lib/analytics";
import { useConsent } from "./consent-banner";

/** Lets visitors grant, refuse or change measurement consent at any time. */
export function CookiePreferences() {
  const consent = useConsent();

  if (!analyticsEnabled) {
    return (
      <div className="note text-[0.98rem] text-[#c4d0e0]">
        <p className="font-medium text-ink">Ölçüm: kapalı</p>
        <p className="mt-2">
          Sitede şu anda bir ölçüm aracı etkin değil, bu yüzden verilecek bir tercih yok. Bir ölçüm aracı
          etkinleştirildiğinde burada kabul etme, reddetme ve tercihinizi değiştirme seçenekleri görünecek.
        </p>
      </div>
    );
  }

  const label =
    consent === "granted" ? "Kabul ettiniz" : consent === "denied" ? "Reddettiniz" : "Henüz bir seçim yapmadınız";

  return (
    <div className="note text-[0.98rem] text-[#c4d0e0]">
      <p className="font-medium text-ink">Ölçüm çerezleri</p>
      <p className="mt-2" role="status" aria-live="polite">
        Mevcut tercihiniz: {consent === undefined ? "yükleniyor" : label}.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          aria-pressed={consent === "denied"}
          onClick={() => writeConsent("denied")}
        >
          Reddet
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          aria-pressed={consent === "granted"}
          onClick={() => writeConsent("granted")}
        >
          Kabul et
        </button>
      </div>
    </div>
  );
}
