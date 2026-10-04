"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { analyticsEnabled, readConsent, writeConsent } from "@/lib/analytics";

function subscribe(callback: () => void) {
  window.addEventListener("orkeflow:consent", callback);
  return () => window.removeEventListener("orkeflow:consent", callback);
}

/** Current consent choice; `undefined` on the server. */
export function useConsent() {
  return useSyncExternalStore(subscribe, readConsent, () => undefined);
}

// Shown only when a measurement provider is enabled and no choice exists yet.
// Accept and reject carry equal weight; the choice can change on /cerezler.
export function ConsentBanner() {
  const consent = useConsent();
  if (!analyticsEnabled || consent !== null) return null;

  return (
    <section
      aria-label="Çerez tercihi"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-rule bg-surface"
    >
      <div className="shell flex flex-col gap-4 py-5 md:flex-row md:items-center md:justify-between">
        <p className="max-w-[70ch] text-[0.98rem] text-[#c4d0e0]">
          Siteyi nasıl kullandığınızı anlamak için ölçüm çerezi kullanmak istiyoruz. Ad, e-posta veya form
          içeriği ölçüme gönderilmez.{" "}
          <Link href="/cerezler" className="link-quiet">
            Ayrıntılar
          </Link>
        </p>
        <div className="flex gap-3">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => writeConsent("denied")}>
            Reddet
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => writeConsent("granted")}>
            Kabul et
          </button>
        </div>
      </div>
    </section>
  );
}
