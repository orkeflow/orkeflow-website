import { describe, expect, it } from "vitest";
import { benzerlikSebebi, ilkBenzerlik, kelimeler } from "@/lib/musteri/benzerlik";

const A = {
  konu: "Ayşe Hanım, randevu formunuz hakkında",
  metin:
    "Merhaba Ayşe Hanım,\nGülüş Diş Kliniği sitesinde randevu almak için yalnız telefon numarası var. " +
    "Hastalarınızın gece saatlerinde de randevu bırakabilmesini ister misiniz? Bunu iki haftada kurabiliyoruz.",
  haric: ["Ayşe Yılmaz", "Gülüş Diş Kliniği", "İzmir"],
};
const FARKLI = {
  konu: "Mehmet Bey, menü sayfanız telefonda kayıyor",
  metin:
    "Merhaba Mehmet Bey,\nLezzet Durağı menüsü cep telefonunda sağa taşıyor ve fiyatlar okunmuyor. " +
    "Paket siparişleri şu an hangi kanaldan alıyorsunuz? Sipariş ekranını sade bir sayfaya taşımak mümkün.",
  haric: ["Mehmet Kaya", "Lezzet Durağı", "Bursa"],
};

describe("kelimeler", () => {
  it("lower-cases Turkish dotted and dotless I correctly and drops punctuation", () => {
    expect(kelimeler("İZMİR'deki IŞIK, Ilıca!")).toEqual(["izmir", "deki", "ışık", "ılıca"]);
  });
});

describe("benzerlikSebebi", () => {
  it("lets two genuinely different mails through", () => {
    expect(benzerlikSebebi(A, FARKLI)).toBeNull();
  });

  it("blocks the same subject line even when only the name differs", () => {
    const B = { ...FARKLI, konu: "Mehmet Bey, randevu formunuz hakkında" };
    expect(benzerlikSebebi(A, B)).toMatch(/Konu satırı/);
  });

  it("blocks a shared run of four content words", () => {
    const B = { ...FARKLI, metin: `${FARKLI.metin} Gece saatlerinde randevu bırakabilmesini sağlayalım.` };
    expect(benzerlikSebebi(A, B)).toMatch(/Başka bir mailde de geçen ifade/);
  });

  it("blocks the same question asked in other words order", () => {
    const B = {
      ...FARKLI,
      metin: "Merhaba Mehmet Bey,\nMenü sayfanız telefonda kayıyor. Müşterileriniz gece randevu bırakabilsin, hastalarınızın saatlerinde ister misiniz?",
    };
    expect(benzerlikSebebi(A, B)).not.toBeNull();
  });

  it("blocks the same second sentence", () => {
    const B = {
      konu: "Kısa bir soru",
      metin: "Merhaba Can Bey,\nSitenizi inceledim. Randevu için yalnız telefon numarası bulunuyor, form görünmüyor.",
      haric: ["Can Demir", "Nokta Klinik", "Ankara"],
    };
    const C = {
      konu: "Bir gözlem",
      metin: "Merhaba Elif Hanım,\nAçılış sayfanız hızlı yükleniyor. Randevu için yalnız telefon numarası bulunuyor sanırım.",
      haric: ["Elif Su", "Ada Klinik", "İzmir"],
    };
    expect(benzerlikSebebi(B, C)).not.toBeNull();
  });

  it("does not count names, firm and city as shared words", () => {
    const B = { konu: "Gülüş Diş Kliniği İzmir", metin: "Merhaba,\nAyşe Yılmaz Gülüş Diş Kliniği İzmir.", haric: A.haric };
    const C = { konu: "Gülüş Diş Kliniği İzmir", metin: "Merhaba,\nAyşe Yılmaz Gülüş Diş Kliniği İzmir.", haric: A.haric };
    expect(benzerlikSebebi(B, C)).toBeNull();
  });

  it("ignores the greeting line, which may repeat", () => {
    const B = { ...FARKLI, metin: `Merhaba Ayşe Hanım,\n${FARKLI.metin.split("\n")[1]}` };
    expect(benzerlikSebebi(A, B)).toBeNull();
  });
});

describe("ilkBenzerlik", () => {
  it("returns the first reason across many mails, or null", () => {
    expect(ilkBenzerlik(A, [FARKLI])).toBeNull();
    expect(ilkBenzerlik(A, [FARKLI, { ...A, haric: ["Başka Kişi"] }])).not.toBeNull();
  });
});
