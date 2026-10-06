import { isRole, type Role } from "@/lib/auth/access";

export type InviteInput = { email: string; fullName: string; role: Role; orgId: string | null; newOrgName: string | null };
export type RoleChangeInput = { userId: string; role: Role; orgId: string | null };
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const text = (fd: FormData, name: string) => String(fd.get(name) ?? "").trim();
// Ids are lower-cased so string comparisons (the owner's self-check) match Postgres' case-insensitive uuid.
const id = (fd: FormData, name: string) => text(fd, name).toLowerCase();

type OrgChoice = Parsed<{ orgId: string | null; newOrgName: string | null }>;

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
  const role = text(fd, "role");
  if (!EMAIL.test(email) || email.length > 254) return { ok: false, error: "Geçerli bir e-posta girin." };
  if (!fullName || fullName.length > 120) return { ok: false, error: "Ad soyad gerekli (en fazla 120 karakter)." };
  if (!isRole(role)) return { ok: false, error: "Geçersiz rol." };
  const org = parseOrg(fd, role, true);
  if (!org.ok) return org;
  return { ok: true, value: { email, fullName, role, ...org.value } };
}

export function parseRoleChange(fd: FormData): Parsed<RoleChangeInput> {
  const userId = id(fd, "userId");
  const role = text(fd, "role");
  if (!UUID.test(userId)) return { ok: false, error: "Geçersiz kullanıcı." };
  if (!isRole(role)) return { ok: false, error: "Geçersiz rol." };
  const org = parseOrg(fd, role, false);
  if (!org.ok) return org;
  return { ok: true, value: { userId, role, orgId: org.value.orgId } };
}
