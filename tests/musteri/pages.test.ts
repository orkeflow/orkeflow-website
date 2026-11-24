import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

type Result = { data?: unknown; error?: unknown; count?: number | null };
type Query = { table: string; calls: [string, ...unknown[]][] };

const state = vi.hoisted(() => {
  const s = {
    deny: null as null | string,
    queries: [] as Query[],
    answer: (() => ({ data: [], error: null })) as (q: Query) => Result,
    requireRole: null as unknown as ReturnType<typeof vi.fn>,
  };
  s.requireRole = vi.fn(async () => { if (s.deny) throw new Error(s.deny); return { id: "o1", role: "owner" }; });
  return s;
});

vi.mock("@/lib/auth/dal", () => ({ requireRole: state.requireRole, userWithRole: vi.fn() }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NOT_FOUND"); } }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    from: (table: string) => {
      const q: Query = { table, calls: [] };
      state.queries.push(q);
      const b: Record<string, unknown> = {};
      for (const n of ["select", "eq", "neq", "in", "or", "order", "limit", "gte", "range", "maybeSingle", "is"]) {
        b[n] = (...a: unknown[]) => { q.calls.push([n, ...a]); return b; };
      }
      b.then = (res: (r: Result) => unknown) => Promise.resolve(state.answer(q)).then(res);
      return b;
    },
  }),
}));
vi.mock("@/lib/musteri/actions", () => ({
  ayarKaydet: vi.fn(), leadIsaretle: vi.fn(), taslakKaydet: vi.fn(), taslakYenidenYaz: vi.fn(), topluOnayla: vi.fn(),
}));

import ListePage from "@/app/(panel)/panel/yonetim/musteri-listesi/page";
import KisiPage from "@/app/(panel)/panel/yonetim/musteri-listesi/[id]/page";

const LEAD_ID = "5582f9b4-6b82-442f-82b9-cb11425e9450";
const listeProps = (sp: Record<string, string> = {}) => ({ searchParams: Promise.resolve(sp) }) as never;
const kisiProps = (id = LEAD_ID) => ({ params: Promise.resolve({ id }) }) as never;
const html = async (el: Promise<React.ReactElement>) => renderToStaticMarkup(await el);

const LEAD = {
  id: LEAD_ID, ad_soyad: "Ayşe Yılmaz", unvan: null, sirket: "Gülüş Diş", sehir: null, linkedin: null,
  eposta: "ayse@gulusdis.com.tr", eposta_dogrulama: "valid", eposta_turu: "kisisel", web_sitesi: null,
  web_arastirma: "Haritalar kaydında site yok; arama sonucunda da bulunamadı.", alan_adi: "gulusdis.com.tr",
  tespit_ihtiyac: null, firma_ozeti: null, puan: 72, puan_detay: { yetki: { puan: 30, gerekce: "Kurucu", kaynak: "https://gulusdis.com.tr/hakkimizda" } },
  satis_gerekcesi: null, kaynaklar: [{ etiket: "Ekip sayfası", url: "https://gulusdis.com.tr/hakkimizda" }, { etiket: "kötü", url: "javascript:alert(1)" }],
  kaynak_servisler: ["apify", "firecrawl"], durum: "taslak_hazir", durum_notu: null, created_at: "2026-11-24T10:00:00Z",
};

beforeEach(() => {
  vi.clearAllMocks();
  state.deny = null;
  state.queries = [];
  state.answer = () => ({ data: [], error: null, count: 0 });
});

describe("owner only", () => {
  it.each([
    ["liste", () => ListePage(listeProps()), "/panel/yonetim/musteri-listesi"],
    ["kişi", () => KisiPage(kisiProps()), `/panel/yonetim/musteri-listesi/${LEAD_ID}`],
  ])("%s checks the owner first and stops for others", async (_n, render, path) => {
    state.deny = "NOT_FOUND";
    await expect(render()).rejects.toThrow("NOT_FOUND");
    expect(state.requireRole).toHaveBeenCalledWith(["owner"], path);
    expect(state.queries).toEqual([]);
  });
});

describe("liste", () => {
  it("offers a checkbox only for a verified address with a clean first draft", async () => {
    state.answer = (q) => {
      if (q.table === "outbound_leads" && q.calls.some(([n]) => n === "range")) {
        return { count: 3, error: null, data: [
          { ...LEAD, outbound_mails: [{ id: "m1", tur: "ilk", durum: "taslak", benzerlik_engeli: null }] },
          { ...LEAD, id: "l2", ad_soyad: "Engelli Taslak", outbound_mails: [{ id: "m2", tur: "ilk", durum: "taslak", benzerlik_engeli: "Konu aynı" }] },
          { ...LEAD, id: "l4", ad_soyad: "Takip Bekleyen", durum: "gonderildi", outbound_mails: [{ id: "m5", tur: "ilk", durum: "gonderildi", benzerlik_engeli: null }, { id: "m4", tur: "takip", durum: "taslak", benzerlik_engeli: null }] },
          { ...LEAD, id: "l3", ad_soyad: "Riskli Adres", eposta_dogrulama: "risky", outbound_mails: [{ id: "m3", tur: "ilk", durum: "taslak", benzerlik_engeli: null }] },
        ] };
      }
      if (q.table === "outbound_settings") return { data: { gunluk_sinir: 20, taslak_esigi: 60, beklet_esigi: 40, servisler: {}, servis_zamani: null }, error: null };
      return { data: [], error: null, count: 0 };
    };
    const out = await html(ListePage(listeProps()));
    expect(out).toContain('value="m1"');
    expect(out).toContain('value="m4"');
    expect(out).toContain("takip taslağı");
    expect(out).not.toContain('value="m2"');
    expect(out).not.toContain('value="m3"');
    expect(out).toContain("Doğrulanamadı (Riskli)");
    expect(out).toContain("Doğrulanamadı");
  });

  it("groups people under their project, folds each project and offers its download", async () => {
    state.answer = (q) => {
      if (q.table === "musteri_projeleri") return { data: [
        { anahtar: "siparis-asistani", ad: "WhatsApp Sipariş Asistanı", arastirma_promptu: "Talimat metni" },
        { anahtar: "bos-proje", ad: "Boş Proje", arastirma_promptu: "" },
      ], error: null };
      if (q.table === "outbound_leads" && q.calls.some(([n]) => n === "range")) {
        return { count: 2, error: null, data: [
          { ...LEAD, proje: "siparis-asistani", outbound_mails: [] },
          { ...LEAD, id: "l9", ad_soyad: "Eski Kayıt", proje: null, outbound_mails: [] },
        ] };
      }
      return { data: [], error: null, count: 0 };
    };
    const out = await html(ListePage(listeProps()));
    expect(out.match(/<details/g)?.length).toBeGreaterThanOrEqual(4);
    expect(out).toContain("WhatsApp Sipariş Asistanı");
    expect(out).toContain("Talimat metni");
    expect(out).toContain('href="/panel/yonetim/musteri-listesi/indir?proje=siparis-asistani"');
    expect(out).toContain("Bu projede henüz kişi yok.");
    expect(out).toContain("Projesiz");
    expect(out).toContain("Eski Kayıt");
  });

  it("filters by status, minimum score and name", async () => {
    await html(ListePage(listeProps({ durum: "beklet", puan: "60", ara: "Ayşe" })));
    const liste = state.queries.find((q) => q.table === "outbound_leads" && q.calls.some(([n]) => n === "range"))!;
    expect(liste.calls).toContainEqual(["eq", "durum", "beklet"]);
    expect(liste.calls).toContainEqual(["gte", "puan", 60]);
    expect(liste.calls).toContainEqual(["or", "ad_soyad.ilike.*Ayşe*,sirket.ilike.*Ayşe*"]);
  });
});

describe("kişi", () => {
  it("marks every unverified field as Doğrulanamadı and shows the research note instead of 'yok'", async () => {
    state.answer = (q) => (q.table === "outbound_leads" ? { data: LEAD, error: null } : { data: [], error: null });
    const out = await html(KisiPage(kisiProps()));
    expect(out).toContain("Haritalar kaydında site yok; arama sonucunda da bulunamadı.");
    expect((out.match(/Doğrulanamadı/g) ?? []).length).toBeGreaterThanOrEqual(5);
    expect(out).toContain("30 / 30");
    expect(out).toContain("https://gulusdis.com.tr/hakkimizda");
    expect(out).not.toContain('href="javascript:');
  });

  it("answers not found for a malformed id without reading", async () => {
    await expect(KisiPage(kisiProps("x"))).rejects.toThrow("NOT_FOUND");
    expect(state.queries).toEqual([]);
  });
});
