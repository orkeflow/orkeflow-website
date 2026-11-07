import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const spies = vi.hoisted(() => ({ createClient: vi.fn(() => ({ auth: {} })), cookies: vi.fn() }));
vi.mock("@supabase/supabase-js", () => ({ createClient: spies.createClient }));
vi.mock("next/headers", () => ({ cookies: spies.cookies }));

import { createSupabaseStatelessClient } from "@/lib/supabase/stateless";

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "publishable-key");
  spies.createClient.mockClear();
  spies.cookies.mockClear();
});
afterEach(() => { vi.unstubAllEnvs(); });

describe("createSupabaseStatelessClient", () => {
  it("is an anon client that keeps no session and refreshes nothing", () => {
    createSupabaseStatelessClient();
    expect(spies.createClient).toHaveBeenCalledWith("https://project.supabase.co", "publishable-key", {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  });

  it("never touches the request's cookies", () => {
    createSupabaseStatelessClient();
    expect(spies.cookies).not.toHaveBeenCalled();
  });

  it("uses the anon key, not the service role key", () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-secret");
    createSupabaseStatelessClient();
    expect((spies.createClient.mock.calls[0] as unknown[])[1]).toBe("publishable-key");
  });
});
