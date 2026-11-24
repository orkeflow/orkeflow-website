import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { services } from "@/content/services";

const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E6531D]";

export function NotFoundContent() {
  return (
    <section
      aria-labelledby="bulunamadi"
      className="relative overflow-hidden bg-[#F5F3EE] pt-32 pb-20 text-[#111111] md:pt-40 md:pb-28"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="orb-drift absolute -top-[20%] -right-[10%] h-[480px] w-[480px] rounded-full bg-[#E6531D]/10 blur-[140px]" />
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #111111 1px, transparent 1px), linear-gradient(to bottom, #111111 1px, transparent 1px)",
            backgroundSize: "3.5rem 3.5rem",
          }}
        />
      </div>

      <div className="relative z-10 mx-auto grid w-full max-w-6xl gap-14 px-6 md:px-12 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-6">
          <div className="hero-in mb-6 flex items-center gap-3" style={d(0)}>
            <div className="relative h-10 w-10 shrink-0">
              <Image src="/brand/orkeflow-emblem.png" alt="" fill sizes="40px" className="object-contain" />
            </div>
            <span className="font-medium text-xs uppercase tracking-[0.25em] text-[#5C5A56]">Hata 404</span>
          </div>

          <h1
            id="bulunamadi"
            style={d(120)}
            className="hero-in font-medium text-4xl leading-[1.05] tracking-tight md:text-6xl"
          >
            Bu sayfa <span className="text-[#E6531D]">bulunamadı.</span>
          </h1>
          <p style={d(240)} className="hero-in mt-6 max-w-xl text-base leading-relaxed text-[#5C5A56] md:text-lg">
            Bağlantı eskimiş ya da adres yanlış yazılmış olabilir. Ana sayfadan veya hizmetlerden devam
            edebilirsiniz.
          </p>

          <div style={d(360)} className="hero-in mt-10 flex flex-col gap-4 sm:flex-row">
            <Link
              href="/"
              className={`inline-flex items-center justify-center gap-2 rounded-full bg-[#E6531D] px-8 py-4 font-semibold text-base text-white shadow-xl shadow-[#E6531D]/25 transition-transform hover:scale-105 ${focusRing}`}
            >
              Ana sayfaya dön
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/hizmetler"
              className={`inline-flex items-center justify-center rounded-full border border-[#111111]/20 px-8 py-4 font-medium text-base text-[#111111]/80 transition-all hover:border-[#111111]/50 hover:text-[#111111] ${focusRing}`}
            >
              Hizmetleri inceleyin
            </Link>
          </div>
        </div>

        <nav aria-label="Hizmetler" style={d(480)} className="hero-in lg:col-span-5 lg:col-start-8">
          <p className="font-medium text-xs uppercase tracking-[0.25em] text-[#5C5A56]">Hizmetler</p>
          <ul className="mt-4 border-t border-[#111111]/10">
            {services.map((s) => (
              <li key={s.slug} className="border-b border-[#111111]/10">
                <Link
                  href={`/hizmetler/${s.slug}`}
                  className={`group flex min-h-14 items-center justify-between gap-4 rounded-sm text-[#111111]/85 transition-colors hover:text-[#B8410F] ${focusRing}`}
                >
                  {s.name}
                  <ArrowRight
                    size={18}
                    className="text-[#111111]/40 transition group-hover:translate-x-1 group-hover:text-[#B8410F]"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}
