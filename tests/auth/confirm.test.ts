import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const s = vi.hoisted(() => ({ verifyOtp: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { verifyOtp: s.verifyOtp } }),
}));

import { GET } from "@/app/auth/confirm/route";

const req = (qs: string) => new NextRequest(new URL(`/auth/confirm?${qs}`, "http://localhost:3000"));

describe("GET /auth/confirm", () => {
  beforeEach(() => s.verifyOtp.mockReset().mockResolvedValue({ error: null }));

  it("verifies an invite and continues to the password page", async () => {
    const res = await GET(req("token_hash=abc&type=invite&next=/panel/sifre"));
    expect(s.verifyOtp).toHaveBeenCalledWith({ type: "invite", token_hash: "abc" });
    expect(res.headers.get("location")).toBe("http://localhost:3000/panel/sifre");
  });

  it("verifies a recovery link the same way", async () => {
    const res = await GET(req("token_hash=abc&type=recovery&next=/panel/sifre"));
    expect(s.verifyOtp).toHaveBeenCalledWith({ type: "recovery", token_hash: "abc" });
    expect(res.headers.get("location")).toBe("http://localhost:3000/panel/sifre");
  });

  it("never follows an off-site next", async () => {
    const res = await GET(req("token_hash=abc&type=recovery&next=//evil.com"));
    expect(res.headers.get("location")).toBe("http://localhost:3000/panel");
  });

  it.each(["https://evil.com", "/\\evil.com", "/giris", "/panel/../x"])("falls back to /panel for next=%j", async (next) => {
    const res = await GET(req(`token_hash=abc&type=invite&next=${encodeURIComponent(next)}`));
    expect(res.headers.get("location")).toBe("http://localhost:3000/panel");
  });

  it("falls back to /panel when next is missing", async () => {
    const res = await GET(req("token_hash=abc&type=invite"));
    expect(res.headers.get("location")).toBe("http://localhost:3000/panel");
  });

  it.each([
    "token_hash=abc&type=signup",
    "type=invite",
    "token_hash=abc&type=magiclink",
    "token_hash=abc&type=email_change",
    "token_hash=abc",
    "token_hash=&type=invite",
  ])("rejects %s", async (qs) => {
    const res = await GET(req(qs));
    expect(res.headers.get("location")).toBe("http://localhost:3000/giris?error=link");
    expect(s.verifyOtp).not.toHaveBeenCalled();
  });

  it("sends expired links back to the login page", async () => {
    s.verifyOtp.mockResolvedValue({ error: { message: "expired" } });
    const res = await GET(req("token_hash=abc&type=invite"));
    expect(res.headers.get("location")).toBe("http://localhost:3000/giris?error=link");
  });

  it("does not follow next when verification fails", async () => {
    s.verifyOtp.mockResolvedValue({ error: { message: "expired" } });
    const res = await GET(req("token_hash=abc&type=recovery&next=/panel/sifre"));
    expect(res.headers.get("location")).toBe("http://localhost:3000/giris?error=link");
  });

  it("marks a successful redirect as uncacheable", async () => {
    const res = await GET(req("token_hash=abc&type=invite&next=/panel/sifre"));
    expect(res.headers.get("cache-control")).toContain("no-store");
  });

  it("marks a rejected link as uncacheable", async () => {
    const res = await GET(req("type=invite"));
    expect(res.headers.get("cache-control")).toContain("no-store");
  });

  it("marks a failed verification as uncacheable", async () => {
    s.verifyOtp.mockResolvedValue({ error: { message: "expired" } });
    const res = await GET(req("token_hash=abc&type=invite"));
    expect(res.headers.get("cache-control")).toContain("no-store");
  });
});
