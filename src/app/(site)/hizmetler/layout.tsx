import type { Viewport } from "next";

// The service pages wear the light theme (site-theme.css .site-light); the browser chrome follows.
export const viewport: Viewport = { themeColor: "#f5f3ee", colorScheme: "light" };

export default function HizmetlerLayout({ children }: LayoutProps<"/hizmetler">) {
  return <div className="site-light">{children}</div>;
}
