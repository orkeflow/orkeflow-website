import Link from "next/link";
import { services } from "@/content/services";
import { ArrowRight } from "../icons";

export function ServiceSummary() {
  return (
    <section aria-labelledby="hizmetler-baslik" className="section border-t border-rule">
      <div className="shell grid gap-12 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-[calc(var(--header-h)+40px)]">
            <h2 id="hizmetler-baslik" className="t-h2">
              Ne kuruyoruz?
            </h2>
            <p className="measure mt-5 text-mute">
              Hangisinin size uyduğundan emin değilseniz süreç danışmanlığıyla başlayabilirsiniz.
            </p>
            <Link href="/hizmetler" className="link-flow mt-6">
              <span className="link-flow__text">Hizmetlerin tamamı</span>
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>

        <ul className="border-t border-rule lg:col-span-8">
          {services.map((service) => (
            <li key={service.slug} className="border-b border-rule">
              <Link
                href={`/hizmetler/${service.slug}`}
                className="service-row group grid gap-4 py-8 no-underline md:grid-cols-[1fr_auto] md:gap-x-10 lg:py-10"
              >
                <div>
                  <h3 className="text-[clamp(1.5rem,1.2rem+0.9vw,2rem)] font-medium leading-tight tracking-[-0.015em] text-ink transition-colors duration-200 group-hover:text-cyan">
                    {service.name}
                  </h3>
                  <p className="measure mt-3 text-[#c4d0e0]">{service.usage}</p>
                </div>
                <span
                  aria-hidden="true"
                  className="hidden size-12 items-center justify-center self-center rounded-full border border-field text-ink transition-colors duration-200 group-hover:border-cyan group-hover:text-cyan md:inline-flex"
                >
                  <ArrowRight size={20} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
