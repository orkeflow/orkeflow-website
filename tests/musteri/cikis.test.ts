import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const s = vi.hoisted(() => ({ calls: [] as Array<{ name: string; args: unknown }>, answer: { data: "tamam", error: null } as { data: unknown; error: unknown } }));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({ rpc: async (name: string, args: unknown) => { s.calls.push({ name, args }); return s.answer; } }),
}));

import { cikisYap, gecerliJeton } from "@/lib/musteri/cikis";
import { POST } from "@/app/api/abonelik/cik/route";

const JETON = "abcdefghijklmnopqrstuvwxyz0123456789_-ABCDE";

beforeEach(() => { s.calls = []; s.answer = { data: "tamam", error: null }; });

describe("opt-out", () => {
  it("sends only the token's SHA-256 to the database", async () => {
    expect(await cikisYap(JETON)).toBe("tamam");
    expect(s.calls).toEqual([{ name: "outbound_cikis", args: { p_ozet: createHash("sha256").update(JETON).digest("hex") } }]);
  });

  it("rejects a malformed token without a database call", async () => {
    expect(gecerliJeton("kısa")).toBe(false);
    expect(await cikisYap("../../etc")).toBe("yok");
    expect(s.calls).toEqual([]);
  });

  it("reports an unknown token and a database failure apart", async () => {
    s.answer = { data: "yok", error: null };
    expect(await cikisYap(JETON)).toBe("yok");
    s.answer = { data: null, error: { message: "x" } };
    expect(await cikisYap(JETON)).toBe("hata");
  });

  it("answers the one-click POST from mail apps", async () => {
    const ok = await POST(new Request(`https://orkeflow.com/api/abonelik/cik?j=${JETON}`, { method: "POST" }));
    expect(ok.status).toBe(200);
    const bad = await POST(new Request("https://orkeflow.com/api/abonelik/cik?j=x", { method: "POST" }));
    expect(bad.status).toBe(404);
  });
});
