// Turkish labels for the agent center. Typed as full Records so a new status fails typecheck until labelled.
export const IS_DURUMLARI = ["bekliyor", "calisiyor", "bitti", "hata", "iptal"] as const;
export type IsDurumu = (typeof IS_DURUMLARI)[number];
export const IS_DURUM_ETIKETI: Record<IsDurumu, string> = {
  bekliyor: "Sırada", calisiyor: "Çalışıyor", bitti: "Tamamlandı", hata: "Hata", iptal: "İptal",
};

export type OnayDurumu = "bekliyor" | "onaylandi" | "duzeltildi" | "reddedildi";
export const ONAY_DURUM_ETIKETI: Record<OnayDurumu, string> = {
  bekliyor: "Bekliyor", onaylandi: "Onaylandı", duzeltildi: "Düzeltilerek onaylandı", reddedildi: "Reddedildi",
};

export type OnayTuru = "eposta" | "blog" | "hafiza" | "teklif" | "diger";
export const ONAY_TUR_ETIKETI: Record<OnayTuru, string> = {
  eposta: "E-posta taslağı", blog: "Blog taslağı", hafiza: "Hafıza önerisi", teklif: "Teklif taslağı", diger: "Diğer",
};

export const HAFIZA_TURLERI = ["musteri", "tercih", "sirket", "is_kaydi"] as const;
export type HafizaTuru = (typeof HAFIZA_TURLERI)[number];
export const HAFIZA_TUR_ETIKETI: Record<HafizaTuru, string> = {
  musteri: "Müşteri geçmişi", tercih: "Tercihlerin", sirket: "Şirket bilgisi", is_kaydi: "İş kaydı",
};

/** Which field of an approval's content the owner edits: memory suggestions carry `icerik`, drafts carry `metin`. */
export const duzeltilecekAlan = (tur: string): "icerik" | "metin" => (tur === "hafiza" ? "icerik" : "metin");

export const usd = (n: number | null | undefined) =>
  typeof n === "number" && Number.isFinite(n) ? `${n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $` : "Okunamadı";
