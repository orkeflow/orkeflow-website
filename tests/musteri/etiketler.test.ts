import { describe, expect, it } from "vitest";
import {
  KRITERLER, LEAD_DURUMLARI, LEAD_DURUM_ETIKETI, epostaGoster, esikKarari, filtreOku, filtreSorgusu, goster, krediTahmini,
} from "@/lib/musteri/etiketler";

describe("scoring table", () => {
  it("adds up to exactly 100", () => {
    expect(KRITERLER.reduce((t, k) => t + k.en_cok, 0)).toBe(100);
    expect(KRITERLER.map((k) => k.en_cok)).toEqual([30, 30, 20, 10, 10]);
  });

  it("decides by the owner's thresholds", () => {
    expect(esikKarari(60, 60, 40)).toBe("taslak");
    expect(esikKarari(59, 60, 40)).toBe("beklet");
    expect(esikKarari(40, 60, 40)).toBe("beklet");
    expect(esikKarari(39, 60, 40)).toBe("ele");
  });
});

describe("Doğrulanamadı", () => {
  it("is shown for every empty field, never a blank", () => {
    expect(goster(null)).toBe("Doğrulanamadı");
    expect(goster("   ")).toBe("Doğrulanamadı");
    expect(goster("Kurucu")).toBe("Kurucu");
  });

  it("shows an address only when it was verified", () => {
    expect(epostaGoster("ayse@klinik.com.tr", "valid")).toBe("ayse@klinik.com.tr");
    expect(epostaGoster("ayse@klinik.com.tr", "risky")).toBe("Doğrulanamadı (Riskli)");
    expect(epostaGoster("ayse@klinik.com.tr", null)).toBe("Doğrulanamadı (kontrol edilmedi)");
    expect(epostaGoster(null, null)).toBe("Doğrulanamadı");
  });

  it("labels every status", () => {
    for (const d of LEAD_DURUMLARI) expect(LEAD_DURUM_ETIKETI[d]).toBeTruthy();
  });
});

describe("filters", () => {
  it("keeps valid values and drops malformed ones", () => {
    expect(filtreOku({ durum: "beklet", puan: "60", ara: "Ayşe", sayfa: "2" })).toEqual({ durum: "beklet", enAzPuan: 60, ara: "Ayşe", sayfa: 2 });
    expect(filtreOku({ durum: "sil", puan: "300", sayfa: "-1" })).toEqual({ durum: "", enAzPuan: 0, ara: "", sayfa: 1 });
  });

  it("strips characters that could change the database filter", () => {
    expect(filtreOku({ ara: "a,b).or(id.eq*x%" }).ara).toBe("ab.orid.eqx");
  });

  it("round-trips into a query string", () => {
    expect(filtreSorgusu({ durum: "beklet", enAzPuan: 60, ara: "Ayşe", sayfa: 1 }, 3)).toBe("?durum=beklet&puan=60&ara=Ay%C5%9Fe&sayfa=3");
    expect(filtreSorgusu({ durum: "", enAzPuan: 0, ara: "", sayfa: 1 })).toBe("");
  });
});

describe("krediTahmini", () => {
  it("is an upper bound per candidate", () => {
    expect(krediTahmini(10)).toMatchObject({ firecrawl: 30, hunterArama: 50, hunterDogrulama: 20, apollo: 10 });
    expect(krediTahmini(0).firecrawl).toBe(0);
  });
});
