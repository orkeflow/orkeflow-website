import type { Viewport } from "next";
import { LandingNavbar } from "@/components/landing/landing-navbar";
import { LandingFooter } from "@/components/landing/landing-footer";
import { ConsentBanner } from "@/components/consent-banner";

// The public site wears the light theme (site-theme.css .site-light); the browser chrome follows.
// The home page sets its own theme colour for its dark hero.
export const viewport: Viewport = { themeColor: "#f5f3ee", colorScheme: "light" };

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="site-theme site-light">
      <LandingNavbar />
      <main id="icerik" tabIndex={-1} className="flex-1 outline-hidden">
        {children}
      </main>
      <LandingFooter />
      <ConsentBanner />
    </div>
  );
}
