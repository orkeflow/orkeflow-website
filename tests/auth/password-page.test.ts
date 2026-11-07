import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const s = vi.hoisted(() => ({
  claims: null as null | { amr?: unknown },
  requireUser: vi.fn(async () => ({ id: "u1" })),
  createClient: vi.fn(),
}));

vi.mock("@/lib/auth/dal", () => ({ requireUser: s.requireUser }));
vi.mock("@/lib/auth/actions", () => ({ setPassword: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => {
    s.createClient();
    return { auth: { getClaims: async () => ({ data: s.claims ? { claims: s.claims } : null, error: null }) } };
  },
}));

import PasswordPage from "@/app/(panel)/panel/sifre/page";

const now = () => Math.floor(Date.now() / 1000);

describe("/panel/sifre page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    s.claims = { amr: [{ method: "otp", timestamp: now() - 60 }] };
  });

  it("requires a signed-in user first, before the claims are read", async () => {
    await PasswordPage();
    expect(s.requireUser).toHaveBeenCalledWith("/panel/sifre");
    expect(s.requireUser.mock.invocationCallOrder[0]).toBeLessThan(s.createClient.mock.invocationCallOrder[0]);
  });

  it("stops at the login redirect for anonymous visitors", async () => {
    s.requireUser.mockRejectedValueOnce(new Error("REDIRECT /giris?next=%2Fpanel%2Fsifre"));
    await expect(PasswordPage()).rejects.toThrow("REDIRECT /giris");
    expect(s.createClient).not.toHaveBeenCalled();
  });

  it("does not ask for the current password after a fresh link", async () => {
    const html = renderToStaticMarkup(await PasswordPage());
    expect(html).toContain("Yeni şifre");
    expect(html).not.toContain("Mevcut şifre");
    expect(html).not.toContain('name="currentPassword"');
  });

  it("asks for the current password in a normal session", async () => {
    s.claims = { amr: [{ method: "password", timestamp: now() }] };
    const html = renderToStaticMarkup(await PasswordPage());
    expect(html).toContain("Mevcut şifre");
    expect(html).toContain('name="currentPassword"');
    expect(html).toContain('autoComplete="current-password"');
  });

  it("tells someone without a password how to get one, right where the current password is asked", async () => {
    s.claims = { amr: [{ method: "password", timestamp: now() }] };
    const html = renderToStaticMarkup(await PasswordPage());
    expect(html).toContain("Şifreniz yoksa (ör. davet bağlantınızın süresi dolduysa) çıkış yapıp giriş sayfasındaki &#x27;Şifremi unuttum&#x27; bağlantısını kullanın.");
    // The hint belongs to the current-password field: it sits before the new-password field.
    expect(html.indexOf("Şifreniz yoksa")).toBeGreaterThan(html.indexOf('name="currentPassword"'));
    expect(html.indexOf("Şifreniz yoksa")).toBeLessThan(html.indexOf('name="password"'));
  });

  it("does not show that hint after a fresh link, where no current password is asked", async () => {
    expect(renderToStaticMarkup(await PasswordPage())).not.toContain("Şifreniz yoksa");
  });

  it("asks for it when the link is older than 15 minutes", async () => {
    s.claims = { amr: [{ method: "otp", timestamp: now() - 16 * 60 }] };
    expect(renderToStaticMarkup(await PasswordPage())).toContain("Mevcut şifre");
  });

  it("asks for it when the claims cannot be read", async () => {
    s.claims = null;
    expect(renderToStaticMarkup(await PasswordPage())).toContain("Mevcut şifre");
  });

  it("limits the new password fields to 72 characters", async () => {
    const html = renderToStaticMarkup(await PasswordPage());
    expect(html.match(/maxLength="72"/g)).toHaveLength(2);
  });
});
