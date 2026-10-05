import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ user: null as null | { role: string }, rows: [] as unknown[], error: null as unknown }));
vi.mock("@/lib/auth/dal", () => ({ userWithRole: vi.fn(async () => state.user) }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    from: () => ({ select: () => ({ order: async () => ({ data: state.rows, error: state.error }) }) }),
  }),
}));

import { GET } from "@/app/api/panel/agents/route";
import { userWithRole } from "@/lib/auth/dal";

describe("GET /api/panel/agents", () => {
  beforeEach(() => { state.user = null; state.rows = [{ id: "a1", name: "Atlas" }]; state.error = null; });

  it("answers 404 to anonymous and client callers", async () => {
    const res = await GET();
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "not_found" });
    expect(userWithRole).toHaveBeenCalledWith(["owner", "team"]);
  });

  it("returns agents to staff without caching", async () => {
    state.user = { role: "team" };
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ agents: [{ id: "a1", name: "Atlas" }] });
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("answers 503 when the database fails", async () => {
    state.user = { role: "owner" };
    state.error = { message: "down" };
    expect((await GET()).status).toBe(503);
  });
});
