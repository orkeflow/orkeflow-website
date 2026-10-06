import { beforeEach, describe, expect, it, vi } from "vitest";

const s = vi.hoisted(() => ({
  user: null as null | { id: string; role: string },
  invite: vi.fn(),
  deleteUser: vi.fn(async () => ({ error: null })),
  profileInsert: vi.fn(),
  orgInsert: vi.fn(),
  roleUpdate: vi.fn(),
  adminCreated: vi.fn(),
  serverCreated: vi.fn(),
  updatePayload: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/dal", () => ({ userWithRole: vi.fn(async () => s.user) }));
vi.mock("@/lib/site-config", () => ({ absoluteUrl: (p: string) => `http://localhost:3000${p}` }));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => {
    s.adminCreated();
    return {
      auth: { admin: { inviteUserByEmail: s.invite, deleteUser: s.deleteUser } },
      from: (table: string) => table === "organizations"
        ? { insert: () => ({ select: () => ({ single: s.orgInsert }) }) }
        : { insert: s.profileInsert },
    };
  },
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => {
    s.serverCreated();
    return {
      from: () => ({ update: (values: unknown) => { s.updatePayload(values); return { eq: () => ({ select: s.roleUpdate }) }; } }),
    };
  },
}));

import { changeMemberRole, inviteMember } from "@/lib/team/actions";

const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
const OWNER = { id: "00000000-0000-4000-8000-000000000001", role: "owner" };
const OTHER = "11111111-1111-4111-8111-111111111111";
const ORG = "00000000-0000-4000-8000-00000000000a";

describe("inviteMember", () => {
  beforeEach(() => {
    s.user = OWNER;
    s.invite.mockReset().mockResolvedValue({ data: { user: { id: OTHER } }, error: null });
    s.profileInsert.mockReset().mockResolvedValue({ error: null });
    s.orgInsert.mockReset().mockResolvedValue({ data: { id: "00000000-0000-4000-8000-00000000000c" }, error: null });
    s.deleteUser.mockClear();
    s.adminCreated.mockClear();
  });

  it("refuses non-owners without touching Supabase", async () => {
    s.user = null;
    expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }))).toEqual({ error: "Bu işlem için yetkiniz yok." });
    expect(s.invite).not.toHaveBeenCalled();
    // The service role is never even constructed for a caller who is not an owner.
    expect(s.adminCreated).not.toHaveBeenCalled();
  });

  it("returns validation errors", async () => {
    expect(await inviteMember({}, fd({ email: "x", fullName: "A", role: "team" }))).toEqual({ error: "Geçerli bir e-posta girin." });
    expect(s.adminCreated).not.toHaveBeenCalled();
  });

  it("invites and creates the profile", async () => {
    expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }))).toEqual({ notice: "Davet gönderildi: a@b.co" });
    expect(s.invite).toHaveBeenCalledWith("a@b.co", { redirectTo: "http://localhost:3000/auth/confirm" });
    expect(s.profileInsert).toHaveBeenCalledWith({ id: OTHER, email: "a@b.co", full_name: "A", role: "team", org_id: null });
  });

  it("invites a client into an existing organisation", async () => {
    await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "client", orgId: ORG }));
    expect(s.orgInsert).not.toHaveBeenCalled();
    expect(s.profileInsert).toHaveBeenCalledWith(expect.objectContaining({ role: "client", org_id: ORG }));
  });

  it("creates a new organisation for a client when asked", async () => {
    await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "client", orgId: "new", newOrgName: "Yeni Ltd" }));
    expect(s.profileInsert).toHaveBeenCalledWith(expect.objectContaining({ org_id: "00000000-0000-4000-8000-00000000000c" }));
  });

  it("stops before inviting when the organisation cannot be created", async () => {
    s.orgInsert.mockResolvedValue({ data: null, error: { message: "boom" } });
    expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "client", orgId: "new", newOrgName: "Yeni Ltd" })))
      .toEqual({ error: "Organizasyon oluşturulamadı." });
    expect(s.invite).not.toHaveBeenCalled();
  });

  it("reports an already registered email", async () => {
    s.invite.mockResolvedValue({ data: { user: null }, error: { message: "A user with this email address has already been registered" } });
    expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }))).toEqual({ error: "Bu e-posta zaten kayıtlı." });
  });

  it("reports any other invite failure generically", async () => {
    s.invite.mockResolvedValue({ data: { user: null }, error: { message: "smtp exploded" } });
    expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }))).toEqual({ error: "Davet gönderilemedi." });
    expect(s.profileInsert).not.toHaveBeenCalled();
  });

  it("removes the auth user when the profile cannot be created", async () => {
    s.profileInsert.mockResolvedValue({ error: { message: "violates check constraint" } });
    expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }))).toEqual({ error: "Davet tamamlanamadı, tekrar deneyin." });
    expect(s.deleteUser).toHaveBeenCalledWith(OTHER);
  });
});

describe("changeMemberRole", () => {
  beforeEach(() => {
    s.user = OWNER;
    s.roleUpdate.mockReset().mockResolvedValue({ data: [{ id: OTHER }], error: null });
    s.updatePayload.mockClear();
    s.serverCreated.mockClear();
    s.adminCreated.mockClear();
  });

  it("refuses non-owners", async () => {
    s.user = null;
    expect(await changeMemberRole({}, fd({ userId: OTHER, role: "team" }))).toEqual({ error: "Bu işlem için yetkiniz yok." });
    expect(s.roleUpdate).not.toHaveBeenCalled();
    expect(s.serverCreated).not.toHaveBeenCalled();
  });

  it("refuses to change the owner's own role", async () => {
    expect(await changeMemberRole({}, fd({ userId: OWNER.id, role: "team" }))).toEqual({ error: "Kendi rolünüzü değiştiremezsiniz." });
    expect(s.serverCreated).not.toHaveBeenCalled();
  });

  it("updates another member", async () => {
    expect(await changeMemberRole({}, fd({ userId: OTHER, role: "team" }))).toEqual({ notice: "Rol güncellendi." });
  });

  it("writes only role and org_id, as the owner, never through the service role", async () => {
    await changeMemberRole({}, fd({ userId: OTHER, role: "client", orgId: ORG, email: "x@y.co", id: OWNER.id, fullName: "Z" }));
    expect(s.updatePayload).toHaveBeenCalledWith({ role: "client", org_id: ORG });
    expect(s.adminCreated).not.toHaveBeenCalled();
  });

  it("clears the organisation when a client becomes staff", async () => {
    await changeMemberRole({}, fd({ userId: OTHER, role: "team", orgId: ORG }));
    expect(s.updatePayload).toHaveBeenCalledWith({ role: "team", org_id: null });
  });

  it("rejects a client without an organisation before querying", async () => {
    expect(await changeMemberRole({}, fd({ userId: OTHER, role: "client" }))).toEqual({ error: "Müşteri için bir organizasyon seçin." });
    expect(s.updatePayload).not.toHaveBeenCalled();
  });

  it("reports when nothing was updated", async () => {
    s.roleUpdate.mockResolvedValue({ data: [], error: null });
    expect(await changeMemberRole({}, fd({ userId: OTHER, role: "team" }))).toEqual({ error: "Rol güncellenemedi." });
  });

  it("reports a database error", async () => {
    s.roleUpdate.mockResolvedValue({ data: null, error: { message: "denied" } });
    expect(await changeMemberRole({}, fd({ userId: OTHER, role: "team" }))).toEqual({ error: "Rol güncellenemedi." });
  });
});
