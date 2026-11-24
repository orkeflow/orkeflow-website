export const ROLES = ["owner", "team", "client"] as const;
export type Role = (typeof ROLES)[number];

/** Agency staff: owner and team. Clients are never internal. */
export const INTERNAL_ROLES: readonly Role[] = ["owner", "team"];

export type SessionUser = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  orgId: string | null;
};

export type Access = "ok" | "login" | "not_found";

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function authorize(user: SessionUser | null, allowed: readonly Role[]): Access {
  if (!user) return "login";
  return allowed.includes(user.role) ? "ok" : "not_found";
}

export type NavItem = { href: string; label: string };

// Every signed-in role may set its own password.
const PASSWORD: NavItem = { href: "/panel/sifre", label: "Şifre" };
const GRAPHIFY: NavItem = { href: "/panel/graphify", label: "Graphify" };
const LEADS: NavItem = { href: "/panel/talepler", label: "Talepler" };

// Built on the server per role; links a role may not open are never sent to the browser.
const NAV: Record<Role, NavItem[]> = {
  // The owner works from Yönetim and the agent center pages; leads open from there.
  owner: [
    { href: "/panel/yonetim", label: "Yönetim" },
    { href: "/panel/yonetim/musteri-listesi", label: "Müşteri Listesi" },
    { href: "/panel/ajanlar", label: "Ajanlar" },
    { href: "/panel/onaylar", label: "Onaylar" },
    { href: "/panel/hafiza", label: "Hafıza" },
    PASSWORD,
  ],
  team: [LEADS, GRAPHIFY, PASSWORD],
  client: [{ href: "/panel/musteri", label: "Projelerim" }, PASSWORD],
};

export function panelNavFor(role: Role): NavItem[] {
  return NAV[role];
}
