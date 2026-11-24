import Link from "next/link";
import { CtaLink } from "./cta-link";
import { ArrowRight } from "./icons";

/** Closing call to action. Service pages pass `service` to preselect the form. */
export function CtaBand({
  title = "Hangi işi tekrar tekrar yapıyorsunuz?",
  text = "Birkaç cümleyle anlatmanız yeterli. Fiyat ya da süre konuşmadan önce süreci anlamak isteriz.",
  service,
  source,
  secondary = { href: "/cozumler", label: "Çözümleri inceleyin" },
}: {
  title?: string;
  text?: string;
  service?: string;
  source: string;
  secondary?: { href: string; label: string } | null;
}) {
  // The contact form reads ?hizmet= and opens with that service selected.
  const href = service ? `/?hizmet=${service}#iletisim` : "/#iletisim";
  return (
    <section aria-labelledby={`cta-${source}`} className="section">
      <div className="shell">
        <div className="cta-band">
          <span aria-hidden="true" className="cta-band__line">
            <span className="ring ring-lg stage-in" />
          </span>
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-8">
            <div className="lg:col-span-8">
              <h2 id={`cta-${source}`} className="t-h1 max-w-[18ch]">
                {title}
              </h2>
              <p className="t-lead measure mt-5">{text}</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:col-span-4 lg:flex-col lg:items-end">
              <CtaLink
                href={href}
                source={source}
                service={service}
                className="btn btn-primary lg:w-[16.5rem]"
              >
                Ücretsiz danışmanlık alın
                <ArrowRight size={18} />
              </CtaLink>
              {secondary ? (
                <Link href={secondary.href} className="btn btn-ghost lg:w-[16.5rem]">
                  {secondary.label}
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
