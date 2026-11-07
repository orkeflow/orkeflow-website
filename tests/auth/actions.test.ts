import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  configured: true,
  signInError: null as null | { message: string },
  profile: null as null | { role: string; email?: string; full_name?: string; org_id?: string | null },
  user: { id: "u1" } as null | { id: string },
  claims: null as null | { email?: string; amr?: unknown },
  signOut: vi.fn(async () => ({ error: null })),
  reset: vi.fn(async () => ({ error: null })),
  updateUser: vi.fn(async () => ({ error: null as null | { message: string } })),
  verifyPassword: vi.fn(async () => ({
    data: {
      user: { id: "u1" } as null | { id: string },
      session: { access_token: "fresh-access", refresh_token: "fresh-refresh" } as null | { access_token: string; refresh_token: string },
    },
    error: null as null | { message: string },
  })),
  setSession: vi.fn(async () => ({ error: null as null | { message: string } })),
}));

// Records what the actions ask Supabase for, so a wrong table, row filter or payload fails a test.
const spies = vi.hoisted(() => ({
  createClient: vi.fn(),
  signInWithPassword: vi.fn(),
  stateless: vi.fn(),
  from: vi.fn(),
  eq: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((to: string) => { throw new Error(`REDIRECT ${to}`); }),
  notFound: vi.fn(() => { throw new Error("NOT_FOUND"); }),
}));
vi.mock("@/lib/supabase/env", () => ({ isSupabaseConfigured: () => state.configured }));
// The password check must run on a client that never reads or writes the visitor's cookies.
vi.mock("@/lib/supabase/stateless", () => ({
  createSupabaseStatelessClient: () => {
    spies.stateless();
    return { auth: { signInWithPassword: state.verifyPassword } };
  },
}));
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
        updateUser: state.updateUser,
        setSession: state.setSession,
        getUser: async () => ({ data: { user: state.user } }),
        getClaims: async () => ({ data: state.claims ? { claims: state.claims } : null, error: null }),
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

import { requestPasswordReset, setPassword, signIn, signOut } from "@/lib/auth/actions";
import { absoluteUrl } from "@/lib/site-config";

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
};

beforeEach(() => {
  state.configured = true;
  state.signInError = null;
  state.profile = { role: "team" };
  state.user = { id: "u1" };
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
    await expect(signIn({}, form({ email: "a@b.test", password: "x", next: "/panel/talepler" }))).rejects.toThrow("REDIRECT /panel/talepler");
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

  it("sends the trimmed email to Supabase and points the link at the confirm route", async () => {
    await requestPasswordReset({}, form({ email: " team@orkeflow.test " }));
    expect(state.reset).toHaveBeenCalledWith("team@orkeflow.test", {
      redirectTo: absoluteUrl("/auth/confirm?next=/panel/sifre"),
    });
  });

  it("answers without touching Supabase when the panel is not configured", async () => {
    state.configured = false;
    expect(await requestPasswordReset({}, form({ email: "a@b.test" }))).toEqual({ error: "Panel henüz yapılandırılmadı." });
    expect(spies.createClient).not.toHaveBeenCalled();
  });
});

describe("setPassword", () => {
  const NEW = "uzun-bir-sifre-1";
  const submit = (extra: Record<string, string> = {}) => setPassword({}, form({ password: NEW, confirm: NEW, ...extra }));
  const nowSec = () => Math.floor(Date.now() / 1000);

  beforeEach(() => {
    state.profile = { email: "u@x.test", full_name: "U", role: "client", org_id: "o1" };
    // By default the session came from a link opened a minute ago.
    state.claims = { email: "u@x.test", amr: [{ method: "otp", timestamp: nowSec() - 60 }] };
    state.updateUser.mockReset().mockResolvedValue({ error: null });
    state.verifyPassword.mockReset().mockResolvedValue({
      data: { user: { id: "u1" }, session: { access_token: "fresh-access", refresh_token: "fresh-refresh" } },
      error: null,
    });
    state.setSession.mockReset().mockResolvedValue({ error: null });
  });

  it("requires at least 12 characters", async () => {
    expect(await setPassword({}, form({ password: "kisa", confirm: "kisa" }))).toEqual({ error: "Şifre en az 12 karakter olmalı." });
    expect(state.updateUser).not.toHaveBeenCalled();
  });

  it("requires both entries to match", async () => {
    expect(await setPassword({}, form({ password: "uzun-bir-sifre-1", confirm: "uzun-bir-sifre-2" }))).toEqual({ error: "Şifreler eşleşmiyor." });
    expect(state.updateUser).not.toHaveBeenCalled();
  });

  it("refuses passwords over 72 bytes, counting bytes and not characters", async () => {
    const tooLong = "ş".repeat(37); // 37 characters, 74 bytes
    expect(await setPassword({}, form({ password: tooLong, confirm: tooLong }))).toEqual({ error: "Şifre en fazla 72 bayt olabilir." });
    expect(state.updateUser).not.toHaveBeenCalled();
  });

  it("accepts exactly 72 bytes", async () => {
    const edge = "a".repeat(72);
    await expect(setPassword({}, form({ password: edge, confirm: edge }))).rejects.toThrow("REDIRECT");
    expect(state.updateUser).toHaveBeenCalledWith({ password: edge });
  });

  it("updates the password and opens the user's panel home", async () => {
    await expect(submit()).rejects.toThrow("REDIRECT /panel/musteri");
    expect(state.updateUser).toHaveBeenCalledWith({ password: NEW });
  });

  it("sends staff to the leads page after saving", async () => {
    state.profile = { email: "t@x.test", full_name: "T", role: "team", org_id: null };
    await expect(submit()).rejects.toThrow("REDIRECT /panel/talepler");
  });

  it("keeps the password exactly as typed", async () => {
    await expect(setPassword({}, form({ password: "  boşluklu şifre  ", confirm: "  boşluklu şifre  " }))).rejects.toThrow("REDIRECT");
    expect(state.updateUser).toHaveBeenCalledWith({ password: "  boşluklu şifre  " });
  });

  it("refuses without a session and never calls updateUser", async () => {
    state.user = null;
    expect(await submit()).toEqual({ error: "Oturum bulunamadı. Bağlantıyı yeniden açın." });
    expect(state.updateUser).not.toHaveBeenCalled();
  });

  it("refuses an account that has no panel profile", async () => {
    state.profile = null;
    expect(await submit()).toEqual({ error: "Oturum bulunamadı. Bağlantıyı yeniden açın." });
    expect(state.updateUser).not.toHaveBeenCalled();
  });

  it("answers in Turkish and stays on the page when Supabase refuses the password", async () => {
    state.updateUser.mockResolvedValue({ error: { message: "New password should be different from the old password." } });
    expect(await submit()).toEqual({ error: "Şifre kaydedilemedi, tekrar deneyin." });
  });

  describe("current password", () => {
    it("changes a password on a fresh same-account session when secure password change rejects the old session", async () => {
      state.claims = { email: "u@x.test", amr: [{ method: "password", timestamp: nowSec() - 86401 }] };
      state.updateUser.mockImplementation(async () => ({
        error: state.setSession.mock.calls.length ? null : { message: "reauthentication_needed" },
      }));
      await expect(submit({ currentPassword: "eski-sifre-123" })).rejects.toThrow("REDIRECT /panel/musteri");
      expect(state.setSession).toHaveBeenCalledWith({ access_token: "fresh-access", refresh_token: "fresh-refresh" });
      expect(state.verifyPassword.mock.invocationCallOrder[0]).toBeLessThan(state.setSession.mock.invocationCallOrder[0]);
      expect(state.setSession.mock.invocationCallOrder[0]).toBeLessThan(state.updateUser.mock.invocationCallOrder[0]);
    });

    it("does not adopt a verified session belonging to another account", async () => {
      state.claims = { email: "u@x.test", amr: [{ method: "password", timestamp: nowSec() }] };
      state.verifyPassword.mockResolvedValueOnce({
        data: { user: { id: "other-user" }, session: { access_token: "other-access", refresh_token: "other-refresh" } },
        error: null,
      });
      expect(await submit({ currentPassword: "eski-sifre-123" })).toEqual({ error: "Mevcut şifre hatalı." });
      expect(state.setSession).not.toHaveBeenCalled();
      expect(state.updateUser).not.toHaveBeenCalled();
    });

    it("does not update the password if adopting the fresh session fails", async () => {
      state.claims = { email: "u@x.test", amr: [{ method: "password", timestamp: nowSec() }] };
      state.setSession.mockResolvedValueOnce({ error: { message: "invalid session" } });
      expect(await submit({ currentPassword: "eski-sifre-123" })).toEqual({ error: "Oturum yenilenemedi. Yeniden giriş yapıp tekrar deneyin." });
      expect(state.updateUser).not.toHaveBeenCalled();
    });

    it("is not asked for after a fresh invite or recovery link", async () => {
      await expect(submit()).rejects.toThrow("REDIRECT");
      expect(spies.stateless).not.toHaveBeenCalled();
      expect(state.verifyPassword).not.toHaveBeenCalled();
    });

    it("is asked for when the link session is older than 15 minutes", async () => {
      state.claims = { email: "u@x.test", amr: [{ method: "otp", timestamp: nowSec() - 16 * 60 }] };
      expect(await submit()).toEqual({ error: "Mevcut şifre gerekli. Sayfayı yenileyip tekrar deneyin." });
      expect(state.updateUser).not.toHaveBeenCalled();
    });

    it("is asked for in a normal password session, however fresh", async () => {
      state.claims = { email: "u@x.test", amr: [{ method: "password", timestamp: nowSec() }] };
      expect(await submit()).toEqual({ error: "Mevcut şifre gerekli. Sayfayı yenileyip tekrar deneyin." });
      expect(state.updateUser).not.toHaveBeenCalled();
      expect(state.verifyPassword).not.toHaveBeenCalled();
    });

    it("is asked for when the claims cannot be read", async () => {
      state.claims = null;
      expect(await submit({ currentPassword: "eski-sifre-123" })).toEqual({ error: "Mevcut şifre hatalı." });
      expect(state.updateUser).not.toHaveBeenCalled();
    });

    it("refuses a wrong current password and never calls updateUser", async () => {
      state.claims = { email: "u@x.test", amr: [{ method: "password", timestamp: nowSec() }] };
      state.verifyPassword.mockResolvedValue({ data: { user: null, session: null }, error: { message: "Invalid login credentials" } });
      expect(await submit({ currentPassword: "yanlis-sifre-12" })).toEqual({ error: "Mevcut şifre hatalı." });
      expect(state.updateUser).not.toHaveBeenCalled();
    });

    it("accepts the right current password", async () => {
      state.claims = { email: "u@x.test", amr: [{ method: "password", timestamp: nowSec() }] };
      await expect(submit({ currentPassword: "eski-sifre-123" })).rejects.toThrow("REDIRECT /panel/musteri");
      expect(state.updateUser).toHaveBeenCalledWith({ password: NEW });
    });

    it("checks it for the signed-in account's own email, taken from the verified claims", async () => {
      state.claims = { email: "auth@x.test", amr: [{ method: "password", timestamp: nowSec() }] };
      await expect(submit({ currentPassword: " eski sifre " })).rejects.toThrow("REDIRECT");
      expect(state.verifyPassword).toHaveBeenCalledWith({ email: "auth@x.test", password: " eski sifre " });
    });

    it("verifies it on a stateless client, before updateUser", async () => {
      state.claims = { email: "u@x.test", amr: [{ method: "password", timestamp: nowSec() }] };
      await expect(submit({ currentPassword: "eski-sifre-123" })).rejects.toThrow("REDIRECT");
      expect(spies.stateless).toHaveBeenCalledTimes(1);
      expect(spies.signInWithPassword).not.toHaveBeenCalled(); // not the cookie-bound client
      expect(state.verifyPassword.mock.invocationCallOrder[0]).toBeLessThan(state.updateUser.mock.invocationCallOrder[0]);
    });

    it("does not check it when the new password is already invalid", async () => {
      state.claims = { email: "u@x.test", amr: [{ method: "password", timestamp: nowSec() }] };
      expect(await setPassword({}, form({ password: "kisa", confirm: "kisa", currentPassword: "eski-sifre-123" }))).toEqual({ error: "Şifre en az 12 karakter olmalı." });
      expect(state.verifyPassword).not.toHaveBeenCalled();
    });
  });
});
