import { describe, expect, it } from "vitest";
import { CSV_BASLIKLARI, csvHucre, listeCsv, olcutleriOku } from "@/lib/musteri/liste";
import { KRITERLER } from "@/lib/musteri/etiketler";

const SATIR = {
  ad_soyad: "Ayşe Yılmaz", unvan: "Genel Müdür", sirket: "Yılmaz Gıda; Toptan", sehir: null, linkedin: "https://tr.linkedin.com/in/ayse",
  eposta: "satis@yilmazgida.com.tr", eposta_dogrulama: "valid", puan: 82, satis_gerekcesi: 'Bayilerine "WhatsApp" hattı var',
  kaynaklar: [{ etiket: "Hakkımızda", url: "https://yilmazgida.com.tr/hakkimizda" }, { url: "javascript:alert(1)" }],
  durum: "taslak_hazir", durum_notu: null,
};

describe("listeCsv", () => {
  it("opens in Turkish Excel: BOM, semicolons, CRLF, header first", () => {
    const csv = listeCsv([SATIR]);
    expect(csv.startsWith("\uFEFF" + CSV_BASLIKLARI.join(";") + "\r\n")).toBe(true);
    expect(csv.endsWith("\r\n")).toBe(true);
  });

  it("quotes cells that contain separators or quotes and keeps only web links as sources", () => {
    const satir = listeCsv([SATIR]).split("\r\n")[1];
    expect(satir).toContain('"Yılmaz Gıda; Toptan"');
    expect(satir).toContain('"Bayilerine ""WhatsApp"" hattı var"');
    expect(satir).toContain("https://yilmazgida.com.tr/hakkimizda");
    expect(satir).not.toContain("javascript:");
    expect(satir).toContain("Taslak hazır");
  });

  it("writes Doğrulanamadı for empty fields and hides an unverified address", () => {
    const satir = listeCsv([{ ...SATIR, sirket: "Yılmaz Gıda", sehir: null, eposta_dogrulama: "risky" }]).split("\r\n")[1];
    expect(satir.split(";")[3]).toBe("Doğrulanamadı");
    expect(satir).toContain("Doğrulanamadı (Riskli)");
  });

  it("neutralises cells Excel would run as a formula", () => {
    expect(csvHucre("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvHucre("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(csvHucre(82)).toBe("82");
  });
});

describe("olcutleriOku", () => {
  it("uses the project's labels and falls back to the default table on bad data", () => {
    const ozel = [{ anahtar: "yetki", etiket: "Yetki", en_cok: 30 }];
    expect(olcutleriOku(ozel)).toEqual(ozel);
    expect(olcutleriOku(null)).toBe(KRITERLER);
    expect(olcutleriOku([{ anahtar: 1 }])).toBe(KRITERLER);
  });
});
