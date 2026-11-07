import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type CookieMethods = {
  getAll: () => { name: string; value: string }[] | null;
  setAll: (
    list: { name: string; value: string; options: Record<string, unknown> }[],
    headers: Record<string, string>,
  ) => void;
};

const ssr = vi.hoisted(() => ({
  cookies: undefined as unknown,
  getClaims: vi.fn(),
  createServerClient: vi.fn(),
}));

vi.mock("@supabase/ssr", () => ({ createServerClient: ssr.createServerClient }));

import { updateSession } from "@/lib/supabase/proxy";

const NO_STORE = {
  "Cache-Control": "private, no-cache, no-store, must-revalidate, max-age=0",
  Expires: "0",
  Pragma: "no-cache",
};

const request = () => new NextRequest(new URL("/panel/talepler", "http://localhost:3000"), {
  headers: { cookie: "sb-old=stale" },
});

beforeEach(() => {
  ssr.getClaims.mockReset();
  ssr.createServerClient.mockReset();
  ssr.createServerClient.mockImplementation((_url: string, _key: string, options: { cookies: CookieMethods }) => {
    ssr.cookies = options.cookies;
    return { auth: { getClaims: ssr.getClaims } };
  });
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "publishable-key");
});

afterEach(() => { vi.unstubAllEnvs(); });

describe("updateSession", () => {
  it("builds the client from the public env and reads cookies from the request", async () => {
    ssr.getClaims.mockResolvedValue({ data: null, error: null });
    await updateSession(request());

    expect(ssr.createServerClient).toHaveBeenCalledTimes(1);
    expect(ssr.createServerClient.mock.calls[0].slice(0, 2)).toEqual(["https://project.supabase.co", "publishable-key"]);
    expect((ssr.cookies as CookieMethods).getAll()).toEqual([{ name: "sb-old", value: "stale" }]);
  });

  it("writes refreshed cookies to the request and the response, with the no-store headers", async () => {
    const req = request();
    ssr.getClaims.mockImplementation(async () => {
      // A token refresh happens inside getClaims(); the library then calls setAll.
      (ssr.cookies as CookieMethods).setAll(
        [{ name: "sb-new", value: "fresh", options: { path: "/", httpOnly: true } }],
        NO_STORE,
      );
      return { data: { claims: { sub: "u1" } }, error: null };
    });

    const { response, userId } = await updateSession(req);

    expect(userId).toBe("u1");
    expect(req.cookies.get("sb-new")?.value).toBe("fresh");
    expect(response.cookies.get("sb-new")?.value).toBe("fresh");
    expect(response.cookies.get("sb-new")?.httpOnly).toBe(true);
    expect(response.headers.get("cache-control")).toBe(NO_STORE["Cache-Control"]);
    expect(response.headers.get("expires")).toBe("0");
    expect(response.headers.get("pragma")).toBe("no-cache");
  });

  it("adds no cache or cookie headers when nothing was refreshed", async () => {
    ssr.getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } }, error: null });
    const { response } = await updateSession(request());
    expect(response.headers.get("cache-control")).toBeNull();
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("reports the user id from the verified claims", async () => {
    ssr.getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } }, error: null });
    expect((await updateSession(request())).userId).toBe("u1");
  });

  it("reports no user when the claims cannot be verified", async () => {
    ssr.getClaims.mockResolvedValue({ data: null, error: new Error("invalid JWT") });
    expect((await updateSession(request())).userId).toBeNull();
  });

  it("reports no user when there is no session at all", async () => {
    ssr.getClaims.mockResolvedValue({ data: null, error: null });
    expect((await updateSession(request())).userId).toBeNull();
  });

  it("skips Supabase entirely when the env is not configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");

    const { response, userId } = await updateSession(request());

    expect(userId).toBeNull();
    expect(response.status).toBe(200);
    expect(ssr.createServerClient).not.toHaveBeenCalled();
    expect(ssr.getClaims).not.toHaveBeenCalled();
  });
});
