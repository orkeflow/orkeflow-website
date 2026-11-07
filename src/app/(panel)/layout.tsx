import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  // A layout title without a template would reset the root "%s | Orkeflow" template for every panel page.
  title: { default: "Panel", template: "%s | Orkeflow" },
  robots: { index: false, follow: false },
};

export default function PanelGroupLayout({ children }: { children: ReactNode }) {
  return children;
}
