import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const state = vi.hoisted(() => {
  const s = {
    user: { id: "u1", email: "u@x.test", fullName: "U", role: "team", orgId: null as string | null },
    deny: null as null | string,
    rows: [] as unknown[],
    requireRole: null as unknown as ReturnType<typeof vi.fn>,
    createClient: null as unknown as ReturnType<typeof vi.fn>,
    from: null as unknown as ReturnType<typeof vi.fn>,
    select: null as unknown as ReturnType<typeof vi.fn>,
    eq: null as unknown as ReturnType<typeof vi.fn>,
    order: null as unknown as ReturnType<typeof vi.fn>,
  };
  s.requireRole = vi.fn(async () => {
    if (s.deny) throw new Error(s.deny);
    return s.user;
  });
  s.order = vi.fn(async () => ({ data: s.rows, error: null }));
  s.eq = vi.fn(() => ({ order: s.order }));
  // agents: select().order(); projects: select().eq().order()
  s.select = vi.fn(() => ({ order: s.order, eq: s.eq }));
  s.from = vi.fn(() => ({ select: s.select }));
  s.createClient = vi.fn(async () => ({ from: s.from }));
  return s;
});

vi.mock("@/lib/auth/dal", () => ({ requireRole: state.requireRole, requireUser: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: state.createClient }));

import AgentsPage, { metadata as agentsMetadata } from "@/app/(panel)/panel/agents/page";
import ClientPage, { metadata as clientMetadata } from "@/app/(panel)/panel/musteri/page";

describe("/panel/agents page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.deny = null;
    state.rows = [{ id: "a1", name: "Atlas", title: "Araştırma", status: "online" }];
  });

  it("checks the role itself, first, before the database is touched", async () => {
    await AgentsPage();
    expect(state.requireRole).toHaveBeenCalledWith(["owner", "team"], "/panel/agents");
    expect(state.requireRole.mock.invocationCallOrder[0]).toBeLessThan(state.createClient.mock.invocationCallOrder[0]);
  });

  it("stops at the role check for anyone else: no client, no query", async () => {
    state.deny = "NOT_FOUND";
    await expect(AgentsPage()).rejects.toThrow("NOT_FOUND");
    expect(state.createClient).not.toHaveBeenCalled();
    expect(state.from).not.toHaveBeenCalled();
  });

  it("lists the agents ordered by desk slot", async () => {
    const html = renderToStaticMarkup(await AgentsPage());
    expect(state.from).toHaveBeenCalledWith("agents");
    expect(state.select).toHaveBeenCalledWith("id, name, title, status");
    expect(state.order).toHaveBeenCalledWith("desk_slot");
    expect(html).toContain("Atlas");
    expect(html).toContain("Araştırma");
  });

  it("titles the page for the shared template", () => {
    expect(agentsMetadata).toEqual({ title: "Agents" });
  });
});

describe("/panel/musteri page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.deny = null;
    state.user = { id: "c1", email: "c@x.test", fullName: "C", role: "client", orgId: "org-1" };
    state.rows = [{ id: "p1", name: "Destek otomasyonu", status: "active" }];
  });

  it("checks the client role itself, first, before the database is touched", async () => {
    await ClientPage();
    expect(state.requireRole).toHaveBeenCalledWith(["client"], "/panel/musteri");
    expect(state.requireRole.mock.invocationCallOrder[0]).toBeLessThan(state.createClient.mock.invocationCallOrder[0]);
  });

  it("stops at the role check for staff and anonymous visitors", async () => {
    state.deny = "NOT_FOUND";
    await expect(ClientPage()).rejects.toThrow("NOT_FOUND");
    expect(state.createClient).not.toHaveBeenCalled();
    expect(state.from).not.toHaveBeenCalled();
  });

  it("filters projects to the client's own organisation as well as relying on RLS", async () => {
    const html = renderToStaticMarkup(await ClientPage());
    expect(state.from).toHaveBeenCalledWith("projects");
    expect(state.select).toHaveBeenCalledWith("id, name, status");
    expect(state.eq).toHaveBeenCalledWith("org_id", "org-1");
    expect(state.order).toHaveBeenCalledWith("created_at");
    expect(html).toContain("Destek otomasyonu");
    expect(html).toContain("Projelerim");
  });

  it("titles the page for the shared template", () => {
    expect(clientMetadata).toEqual({ title: "Projelerim" });
  });
});
