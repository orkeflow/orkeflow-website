import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { services } from "@/content/services";

export const metadata: Metadata = {
  title: "Sayfa bulunamadı",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <section aria-labelledby="bulunamadi" className="section">
      <div className="shell grid gap-12 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-6">
          <div aria-hidden="true" className="connector connector-dim max-w-[18rem]">
            <span className="ring stage-in" />
            <span className="connector__seg" />
            <span className="ring text-field" />
            <span className="connector__seg" style={{ visibility: "hidden" }} />
            <span className="ring text-field" style={{ visibility: "hidden" }} />
          </div>
          <h1 id="bulunamadi" className="t-h1 mt-8">
            Bu sayfa bulunamadı.
          </h1>
          <p className="t-lead measure mt-6">
            Bağlantı eskimiş ya da adres yanlış yazılmış olabilir. Ana sayfadan veya hizmetlerden devam
            edebilirsiniz.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/" className="btn btn-primary">
              Ana sayfaya dön
            </Link>
            <Link href="/hizmetler" className="btn btn-ghost">
              Hizmetleri inceleyin
            </Link>
          </div>
        </div>
        <nav aria-label="Hizmetler" className="lg:col-span-5 lg:col-start-8">
          <p className="t-label">Hizmetler</p>
          <ul className="mt-3 border-t border-rule">
            {services.map((s) => (
              <li key={s.slug} className="border-b border-rule">
                <Link
                  href={`/hizmetler/${s.slug}`}
                  className="group flex min-h-14 items-center justify-between gap-4 text-ink no-underline hover:text-cyan"
                >
                  {s.name}
                  <ArrowRight size={18} className="text-ink transition group-hover:translate-x-1 group-hover:text-cyan" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}
