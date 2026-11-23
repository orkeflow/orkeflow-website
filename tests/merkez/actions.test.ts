import { beforeEach, describe, expect, it, vi } from "vitest";

type Answer = { data?: unknown; error?: { code?: string; message?: string } | null };
const s = vi.hoisted(() => ({
  user: null as null | { id: string; role: string },
  queue: {} as Record<string, Answer[]>,
  calls: [] as Array<{ target: string; op: string; args: unknown[] }>,
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/dal", () => ({ userWithRole: vi.fn(async () => s.user) }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => {
    const answer = (key: string) => ({ data: null, error: null, ...s.queue[key]?.shift() });
    return {
      from: (table: string) => {
        const b: Record<string, unknown> = {};
        for (const op of ["select", "insert", "update", "eq", "in", "limit", "maybeSingle"]) {
          b[op] = (...args: unknown[]) => { s.calls.push({ target: table, op, args }); return b; };
        }
        b.then = (resolve: (v: unknown) => void) => resolve(answer(table));
        return b;
      },
      rpc: async (name: string, args: unknown) => { s.calls.push({ target: name, op: "rpc", args: [args] }); return answer(`rpc:${name}`); },
    };
  },
}));

import { ajanCalistir, ajanDurumu, hafizaDuzelt, hafizaSil, onayKarar } from "@/lib/merkez/actions";

const ID = "3582f9b4-6b82-442f-82b9-cb11425e9458";
const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
const rpcArgs = (name: string) => s.calls.find((c) => c.op === "rpc" && c.target === name)?.args[0];

beforeEach(() => {
  s.user = { id: "o1", role: "owner" };
  s.queue = {};
  s.calls = [];
});

describe("onayKarar", () => {
  it("refuses anyone but the owner before touching the database", async () => {
    s.user = null;
    expect(await onayKarar({}, fd({ id: ID, karar: "onaylandi" }))).toEqual({ error: "Bu işlem için yetkiniz yok." });
    expect(s.calls).toEqual([]);
  });

  it("rejects an unknown decision or a malformed id", async () => {
    expect(await onayKarar({}, fd({ id: ID, karar: "sil" }))).toEqual({ error: "Geçersiz karar." });
    expect(await onayKarar({}, fd({ id: "x", karar: "onaylandi" }))).toEqual({ error: "Onay bulunamadı." });
  });

  it("approves as is", async () => {
    s.queue["rpc:onay_karar"] = [{ data: "tamam" }];
    expect(await onayKarar({}, fd({ id: ID, karar: "onaylandi", not: "" }))).toEqual({ notice: "Onaylandı." });
    expect(rpcArgs("onay_karar")).toEqual({ p_id: ID, p_karar: "onaylandi", p_not: undefined, p_duzeltilmis: undefined });
  });

  it("sends a corrected memory suggestion with the edited text in its own field", async () => {
    s.queue.onaylar = [{ data: { tur: "hafiza", icerik: { tur: "tercih", konu: "Üslup", icerik: "eski" } } }];
    s.queue["rpc:onay_karar"] = [{ data: "tamam" }];
    expect(await onayKarar({}, fd({ id: ID, karar: "duzeltildi", metin: " yeni ", not: "kısalt" }))).toEqual({ notice: "Düzeltilerek onaylandı." });
    expect(rpcArgs("onay_karar")).toEqual({
      p_id: ID, p_karar: "duzeltildi", p_not: "kısalt", p_duzeltilmis: { tur: "tercih", konu: "Üslup", icerik: "yeni" },
    });
  });

  it("puts a draft's correction into metin", async () => {
    s.queue.onaylar = [{ data: { tur: "eposta", icerik: { kime: "a@b.c", metin: "eski" } } }];
    s.queue["rpc:onay_karar"] = [{ data: "tamam" }];
    await onayKarar({}, fd({ id: ID, karar: "duzeltildi", metin: "yeni" }));
    expect((rpcArgs("onay_karar") as { p_duzeltilmis: unknown }).p_duzeltilmis).toEqual({ kime: "a@b.c", metin: "yeni" });
  });

  it("needs text for a correction", async () => {
    expect(await onayKarar({}, fd({ id: ID, karar: "duzeltildi", metin: "  " }))).toEqual({ error: "Düzeltilmiş metni yazın." });
  });

  it("a second decision on the same item says it was already decided", async () => {
    s.queue["rpc:onay_karar"] = [{ data: "yok" }];
    expect(await onayKarar({}, fd({ id: ID, karar: "reddedildi" }))).toEqual({ error: "Bu öğe zaten karara bağlanmış." });
  });

  it("reports a broken suggestion and leaves it pending", async () => {
    s.queue["rpc:onay_karar"] = [{ error: { code: "23514", message: "hafiza_tur_check" } }];
    expect(await onayKarar({}, fd({ id: ID, karar: "onaylandi" }))).toEqual({ error: "Karar kaydedilemedi. Tekrar deneyin." });
  });
});

describe("ajanDurumu and ajanCalistir", () => {
  it("turns an agent off", async () => {
    expect(await ajanDurumu({}, fd({ ajan: "ozet", aktif: "0" }))).toEqual({ notice: "Ajan kapatıldı." });
    const update = s.calls.find((c) => c.op === "update")!;
    expect(update.args[0]).toEqual({ aktif: false });
    expect(s.calls.some((c) => c.op === "eq" && JSON.stringify(c.args) === JSON.stringify(["anahtar", "ozet"]))).toBe(true);
  });

  it("rejects a malformed agent key", async () => {
    expect(await ajanDurumu({}, fd({ ajan: "Özet!", aktif: "1" }))).toEqual({ error: "Ajan bulunamadı." });
  });

  it("queues a run now", async () => {
    s.queue.ajan_isleri = [{ data: [] }, { data: null }];
    expect(await ajanCalistir({}, fd({ ajan: "ozet" }))).toEqual({ notice: "Sıraya alındı. Bir dakika içinde başlar." });
    expect(s.calls.find((c) => c.op === "insert")!.args[0]).toEqual({ ajan: "ozet", tur: "zamanli" });
  });

  it("does not queue a second run while one is waiting or running", async () => {
    s.queue.ajan_isleri = [{ data: [{ id: "i1" }] }];
    expect(await ajanCalistir({}, fd({ ajan: "ozet" }))).toEqual({ error: "Bu ajan zaten sırada ya da çalışıyor." });
    expect(s.calls.some((c) => c.op === "insert")).toBe(false);
  });
});

describe("hafizaDuzelt and hafizaSil", () => {
  it("edits a memory through hafiza_duzelt", async () => {
    s.queue["rpc:hafiza_duzelt"] = [{ data: true }];
    expect(await hafizaDuzelt({}, fd({ id: ID, konu: " Üslup ", icerik: " Siz diye hitap et. " }))).toEqual({ notice: "Kaydedildi." });
    expect(rpcArgs("hafiza_duzelt")).toEqual({ p_id: ID, p_konu: "Üslup", p_icerik: "Siz diye hitap et." });
  });

  it("refuses empty or too long text", async () => {
    expect(await hafizaDuzelt({}, fd({ id: ID, konu: "", icerik: "x" }))).toEqual({ error: "Konu ve içerik gerekli." });
    expect(await hafizaDuzelt({}, fd({ id: ID, konu: "k", icerik: "x".repeat(4001) }))).toEqual({ error: "İçerik en çok 4000 karakter olabilir." });
  });

  it("soft-deletes a memory", async () => {
    s.queue.hafiza = [{ data: [{ id: ID }] }];
    expect(await hafizaSil({}, fd({ id: ID }))).toEqual({ notice: "Silindi." });
    expect(s.calls.find((c) => c.op === "update")!.args[0]).toEqual({ durum: "silindi" });
  });
});
