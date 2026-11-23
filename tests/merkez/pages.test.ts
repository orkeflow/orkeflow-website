import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

type Result = { data?: unknown; error?: unknown };
type Query = { table: string; calls: [string, ...unknown[]][] };

const state = vi.hoisted(() => {
  const s = {
    deny: null as null | string,
    queries: [] as Query[],
    answer: (() => ({ data: [], error: null })) as (q: Query) => Result,
    rpc: (() => ({ data: [], error: null })) as (name: string) => Result,
    requireRole: null as unknown as ReturnType<typeof vi.fn>,
  };
  s.requireRole = vi.fn(async () => { if (s.deny) throw new Error(s.deny); return { id: "o1", role: "owner" }; });
  return s;
});

vi.mock("@/lib/auth/dal", () => ({ requireRole: state.requireRole, userWithRole: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    from: (table: string) => {
      const q: Query = { table, calls: [] };
      state.queries.push(q);
      const b: Record<string, unknown> = {};
      for (const n of ["select", "eq", "neq", "in", "or", "order", "limit", "gte"]) b[n] = (...a: unknown[]) => { q.calls.push([n, ...a]); return b; };
      b.then = (res: (r: Result) => unknown) => Promise.resolve(state.answer(q)).then(res);
      return b;
    },
    rpc: async (name: string) => state.rpc(name),
  }),
}));
vi.mock("@/lib/merkez/actions", () => ({
  onayKarar: vi.fn(), ajanDurumu: vi.fn(), ajanCalistir: vi.fn(), hafizaDuzelt: vi.fn(), hafizaSil: vi.fn(),
}));

import AjanlarPage from "@/app/(panel)/panel/ajanlar/page";
import OnaylarPage from "@/app/(panel)/panel/onaylar/page";
import HafizaPage from "@/app/(panel)/panel/hafiza/page";

const has = (q: Query, name: string, ...args: unknown[]) =>
  q.calls.some(([n, ...a]) => n === name && JSON.stringify(a) === JSON.stringify(args));
const props = (sp: Record<string, string> = {}) => ({ searchParams: Promise.resolve(sp) }) as never;

beforeEach(() => {
  vi.clearAllMocks();
  state.deny = null;
  state.queries = [];
  state.answer = () => ({ data: [], error: null });
  state.rpc = () => ({ data: [], error: null });
});

describe("owner-only agent center pages", () => {
  it.each([
    ["Ajanlar", () => AjanlarPage(), "/panel/ajanlar"],
    ["Onaylar", () => OnaylarPage(), "/panel/onaylar"],
    ["Hafıza", () => HafizaPage(props()), "/panel/hafiza"],
  ])("%s checks the owner first and stops for others", async (_n, render, path) => {
    state.deny = "NOT_FOUND";
    await expect(render()).rejects.toThrow("NOT_FOUND");
    expect(state.requireRole).toHaveBeenCalledWith(["owner"], path);
    expect(state.queries).toEqual([]);
  });
});

describe("/panel/ajanlar", () => {
  it("lists agents with status, schedule, last job and this month's spend", async () => {
    state.answer = (q) => {
      if (q.table === "ajanlar") return { data: [
        { anahtar: "ozet", ad: "Sabah özeti", aciklama: "Her sabah", aktif: true, zamanlama: "07:30" },
        { anahtar: "hafiza", ad: "Hafıza", aciklama: "Gömer", aktif: false, zamanlama: null },
      ] };
      return { data: [{ id: "i1", ajan: "ozet", tur: "zamanli", durum: "hata", deneme: 3, hata: "EpostaHatasi", maliyet_usd: 0, created_at: "2026-11-24T04:30:00Z" }] };
    };
    state.rpc = () => ({ data: [{ ajan: "hafiza", kalem: "yapay_zeka", toplam: 1.5 }] });
    const html = renderToStaticMarkup(await AjanlarPage());
    expect(html).toContain("Sabah özeti");
    expect(html).toContain("Her gün 07:30");
    expect(html).toContain("Kapalı");
    expect(html).toContain("1,50 $");
    expect(html).toContain("EpostaHatasi");
    const jobs = state.queries.find((q) => q.table === "ajan_isleri")!;
    expect(has(jobs, "order", "created_at", { ascending: false })).toBe(true);
    expect(has(jobs, "limit", 30)).toBe(true);
  });

  it("shows Okunamadı as the last job when the jobs query failed", async () => {
    state.answer = (q) => (q.table === "ajanlar"
      ? { data: [{ anahtar: "ozet", ad: "Sabah özeti", aciklama: "Her sabah", aktif: true, zamanlama: "07:30" }] }
      : { data: null, error: { message: "x" } });
    const html = renderToStaticMarkup(await AjanlarPage());
    expect(html).toContain("Son iş: Okunamadı");
    expect(html).not.toContain("Son iş: Yok");
  });

  it("says the agent has no job among the newest 30 when jobs were read", async () => {
    state.answer = (q) => (q.table === "ajanlar"
      ? { data: [{ anahtar: "ozet", ad: "Sabah özeti", aciklama: "Her sabah", aktif: true, zamanlama: "07:30" }] }
      : { data: [{ id: "i1", ajan: "baska", tur: "zamanli", durum: "bitti", deneme: 1, hata: null, maliyet_usd: 0, created_at: "2026-11-24T04:30:00Z" }] });
    const html = renderToStaticMarkup(await AjanlarPage());
    expect(html).toContain("Son iş: Son 30 işte yok");
  });

  it("says it could not read instead of showing an empty list", async () => {
    state.answer = (q) => (q.table === "ajanlar" ? { data: null, error: { message: "x" } } : { data: [] });
    expect(renderToStaticMarkup(await AjanlarPage())).toContain("Ajanlar okunamadı.");
  });
});

describe("/panel/onaylar", () => {
  it("shows pending items with their content and the recent decisions", async () => {
    state.answer = (q) => has(q, "eq", "durum", "bekliyor")
      ? { data: [{ id: "o1", tur: "hafiza", ajan: "hafiza", baslik: "Ders önerisi: Üslup", icerik: { tur: "tercih", konu: "Üslup", icerik: "Siz diye hitap et." }, created_at: "2026-11-24T05:00:00Z" }] }
      : { data: [{ id: "o2", tur: "eposta", ajan: "talep", baslik: "Cevap", durum: "reddedildi", sahip_notu: "çok uzun", karar_zamani: "2026-11-23T10:00:00Z" }] };
    const html = renderToStaticMarkup(await OnaylarPage());
    expect(html).toContain("Ders önerisi: Üslup");
    expect(html).toContain("Hafıza önerisi");
    expect(html).toContain("Tercihlerin");
    expect(html).toContain("Siz diye hitap et.");
    expect(html).toContain("Reddedildi");
    expect(html).toContain("çok uzun");
  });

  it("offers the learning prompt only for non-memory items", async () => {
    const hafiza = { id: "o1", tur: "hafiza", ajan: "hafiza", baslik: "Ders", icerik: { tur: "tercih", konu: "K", icerik: "I" }, created_at: "2026-11-24T05:00:00Z" };
    state.answer = (q) => has(q, "eq", "durum", "bekliyor") ? { data: [hafiza] } : { data: [] };
    expect(renderToStaticMarkup(await OnaylarPage())).not.toContain("ajan bundan ders çıkarır");
    state.answer = (q) => has(q, "eq", "durum", "bekliyor") ? { data: [{ ...hafiza, id: "o2", tur: "eposta", icerik: { metin: "Merhaba" } }] } : { data: [] };
    expect(renderToStaticMarkup(await OnaylarPage())).toContain("ajan bundan ders çıkarır");
  });

  it("says nothing is waiting", async () => {
    expect(renderToStaticMarkup(await OnaylarPage())).toContain("Onay bekleyen bir şey yok.");
  });
});

describe("/panel/hafiza", () => {
  it("filters by type and search text and never selects the embedding", async () => {
    state.answer = () => ({ data: [{ id: "h1", tur: "sirket", konu: "Hizmetler", icerik: "Beş hizmet", created_at: "2026-11-24T05:00:00Z", updated_at: "2026-11-24T05:00:00Z" }] });
    const html = renderToStaticMarkup(await HafizaPage(props({ tur: "sirket", q: "hizmet" })));
    const q = state.queries.find((x) => x.table === "hafiza")!;
    expect(has(q, "eq", "tur", "sirket")).toBe(true);
    expect(has(q, "eq", "durum", "aktif")).toBe(true);
    expect(has(q, "or", "konu.ilike.%hizmet%,icerik.ilike.%hizmet%")).toBe(true);
    expect(JSON.stringify(q.calls)).not.toContain("gomme");
    expect(html).toContain("Hizmetler");
    expect(html).toMatch(/aria-current="page"[^>]*>Şirket bilgisi/);
  });

  it("drops an unknown type and strips filter syntax from the search", async () => {
    await HafizaPage(props({ tur: "yok", q: "a,b(c)%" }));
    const q = state.queries.find((x) => x.table === "hafiza")!;
    expect(q.calls.some(([n, k]) => n === "eq" && k === "tur")).toBe(false);
    expect(has(q, "or", "konu.ilike.%abc%,icerik.ilike.%abc%")).toBe(true);
  });
});
