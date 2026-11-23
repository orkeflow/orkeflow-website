// Turkish labels and small rules for Müşteri Bulma. Typed as full Records so a new status fails typecheck until labelled.

export const LEAD_DURUMLARI = [
  "yeni", "puanlandi", "beklet", "taslak_hazir", "onaylandi", "gonderildi", "cevap_geldi", "takip_gonderildi", "kapali", "reddetti",
] as const;
export type LeadDurumu = (typeof LEAD_DURUMLARI)[number];
export const LEAD_DURUM_ETIKETI: Record<LeadDurumu, string> = {
  yeni: "Yeni", puanlandi: "Puanlandı", beklet: "Bekletiliyor", taslak_hazir: "Taslak hazır", onaylandi: "Onaylandı",
  gonderildi: "Gönderildi", cevap_geldi: "Cevap geldi", takip_gonderildi: "Takip gönderildi", kapali: "Kapandı", reddetti: "Reddetti",
};
export const isLeadDurumu = (v: string): v is LeadDurumu => (LEAD_DURUMLARI as readonly string[]).includes(v);

export type MailDurumu = "taslak" | "onaylandi" | "gonderiliyor" | "gonderildi" | "iptal";
export const MAIL_DURUM_ETIKETI: Record<MailDurumu, string> = {
  taslak: "Taslak", onaylandi: "Onaylandı, sırada", gonderiliyor: "Gönderiliyor", gonderildi: "Gönderildi", iptal: "İptal",
};
export const MAIL_TUR_ETIKETI: Record<"ilk" | "takip", string> = { ilk: "İlk mail", takip: "Takip maili" };

export type AramaDurumu = "bekliyor" | "calisiyor" | "bitti" | "hata";
export const ARAMA_DURUM_ETIKETI: Record<AramaDurumu, string> = {
  bekliyor: "Sırada", calisiyor: "Araştırılıyor", bitti: "Bitti", hata: "Hata",
};

/** Why a candidate was not listed. Keys are written by the center. */
export const ELENME_ETIKETI: Record<string, string> = {
  turkiye_disi: "Türkiye dışında",
  kisi_bulunamadi: "Karar verici kişi doğrulanamadı",
  dusuk_puan: "Puanı eşiğin altında",
  tekrar: "Zaten listede",
  baskilama: "Daha önce ayrılmış",
  taranmis: "Bu alan adı daha önce araştırılmış",
  hata: "Araştırma hatası",
};

// The scoring table, out of 100.
export const KRITERLER = [
  { anahtar: "yetki", etiket: "Satın alma kararını verme yetkisi", en_cok: 30 },
  { anahtar: "ihtiyac", etiket: "Web sitesi ihtiyacına ilişkin somut göstergeler", en_cok: 30 },
  { anahtar: "uygunluk", etiket: "İşletmenin hizmete uygunluğu", en_cok: 20 },
  { anahtar: "iletisim", etiket: "Doğrulanabilir profesyonel iletişim kanalı", en_cok: 10 },
  { anahtar: "guncellik", etiket: "Güncel görev bilgisinin güvenilirliği", en_cok: 10 },
] as const;
export type KriterAnahtari = (typeof KRITERLER)[number]["anahtar"];
export type KriterPuani = { puan: number; gerekce: string; kaynak: string | null };

export const DOGRULANAMADI = "Doğrulanamadı";

/** A field the research could not verify is shown as exactly "Doğrulanamadı", never left blank or guessed. */
export function goster(deger: string | null | undefined): string {
  const t = (deger ?? "").trim();
  return t ? t : DOGRULANAMADI;
}

export const EPOSTA_DOGRULAMA_ETIKETI: Record<string, string> = {
  valid: "Doğrulandı", risky: "Riskli", invalid: "Geçersiz", unknown: "Belirsiz",
};

/** The address to show: only a verified one is shown as an address; anything else says why it cannot be used. */
export function epostaGoster(eposta: string | null, durum: string | null): string {
  if (!eposta) return DOGRULANAMADI;
  if (durum === "valid") return eposta;
  return `${DOGRULANAMADI} (${EPOSTA_DOGRULAMA_ETIKETI[durum ?? ""] ?? "kontrol edilmedi"})`;
}

/** Owner thresholds: at or above `taslak` a draft is written, from `beklet` up the person waits, below is dropped. */
export function esikKarari(puan: number, taslak: number, beklet: number): "taslak" | "beklet" | "ele" {
  if (puan >= taslak) return "taslak";
  if (puan >= beklet) return "beklet";
  return "ele";
}

/** Upper bound of what one search may spend, shown before the owner starts it. Real use is usually lower. */
export function krediTahmini(adet: number) {
  const n = Math.max(0, Math.floor(adet));
  return {
    apifyUsd: Math.round(n * 0.0015 * 100) / 100 || (n > 0 ? 0.01 : 0),
    firecrawl: n * 3,
    hunterArama: n * 5,
    hunterDogrulama: n * 2,
    apollo: n,
    yapayZekaUsd: Math.round(n * 0.01 * 100) / 100,
  };
}

export const ADET_EN_COK = 50;

// List filters: ?durum=&puan=&ara=&sayfa=. Anything malformed is dropped instead of failing.
export const SAYFA_BOYU = 50;
export type LeadFiltre = { durum: LeadDurumu | ""; enAzPuan: number; ara: string; sayfa: number };
type Params = Record<string, string | string[] | undefined>;
const ilk = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function filtreOku(params: Params): LeadFiltre {
  const durum = ilk(params.durum);
  const puan = Number.parseInt(ilk(params.puan), 10);
  const sayfa = Number.parseInt(ilk(params.sayfa), 10);
  // Letters, digits, space, dot and dash only: the text goes into a PostgREST or-filter.
  const ara = ilk(params.ara).replace(/[^\p{L}\p{N} .-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 60);
  return {
    durum: isLeadDurumu(durum) ? durum : "",
    enAzPuan: Number.isInteger(puan) && puan >= 0 && puan <= 100 ? puan : 0,
    ara,
    sayfa: Number.isInteger(sayfa) && sayfa > 0 ? sayfa : 1,
  };
}

export function filtreSorgusu(f: LeadFiltre, sayfa = f.sayfa): string {
  const p = new URLSearchParams();
  if (f.durum) p.set("durum", f.durum);
  if (f.enAzPuan) p.set("puan", String(f.enAzPuan));
  if (f.ara) p.set("ara", f.ara);
  if (sayfa > 1) p.set("sayfa", String(sayfa));
  const q = p.toString();
  return q ? `?${q}` : "";
}

export const SERVISLER = [
  { anahtar: "apify", ad: "Apify" },
  { anahtar: "firecrawl", ad: "Firecrawl" },
  { anahtar: "hunter", ad: "Hunter" },
  { anahtar: "apollo", ad: "Apollo (isteğe bağlı)" },
] as const;

/** How loudly a status reads in lists: waiting on the owner, in motion, or finished. */
export type Ton = "vurgu" | "normal" | "soluk";
export const LEAD_DURUM_TONU: Record<LeadDurumu, Ton> = {
  yeni: "normal", puanlandi: "normal", beklet: "soluk", taslak_hazir: "vurgu", onaylandi: "normal", gonderildi: "normal",
  cevap_geldi: "vurgu", takip_gonderildi: "normal", kapali: "soluk", reddetti: "soluk",
};
