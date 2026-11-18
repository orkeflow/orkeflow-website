import { services } from "@/content/services";

export const primaryNav = [
  { href: "/hizmetler", label: "Hizmetler" },
  { href: "/cozumler", label: "Çözümler" },
  { href: "/yaklasimimiz", label: "Yaklaşımımız" },
] as const;

export const mobileNav = [
  ...primaryNav,
  { href: "/hakkimizda", label: "Hakkımızda" },
  { href: "/#iletisim", label: "İletişim" },
] as const;

export const footerServiceLinks = services.map((s) => ({
  href: `/hizmetler/${s.slug}`,
  label: s.name,
}));

export const footerCompanyLinks = [
  { href: "/cozumler", label: "Çözüm senaryoları" },
  { href: "/yaklasimimiz", label: "Yaklaşımımız" },
  { href: "/hakkimizda", label: "Hakkımızda" },
  { href: "/kaynaklar", label: "Kaynaklar" },
  { href: "/#iletisim", label: "İletişim" },
] as const;

export const footerLegalLinks = [
  { href: "/gizlilik", label: "Gizlilik bilgilendirmesi" },
  { href: "/cerezler", label: "Çerez tercihleri" },
] as const;

export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
