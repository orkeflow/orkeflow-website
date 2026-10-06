import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const s = vi.hoisted(() => ({
  configured: true,
  verifyOtp: vi.fn(),
  createClient: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((to: string) => { throw new Error(`REDIRECT ${to}`); }),
  notFound: vi.fn(() => { throw new Error("NOT_FOUND"); }),
}));
vi.mock("@/lib/supabase/env", () => ({ isSupabaseConfigured: () => s.configured }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => {
    s.createClient();
    return { auth: { verifyOtp: s.verifyOtp } };
  },
}));
vi.mock("@/lib/supabase/stateless", () => ({ createSupabaseStatelessClient: vi.fn() }));

import ConfirmPage, { metadata } from "@/app/auth/confirm/page";
import { confirmLink } from "@/lib/auth/actions";
import { parseConfirmLink } from "@/lib/auth/confirm-link";

type Params = Record<string, string | string[] | undefined>;

// The page is what an email scanner or a curious browser GETs; it must only ever render, never verify.
const open = (params: Params) => ConfirmPage({ searchParams: Promise.resolve(params) } as never);
const render = async (params: Params) => renderToStaticMarkup(await open(params));
const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
};

beforeEach(() => {
  s.configured = true;
  s.verifyOtp.mockReset().mockResolvedValue({ error: null });
  s.createClient.mockClear();
});

describe("GET /auth/confirm (the page)", () => {
  it("shows a confirmation step and never verifies the token", async () => {
    const html = await render({ token_hash: "abc", type: "invite", next: "/panel/sifre" });
    expect(html).toContain("Bağlantıyı onaylayın");
    expect(html).toContain("Devam et");
    expect(s.verifyOtp).not.toHaveBeenCalled();
    // Not even a Supabase client is built: a GET has nothing to ask Supabase.
    expect(s.createClient).not.toHaveBeenCalled();
  });

  it("carries token_hash, type and next to the POST as hidden fields", async () => {
    const html = await render({ token_hash: "abc", type: "recovery", next: "/panel/sifre" });
    expect(html).toContain('<input type="hidden" name="token_hash" value="abc"/>');
    expect(html).toContain('<input type="hidden" name="type" value="recovery"/>');
    expect(html).toContain('<input type="hidden" name="next" value="/panel/sifre"/>');
  });

  it("escapes what it echoes into the form", async () => {
    const html = await render({ token_hash: '"><script>alert(1)</script>', type: "invite" });
    // (React adds its own form-replay <script> to static markup, so look for the payload, not for any script.)
    expect(html).not.toContain("<script>alert");
    expect(html).toContain("&quot;&gt;&lt;script&gt;");
  });

  it("only echoes a safe next: an off-site next is replaced before it reaches the form", async () => {
    const html = await render({ token_hash: "abc", type: "invite", next: "//evil.com" });
    expect(html).not.toContain("evil.com");
    expect(html).toContain('name="next" value="/panel"');
  });

  it("is kept out of search indexes and sends no referrer", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(metadata.referrer).toBe("no-referrer");
  });

  it.each([
    [{ token_hash: "abc", type: "signup" }],
    [{ type: "invite" }],
    [{ token_hash: "abc", type: "magiclink" }],
    [{ token_hash: "abc", type: "email_change" }],
    [{ token_hash: "abc" }],
    [{ token_hash: "", type: "invite" }],
    [{ token_hash: ["a", "b"], type: "invite" }],
    [{ token_hash: "abc", type: ["invite", "recovery"] }],
    [{}],
  ])("sends %j to the login page without showing a form", async (params) => {
    await expect(open(params)).rejects.toThrow("REDIRECT /giris?error=link");
    expect(s.verifyOtp).not.toHaveBeenCalled();
  });

  it("goes to the login page, without throwing anything else, when Supabase is not configured", async () => {
    s.configured = false;
    await expect(open({ token_hash: "abc", type: "invite" })).rejects.toThrow(/^REDIRECT \/giris$/);
    expect(s.createClient).not.toHaveBeenCalled();
  });
});

describe("POST /auth/confirm (confirmLink)", () => {
  it("verifies an invite and continues to the password page", async () => {
    await expect(confirmLink(form({ token_hash: "abc", type: "invite", next: "/panel/sifre" }))).rejects.toThrow("REDIRECT /panel/sifre");
    expect(s.verifyOtp).toHaveBeenCalledWith({ type: "invite", token_hash: "abc" });
  });

  it("verifies a recovery link the same way", async () => {
    await expect(confirmLink(form({ token_hash: "abc", type: "recovery", next: "/panel/sifre" }))).rejects.toThrow("REDIRECT /panel/sifre");
    expect(s.verifyOtp).toHaveBeenCalledWith({ type: "recovery", token_hash: "abc" });
  });

  it("verifies exactly once", async () => {
    await expect(confirmLink(form({ token_hash: "abc", type: "invite" }))).rejects.toThrow("REDIRECT");
    expect(s.verifyOtp).toHaveBeenCalledTimes(1);
  });

  it.each([
    "//evil.com",
    "https://evil.com",
    "/\\evil.com",
    "/giris",
    "/panel/../x",
    "javascript:alert(1)",
    "",
  ])("falls back to /panel for next=%j", async (next) => {
    await expect(confirmLink(form({ token_hash: "abc", type: "invite", next }))).rejects.toThrow(/^REDIRECT \/panel$/);
  });

  it("falls back to /panel when next is missing", async () => {
    await expect(confirmLink(form({ token_hash: "abc", type: "invite" }))).rejects.toThrow(/^REDIRECT \/panel$/);
  });

  it("sends an invalid or expired token to the login page", async () => {
    s.verifyOtp.mockResolvedValue({ error: { message: "expired" } });
    await expect(confirmLink(form({ token_hash: "abc", type: "invite" }))).rejects.toThrow("REDIRECT /giris?error=link");
  });

  it("does not follow next when verification fails", async () => {
    s.verifyOtp.mockResolvedValue({ error: { message: "expired" } });
    await expect(confirmLink(form({ token_hash: "abc", type: "recovery", next: "/panel/sifre" }))).rejects.toThrow(/^REDIRECT \/giris\?error=link$/);
  });

  it.each([
    { token_hash: "abc", type: "signup" },
    { type: "invite" },
    { token_hash: "abc", type: "magiclink" },
    { token_hash: "abc", type: "email_change" },
    { token_hash: "abc" },
    { token_hash: "", type: "invite" },
    {},
  ] as Record<string, string>[])("rejects %j before asking Supabase", async (fields) => {
    await expect(confirmLink(form(fields))).rejects.toThrow("REDIRECT /giris?error=link");
    expect(s.verifyOtp).not.toHaveBeenCalled();
    expect(s.createClient).not.toHaveBeenCalled();
  });

  it("ignores an uploaded file posing as a field", async () => {
    const fd = new FormData();
    fd.set("token_hash", new File(["abc"], "abc.txt"));
    fd.set("type", "invite");
    await expect(confirmLink(fd)).rejects.toThrow("REDIRECT /giris?error=link");
    expect(s.verifyOtp).not.toHaveBeenCalled();
  });

  it("goes to the login page, without throwing anything else, when Supabase is not configured", async () => {
    s.configured = false;
    await expect(confirmLink(form({ token_hash: "abc", type: "invite" }))).rejects.toThrow(/^REDIRECT \/giris$/);
    expect(s.createClient).not.toHaveBeenCalled();
  });
});

describe("parseConfirmLink", () => {
  it("accepts the two link types this panel sends mail for", () => {
    expect(parseConfirmLink({ token_hash: "t", type: "invite", next: "/panel/sifre" })).toEqual({ tokenHash: "t", type: "invite", next: "/panel/sifre" });
    expect(parseConfirmLink({ token_hash: "t", type: "recovery" })).toEqual({ tokenHash: "t", type: "recovery", next: "/panel" });
  });

  it("refuses everything else", () => {
    expect(parseConfirmLink({ token_hash: "t", type: "signup" })).toBeNull();
    expect(parseConfirmLink({ token_hash: "t" })).toBeNull();
    expect(parseConfirmLink({ type: "invite" })).toBeNull();
    expect(parseConfirmLink({ token_hash: 5, type: "invite" })).toBeNull();
  });
});
