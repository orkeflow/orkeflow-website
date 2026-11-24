import { KRITERLER, LEAD_DURUM_ETIKETI, epostaGoster, goster, isLeadDurumu } from "./etiketler";

// Müşteri Listesi: leads grouped by project, and the per-project table download.

/** The group for leads that came in before projects existed. Not a real project key (those match ^[a-z0-9-]+$ too). */
export const PROJESIZ = "projesiz";

export type Kriter = { anahtar: string; etiket: string; en_cok: number };

/** A project's score labels; anything malformed falls back to the default table so a page never breaks on bad data. */
export function olcutleriOku(deger: unknown): readonly Kriter[] {
  if (!Array.isArray(deger) || deger.length === 0) return KRITERLER;
  const temiz = deger.filter(
    (k): k is Kriter =>
      typeof k === "object" && k !== null && typeof k.anahtar === "string" && typeof k.etiket === "string" &&
      typeof k.en_cok === "number",
  );
  return temiz.length === deger.length ? temiz : KRITERLER;
}

export type ListeSatiri = {
  ad_soyad: string;
  unvan: string | null;
  sirket: string;
  sehir: string | null;
  linkedin: string | null;
  eposta: string | null;
  eposta_dogrulama: string | null;
  puan: number;
  satis_gerekcesi: string | null;
  kaynaklar: unknown;
  durum: string;
  durum_notu: string | null;
};

export const CSV_BASLIKLARI = [
  "Ad Soyad", "Unvan", "Şirket", "Şehir", "LinkedIn", "Kurumsal E-posta", "Uygunluk Puanı", "Satış Gerekçesi", "Kaynaklar",
  "Durum", "Not",
] as const;

// Excel runs a cell that starts with these as a formula; a leading apostrophe keeps it as text.
const FORMUL = /^[=+\-@\t\r]/;

export function csvHucre(deger: string | number): string {
  let t = String(deger);
  if (FORMUL.test(t)) t = `'${t}`;
  return /[";\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

function kaynakMetni(k: unknown): string {
  if (!Array.isArray(k)) return "";
  return k
    .map((x) => (x && typeof x === "object" && typeof (x as { url?: unknown }).url === "string" ? (x as { url: string }).url : ""))
    .filter((u) => /^https?:\/\//.test(u))
    .join(" ");
}

/** One project as a table Excel opens directly in Turkish: UTF-8 with BOM, `;` between cells, CRLF lines. */
export function listeCsv(satirlar: readonly ListeSatiri[]): string {
  const govde = satirlar.map((l) =>
    [
      l.ad_soyad,
      goster(l.unvan),
      l.sirket,
      goster(l.sehir),
      goster(l.linkedin),
      epostaGoster(l.eposta, l.eposta_dogrulama),
      l.puan,
      goster(l.satis_gerekcesi),
      goster(kaynakMetni(l.kaynaklar)),
      isLeadDurumu(l.durum) ? LEAD_DURUM_ETIKETI[l.durum] : l.durum,
      l.durum_notu ?? "",
    ].map(csvHucre).join(";"),
  );
  return "﻿" + [CSV_BASLIKLARI.join(";"), ...govde].join("\r\n") + "\r\n";
}
