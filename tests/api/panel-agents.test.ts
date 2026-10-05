import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => {
  const s = {
    user: null as null | { role: string },
    rows: [] as unknown[],
    error: null as unknown,
    order: null as unknown as ReturnType<typeof vi.fn>,
    select: null as unknown as ReturnType<typeof vi.fn>,
    from: null as unknown as ReturnType<typeof vi.fn>,
    createClient: null as unknown as ReturnType<typeof vi.fn>,
  };
  s.order = vi.fn(async () => ({ data: s.rows, error: s.error }));
  s.select = vi.fn(() => ({ order: s.order }));
  s.from = vi.fn(() => ({ select: s.select }));
  s.createClient = vi.fn(async () => ({ from: s.from }));
  return s;
});
vi.mock("@/lib/auth/dal", () => ({ userWithRole: vi.fn(async () => state.user) }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: state.createClient }));

import { GET } from "@/app/api/panel/agents/route";
import { userWithRole } from "@/lib/auth/dal";

describe("GET /api/panel/agents", () => {
  beforeEach(() => {
    state.user = null;
    state.rows = [{ id: "a1", name: "Atlas" }];
    state.error = null;
    vi.clearAllMocks();
  });
  afterEach(() => vi.restoreAllMocks());

  it("answers 404 to anonymous and client callers without touching the database", async () => {
    const res = await GET();
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "not_found" });
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(userWithRole).toHaveBeenCalledWith(["owner", "team"]);
    expect(state.createClient).not.toHaveBeenCalled();
    expect(state.from).not.toHaveBeenCalled();
  });

  it("returns agents to staff without caching", async () => {
    state.user = { role: "team" };
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ agents: [{ id: "a1", name: "Atlas" }] });
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("queries only the agent columns, ordered by desk slot", async () => {
    state.user = { role: "owner" };
    await GET();
    expect(state.from).toHaveBeenCalledWith("agents");
    expect(state.select).toHaveBeenCalledWith("id, name, title, mascot_key, desk_slot, status");
    expect(state.order).toHaveBeenCalledWith("desk_slot");
  });

  it("answers 503 when the database fails, without leaking the error", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    state.user = { role: "owner" };
    state.error = { message: "down" };
    const res = await GET();
    expect(res.status).toBe(503);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = await res.json();
    expect(body).toEqual({ error: "unavailable" });
    expect(JSON.stringify(body)).not.toContain("down");
    expect(log).toHaveBeenCalledWith("[api/panel/agents]", "down");
  });
});
