import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { LandingNavbar } from "@/components/landing/landing-navbar";
import { LandingFooter } from "@/components/landing/landing-footer";
import { ConsentBanner } from "@/components/consent-banner";
import { NotFoundContent } from "@/components/not-found-content";

export const viewport: Viewport = { themeColor: "#f5f3ee", colorScheme: "light" };

export const metadata: Metadata = {
  title: "Sayfa bulunamadı",
  robots: { index: false, follow: true },
};

// Unmatched URLs render under the root layout only, so this page brings the same chrome as the (site) layout.
export default function NotFound() {
  return (
    <div className="site-theme site-light">
      <Link
        href="#icerik"
        className="sr-only-focusable fixed left-4 top-3 z-[60] rounded-full bg-[#E6531D] px-5 py-3 font-medium text-white"
      >
        İçeriğe geç
      </Link>
      <LandingNavbar />
      <main id="icerik" tabIndex={-1} className="flex-1 outline-hidden">
        <NotFoundContent />
      </main>
      <LandingFooter />
      <ConsentBanner />
    </div>
  );
}
