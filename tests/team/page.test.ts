import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const s = vi.hoisted(() => {
  const state = {
    owner: { id: "o1", email: "owner@x.test", fullName: "Sahip", role: "owner", orgId: null as string | null },
    deny: null as null | string,
    people: [] as unknown[],
    orgs: [] as unknown[],
    requireRole: null as unknown as ReturnType<typeof vi.fn>,
    createClient: null as unknown as ReturnType<typeof vi.fn>,
  };
  state.requireRole = vi.fn(async () => {
    if (state.deny) throw new Error(state.deny);
    return state.owner;
  });
  state.createClient = vi.fn(async () => ({
    from: (table: string) => ({
      select: () => ({ order: async () => ({ data: table === "profiles" ? state.people : state.orgs, error: null }) }),
    }),
  }));
  return state;
});

vi.mock("@/lib/auth/dal", () => ({ requireRole: s.requireRole, requireUser: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: s.createClient }));
vi.mock("@/lib/team/actions", () => ({ inviteMember: vi.fn(), changeMemberRole: vi.fn() }));

import TeamPage, { metadata } from "@/app/(panel)/panel/ekip/page";

describe("/panel/ekip page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    s.deny = null;
    s.orgs = [{ id: "org1", name: "Acme" }];
    s.people = [
      { id: "o1", email: "owner@x.test", full_name: "Sahip", role: "owner", org_id: null },
      { id: "o2", email: "other-owner@x.test", full_name: "Diğer Sahip", role: "owner", org_id: null },
      { id: "t1", email: "team@x.test", full_name: "Ekip Üyesi", role: "team", org_id: null },
      { id: "c1", email: "client@x.test", full_name: "", role: "client", org_id: "org1" },
    ];
  });

  it("checks for the owner role itself, first, before the database is touched", async () => {
    await TeamPage();
    expect(s.requireRole).toHaveBeenCalledWith(["owner"], "/panel/ekip");
    expect(s.requireRole.mock.invocationCallOrder[0]).toBeLessThan(s.createClient.mock.invocationCallOrder[0]);
  });

  it("stops at the role check for anyone else: no client, no query", async () => {
    s.deny = "NOT_FOUND";
    await expect(TeamPage()).rejects.toThrow("NOT_FOUND");
    expect(s.createClient).not.toHaveBeenCalled();
  });

  it("lists everyone, shows organisations, and gives the owner no role form of their own", async () => {
    const html = renderToStaticMarkup(await TeamPage());
    expect(metadata).toEqual({ title: "Ekip" });
    expect(html).toContain("Ekip Üyesi");
    expect(html).toContain("client@x.test · Acme");
    expect(html).toContain("Siz (rolünüz buradan değiştirilemez)");
    // One role form per other person, none for the signed-in owner.
    expect(html).toContain('id="role-t1"');
    expect(html).toContain('id="role-c1"');
    expect(html).not.toContain('id="role-o1"');
    expect(html).toContain("Davet gönder");
  });

  it("gives no role form to any owner row, only a note", async () => {
    const html = renderToStaticMarkup(await TeamPage());
    expect(html).toContain("Diğer Sahip");
    expect(html).not.toContain('id="role-o2"');
    expect(html).toContain("Ajans sahibi (rolü buradan değiştirilemez)");
  });

  it("never offers the owner role, in the invite form or in a role form", async () => {
    const html = renderToStaticMarkup(await TeamPage());
    expect(html).not.toContain('value="owner"');
    // Invite form plus the team member and the client: three role selects, each with team and client.
    expect(html.match(/<option value="team"[^>]*>Ekip<\/option>/g)).toHaveLength(3);
    expect(html.match(/<option value="client"[^>]*>Müşteri<\/option>/g)).toHaveLength(3);
  });
});
