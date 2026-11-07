import { describe, expect, it } from "vitest";
import { ASSIGNABLE_ROLES, parseInvite, parseRoleChange } from "@/lib/team/validation";

const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
const ORG = "00000000-0000-4000-8000-00000000000a";
const USER = "11111111-1111-4111-8111-111111111111";

describe("parseInvite", () => {
  it("accepts a team member without an organisation", () => {
    expect(parseInvite(fd({ email: " Ali@Firma.com ", fullName: "Ali", role: "team" }))).toEqual({
      ok: true, value: { email: "ali@firma.com", fullName: "Ali", role: "team", orgId: null, newOrgName: null },
    });
  });
  it("accepts a client with an existing organisation", () => {
    const r = parseInvite(fd({ email: "a@b.co", fullName: "A", role: "client", orgId: ORG }));
    expect(r).toMatchObject({ ok: true, value: { orgId: ORG, newOrgName: null } });
  });
  it("accepts a client with a new organisation name", () => {
    const r = parseInvite(fd({ email: "a@b.co", fullName: "A", role: "client", orgId: "new", newOrgName: "Yeni Ltd" }));
    expect(r).toMatchObject({ ok: true, value: { orgId: null, newOrgName: "Yeni Ltd" } });
  });
  it.each([
    [{ email: "bad", fullName: "A", role: "team" }, "Geçerli bir e-posta girin."],
    [{ email: "a@b.co", fullName: "", role: "team" }, "Ad soyad gerekli (en fazla 120 karakter)."],
    [{ email: "a@b.co", fullName: "A", role: "admin" }, "Geçersiz rol."],
    [{ email: "a@b.co", fullName: "A", role: "client" }, "Müşteri için bir organizasyon seçin."],
    [{ email: "a@b.co", fullName: "A", role: "client", orgId: "new", newOrgName: " " }, "Yeni organizasyon adı gerekli."],
    [{ email: "a@b.co", fullName: "A", role: "client", orgId: "not-a-uuid" }, "Müşteri için bir organizasyon seçin."],
  ])("rejects %j", (input, error) => {
    expect(parseInvite(fd(input))).toEqual({ ok: false, error });
  });
  it("lower-cases an organisation id so it compares like the database's uuid", () => {
    const r = parseInvite(fd({ email: "a@b.co", fullName: "A", role: "client", orgId: ORG.toUpperCase() }));
    expect(r).toMatchObject({ ok: true, value: { orgId: ORG } });
  });
  it("drops the organisation for the team role", () => {
    expect(parseInvite(fd({ email: "a@b.co", fullName: "A", role: "team", orgId: ORG }))).toMatchObject({ ok: true, value: { orgId: null } });
  });
  it("never invites an owner: the panel only hands out team and client", () => {
    expect(parseInvite(fd({ email: "a@b.co", fullName: "A", role: "owner" }))).toEqual({ ok: false, error: "Ajans sahibi rolü panelden atanamaz." });
    expect(parseInvite(fd({ email: "a@b.co", fullName: "A", role: "owner", orgId: ORG }))).toEqual({ ok: false, error: "Ajans sahibi rolü panelden atanamaz." });
  });
  it("offers exactly the roles it accepts", () => {
    expect([...ASSIGNABLE_ROLES]).toEqual(["team", "client"]);
  });
});

describe("parseRoleChange", () => {
  it("accepts a staff role", () => {
    expect(parseRoleChange(fd({ userId: USER, role: "team" }))).toEqual({ ok: true, value: { userId: USER, role: "team", orgId: null } });
  });
  it("lower-cases ids so the owner's self-check cannot be bypassed by changing case", () => {
    expect(parseRoleChange(fd({ userId: USER.toUpperCase(), role: "team" }))).toEqual({ ok: true, value: { userId: USER, role: "team", orgId: null } });
    expect(parseRoleChange(fd({ userId: USER, role: "client", orgId: ORG.toUpperCase() }))).toMatchObject({ ok: true, value: { orgId: ORG } });
  });
  it("never assigns the owner role", () => {
    expect(parseRoleChange(fd({ userId: USER, role: "owner" }))).toEqual({ ok: false, error: "Ajans sahibi rolü panelden atanamaz." });
  });
  it("still calls an unknown role invalid", () => {
    expect(parseRoleChange(fd({ userId: USER, role: "admin" }))).toEqual({ ok: false, error: "Geçersiz rol." });
  });
  it("requires an organisation for clients", () => {
    expect(parseRoleChange(fd({ userId: USER, role: "client" }))).toEqual({ ok: false, error: "Müşteri için bir organizasyon seçin." });
  });
  it("rejects a malformed user id", () => {
    expect(parseRoleChange(fd({ userId: "x", role: "team" }))).toEqual({ ok: false, error: "Geçersiz kullanıcı." });
  });
});
