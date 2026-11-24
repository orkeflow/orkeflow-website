import Link from "next/link";
import { BrandLogo } from "./brand-logo";
import { NavLinks } from "./nav-links";
import { MobileMenu } from "./mobile-menu";
import { CtaLink } from "./cta-link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-rule bg-night">
      <div className="shell flex h-[var(--header-h)] items-center justify-between gap-6">
        <BrandLogo variant="dark" height={32} />
        <nav aria-label="Ana menü" className="hidden lg:block">
          <NavLinks />
        </nav>
        <div className="flex items-center gap-2">
          <CtaLink
            href="/#iletisim"
            source="header"
            className="btn btn-primary btn-sm hidden sm:inline-flex"
          >
            Ücretsiz danışmanlık alın
          </CtaLink>
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}

export function SkipLink() {
  return (
    <Link
      href="#icerik"
      className="sr-only-focusable fixed left-4 top-3 z-50 rounded-[4px] bg-cyan px-4 py-3 font-medium text-night"
    >
      İçeriğe geç
    </Link>
  );
}
