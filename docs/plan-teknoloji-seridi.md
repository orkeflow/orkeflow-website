# Plan v3: Teknoloji şeridi → "Şu an canlıda" + yeni hizmet "Web Sitesi Oluşturma" + örnek siteler

Tarih: 2026-11-14 (v1'in yerine geçer)

> **Durum: uygulandı (2026-11-14).** v2'ye göre farklar: 4. örnek site eklendi (Kekik Atölyesi, e-ticaret,
> çalışan sepet + süzgeç, özel zeytin/lavanta paleti); "Şu an canlıda" şeridine ikinci kart olarak
> "Çok yakında: Yapay zekâ ile sesli sipariş asistanı" eklendi; ana sayfa alt bilgisine yeni hizmet bağlantısı;
> örnek sitelerde ikon kütüphanesi sabit sürüme alındı ve betiklere bütünlük (SRI) kontrolü eklendi.
> Canlıya alma yapılmadı.

## Kullanıcı kararları

1. "Kullandığımız Teknolojiler" şeridi kalkar (araç adları müşteriye bir şey anlatmıyor; Make ve Zapier'i zaten kullanmıyoruz).
2. Yerine **"Şu an canlıda"** gelir, **yalnız bir sistem**: WhatsApp Sipariş Asistanı.
3. Yeni hizmet: **Web Sitesi Oluşturma.**
4. Bu hizmetin kanıtı olarak **birkaç örnek web sitesi** üretilir. Araç: `_skills/website-olusturucu`.

## Ne yapılacak (4 parça)

### A. "Şu an canlıda" şeridi (ana sayfa, hero'nun hemen altı)

- Eski şeridin yeri, zemini ve inceliği korunur (bg `#FAF8F5`, üst-alt ince çizgi). Tam boy bölüm değil.
- İçinde tek, geniş bir kart: solda yeşil yanıp sönen "Canlı" işareti + "WhatsApp Sipariş Asistanı" + tek cümle;
  sağda mevcut `MiniFlow` ile `Mesaj → Sipariş → Panel`.
- Cümle: "Bayilerin WhatsApp'tan yazdığı siparişi anlar, stoğu kontrol eder, panele düşürür."
- Küçük bağlantı: "Benzerini işinize kuralım →" (`#iletisim`).
- Demo adresi herkese açık verilmez (şifreli demo).

### B. Yeni hizmet: Web Sitesi Oluşturma

- Ana sayfa "Hizmetlerimiz" bölümüne 4. kart. Izgara `md:grid-cols-2` (2x2) olur, kartlar eşit boy.
  Kartın üst görseli: küçük bir tarayıcı çerçevesi içinde örnek sitelerin kapakları sırayla geçer (CSS, JS'siz).
  Başlık: "Web Sitesi Oluşturma". Metin: "İşinizi anlatan, hızlı açılan ve müşteriyi WhatsApp'a ya da forma
  yönlendiren modern web siteleri kuruyoruz."
- `src/content/services.ts` içine tam bir hizmet kaydı (`web-sitesi-olusturma`), `types.ts` birleşimine slug.
  Böylece `/hizmetler/web-sitesi-olusturma` sayfası, alt bilgi bağlantısı ve iletişim formundaki seçenek kendiliğinden oluşur.
- `/hizmetler` sayfası: "beş hizmet" → "altı hizmet"; "Hangisiyle başlamalı?" listesine satır:
  "Web sitemiz yok ya da eski; müşteri bizi internette bulamıyor." → web-sitesi-olusturma.

### C. Örnek web siteleri (3 adet, website-olusturucu ile)

Hepsi **uydurma** işletme, gerçek bir firmayı taklit etmez. Her biri farklı tasarım ailesi kullanır ki çeşitlilik görünsün.
Orkeflow'un hedef müşterisine (KOBİ, toptancı, yerel hizmet) yakın sektörler seçildi:

| # | Uydurma işletme | Sektör | Tasarım ailesi (presets.md) | Ana çağrı |
|---|---|---|---|---|
| 1 | Tarlaköy Gıda Toptan | Gıda toptancısı / bayi ağı | A · Organic Tech | "Bayi olmak için yazın" |
| 2 | Kordon Gayrimenkul | Emlak ofisi (İzmir) | B · Midnight Luxe | "Portföyü görüşelim" |
| 3 | Vites Oto Yedek Parça | Yedek parça satıcısı | C · Brutalist Signal | "Parça sor" |

Kurallar:
- Her site tek, kendi kendine yeten HTML: `public/ornekler/<slug>/index.html`. Next.js bunları olduğu gibi sunar.
- Her sitenin en üstünde ince sabit şerit: "Orkeflow örnek tasarımı · Gerçek bir işletme değildir · Benzerini isteyin →"
  (bağlantı `https://orkeflow.com/#iletisim` yerine site içi `/#iletisim`).
- Sahte müşteri yorumu, isimli referans, gerçek marka logosu YOK. Rakam gerekiyorsa yuvarlak ve açıkça tanıtım amaçlı.
- WhatsApp ve form düğmeleri sahte numaraya gitmez: hepsi `/#iletisim` adresine yönlenir.
- Görseller Unsplash'tan gerçek adresler.
- Her site için kapak görüntüsü: 1440x900 ekran görüntüsü → `public/ornekler/<slug>/kapak.jpg` (sıkıştırılmış, ~150 KB altı).

### D. "Örnek Web Siteleri" vitrini

- Ana sayfada "Hizmetlerimiz"in hemen altına küçük bir bölüm (`#ornek-siteler`): başlık "Kurduğumuz siteler nasıl görünür?",
  3 kart (kapak görseli + sektör etiketi + işletme adı + "Siteyi aç ↗" yeni sekmede).
- Aynı vitrin `/hizmetler/web-sitesi-olusturma` sayfasında da kullanılır (tek bileşen, iki yer).
- Kartın altında küçük not: "Örnek tasarımlardır; işletmeler hayalidir."

## Kapsam dışı / açık noktalar

- Sitenin WhatsApp düğmesi hâlâ `90XXXXXXXXXX` yer tutucusunda. Gerçek numara gelince düzeltilmeli.
- Hero'daki "50+ proje", "%340", "1.200+ saat" rakamları doğrulanmalı (bu işin parçası değil).
- Canlıya alma (Netlify) bu işte yapılmaz; kullanıcıya sorulur.

## Uygulama promptu

Aşağıdaki metni yeni bir oturuma olduğu gibi ver:

```text
Proje: Projeler/Orkeflow_Web_Sitesi (Next.js; bu sürüm farklı, kod yazmadan önce AGENTS.md'yi ve
node_modules/next/dist/docs/ içindeki ilgili kısmı oku). Plan: docs/plan-teknoloji-seridi.md (v2). Oku, ona uy.

İş sırası:

1) ÖRNEK SİTELER (önce bunlar, çünkü kapakları ana sayfada kullanılacak)
   - _skills/website-olusturucu/SKILL.md ve references/ altındaki presets.md, sections.md, interactions.md,
     conversion.md dosyalarını oku. Step 1'deki soruları SORMA; cevaplar plandaki tabloda.
   - Üç site üret: public/ornekler/tarlakoy-gida/index.html (Preset A), public/ornekler/kordon-gayrimenkul/index.html
     (Preset B), public/ornekler/vites-yedek-parca/index.html (Preset C). Dil Türkçe. Her biri tek HTML, CDN'ler
     skill'deki gibi.
   - Her sitenin içeriğini sektöre göre gerçekçi yaz (ürün grupları, hizmet bölgesi, çalışma şekli). Sahte yorum,
     isimli referans, gerçek marka logosu koyma. Sosyal kanıt şeridi gerekiyorsa yuvarlak, tanıtım amaçlı rakam.
   - Her sitenin en üstüne sabit ince şerit: "Orkeflow örnek tasarımı · Gerçek bir işletme değildir · Benzerini
     isteyin →" (/#iletisim). Tüm WhatsApp/form/çağrı düğmeleri /#iletisim'e gitsin; wa.me linki ve sahte numara yok.
   - Her siteyi tarayıcıda aç (npm run dev → http://localhost:3000/ornekler/<slug>/index.html): konsol hatası yok,
     animasyonlar çalışıyor, 390px genişlikte taşma yok. 1440x900 ekran görüntüsünü public/ornekler/<slug>/kapak.jpg
     olarak kaydet (150 KB altı).

2) "ŞU AN CANLIDA" ŞERİDİ
   - src/app/(site)/page.tsx bölüm 2'yi (LogoMarquee) sil, import'u kaldır, src/components/landing/logo-marquee.tsx
     dosyasını sil; landing-motion.css'teki .marquee kurallarını başka kullanan yoksa sil.
   - Yerine src/components/landing/live-system.tsx: aynı zemin (bg-[#FAF8F5], border-y border-[#111111]/10),
     py-12 civarı. Tek geniş kart (rounded-2xl, border, bg-white, p-6 md:p-8): sol tarafta emerald yanıp sönen nokta +
     "Şu an canlıda" etiketi, "WhatsApp Sipariş Asistanı" başlığı, plandaki tek cümle, "Benzerini işinize kuralım →"
     (#iletisim); sağda <MiniFlow stops={["Mesaj", "Sipariş", "Panel"]} />. Mobilde alt alta. <Reveal> ile gelsin.

3) YENİ HİZMET: WEB SİTESİ OLUŞTURMA
   - src/content/types.ts ServiceSlug'a "web-sitesi-olusturma" ekle. src/content/services.ts'e diğer kayıtlarla aynı
     derinlikte tam kayıt yaz (summary, usage, pipe, forWhom, problems, examples, humanApproval, deliverables,
     relatedScenarios, faqs). Ton mevcut kayıtlarla aynı; fiyat ve süre sözü verme.
   - /hizmetler sayfası: başlıktaki "beş hizmet" → "altı hizmet"; needs listesine
     "Web sitemiz yok ya da eski; müşteri bizi internette bulamıyor." satırını ekle.
   - Ana sayfa Hizmetlerimiz: ızgarayı md:grid-cols-2 yap, 4. kart ekle. Üst görsel için yeni
     src/components/landing/site-preview.tsx: küçük tarayıcı çerçevesi (3 nokta + adres çubuğu) içinde üç kapak.jpg
     sırayla yumuşak geçişle değişsin (yalnız CSS keyframes, prefers-reduced-motion'da ilk kapakta durur).
     next/image kullan. Başlık ve metin plandaki gibi.

4) ÖRNEK SİTELER VİTRİNİ
   - src/components/landing/sample-sites.tsx: 3 kart (kapak, sektör etiketi, işletme adı, "Siteyi aç ↗" target=_blank
     rel=noopener), altta küçük not "Örnek tasarımlardır; işletmeler hayalidir." Veri dosyanın başında dizi.
   - Ana sayfada Hizmetlerimiz'in hemen altına #ornek-siteler bölümü olarak koy (başlık: "Kurduğumuz siteler nasıl
     görünür?", mevcut etiket/başlık/Reveal dilinde). Aynı bileşeni /hizmetler/[slug] sayfasında yalnız
     web-sitesi-olusturma için göster.

5) KONTROL VE KAYIT
   - npm run lint, npm test (vitest) ve npm run build hatasız geçsin.
   - Ana sayfayı ve /hizmetler/web-sitesi-olusturma sayfasını 1440 ve 390 genişlikte ekran görüntüsüyle kontrol et;
     taşma, boş görsel, kırık bağlantı varsa düzelt.
   - Tek konu = tek commit: (a) örnek siteler, (b) canlı şerit, (c) yeni hizmet + vitrin.
   - Canlıya alma (Netlify deploy) YAPMA; kullanıcıya sor.

Genel: Renkler turuncu #E6531D, koyu #111111, açık #F5F3EE/#FAF8F5. Sayfanın geri kalanına dokunma.
Hiçbir gerçek firmanın adını, logosunu, yorumunu kullanma.
```
