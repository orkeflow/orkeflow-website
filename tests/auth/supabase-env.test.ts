import { afterEach, describe, expect, it, vi } from "vitest";
import { isSupabaseConfigured, supabaseEnv } from "@/lib/supabase/env";

afterEach(() => { vi.unstubAllEnvs(); });

const stub = (url: string, key: string) => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", key);
};

describe("supabase env", () => {
  it("is not configured when the variables are empty", () => {
    stub("", "");
    expect(isSupabaseConfigured()).toBe(false);
    expect(() => supabaseEnv()).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
  });

  it("is not configured when only one of the two is set", () => {
    stub("https://project.supabase.co", "");
    expect(isSupabaseConfigured()).toBe(false);
    stub("", "publishable-key");
    expect(isSupabaseConfigured()).toBe(false);
  });

  it("is configured when both are set", () => {
    stub("https://project.supabase.co", "publishable-key");
    expect(isSupabaseConfigured()).toBe(true);
    expect(supabaseEnv()).toEqual({ url: "https://project.supabase.co", anonKey: "publishable-key" });
  });
});
