"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { readConsent, writeConsent, type ConsentValue } from "@/lib/analytics";

const OPEN_EVENT = "orkeflow:consent-open";

function subscribe(callback: () => void) {
  window.addEventListener("orkeflow:consent", callback);
  return () => window.removeEventListener("orkeflow:consent", callback);
}

/** Current consent choice; `undefined` on the server. */
export function useConsent() {
  return useSyncExternalStore(subscribe, readConsent, () => undefined);
}

/** Reopens the consent popup on its settings view (footer link, /cerezler). */
export function openConsentSettings() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

// Shown on the first visit until a choice is made, and again whenever
// openConsentSettings() is called. Accept and reject carry equal weight.
// Necessary storage is always on; measurement is the only optional category.
export function ConsentBanner() {
  const consent = useConsent();
  const [reopened, setReopened] = useState(false);
  const [manage, setManage] = useState(false);
  const [measure, setMeasure] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const open = () => {
      setMeasure(readConsent() === "granted");
      setManage(true);
      setReopened(true);
      requestAnimationFrame(() => headingRef.current?.focus());
    };
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);

  if (consent === undefined) return null;
  if (consent !== null && !reopened) return null;

  const choose = (value: ConsentValue) => {
    writeConsent(value);
    setReopened(false);
    setManage(false);
  };

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby="cerez-baslik"
      className="fixed inset-x-4 bottom-4 z-50 max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-rule bg-surface p-5 shadow-[0_24px_60px_-20px_rgb(0_0_0/0.7)] md:right-auto md:w-[27rem] md:p-6"
    >
      <h2 id="cerez-baslik" ref={headingRef} tabIndex={-1} className="text-[1.05rem] font-semibold text-ink outline-hidden">
        Çerez tercihleri
      </h2>

      {manage ? (
        <>
          <ul className="mt-4 border-t border-rule">
            <li className="flex items-start justify-between gap-4 border-b border-rule py-4">
              <div>
                <p className="font-medium text-ink">Zorunlu çerezler</p>
                <p className="mt-1 text-[0.9rem] text-mute">
                  Tercihinizi hatırlamak gibi sitenin çalışması için gerekenler. Kapatılamaz.
                </p>
              </div>
              <span className="shrink-0 pt-0.5 text-[0.85rem] font-medium text-soft">Her zaman açık</span>
            </li>
            <li className="flex items-start justify-between gap-4 border-b border-rule py-4">
              <div>
                <p id="olcum-etiket" className="font-medium text-ink">
                  Ölçüm çerezleri
                </p>
                <p className="mt-1 text-[0.9rem] text-mute">
                  Hangi sayfaların ziyaret edildiğini ölçmemize yardım eder. Ad, e-posta veya form içeriği
                  gönderilmez.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={measure}
                aria-labelledby="olcum-etiket"
                onClick={() => setMeasure((v) => !v)}
                className={`relative mt-0.5 inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
                  measure ? "border-cyan bg-cyan" : "border-field bg-deep"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`inline-block h-5 w-5 rounded-full bg-ink transition-transform ${
                    measure ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </li>
          </ul>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => choose(measure ? "granted" : "denied")}>
              Seçimimi kaydet
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => choose("granted")}>
              Tümünü kabul et
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-2 text-[0.95rem] text-soft">
            Sitenin çalışması için gereken çerezler her zaman açıktır. Siteyi nasıl kullandığınızı anlamak için ölçüm
            çerezi de kullanmak istiyoruz.{" "}
            <Link href="/cerezler" className="link-quiet underline">
              Ayrıntılar
            </Link>
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => choose("denied")}>
              Reddet
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => choose("granted")}>
              Kabul et
            </button>
          </div>
          <button
            type="button"
            className="mt-3 inline-flex min-h-11 items-center text-[0.9rem] font-medium text-soft underline underline-offset-4 hover:text-ink"
            onClick={() => {
              setMeasure(false);
              setManage(true);
            }}
          >
            Tercihleri yönet
          </button>
        </>
      )}
    </section>
  );
}
