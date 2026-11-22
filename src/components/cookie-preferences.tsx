"use client";

import { analyticsEnabled, writeConsent } from "@/lib/analytics";
import { openConsentSettings, useConsent } from "./consent-banner";

/** Lets visitors grant, refuse or change measurement consent at any time. */
export function CookiePreferences() {
  const consent = useConsent();

  const label =
    consent === "granted" ? "Kabul ettiniz" : consent === "denied" ? "Reddettiniz" : "Henüz bir seçim yapmadınız";

  return (
    <div className="note text-[0.98rem] text-soft">
      <p className="font-medium text-ink">Ölçüm çerezleri</p>
      <p className="mt-2" role="status" aria-live="polite">
        Mevcut tercihiniz: {consent === undefined ? "yükleniyor" : label}.
      </p>
      {analyticsEnabled ? null : (
        <p className="mt-2">
          Sitede şu anda çalışan bir ölçüm aracı yok. Tercihiniz saklanır ve bir araç eklendiğinde ona uygulanır.
        </p>
      )}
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
        <button type="button" className="btn btn-ghost btn-sm" onClick={openConsentSettings}>
          Tercih penceresini aç
        </button>
      </div>
    </div>
  );
}
