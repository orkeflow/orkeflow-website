import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  // A layout title without a template would reset the root "%s | Orkeflow" template for every panel page.
  title: { default: "Panel", template: "%s | Orkeflow" },
  robots: { index: false, follow: false },
};

// Login and panel wear the same graphite, cream and orange theme as the public site.
export default function PanelGroupLayout({ children }: { children: ReactNode }) {
  return <div className="site-theme">{children}</div>;
}
