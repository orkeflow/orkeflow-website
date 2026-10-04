import Link from "next/link";
import { BrandLogo } from "./brand-logo";
import { siteConfig, socialLinks } from "@/lib/site-config";
import { footerCompanyLinks, footerLegalLinks, footerServiceLinks } from "@/lib/navigation";

function FooterColumn({ title, links }: { title: string; links: readonly { href: string; label: string }[] }) {
  return (
    <div>
      <h2 className="t-label">{title}</h2>
      <ul className="mt-3">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="inline-flex min-h-11 items-center text-[0.98rem] text-[#c4d0e0] no-underline transition-colors hover:text-cyan"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SiteFooter() {
  const { contact } = siteConfig;
  const hasContact = Boolean(contact.email || contact.phone || contact.address);
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-rule bg-night">
      <div className="shell grid gap-12 py-16 lg:grid-cols-12 lg:gap-8 lg:py-20">
        <div className="lg:col-span-4">
          <BrandLogo variant="dark" height={34} />
          <p className="mt-6 max-w-[34ch] text-[#c4d0e0]">{siteConfig.positioning}</p>

          {hasContact ? (
            <address className="mt-8 grid gap-1 not-italic text-[0.98rem]">
              {contact.email ? (
                <a className="link-quiet inline-flex min-h-11 items-center" href={`mailto:${contact.email}`}>
                  {contact.email}
                </a>
              ) : null}
              {contact.phone ? (
                <a className="link-quiet inline-flex min-h-11 items-center" href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`}>
                  {contact.phone}
                </a>
              ) : null}
              {contact.address ? <span className="text-mute">{contact.address}</span> : null}
            </address>
          ) : null}

          {socialLinks.length > 0 ? (
            <ul className="mt-6 flex flex-wrap gap-x-5">
              {socialLinks.map(([label, href]) => (
                <li key={label}>
                  <a className="link-quiet inline-flex min-h-11 items-center" href={href} rel="noopener noreferrer">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="grid gap-10 sm:grid-cols-3 lg:col-span-8 lg:gap-8">
          <FooterColumn title="Hizmetler" links={footerServiceLinks} />
          <FooterColumn title="Kurumsal" links={footerCompanyLinks} />
          <FooterColumn title="Yasal" links={footerLegalLinks} />
        </div>
      </div>

      <div className="border-t border-rule">
        <div className="shell flex flex-col gap-2 py-6 text-[0.9375rem] text-mute sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Orkeflow</p>
          <p>Sitedeki tüm akışlar ve talepler örnek senaryodur; gerçek müşteri verisi içermez.</p>
        </div>
      </div>
    </footer>
  );
}
