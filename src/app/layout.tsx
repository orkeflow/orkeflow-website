import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Semi_Condensed } from "next/font/google";
import "./globals.css";
import { SiteHeader, SkipLink } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ConsentBanner } from "@/components/consent-banner";
import { isIndexable, siteConfig } from "@/lib/site-config";

// Barlow is a DIN-derived grotesk close to the brand's Bahnschrift, licensed
// under OFL and covering Turkish (latin-ext). Self-hosted by next/font.
const barlow = Barlow({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500"],
  variable: "--font-barlow",
  display: "swap",
});

// Labels and status cells only; not preloaded so it never competes with the
// body face for first paint.
const barlowCond = Barlow_Semi_Condensed({
  subsets: ["latin", "latin-ext"],
  weight: ["500"],
  variable: "--font-barlow-cond",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  title: {
    default: "Orkeflow | Yapay zekâ ajanları ve iş akışı otomasyonu",
    template: "%s | Orkeflow",
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.png", type: "image/png" },
    ],
    apple: "/favicon.png",
  },
  robots: isIndexable ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: {
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: "website",
  },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#070c18",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${barlow.variable} ${barlowCond.variable}`}>
      <body className="flex min-h-dvh flex-col bg-night text-ink">
        <SkipLink />
        <SiteHeader />
        <main id="icerik" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <SiteFooter />
        <ConsentBanner />
      </body>
    </html>
  );
}
