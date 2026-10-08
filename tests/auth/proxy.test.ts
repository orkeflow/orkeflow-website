import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ userId: null as string | null }));
vi.mock("@/lib/supabase/proxy", () => ({
  updateSession: vi.fn(async () => {
    const response = NextResponse.next();
    response.cookies.set("sb-test", "refreshed");
    response.headers.set("Cache-Control", "private, no-store");
    return { response, userId: session.userId };
  }),
}));

import { proxy } from "@/proxy";

const request = (path: string) => new NextRequest(new URL(path, "http://localhost:3000"));

describe("proxy", () => {
  beforeEach(() => { session.userId = null; });

  it("sends visitors without a session from /panel to the login page", async () => {
    const res = await proxy(request("/panel/talepler"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/giris?next=%2Fpanel%2Ftalepler");
    expect(res.cookies.get("sb-test")?.value).toBe("refreshed");
  });

  it("also gates the bare /panel path", async () => {
    const res = await proxy(request("/panel"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/giris?next=%2Fpanel");
  });

  it("keeps the no-store header on the login redirect so refreshed cookies are never cached", async () => {
    const res = await proxy(request("/panel/talepler"));
    expect(res.status).toBe(307);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
  });

  it("does not forward the internal x-middleware headers onto the redirect", async () => {
    const res = await proxy(request("/panel/talepler"));
    expect(res.headers.get("x-middleware-next")).toBeNull();
  });

  it("lets signed-in users through with the session response (roles are checked by the page)", async () => {
    session.userId = "u1";
    const res = await proxy(request("/panel/talepler"));
    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
    expect(res.cookies.get("sb-test")?.value).toBe("refreshed");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
  });

  it.each(["/giris", "/auth/callback", "/auth/x", "/api/lead", "/panelist"])(
    "never redirects %s without a session; pages and handlers answer for themselves",
    async (path) => {
      const res = await proxy(request(path));
      expect(res.status).toBe(200);
      expect(res.headers.get("location")).toBeNull();
      expect(res.cookies.get("sb-test")?.value).toBe("refreshed");
    },
  );
});
