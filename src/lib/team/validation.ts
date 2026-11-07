import { isRole, type Role } from "@/lib/auth/access";

// The panel hands out team and client only (spec: invitations and role changes). Owners are made
// outside the panel, so a role form or a crafted request can never promote anyone to owner.
export const ASSIGNABLE_ROLES = ["team", "client"] as const;
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];
const isAssignable = (role: string): role is AssignableRole => (ASSIGNABLE_ROLES as readonly string[]).includes(role);

export type InviteInput = { email: string; fullName: string; role: AssignableRole; orgId: string | null; newOrgName: string | null };
export type RoleChangeInput = { userId: string; role: AssignableRole; orgId: string | null };
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const text = (fd: FormData, name: string) => String(fd.get(name) ?? "").trim();
// Ids are lower-cased so string comparisons (the owner's self-check) match Postgres' case-insensitive uuid.
const id = (fd: FormData, name: string) => text(fd, name).toLowerCase();

type OrgChoice = Parsed<{ orgId: string | null; newOrgName: string | null }>;

// "Owner" is a known role, just not one the panel assigns; anything else is simply not a role.
function parseRole(value: string): Parsed<AssignableRole> {
  if (isAssignable(value)) return { ok: true, value };
  return { ok: false, error: isRole(value) ? "Ajans sahibi rolü panelden atanamaz." : "Geçersiz rol." };
}

// Clients need exactly one organisation (existing id or "new" + name); staff never get one.
function parseOrg(fd: FormData, role: Role, allowNew: boolean): OrgChoice {
  if (role !== "client") return { ok: true, value: { orgId: null, newOrgName: null } };
  const orgId = id(fd, "orgId");
  if (allowNew && orgId === "new") {
    const name = text(fd, "newOrgName");
    if (!name || name.length > 120) return { ok: false, error: "Yeni organizasyon adı gerekli." };
    return { ok: true, value: { orgId: null, newOrgName: name } };
  }
  if (!UUID.test(orgId)) return { ok: false, error: "Müşteri için bir organizasyon seçin." };
  return { ok: true, value: { orgId, newOrgName: null } };
}

export function parseInvite(fd: FormData): Parsed<InviteInput> {
  const email = text(fd, "email").toLowerCase();
  const fullName = text(fd, "fullName");
  if (!EMAIL.test(email) || email.length > 254) return { ok: false, error: "Geçerli bir e-posta girin." };
  if (!fullName || fullName.length > 120) return { ok: false, error: "Ad soyad gerekli (en fazla 120 karakter)." };
  const role = parseRole(text(fd, "role"));
  if (!role.ok) return role;
  const org = parseOrg(fd, role.value, true);
  if (!org.ok) return org;
  return { ok: true, value: { email, fullName, role: role.value, ...org.value } };
}

export function parseRoleChange(fd: FormData): Parsed<RoleChangeInput> {
  const userId = id(fd, "userId");
  if (!UUID.test(userId)) return { ok: false, error: "Geçersiz kullanıcı." };
  const role = parseRole(text(fd, "role"));
  if (!role.ok) return role;
  const org = parseOrg(fd, role.value, false);
  if (!org.ok) return org;
  return { ok: true, value: { userId, role: role.value, orgId: org.value.orgId } };
}
