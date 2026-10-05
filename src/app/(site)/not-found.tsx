import type { Metadata } from "next";
import { NotFoundContent } from "@/components/not-found-content";

export const metadata: Metadata = {
  title: "Sayfa bulunamadı",
  robots: { index: false, follow: true },
};

// notFound() inside a site page: the (site) layout already renders header and footer.
export default function SiteNotFound() {
  return <NotFoundContent />;
}
