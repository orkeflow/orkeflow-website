import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  configured: true,
  signInError: null as null | { message: string },
  profile: null as null | { role: string },
  signOut: vi.fn(async () => ({ error: null })),
  reset: vi.fn(async () => ({ error: null })),
}));

// Records what the actions ask Supabase for, so a wrong table, row filter or payload fails a test.
const spies = vi.hoisted(() => ({
  createClient: vi.fn(),
  signInWithPassword: vi.fn(),
  from: vi.fn(),
  eq: vi.fn(),
}));

vi.mock("next/navigation", () => ({ redirect: vi.fn((to: string) => { throw new Error(`REDIRECT ${to}`); }) }));
vi.mock("@/lib/supabase/env", () => ({ isSupabaseConfigured: () => state.configured }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => {
    spies.createClient();
    return {
      auth: {
        signInWithPassword: async (credentials: unknown) => {
          spies.signInWithPassword(credentials);
          return { data: { user: state.signInError ? null : { id: "u1" } }, error: state.signInError };
        },
        signOut: state.signOut,
        resetPasswordForEmail: state.reset,
      },
      from: (table: string) => {
        spies.from(table);
        return {
          select: () => ({
            eq: (column: string, value: unknown) => {
              spies.eq(column, value);
              return { maybeSingle: async () => ({ data: state.profile }) };
            },
          }),
        };
      },
    };
  },
}));

import { requestPasswordReset, signIn, signOut } from "@/lib/auth/actions";

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
};

beforeEach(() => {
  state.configured = true;
  state.signInError = null;
  state.profile = { role: "team" };
  state.signOut.mockClear();
  state.reset.mockClear();
  for (const spy of Object.values(spies)) spy.mockClear();
});

describe("signIn", () => {
  it("asks for both fields", async () => {
    expect(await signIn({}, form({ email: "", password: "" }))).toEqual({ error: "E-posta ve şifre gerekli." });
  });

  it("gives one generic message for wrong credentials", async () => {
    state.signInError = { message: "Invalid login credentials" };
    expect(await signIn({}, form({ email: "a@b.test", password: "x" }))).toEqual({ error: "E-posta veya şifre hatalı." });
  });

  it("signs out accounts that have no panel profile", async () => {
    state.profile = null;
    expect(await signIn({}, form({ email: "a@b.test", password: "x" }))).toEqual({ error: "Bu hesap panele tanımlı değil." });
    expect(state.signOut).toHaveBeenCalled();
  });

  it("redirects to a safe next path", async () => {
    await expect(signIn({}, form({ email: "a@b.test", password: "x", next: "/panel/agents" }))).rejects.toThrow("REDIRECT /panel/agents");
  });

  it("ignores an off-site next path", async () => {
    await expect(signIn({}, form({ email: "a@b.test", password: "x", next: "//evil.com" }))).rejects.toThrow("REDIRECT /panel");
  });

  it.each(["/\\evil.com", "https://evil.com", "/panel/../x", "/giris", ""])("falls back to /panel for next=%j", async (next) => {
    await expect(signIn({}, form({ email: "a@b.test", password: "x", next }))).rejects.toThrow(/^REDIRECT \/panel$/);
  });

  it("falls back to /panel when next is missing", async () => {
    await expect(signIn({}, form({ email: "a@b.test", password: "x" }))).rejects.toThrow(/^REDIRECT \/panel$/);
  });

  it("answers without touching Supabase when the panel is not configured", async () => {
    state.configured = false;
    expect(await signIn({}, form({ email: "a@b.test", password: "x" }))).toEqual({ error: "Panel henüz yapılandırılmadı." });
    expect(spies.createClient).not.toHaveBeenCalled();
  });

  it("trims the email but sends the password untouched", async () => {
    await expect(signIn({}, form({ email: "  a@b.test ", password: " p w " }))).rejects.toThrow("REDIRECT");
    expect(spies.signInWithPassword).toHaveBeenCalledWith({ email: "a@b.test", password: " p w " });
  });

  it("looks the role up in profiles by the signed-in user id", async () => {
    await expect(signIn({}, form({ email: "a@b.test", password: "x" }))).rejects.toThrow("REDIRECT");
    expect(spies.from).toHaveBeenCalledWith("profiles");
    expect(spies.eq).toHaveBeenCalledWith("id", "u1");
  });

  it("does not look up a profile or sign out after a failed password", async () => {
    state.signInError = { message: "Invalid login credentials" };
    await signIn({}, form({ email: "a@b.test", password: "x" }));
    expect(spies.from).not.toHaveBeenCalled();
    expect(state.signOut).not.toHaveBeenCalled();
  });
});

describe("signOut", () => {
  it("ends the session and sends the visitor to the login page", async () => {
    await expect(signOut()).rejects.toThrow("REDIRECT /giris");
    expect(state.signOut).toHaveBeenCalledTimes(1);
  });

  it("still redirects without a client when the panel is not configured", async () => {
    state.configured = false;
    await expect(signOut()).rejects.toThrow("REDIRECT /giris");
    expect(spies.createClient).not.toHaveBeenCalled();
  });
});

describe("requestPasswordReset", () => {
  it("answers the same way whether or not the account exists", async () => {
    state.reset.mockResolvedValueOnce({ error: { message: "User not found" } } as never);
    const a = await requestPasswordReset({}, form({ email: "nobody@b.test" }));
    const b = await requestPasswordReset({}, form({ email: "team@orkeflow.test" }));
    expect(a).toEqual(b);
    expect(a.notice).toBe("Bu adrese kayıtlı bir hesap varsa sıfırlama bağlantısı gönderildi.");
  });

  it("asks for an email and sends nothing without one", async () => {
    expect(await requestPasswordReset({}, form({ email: "  " }))).toEqual({ error: "E-posta gerekli." });
    expect(state.reset).not.toHaveBeenCalled();
  });

  it("sends the trimmed email to Supabase", async () => {
    await requestPasswordReset({}, form({ email: " team@orkeflow.test " }));
    expect(state.reset).toHaveBeenCalledWith("team@orkeflow.test");
  });

  it("answers without touching Supabase when the panel is not configured", async () => {
    state.configured = false;
    expect(await requestPasswordReset({}, form({ email: "a@b.test" }))).toEqual({ error: "Panel henüz yapılandırılmadı." });
    expect(spies.createClient).not.toHaveBeenCalled();
  });
});
