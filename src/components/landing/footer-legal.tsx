"use client";

import Link from "next/link";
import { openConsentSettings } from "@/components/consent-banner";

/** Legal links for the footer bottom bar; the cookie button reopens the consent popup. */
export function FooterLegal() {
  const item = "inline-block py-1.5 hover:text-[#E6531D] transition-colors";
  return (
    <nav aria-label="Yasal" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
      <Link href="/gizlilik" className={item}>
        Gizlilik
      </Link>
      <Link href="/cerezler" className={item}>
        Çerezler
      </Link>
      <button type="button" onClick={openConsentSettings} className={item}>
        Çerez ayarları
      </button>
    </nav>
  );
}
