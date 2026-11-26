# Vercel → Cloudflare taşıma planı (2026-11-26)

Durum: 2 ve 3. aşama + otomatik yayın bitti (dal `cloudflare`), canlıya dokunulmadı. Sırada: 4 (Blog Yazarı geçiş günü) ve 5 (alan adı).

## İlerleme (2026-11-26)

- Next 16.3.8 → 16.4.6 (OpenNext 1.20.19 peer: `>=16.4.5`). `@opennextjs/cloudflare` 1.20.19, `wrangler` 4.168.0.
- `wrangler.jsonc` (worker `orkeflow-website`, `nodejs_compat`, ASSETS, IMAGES bağlaması), `open-next.config.ts`
  (static assets incremental cache: her sayfa build'de üretiliyor, ISR yok).
- Blog: `scripts/blog-index.mjs` build'de `src/content/blog-index.generated.json` yazar, `posts.ts` onu import eder.
  Doğrulama ve kapak kontrolü aynı, yine build'i durdurur. `loadPosts(dir)` testler için duruyor.
- OG görselleri: `scripts/og-assets.mjs` amblem + Barlow'u base64 modüle gömer (`src/lib/og-assets.ts`).
- `public/_headers`: doğrudan sunulan dosyalara güvenlik başlıkları ve `/media`, `/brand`, `/_next/static` önbelleği.
- Hız sınırı anahtarı önce `cf-connecting-ip` okur (+ test).
- Ölçüm: Worker gzip 2.3 MB → ücretsiz plan (3 MB) yetiyor.
- Yerel `wrangler dev` taraması: tüm sayfalar, sitemap'teki her adres, yönlendirmeler, 404, RSS, OG görselleri,
  görsel küçültme, video, başlıklar tamam. Testler 100/100, typecheck temiz.
- Kalan: video aralık isteği (Safari) Cloudflare'de doğrulanacak; form gerçek gönderimi workers.dev'de denenecek.

### 3. aşama (2026-11-26)
- Cloudflare hesabı: seccat.aygun76@gmail.com, account id `9e003923de7b20a6584d6fe4eeb32cf4`,
  workers.dev alt alan adı `orkeflow-website`. Deneme adresi: https://orkeflow-website.orkeflow-website.workers.dev
  (`NEXT_PUBLIC_SITE_ENV=preview`, robots kapalı).
- Worker gizli değerleri (`wrangler secret bulk`): LEAD_DELIVERY=gmail, LEAD_EMAIL_FROM, LEAD_EMAIL_TO=yok,
  GMAIL_TOKEN_JSON (`_knowledge/credentials/oauth/gmail-orkeflow-token.json`, info@, refresh çalışıyor),
  NOTION_TOKEN (= master.env `NOTION_API_TOKEN`; `NOTION_TOKEN` satırı çalışmıyor), NOTION_TALEPLER_DB_ID.
- Canlı deneme: sitemap'teki her adres 200, yönlendirmeler 308, 404'ler doğru, OG görselleri, görsel küçültme (webp).
- Video: Cloudflare dosya katmanı Range'e 200 dönüyordu (Safari/iPhone oynatmaz). `cloudflare/worker.mjs` +
  `cloudflare/range.mjs` ile /media/* Worker'dan 206 dönüyor (`run_worker_first`). Doğrulandı.
- Form: gerçek gönderim 201 `delivered`, mail info@ gelen kutusunda, Notion satırı oluştu ve arşivlendi.
- Otomatik yayın: Workers Builds API'si OAuth ile kapalı → GitHub Actions (`.github/workflows/cloudflare.yml`):
  main → `wrangler deploy`, diğer dallar → `wrangler versions upload --preview-alias <dal>`, "Cloudflare"
  commit status'u. Gerekli: repo secret `CLOUDFLARE_API_TOKEN` ("Edit Cloudflare Workers" şablonu).
- Blog Yazarı: `ONIZLEME_BAGLAMI` / `ONIZLEME_ADRESI` ayarlanabilir (yerel commit 88a760b, push ve Railway
  yayını geçiş günü). Geçişte Railway: ONIZLEME_BAGLAMI=Cloudflare,
  ONIZLEME_ADRESI=https://blog-taslak-orkeflow-website.orkeflow-website.workers.dev, VERCEL_BYPASS_SECRET boş.

- Otomatik yayın canlı denendi (2026-11-26): repo secret CLOUDFLARE_API_TOKEN (token "orkeflow-website GitHub yayin",
  Edit Cloudflare Workers şablonu, süresiz; master.env'de de var). `cloudflare` dalı → https://cloudflare-orkeflow-website.orkeflow-website.workers.dev,
  "Cloudflare" status success. main'e birleşince `wrangler deploy` canlı Worker'ı günceller (alan adı bağlanmadan önce birleştirme).

Kararlar (kullanıcı cevap vermeden varsayılan): ücretsiz plan yetiyor; önizleme şifresiz + noindex (öneri).

## Bugünkü durum (incelendi)

- Next.js 16.3.8, App Router. Sayfalar build'de üretiliyor, blog yazıları `src/content/blog/*.json` (4 yazı).
- Sunucu tarafı: `api/lead` (Gmail API + Notion, `fetch` ile), `api/abonelik/cik`, iki OG görseli route'u.
- Node'a bağlı noktalar: OG route'ları istek anında `node:fs` ile font + amblem okuyor;
  `lib/lead/delivery.ts` "file" modu `node:fs` kullanıyor (üretimde zaten gmail); `lib/lead/guard.ts`
  hız sınırı bellekte tutuluyor.
- `next/image` kullanılıyor (optimizasyon Vercel'de).
- `public/` 25 MB (videolar dahil).
- Alan adı GoDaddy'de, NS `ns23/ns24.domaincontrol.com`. Kayıtlar:
  - `@` A 216.198.79.1 (Vercel), `www` CNAME `…vercel-dns-017.com`
  - `demo` CNAME `fb2k70c1.up.railway.app` (Railway, demo sunucusu) + Railway doğrulama TXT'si olabilir
  - MX `smtp.google.com` (info@ Google Workspace)
  - SPF `v=spf1 include:dc-bdaca08905._spfm.orkeflow.com ~all` → GoDaddy'nin kendi barındırdığı alt kayıt
  - `google-site-verification` TXT (Search Console), `google._domainkey` DKIM, `_dmarc` (rua GoDaddy adresi)
  - Bing doğrulaması: kontrol edilecek (CNAME ya da meta etiket)
- Vercel'e bağlı başka iş: **Orkeflow Blog Yazarı** (Railway). `blog-taslak` dalının Vercel önizleme
  adresini (`orkeflow-website-git-blog-taslak-orke-flow.vercel.app`), GitHub commit status
  `context == "Vercel"` ve `VERCEL_BYPASS_SECRET` kullanıyor (`config.py`, `yayin.py`).

## Hedef

Cloudflare Workers + `@opennextjs/cloudflare` adaptörü, GitHub'a bağlı Workers Builds (main → canlı,
diğer dallar → önizleme adresi). Alan adı ayarları Cloudflare'e taşınır (ücretsiz plan).
Cloudflare Pages değil Workers: Next.js için güncel ve önerilen yol bu.

## Aşamalar

### 1. Hazırlık (canlıya dokunmaz)
1. Kullanıcı Cloudflare hesabı açar (info@orkeflow.com ile). Gerekirse Workers Paid ($5/ay):
   ücretsiz planda sıkıştırılmış Worker sınırı 3 MB, Next 16 uygulaması aşabilir. Build sonrası ölçülür.
2. GoDaddy'deki tüm kayıtların tam listesi alınır (panelden ekran ya da dışa aktarma), `_spfm`
   alt kaydının içeriği dahil.

### 2. Kodu Cloudflare'e uyumlu yap (ayrı dal: `cloudflare`)
1. `@opennextjs/cloudflare` + `wrangler` sabit sürümle eklenir, `open-next.config.ts` ve
   `wrangler.jsonc` (`nodejs_compat`, assets bağlaması) yazılır. Önce adaptörün Next 16.3 desteği doğrulanır.
2. OG route'ları: `node:fs` okuması kaldırılır; font ve amblem build'de gömülür (import / `fetch(new URL(..., import.meta.url))`)
   ya da route'lar statik üretilir (`generateStaticParams` + `dynamic = "force-static"`).
3. Blog: `posts.ts` modül seviyesinde fs okuyor; sayfalar statik olduğu için build'de çalışır.
   Worker'da çalışma anında fs'e düşmediği test edilir; düşerse yazılar build'de bir JSON modüle derlenir.
4. `next/image`: Cloudflare Images bağlaması ya da `unoptimized: true`. Görseller zaten küçükse ikinci yol.
5. Hız sınırı: bellek içi sınır Worker'da örnek başına kalır, zayıflar. Cloudflare WAF hız kuralı
   (`/api/lead` için) eklenir; koddaki sınır yedek olarak kalır.
6. Ortam değişkenleri Cloudflare'e taşınır: `NEXT_PUBLIC_*` build değişkeni, `GMAIL_TOKEN_JSON`,
   `NOTION_TOKEN`, `LEAD_*` gizli değer. Kaynak: `_knowledge/credentials/master.env` (Vercel MCP değerleri çözmez).
7. `vitest` + `npm run build` + `opennextjs-cloudflare preview` ile yerelde dene.

### 3. Deneme yayını (`*.workers.dev`, canlıya dokunmaz)
1. Workers Builds GitHub'a bağlanır, `cloudflare` dalı önizleme adresinde açılır.
2. Kontrol: tüm sayfalar, yönlendirmeler (`/iletisim`, `/kaynaklar/*`), güvenlik başlıkları, OG görselleri,
   sitemap/robots, videolar, iletişim formu (gerçek gönderim, Gmail + Notion satırı), abonelikten çık.
3. `qa:screens` / `qa:flows` bu adrese karşı koşulur.

### 4. Blog Yazarı'nı uyarlama
1. `ONIZLEME_ADRESI`: Workers önizleme adresi (`blog-taslak-<worker>.<hesap>.workers.dev` biçimi).
2. `onizleme()`: Workers Builds commit status yerine GitHub check-run yazar → `/commits/{sha}/check-runs`
   okunur, isim eşleştirmesi Cloudflare'e göre yapılır. Testler güncellenir.
3. Önizleme koruması: Vercel bypass yerine ya önizleme açık + `noindex` (site zaten
   `NEXT_PUBLIC_SITE_ENV=preview` iken indekslemiyor) ya da Cloudflare Access servis anahtarı.
   Öneri: açık + noindex, en sade yol.
4. Railway'e yeniden yayın, bir taslakla uçtan uca deneme.

### 5. Alan adını Cloudflare'e geçirme (kısa kesinti riski, sakin bir saatte)
1. Cloudflare'de site eklenir, kayıtlar otomatik taranır; eksikler elle eklenir:
   MX, DKIM, DMARC, Google doğrulama TXT, Bing kaydı, `demo` CNAME (**DNS only / gri bulut**, Railway kendi sertifikasını alıyor), Railway doğrulama TXT'si.
2. SPF: GoDaddy'nin `_spfm` alt kaydı taşınmaz → `v=spf1 include:_spf.google.com ~all` olarak yeniden yazılır
   (Google Workspace + Gmail API gönderimi için yeterli; `_spfm` içeriği kontrol edilip başka kaynak varsa eklenir).
3. `orkeflow.com` ve `www` Worker'a özel alan adı olarak bağlanır (www → kök yönlendirme korunur).
4. GoDaddy'de ad sunucuları Cloudflare'inkilerle değiştirilir. GoDaddy'de DNSSEC açıksa önce kapatılır.
5. Yayılma birkaç saat sürebilir; bu sürede iki taraf da aynı siteyi gösterdiği için ziyaretçi fark etmez.

### 6. Doğrulama (geçişten sonra)
- Site, form, `demo.orkeflow.com`, info@ gelen ve giden posta (Gmail'de SPF/DKIM/DMARC "PASS"),
  Search Console ve Bing doğrulaması, Akıllı Watchdog sabah raporu temiz.

### 7. Kapanış (1 hafta sonra)
- Vercel projesi duraklatılır, bir hafta daha sorun yoksa silinir (kullanıcı onayıyla).
- Hafıza notları güncellenir: `orkeflow-site-vercel`, `vercel-commit-yazari-engeli`, `orkeflow-blog-yazari`.

## Geri dönüş
- 5. aşamaya kadar canlıya dokunulmaz. 5'ten sonra sorun çıkarsa GoDaddy'de ad sunucuları eski haline
  döndürülür; Vercel projesi 7. aşamaya kadar çalışır durumda bekler.

## Açık sorular (kullanıcıya)
- Taşıma sebebi (maliyet mi, hız mı)? Gerekirse $5/ay Workers Paid kabul mü?
- Blog taslak önizlemesi şifresiz (ama Google'a kapalı) olabilir mi?
