import type { Viewport } from "next";

// The order assistant page wears the light theme (site-theme.css .site-light); the browser chrome follows.
export const viewport: Viewport = { themeColor: "#f5f3ee", colorScheme: "light" };

export default function SiparisAsistaniLayout({ children }: LayoutProps<"/whatsapp-siparis-asistani">) {
  return <div className="site-light">{children}</div>;
}
