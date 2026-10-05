import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  configured: true,
  authUser: null as { id: string } | null,
  profile: null as Record<string, unknown> | null,
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((to: string) => { throw new Error(`REDIRECT ${to}`); }),
  notFound: vi.fn(() => { throw new Error("NOT_FOUND"); }),
}));
vi.mock("@/lib/supabase/env", () => ({ isSupabaseConfigured: () => state.configured }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { getUser: async () => ({ data: { user: state.authUser } }) },
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: state.profile }) }) }),
    }),
  }),
}));

import { getCurrentUser, requireRole, userWithRole } from "@/lib/auth/dal";
import { INTERNAL_ROLES } from "@/lib/auth/access";

const profile = (role: string) => ({ email: "u@x.test", full_name: "U", role, org_id: role === "client" ? "o1" : null });

describe("dal", () => {
  beforeEach(() => {
    state.configured = true;
    state.authUser = { id: "u1" };
    state.profile = profile("team");
  });

  it("maps the profile row to a session user", async () => {
    expect(await getCurrentUser()).toEqual({ id: "u1", email: "u@x.test", fullName: "U", role: "team", orgId: null });
  });

  it("returns null without Supabase configuration", async () => {
    state.configured = false;
    expect(await getCurrentUser()).toBeNull();
  });

  it("returns null when the auth user has no profile", async () => {
    state.profile = null;
    expect(await getCurrentUser()).toBeNull();
  });

  it("returns null for an unknown role value", async () => {
    state.profile = profile("admin");
    expect(await getCurrentUser()).toBeNull();
  });

  it("sends anonymous visitors to the login page with next", async () => {
    state.authUser = null;
    await expect(requireRole(INTERNAL_ROLES, "/panel/agents")).rejects.toThrow("REDIRECT /giris?next=%2Fpanel%2Fagents");
  });

  it("answers 404 when a client opens an internal page", async () => {
    state.profile = profile("client");
    await expect(requireRole(INTERNAL_ROLES)).rejects.toThrow("NOT_FOUND");
  });

  it("returns the user when the role is allowed", async () => {
    await expect(requireRole(INTERNAL_ROLES)).resolves.toMatchObject({ role: "team" });
  });

  it("userWithRole returns null instead of throwing", async () => {
    state.profile = profile("client");
    expect(await userWithRole(INTERNAL_ROLES)).toBeNull();
  });
});
