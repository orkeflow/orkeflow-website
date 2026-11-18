import { LandingNavbar } from "@/components/landing/landing-navbar";
import { LandingFooter } from "@/components/landing/landing-footer";
import { ConsentBanner } from "@/components/consent-banner";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="site-theme">
      <LandingNavbar />
      <main id="icerik" tabIndex={-1} className="flex-1 outline-hidden">
        {children}
      </main>
      <LandingFooter />
      <ConsentBanner />
    </div>
  );
}
