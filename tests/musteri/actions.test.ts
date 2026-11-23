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
        let single = false;
        for (const op of ["select", "insert", "update", "eq", "in", "limit", "maybeSingle"]) {
          b[op] = (...args: unknown[]) => { s.calls.push({ target: table, op, args }); if (op === "maybeSingle") single = true; return b; };
        }
        // A single-row read answers from "<table>:tek", so parallel reads of one table do not race for the queue.
        b.then = (resolve: (v: unknown) => void) => resolve(answer(single ? `${table}:tek` : table));
        return b;
      },
      rpc: async (name: string, args: unknown) => { s.calls.push({ target: name, op: "rpc", args: [args] }); return answer(`rpc:${name}`); },
    };
  },
}));

import { aramaBaslat, ayarKaydet, leadIsaretle, taslakKaydet, topluOnayla } from "@/lib/musteri/actions";

const ID1 = "3582f9b4-6b82-442f-82b9-cb11425e9458";
const ID2 = "4582f9b4-6b82-442f-82b9-cb11425e9459";
const LEAD = "5582f9b4-6b82-442f-82b9-cb11425e9450";
const fd = (o: Record<string, string | string[]>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) for (const x of Array.isArray(v) ? v : [v]) f.append(k, x);
  return f;
};
const rpcArgs = (name: string) => s.calls.find((c) => c.op === "rpc" && c.target === name)?.args[0];
const DENIED = { error: "Bu işlem için yetkiniz yok." };

const kisi = (ad: string, sirket: string) => ({ ad_soyad: ad, sirket, sehir: "İzmir" });
const TEMIZ = {
  id: ID1, lead_id: LEAD, konu: "Randevu formunuz hakkında",
  metin: "Merhaba Ayşe Hanım,\nSitenizde randevu için yalnız telefon var. Gece de randevu bırakılsın ister misiniz?",
  outbound_leads: kisi("Ayşe Yılmaz", "Gülüş Diş"),
};
const BASKA = {
  id: "6582f9b4-6b82-442f-82b9-cb11425e9451", lead_id: "7582f9b4-6b82-442f-82b9-cb11425e9452", konu: "Menü sayfanız telefonda",
  metin: "Merhaba Mehmet Bey,\nMenünüz cep telefonunda sağa taşıyor. Paket siparişleri hangi kanaldan geliyor?",
  outbound_leads: kisi("Mehmet Kaya", "Lezzet Durağı"),
};

beforeEach(() => {
  s.user = { id: "o1", role: "owner" };
  s.queue = {};
  s.calls = [];
});

describe("owner only", () => {
  it.each([
    ["aramaBaslat", () => aramaBaslat({}, fd({ sektor: "diş", sehir: "İzmir", adet: "5" }))],
    ["taslakKaydet", () => taslakKaydet({}, fd({ id: ID1, konu: "k", metin: "m" }))],
    ["topluOnayla", () => topluOnayla({}, fd({ id: ID1 }))],
    ["leadIsaretle", () => leadIsaretle({}, fd({ id: LEAD, durum: "reddetti" }))],
    ["ayarKaydet", () => ayarKaydet({}, fd({ gunluk_sinir: "20", taslak_esigi: "60", beklet_esigi: "40" }))],
  ])("%s refuses anyone but the owner before touching the database", async (_n, run) => {
    s.user = null;
    expect(await run()).toEqual(DENIED);
    expect(s.calls).toEqual([]);
  });
});

describe("aramaBaslat", () => {
  it("starts without a separate spend checkbox: pressing start is the confirmation", async () => {
    s.queue["rpc:outbound_arama_baslat"] = [{ data: ID1 }];
    expect((await aramaBaslat({}, fd({ sektor: "diş", sehir: "İzmir", adet: "5" }))).notice).toMatch(/sıraya alındı/);
    expect(rpcArgs("outbound_arama_baslat")).toEqual({ p_sektor: "diş", p_sehir: "İzmir", p_adet: 5 });
  });

  it("needs a count between 1 and 50", async () => {
    expect(await aramaBaslat({}, fd({ sektor: "diş", sehir: "İzmir", adet: "51" }))).toEqual({ error: "Adet 1 ile 50 arasında olmalı." });
    expect(await aramaBaslat({}, fd({ sektor: "diş", sehir: "İzmir", adet: "0" }))).toEqual({ error: "Adet 1 ile 50 arasında olmalı." });
    expect(s.calls).toEqual([]);
  });

  it("starts a search through the database function", async () => {
    s.queue["rpc:outbound_arama_baslat"] = [{ data: ID1 }];
    const r = await aramaBaslat({}, fd({ sektor: " diş kliniği ", sehir: "İzmir", adet: "20" }));
    expect(r.notice).toMatch(/sıraya alındı/);
    expect(rpcArgs("outbound_arama_baslat")).toEqual({ p_sektor: "diş kliniği", p_sehir: "İzmir", p_adet: 20 });
  });

  it("says so when a search is still running", async () => {
    s.queue["rpc:outbound_arama_baslat"] = [{ data: "suren_var" }];
    const r = await aramaBaslat({}, fd({ sektor: "diş", sehir: "İzmir", adet: "5" }));
    expect(r.error).toMatch(/Süren bir arama var/);
  });
});

describe("taslakKaydet", () => {
  it("saves a clean edit without a block", async () => {
    s.queue["outbound_mails:tek"] = [{ data: { id: ID1, lead_id: LEAD, durum: "taslak", outbound_leads: TEMIZ.outbound_leads } }];
    s.queue.outbound_mails = [
      { data: [TEMIZ, BASKA] },
      { data: [{ id: ID1 }] },
    ];
    expect(await taslakKaydet({}, fd({ id: ID1, konu: TEMIZ.konu, metin: TEMIZ.metin }))).toEqual({ notice: "Kaydedildi." });
    const update = s.calls.find((c) => c.target === "outbound_mails" && c.op === "update");
    expect(update?.args[0]).toMatchObject({ konu: TEMIZ.konu, benzerlik_engeli: null });
  });

  it("stores the reason and warns when the edit repeats another mail", async () => {
    s.queue["outbound_mails:tek"] = [{ data: { id: ID1, lead_id: LEAD, durum: "taslak", outbound_leads: TEMIZ.outbound_leads } }];
    s.queue.outbound_mails = [
      { data: [TEMIZ, BASKA] },
      { data: [{ id: ID1 }] },
    ];
    const r = await taslakKaydet({}, fd({ id: ID1, konu: BASKA.konu, metin: TEMIZ.metin }));
    expect(r.error).toMatch(/onaylanamaz: Konu satırı/);
    const update = s.calls.find((c) => c.target === "outbound_mails" && c.op === "update");
    expect((update?.args[0] as { benzerlik_engeli: string }).benzerlik_engeli).toMatch(/Konu satırı/);
  });

  it("refuses to edit a mail that is no longer a draft", async () => {
    s.queue["outbound_mails:tek"] = [{ data: { id: ID1, lead_id: LEAD, durum: "onaylandi", outbound_leads: null } }];
    s.queue.outbound_mails = [{ data: [] }];
    expect(await taslakKaydet({}, fd({ id: ID1, konu: "k", metin: "m" }))).toEqual({ error: "Bu mail artık taslak değil, düzenlenemez." });
  });

  it("refuses a multi-line subject (header injection)", async () => {
    expect(await taslakKaydet({}, fd({ id: ID1, konu: "a\nBcc: x@y.z", metin: "m" }))).toEqual({ error: "Konu tek satır olmalı." });
  });
});

describe("topluOnayla", () => {
  it("needs a selection", async () => {
    expect(await topluOnayla({}, fd({}))).toEqual({ error: "Onaylanacak taslak seçin." });
  });

  it("approves only clean drafts through the database function", async () => {
    s.queue.outbound_mails = [{ data: [TEMIZ, BASKA] }];
    s.queue["rpc:outbound_onayla"] = [{ data: 2 }];
    const r = await topluOnayla({}, fd({ id: [TEMIZ.id, BASKA.id, "x"] }));
    expect(r).toEqual({ notice: "2 mail onaylandı, gönderim sırasına girdi." });
    expect(rpcArgs("outbound_onayla")).toEqual({ p_ids: [TEMIZ.id, BASKA.id] });
  });

  it("blocks a draft that now repeats another and never sends it to approval", async () => {
    const KOPYA = { ...BASKA, id: ID2, konu: TEMIZ.konu };
    s.queue.outbound_mails = [{ data: [TEMIZ, KOPYA] }];
    s.queue["rpc:outbound_onayla"] = [{ data: 0 }];
    const r = await topluOnayla({}, fd({ id: [ID2] }));
    expect(r.error).toMatch(/1 taslak başka bir maile benzediği için onaylanmadı/);
    expect(rpcArgs("outbound_onayla")).toBeUndefined();
  });

  it("reports drafts the database refused (unverified address, opted out)", async () => {
    s.queue.outbound_mails = [{ data: [TEMIZ, BASKA] }];
    s.queue["rpc:outbound_onayla"] = [{ data: 0 }];
    const r = await topluOnayla({}, fd({ id: [TEMIZ.id] }));
    expect(r.error).toMatch(/onaylanamadı \(adres doğrulanmamış/);
  });
});

describe("leadIsaretle", () => {
  it("only accepts the three marks", async () => {
    expect(await leadIsaretle({}, fd({ id: LEAD, durum: "gonderildi" }))).toEqual({ error: "Geçersiz işaret." });
    s.queue["rpc:outbound_isaretle"] = [{ data: "tamam" }];
    expect((await leadIsaretle({}, fd({ id: LEAD, durum: "reddetti" }))).notice).toMatch(/bir daha mail gitmez/);
    expect(rpcArgs("outbound_isaretle")).toEqual({ p_lead: LEAD, p_durum: "reddetti" });
  });
});

describe("ayarKaydet", () => {
  it("keeps the hold threshold below the draft threshold", async () => {
    expect(await ayarKaydet({}, fd({ gunluk_sinir: "20", taslak_esigi: "60", beklet_esigi: "60" }))).toEqual({
      error: "Bekletme eşiği taslak eşiğinden küçük olmalı.",
    });
    expect(await ayarKaydet({}, fd({ gunluk_sinir: "101", taslak_esigi: "60", beklet_esigi: "40" }))).toEqual({
      error: "Günlük sınır 1 ile 100 arasında olmalı.",
    });
    expect(await ayarKaydet({}, fd({ gunluk_sinir: "20", taslak_esigi: "60", beklet_esigi: "40" }))).toEqual({ notice: "Kaydedildi." });
  });
});
