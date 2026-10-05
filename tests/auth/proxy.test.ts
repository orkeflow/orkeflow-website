import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ userId: null as string | null }));
vi.mock("@/lib/supabase/proxy", () => ({
  updateSession: vi.fn(async () => {
    const response = NextResponse.next();
    response.cookies.set("sb-test", "refreshed");
    return { response, userId: session.userId };
  }),
}));

import { proxy } from "@/proxy";

const request = (path: string) => new NextRequest(new URL(path, "http://localhost:3000"));

describe("proxy", () => {
  beforeEach(() => { session.userId = null; });

  it("sends visitors without a session from /panel to the login page", async () => {
    const res = await proxy(request("/panel/agents"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/giris?next=%2Fpanel%2Fagents");
    expect(res.cookies.get("sb-test")?.value).toBe("refreshed");
  });

  it("lets signed-in users through (roles are checked by the page)", async () => {
    session.userId = "u1";
    const res = await proxy(request("/panel/agents"));
    expect(res.headers.get("location")).toBeNull();
  });

  it("never redirects API requests; handlers answer 404 themselves", async () => {
    const res = await proxy(request("/api/panel/agents"));
    expect(res.headers.get("location")).toBeNull();
  });
});
