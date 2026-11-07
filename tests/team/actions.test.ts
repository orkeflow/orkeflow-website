import { beforeEach, describe, expect, it, vi } from "vitest";

const s = vi.hoisted(() => ({
  user: null as null | { id: string; role: string },
  invite: vi.fn(),
  getUserById: vi.fn(),
  deleteUser: vi.fn<(id: string) => Promise<{ error: { message: string } | null }>>(async () => ({ error: null })),
  profileLookup: vi.fn(),
  profileInsert: vi.fn(),
  orgInsert: vi.fn(),
  orgLookup: vi.fn(),
  orgDelete: vi.fn(),
  roleUpdate: vi.fn(),
  targetRole: vi.fn(),
  targetLookup: vi.fn(),
  adminCreated: vi.fn(),
  serverCreated: vi.fn(),
  updatePayload: vi.fn(),
  lookupEmail: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/dal", () => ({ userWithRole: vi.fn(async () => s.user) }));
vi.mock("@/lib/site-config", () => ({ absoluteUrl: (p: string) => `http://localhost:3000${p}` }));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => {
    s.adminCreated();
    return {
      auth: { admin: { inviteUserByEmail: s.invite, deleteUser: s.deleteUser, getUserById: s.getUserById } },
      from: (table: string) => table === "organizations"
        ? {
          insert: () => ({ select: () => ({ single: s.orgInsert }) }),
          select: () => ({ eq: () => ({ maybeSingle: s.orgLookup }) }),
          delete: () => ({ eq: s.orgDelete }),
        }
        : {
          select: () => ({ eq: (_column: string, email: string) => { s.lookupEmail(email); return { limit: s.profileLookup }; } }),
          insert: s.profileInsert,
        },
    };
  },
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => {
    s.serverCreated();
    return {
      from: () => ({
        select: () => ({ eq: (column: string, value: string) => { s.targetLookup(column, value); return { maybeSingle: s.targetRole }; } }),
        update: (values: unknown) => { s.updatePayload(values); return { eq: () => ({ select: s.roleUpdate }) }; },
      }),
    };
  },
}));

import { changeMemberRole, inviteMember } from "@/lib/team/actions";

const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
const OWNER = { id: "00000000-0000-4000-8000-000000000001", role: "owner" };
const OTHER = "11111111-1111-4111-8111-111111111111";
const ORG = "00000000-0000-4000-8000-00000000000a";
const NEW_ORG = "00000000-0000-4000-8000-00000000000c";
const NEW_USER = { id: OTHER, created_at: "" };
// What GoTrue returns for an invited user who has not opened the link yet, and for one who has.
const PENDING_USER = { id: OTHER, email: "a@b.co", email_confirmed_at: undefined as string | undefined, last_sign_in_at: undefined as string | undefined };
const CONFIRMED_USER = { ...PENDING_USER, email_confirmed_at: "2026-10-01T10:00:00Z", last_sign_in_at: "2026-10-02T10:00:00Z" };
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

// Failure branches log for operators; keep the test output clean and assert on it where it matters.
const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});

describe("inviteMember", () => {
  beforeEach(() => {
    s.user = OWNER;
    // A user created by this very call: created_at is "now" on Supabase's clock.
    NEW_USER.created_at = new Date().toISOString();
    s.invite.mockReset().mockResolvedValue({ data: { user: NEW_USER }, error: null });
    s.getUserById.mockReset().mockResolvedValue({ data: { user: CONFIRMED_USER }, error: null });
    s.profileLookup.mockReset().mockResolvedValue({ data: [], error: null });
    s.profileInsert.mockReset().mockResolvedValue({ error: null });
    s.orgInsert.mockReset().mockResolvedValue({ data: { id: NEW_ORG }, error: null });
    s.orgLookup.mockReset().mockResolvedValue({ data: { id: ORG }, error: null });
    s.orgDelete.mockReset().mockResolvedValue({ error: null });
    s.deleteUser.mockReset().mockResolvedValue({ error: null });
    s.adminCreated.mockReset();
    s.lookupEmail.mockClear();
    errorLog.mockClear();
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
    expect(errorLog).not.toHaveBeenCalled();
  });

  it("looks the lower-cased email up before doing anything else", async () => {
    await inviteMember({}, fd({ email: " Ali@Firma.com ", fullName: "A", role: "team" }));
    expect(s.lookupEmail).toHaveBeenCalledWith("ali@firma.com");
    expect(s.profileLookup.mock.invocationCallOrder[0]).toBeLessThan(s.invite.mock.invocationCallOrder[0]);
  });

  it("invites a client into an existing organisation after checking it exists", async () => {
    await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "client", orgId: ORG }));
    expect(s.orgLookup).toHaveBeenCalled();
    expect(s.orgInsert).not.toHaveBeenCalled();
    expect(s.profileInsert).toHaveBeenCalledWith(expect.objectContaining({ role: "client", org_id: ORG }));
  });

  it("creates a new organisation for a client when asked", async () => {
    await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "client", orgId: "new", newOrgName: "Yeni Ltd" }));
    expect(s.profileInsert).toHaveBeenCalledWith(expect.objectContaining({ org_id: NEW_ORG }));
    expect(s.orgDelete).not.toHaveBeenCalled();
  });

  it("stops before inviting when the organisation cannot be created", async () => {
    s.orgInsert.mockResolvedValue({ data: null, error: { code: "42501", message: "boom" } });
    expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "client", orgId: "new", newOrgName: "Yeni Ltd" })))
      .toEqual({ error: "Organizasyon oluşturulamadı." });
    expect(s.invite).not.toHaveBeenCalled();
    expect(errorLog).toHaveBeenCalledWith("[team] organization insert failed", "42501");
  });

  describe("an email that already has a profile", () => {
    const ask = () => inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "client", orgId: "new", newOrgName: "Yeni Ltd" }));
    beforeEach(() => s.profileLookup.mockResolvedValue({ data: [{ id: OTHER }], error: null }));

    describe("who has confirmed their account", () => {
      it("is refused as already registered, before any organisation, invite or delete", async () => {
        expect(await ask()).toEqual({ error: "Bu e-posta zaten kayıtlı." });
        expect(s.getUserById).toHaveBeenCalledWith(OTHER);
        expect(s.orgInsert).not.toHaveBeenCalled();
        expect(s.orgLookup).not.toHaveBeenCalled();
        expect(s.invite).not.toHaveBeenCalled();
        expect(s.profileInsert).not.toHaveBeenCalled();
        expect(s.deleteUser).not.toHaveBeenCalled();
      });

      it("is also refused when they signed in without a confirmation timestamp", async () => {
        s.getUserById.mockResolvedValue({ data: { user: { ...PENDING_USER, last_sign_in_at: "2026-10-02T10:00:00Z" } }, error: null });
        expect(await ask()).toEqual({ error: "Bu e-posta zaten kayıtlı." });
        expect(s.invite).not.toHaveBeenCalled();
      });

      it("is also refused when they confirmed but never signed in", async () => {
        s.getUserById.mockResolvedValue({ data: { user: { ...PENDING_USER, email_confirmed_at: "2026-10-01T10:00:00Z" } }, error: null });
        expect(await ask()).toEqual({ error: "Bu e-posta zaten kayıtlı." });
        expect(s.invite).not.toHaveBeenCalled();
      });
    });

    describe("who has not opened the invite yet", () => {
      beforeEach(() => s.getUserById.mockResolvedValue({ data: { user: PENDING_USER }, error: null }));

      it("gets the invite again, and nothing else is created or removed", async () => {
        expect(await ask()).toEqual({ notice: "Davet yeniden gönderildi." });
        expect(s.invite).toHaveBeenCalledTimes(1);
        expect(s.invite).toHaveBeenCalledWith("a@b.co", { redirectTo: "http://localhost:3000/auth/confirm" });
        // The existing profile, organisation and auth account are left exactly as they are.
        expect(s.profileInsert).not.toHaveBeenCalled();
        expect(s.orgInsert).not.toHaveBeenCalled();
        expect(s.orgLookup).not.toHaveBeenCalled();
        expect(s.orgDelete).not.toHaveBeenCalled();
        expect(s.deleteUser).not.toHaveBeenCalled();
        expect(errorLog).not.toHaveBeenCalled();
      });

      it("looks the auth user up by the profile id, not by anything from the form", async () => {
        await ask();
        expect(s.getUserById).toHaveBeenCalledTimes(1);
        expect(s.getUserById).toHaveBeenCalledWith(OTHER);
        expect(s.getUserById.mock.invocationCallOrder[0]).toBeLessThan(s.invite.mock.invocationCallOrder[0]);
      });

      it("answers generically, with a log, when the invite cannot be re-sent", async () => {
        s.invite.mockResolvedValue({ data: { user: null }, error: { code: "over_email_send_rate_limit", message: "smtp exploded" } });
        expect(await ask()).toEqual({ error: "Davet gönderilemedi." });
        expect(errorLog).toHaveBeenCalledWith("[team] invite resend failed", "over_email_send_rate_limit");
        expect(s.profileInsert).not.toHaveBeenCalled();
        expect(s.deleteUser).not.toHaveBeenCalled();
      });

      it("treats every resend error alike, even one that says the user is registered, and deletes nothing", async () => {
        s.invite.mockResolvedValue({ data: { user: null }, error: { code: "email_exists", message: "x" } });
        expect(await ask()).toEqual({ error: "Davet gönderilemedi." });
        expect(s.deleteUser).not.toHaveBeenCalled();
        expect(s.profileInsert).not.toHaveBeenCalled();
      });
    });

    it("fails closed, with a log, when the auth user cannot be read", async () => {
      s.getUserById.mockResolvedValue({ data: { user: null }, error: { code: "unexpected_failure", message: "down" } });
      expect(await ask()).toEqual({ error: "Davet gönderilemedi." });
      expect(s.invite).not.toHaveBeenCalled();
      expect(errorLog).toHaveBeenCalledWith("[team] auth user lookup failed", "unexpected_failure");
    });

    it("fails closed, with a log, when the profile has no auth user at all", async () => {
      s.getUserById.mockResolvedValue({ data: { user: null }, error: null });
      expect(await ask()).toEqual({ error: "Davet gönderilemedi." });
      expect(s.invite).not.toHaveBeenCalled();
      expect(errorLog).toHaveBeenCalledWith("[team] auth user lookup failed", "no data");
    });
  });

  describe("without a service-role key", () => {
    it("answers generically instead of crashing, and logs why", async () => {
      s.adminCreated.mockImplementationOnce(() => { throw new Error("SUPABASE_SERVICE_ROLE_KEY tanımlı değil."); });
      expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }))).toEqual({ error: "Davet gönderilemedi." });
      expect(errorLog).toHaveBeenCalledWith("[team] admin client unavailable");
      expect(s.invite).not.toHaveBeenCalled();
      expect(s.profileLookup).not.toHaveBeenCalled();
    });

    it("still refuses a non-owner first, without even trying to build the client", async () => {
      s.user = null;
      s.adminCreated.mockImplementationOnce(() => { throw new Error("SUPABASE_SERVICE_ROLE_KEY tanımlı değil."); });
      expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }))).toEqual({ error: "Bu işlem için yetkiniz yok." });
      expect(errorLog).not.toHaveBeenCalled();
    });
  });

  it("refuses to invite an owner before touching Supabase", async () => {
    expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "owner" }))).toEqual({ error: "Ajans sahibi rolü panelden atanamaz." });
    expect(s.adminCreated).not.toHaveBeenCalled();
    expect(s.invite).not.toHaveBeenCalled();
  });

  it("fails closed, with a log, when the profile lookup errors", async () => {
    s.profileLookup.mockResolvedValue({ data: null, error: { code: "PGRST000", message: "down" } });
    expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }))).toEqual({ error: "Davet gönderilemedi." });
    expect(s.invite).not.toHaveBeenCalled();
    expect(errorLog).toHaveBeenCalledWith("[team] profile lookup failed", "PGRST000");
  });

  describe("an existing organisation id", () => {
    it("is refused without inviting when the organisation does not exist", async () => {
      s.orgLookup.mockResolvedValue({ data: null, error: null });
      expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "client", orgId: ORG })))
        .toEqual({ error: "Müşteri için bir organizasyon seçin." });
      expect(s.invite).not.toHaveBeenCalled();
      expect(s.profileInsert).not.toHaveBeenCalled();
    });

    it("fails closed, with a log, when the organisation lookup errors", async () => {
      s.orgLookup.mockResolvedValue({ data: null, error: { code: "PGRST000", message: "down" } });
      expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "client", orgId: ORG }))).toEqual({ error: "Davet gönderilemedi." });
      expect(s.invite).not.toHaveBeenCalled();
      expect(errorLog).toHaveBeenCalledWith("[team] organization lookup failed", "PGRST000");
    });
  });

  it("reports a confirmed, already registered email by its error code", async () => {
    s.invite.mockResolvedValue({ data: { user: null }, error: { code: "email_exists", message: "A user with this email address has already been registered" } });
    expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }))).toEqual({ error: "Bu e-posta zaten kayıtlı." });
    expect(s.deleteUser).not.toHaveBeenCalled();
  });

  it("does not guess from the message text: any other error is generic", async () => {
    s.invite.mockResolvedValue({ data: { user: null }, error: { message: "has already been registered" } });
    expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }))).toEqual({ error: "Davet gönderilemedi." });
  });

  it("reports any other invite failure generically, with a log", async () => {
    s.invite.mockResolvedValue({ data: { user: null }, error: { code: "over_email_send_rate_limit", message: "smtp exploded" } });
    expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }))).toEqual({ error: "Davet gönderilemedi." });
    expect(s.profileInsert).not.toHaveBeenCalled();
    expect(errorLog).toHaveBeenCalledWith("[team] invite failed", "over_email_send_rate_limit");
  });

  it("removes the organisation it created when the invite fails", async () => {
    s.invite.mockResolvedValue({ data: { user: null }, error: { code: "email_exists", message: "x" } });
    await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "client", orgId: "new", newOrgName: "Yeni Ltd" }));
    expect(s.orgDelete).toHaveBeenCalledWith("id", NEW_ORG);
  });

  describe("when the profile cannot be created", () => {
    it("removes the auth user that this call created", async () => {
      s.profileInsert.mockResolvedValue({ error: { code: "23514", message: "violates check constraint" } });
      expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }))).toEqual({ error: "Davet tamamlanamadı, tekrar deneyin." });
      expect(s.deleteUser).toHaveBeenCalledWith(OTHER);
      expect(errorLog).toHaveBeenCalledWith("[team] profile insert failed", "23514");
    });

    it("also removes the organisation it created for that client", async () => {
      s.profileInsert.mockResolvedValue({ error: { code: "23514", message: "x" } });
      await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "client", orgId: "new", newOrgName: "Yeni Ltd" }));
      expect(s.deleteUser).toHaveBeenCalledWith(OTHER);
      expect(s.orgDelete).toHaveBeenCalledWith("id", NEW_ORG);
    });

    it("never removes a user who already had a profile (23505), and reports it as registered", async () => {
      // Simulates a pending invitee: invite re-sends and returns the existing user, who is not new.
      s.invite.mockResolvedValue({ data: { user: { id: OTHER, created_at: hoursAgo(48) } }, error: null });
      s.profileInsert.mockResolvedValue({ error: { code: "23505", message: "duplicate key" } });
      expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }))).toEqual({ error: "Bu e-posta zaten kayıtlı." });
      expect(s.deleteUser).not.toHaveBeenCalled();
    });

    it("never removes a user who already had a profile (23505) even if that user looks brand new", async () => {
      // Two concurrent invites for one address: the other request's user is seconds old.
      s.profileInsert.mockResolvedValue({ error: { code: "23505", message: "duplicate key" } });
      expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }))).toEqual({ error: "Bu e-posta zaten kayıtlı." });
      expect(s.deleteUser).not.toHaveBeenCalled();
    });

    it("never removes an auth user that existed before this call, whatever the profile error", async () => {
      // An old auth account without a profile (for example left by an earlier failure).
      s.invite.mockResolvedValue({ data: { user: { id: OTHER, created_at: hoursAgo(48) } }, error: null });
      s.profileInsert.mockResolvedValue({ error: { code: "23514", message: "violates check constraint" } });
      expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }))).toEqual({ error: "Davet tamamlanamadı, tekrar deneyin." });
      expect(s.deleteUser).not.toHaveBeenCalled();
    });

    it("never removes a user whose creation time cannot be read", async () => {
      s.invite.mockResolvedValue({ data: { user: { id: OTHER } }, error: null });
      s.profileInsert.mockResolvedValue({ error: { code: "23514", message: "x" } });
      await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }));
      expect(s.deleteUser).not.toHaveBeenCalled();
    });

    it("logs a failed rollback and still answers generically", async () => {
      s.profileInsert.mockResolvedValue({ error: { code: "23514", message: "x" } });
      s.deleteUser.mockResolvedValue({ error: { message: "could not delete" } });
      expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }))).toEqual({ error: "Davet tamamlanamadı, tekrar deneyin." });
      expect(errorLog).toHaveBeenCalledWith("[team] auth user rollback failed", "could not delete");
    });
  });

  it("invites an old auth account that has no profile yet and gives it one", async () => {
    s.invite.mockResolvedValue({ data: { user: { id: OTHER, created_at: hoursAgo(48) } }, error: null });
    expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }))).toEqual({ notice: "Davet gönderildi: a@b.co" });
    expect(s.profileInsert).toHaveBeenCalledWith({ id: OTHER, email: "a@b.co", full_name: "A", role: "team", org_id: null });
    expect(s.deleteUser).not.toHaveBeenCalled();
  });
});

describe("changeMemberRole", () => {
  beforeEach(() => {
    s.user = OWNER;
    s.roleUpdate.mockReset().mockResolvedValue({ data: [{ id: OTHER }], error: null });
    s.targetRole.mockReset().mockResolvedValue({ data: { role: "team" }, error: null });
    s.targetLookup.mockClear();
    s.updatePayload.mockClear();
    s.serverCreated.mockClear();
    s.adminCreated.mockReset();
    errorLog.mockClear();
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

  it("refuses the owner's own id in another letter case", async () => {
    const shouting = "ABCDEF00-0000-4000-8000-000000000001";
    s.user = { id: shouting.toLowerCase(), role: "owner" };
    expect(await changeMemberRole({}, fd({ userId: shouting, role: "team" }))).toEqual({ error: "Kendi rolünüzü değiştiremezsiniz." });
    expect(s.serverCreated).not.toHaveBeenCalled();
  });

  it("never assigns the owner role", async () => {
    expect(await changeMemberRole({}, fd({ userId: OTHER, role: "owner" }))).toEqual({ error: "Ajans sahibi rolü panelden atanamaz." });
    expect(s.updatePayload).not.toHaveBeenCalled();
    expect(s.serverCreated).not.toHaveBeenCalled();
  });

  describe("when the target is an owner", () => {
    beforeEach(() => s.targetRole.mockResolvedValue({ data: { role: "owner" }, error: null }));

    it("refuses and leaves the profile alone", async () => {
      expect(await changeMemberRole({}, fd({ userId: OTHER, role: "team" }))).toEqual({ error: "Ajans sahibinin rolü panelden değiştirilemez." });
      expect(s.updatePayload).not.toHaveBeenCalled();
    });

    it("reads the target role as the signed-in owner, never through the service role", async () => {
      await changeMemberRole({}, fd({ userId: OTHER, role: "client", orgId: ORG }));
      expect(s.targetLookup).toHaveBeenCalledWith("id", OTHER);
      expect(s.adminCreated).not.toHaveBeenCalled();
    });
  });

  it("fails closed, with a log, when the target role cannot be read", async () => {
    s.targetRole.mockResolvedValue({ data: null, error: { code: "PGRST000", message: "down" } });
    expect(await changeMemberRole({}, fd({ userId: OTHER, role: "team" }))).toEqual({ error: "Rol güncellenemedi." });
    expect(s.updatePayload).not.toHaveBeenCalled();
    expect(errorLog).toHaveBeenCalledWith("[team] target role lookup failed", "PGRST000");
  });

  it("checks the target before it writes", async () => {
    await changeMemberRole({}, fd({ userId: OTHER, role: "team" }));
    expect(s.targetRole.mock.invocationCallOrder[0]).toBeLessThan(s.updatePayload.mock.invocationCallOrder[0]);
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

  it("reports when nothing was updated, with a log", async () => {
    s.roleUpdate.mockResolvedValue({ data: [], error: null });
    expect(await changeMemberRole({}, fd({ userId: OTHER, role: "team" }))).toEqual({ error: "Rol güncellenemedi." });
    expect(errorLog).toHaveBeenCalledWith("[team] role update failed", "no row updated");
  });

  it("reports a database error, with a log that never reaches the answer", async () => {
    s.roleUpdate.mockResolvedValue({ data: null, error: { code: "42501", message: "denied" } });
    expect(await changeMemberRole({}, fd({ userId: OTHER, role: "team" }))).toEqual({ error: "Rol güncellenemedi." });
    expect(errorLog).toHaveBeenCalledWith("[team] role update failed", "42501");
  });
});
