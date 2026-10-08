import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  configured: true,
  authUser: null as { id: string } | null,
  authError: null as { message: string } | null,
  profile: null as Record<string, unknown> | null,
  profileError: null as { message: string } | null,
}));

// Records what the DAL asks Supabase for, so a wrong table or a wrong row filter fails a test.
const spies = vi.hoisted(() => ({
  getUser: vi.fn(),
  from: vi.fn(),
  eq: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((to: string) => { throw new Error(`REDIRECT ${to}`); }),
  notFound: vi.fn(() => { throw new Error("NOT_FOUND"); }),
}));
vi.mock("@/lib/supabase/env", () => ({ isSupabaseConfigured: () => state.configured }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: {
      getUser: async () => {
        spies.getUser();
        return { data: { user: state.authUser }, error: state.authError };
      },
    },
    from: (table: string) => {
      spies.from(table);
      return {
        select: () => ({
          eq: (column: string, value: unknown) => {
            spies.eq(column, value);
            return { maybeSingle: async () => ({ data: state.profile, error: state.profileError }) };
          },
        }),
      };
    },
  }),
}));

import { notFound, redirect } from "next/navigation";
import { getCurrentUser, requireRole, requireUser, userWithRole } from "@/lib/auth/dal";
import { INTERNAL_ROLES } from "@/lib/auth/access";

const profile = (role: string) => ({ email: "u@x.test", full_name: "U", role, org_id: role === "client" ? "o1" : null });

describe("dal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.configured = true;
    state.authUser = { id: "u1" };
    state.authError = null;
    state.profile = profile("team");
    state.profileError = null;
  });

  it("maps the profile row to a session user", async () => {
    expect(await getCurrentUser()).toEqual({ id: "u1", email: "u@x.test", fullName: "U", role: "team", orgId: null });
  });

  it("looks the profile up by the verified user's id, in the profiles table", async () => {
    await getCurrentUser();
    expect(spies.getUser).toHaveBeenCalledTimes(1);
    expect(spies.from).toHaveBeenCalledTimes(1);
    expect(spies.from).toHaveBeenCalledWith("profiles");
    expect(spies.eq).toHaveBeenCalledTimes(1);
    expect(spies.eq).toHaveBeenCalledWith("id", "u1");
  });

  it("returns null without Supabase configuration", async () => {
    state.configured = false;
    expect(await getCurrentUser()).toBeNull();
    expect(spies.getUser).not.toHaveBeenCalled();
    expect(spies.from).not.toHaveBeenCalled();
  });

  it("returns null when there is no session and never queries profiles", async () => {
    state.authUser = null;
    expect(await getCurrentUser()).toBeNull();
    expect(spies.from).not.toHaveBeenCalled();
  });

  it("returns null when the auth lookup fails", async () => {
    state.authUser = null;
    state.authError = { message: "invalid JWT" };
    expect(await getCurrentUser()).toBeNull();
    expect(spies.from).not.toHaveBeenCalled();
  });

  it("returns null when the auth user has no profile", async () => {
    state.profile = null;
    expect(await getCurrentUser()).toBeNull();
  });

  it("returns null and logs when the profile query fails", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      state.profile = null;
      state.profileError = { message: "x" };
      expect(await getCurrentUser()).toBeNull();
      expect(consoleError).toHaveBeenCalledWith("[dal] profile lookup failed", "x");
    } finally {
      consoleError.mockRestore();
    }
  });

  it("returns null for an unknown role value", async () => {
    state.profile = profile("admin");
    expect(await getCurrentUser()).toBeNull();
  });

  it("sends anonymous visitors to the login page with next", async () => {
    state.authUser = null;
    await expect(requireRole(INTERNAL_ROLES, "/panel/talepler")).rejects.toThrow("REDIRECT /giris?next=%2Fpanel%2Ftalepler");
  });

  it("answers 404 when a client opens an internal page", async () => {
    state.profile = profile("client");
    await expect(requireRole(INTERNAL_ROLES)).rejects.toThrow("NOT_FOUND");
  });

  it("returns the user when the role is allowed", async () => {
    await expect(requireRole(INTERNAL_ROLES)).resolves.toMatchObject({ role: "team" });
  });

  it("requireUser sends anonymous visitors to the login page with the default next", async () => {
    state.authUser = null;
    await expect(requireUser()).rejects.toThrow("REDIRECT /giris?next=%2Fpanel");
  });

  it("requireUser returns the signed-in user", async () => {
    await expect(requireUser()).resolves.toEqual({ id: "u1", email: "u@x.test", fullName: "U", role: "team", orgId: null });
    expect(redirect).not.toHaveBeenCalled();
  });

  it("userWithRole returns null instead of throwing", async () => {
    state.profile = profile("client");
    expect(await userWithRole(INTERNAL_ROLES)).toBeNull();
    expect(notFound).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("userWithRole returns null for an anonymous visitor and does not redirect", async () => {
    state.authUser = null;
    expect(await userWithRole(INTERNAL_ROLES)).toBeNull();
    expect(redirect).not.toHaveBeenCalled();
    expect(notFound).not.toHaveBeenCalled();
  });

  it("userWithRole returns the user when the role is allowed", async () => {
    await expect(userWithRole(INTERNAL_ROLES)).resolves.toEqual({ id: "u1", email: "u@x.test", fullName: "U", role: "team", orgId: null });
  });
});
