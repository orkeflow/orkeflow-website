import type { Metadata } from "next";
import { SiteHeader, SkipLink } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ConsentBanner } from "@/components/consent-banner";
import { NotFoundContent } from "@/components/not-found-content";

export const metadata: Metadata = {
  title: "Sayfa bulunamadı",
  robots: { index: false, follow: true },
};

// Unmatched URLs render under the root layout only, so this page brings its own site chrome.
export default function NotFound() {
  return (
    <>
      <SkipLink />
      <SiteHeader />
      <main id="icerik" tabIndex={-1} className="flex-1 outline-none">
        <NotFoundContent />
      </main>
      <SiteFooter />
      <ConsentBanner />
    </>
  );
}
