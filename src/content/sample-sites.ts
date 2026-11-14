// Example websites built with the website-olusturucu skill. Each one is a
// self-contained HTML page under public/ornekler/<slug>/ about an invented
// business; the pages carry their own "örnek tasarım" ribbon.

export type SampleSite = {
  slug: string;
  name: string;
  sector: string;
  /** One short line on what the page shows off. */
  highlight: string;
};

export const sampleSites: SampleSite[] = [
  {
    slug: "kekik-atolyesi",
    name: "Kekik Atölyesi",
    sector: "E-ticaret",
    highlight: "Ürün süzgeci, çalışan sepet, ücretsiz kargo çubuğu.",
  },
  {
    slug: "tarlakoy-gida",
    name: "Tarlaköy Gıda Toptan",
    sector: "Gıda toptancısı",
    highlight: "Bayi başvurusu, ürün grupları, sevkiyat günleri.",
  },
  {
    slug: "kordon-gayrimenkul",
    name: "Kordon Gayrimenkul",
    sector: "Emlak ofisi",
    highlight: "Seçili portföy, görüşme formu, adım adım süreç.",
  },
  {
    slug: "vites-yedek-parca",
    name: "Vites Oto Yedek Parça",
    sector: "Yedek parça",
    highlight: "Şasi numarasıyla parça arama, kategori, parça sorma.",
  },
];

export const sampleSiteHref = (slug: string) => `/ornekler/${slug}/index.html`;
export const sampleSiteCover = (slug: string) => `/ornekler/${slug}/kapak.jpg`;
