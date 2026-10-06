# Orkeflow web sitesi

Orkeflow yapay zekâ ve otomasyon ajansının çok sayfalı Türkçe web sitesi. `prd.md` içindeki P0 ve P1 kapsamını uygular. Uygulama proje kökündedir; marka kiti (logo, film, önizleme sayfası ve üretim betikleri) değiştirilmeden `brand/` klasöründe durur.

- **Altyapı:** Next.js 16.3.8 (App Router, Turbopack), React 19.2, TypeScript, Tailwind CSS 4
- **Node:** 22.12 veya üzeri (geliştirme Node 25.8 ile yapıldı)
- **Dil:** Türkçe (`<html lang="tr">`)

## Hızlı başlangıç

```bash
npm install
cp .env.example .env.local   # değerleri doldurun; boş bırakılanlar sitede gizlenir
npm run dev                  # http://localhost:3000
```

Üretim derlemesi:

```bash
npm run build
npm start                    # http://localhost:3000
```

Kalite kontrolleri:

```bash
npm run typecheck
npm run lint
npm run qa:flows -- --base http://localhost:3000                  # geliştirme (dosya teslimatı)
npm run qa:flows -- --base http://localhost:3000 --delivery none  # teslimatı yapılandırılmamış üretim
npm run qa:screens -- --base http://localhost:3000 --out qa-output --paths /,/hizmetler --widths 320,375,768,1024,1440
```

QA betikleri `playwright-core` ile bilgisayarda kurulu Microsoft Edge'i kullanır (`--channel chrome` ile Chrome). Tarayıcı indirmez.

## Rotalar

| Rota | İçerik |
|---|---|
| `/` | Değer önerisi, tanıtım filmi, iş yükü defteri, hizmetler, etkileşimli örnek, örnek senaryolar, süreç, kontrol, zaman hesaplayıcısı, SSS, iletişim çağrısı |
| `/hizmetler` | Hizmet listesi ve “Hangisiyle başlamalı?” yönlendirmesi |
| `/hizmetler/yapay-zeka-ajanlari` | Hizmet detayı |
| `/hizmetler/is-akisi-otomasyonu` | Hizmet detayı |
| `/hizmetler/entegrasyonlar` | Hizmet detayı |
| `/hizmetler/raporlama` | Hizmet detayı |
| `/hizmetler/surec-danismanligi` | Hizmet detayı |
| `/cozumler` | Örnek senaryolar; ekip ve hizmet filtresi (`?ekip=&hizmet=`) |
| `/cozumler/satis-ve-crm` | Örnek senaryo + etkileşimli örnek |
| `/cozumler/musteri-destegi` | Örnek senaryo + etkileşimli örnek |
| `/cozumler/e-ticaret` | Örnek senaryo + etkileşimli örnek |
| `/cozumler/operasyon-ve-raporlama` | Örnek senaryo |
| `/yaklasimimiz` | Beş aşama: sizden beklenen girdi ve çıktı |
| `/hakkimizda` | Yaklaşım ve çalışma ilkeleri (ekip bölümü veri girilince görünür) |
| `/kaynaklar` | Yazı listesi; konu filtresi ve arama (`?konu=&ara=`) |
| `/kaynaklar/[slug]` | Üç yayımlanmış yazı; taslaklar 404 döner |
| `/iletisim` | Proje talep formu (`?hizmet=` ile hizmet önceden seçilir) |
| `/gizlilik`, `/cerezler` | Taslak notlu bilgilendirme ve çerez tercihleri |
| `/api/lead` | Form sunucu uç noktası (POST) |
| `/sitemap.xml`, `/robots.txt`, `/opengraph-image` | SEO ve paylaşım görseli |
| Bilinmeyen adresler | Özel 404 sayfası |

## Proje yapısı

```
Orkeflow website/
├─ src/
│  ├─ app/            Rotalar, API uç noktası, globals.css (tokenlar), components.css
│  ├─ components/     Bileşenler (BrandLogo, SiteHeader, MobileMenu, HeroFilm, WorkflowExample, TimeEstimator, Faq, LeadForm, ArticleLayout…)
│  ├─ content/        Tipli içerik: hizmetler, senaryolar, yazılar, ana sayfa, hakkımızda
│  └─ lib/            Site yapılandırması, SEO, ölçüm, form doğrulama ve teslimat
├─ public/
│  ├─ brand/          Logo SVG'leri ve amblem (brand/output'tan birebir kopya)
│  ├─ media/          Tanıtım filmi MP4 ve posteri (birebir kopya)
│  └─ favicon.*       Favicon dosyaları
├─ scripts/           sync-brand, qa-screens, qa-flows (Node)
├─ brand/             Marka kiti: değiştirilmeden korunur
│  ├─ index.html      Marka önizleme sayfası (tarayıcıda doğrudan açılır)
│  ├─ output/         Kaynak logo, amblem, favicon, film ve poster dosyaları
│  ├─ scripts/        build_brand.py, package_brand.py (Python)
│  ├─ README.md       Marka kimliği ve yeniden üretim rehberi
│  ├─ PROMPTLAR.md    Logo ve film üretim promptları
│  ├─ requirements.txt
│  └─ orkeflow-brand-kit.zip
├─ .claude/          Claude Code proje ayarları
│  ├─ CLAUDE.md       Proje talimatları (AGENTS.md'yi içe alır)
│  ├─ AGENTS.md       Next.js 16 ajan kuralları
│  └─ skills/         Bu projede kullanılan skill'ler: frontend-design, impeccable,
│                     design-taste-frontend-v1, imagegen-frontend-web, using-superpowers
├─ .impeccable/       Tasarım yönü sözleşmesi ve inceleme kayıtları
├─ prd.md             Ürün gereksinimleri
├─ PRODUCT.md         Ürün bilgileri özeti
├─ DESIGN.md          Tasarım sistemi (tokenlar ve kurallar)
├─ .env.example       Ortam değişkenleri ve açıklamaları
└─ package.json, next.config.ts, tsconfig.json, eslint.config.mjs, postcss.config.mjs
```

`.claude/skills/` altındaki skill'ler kişisel kurulumdan kopyalanmıştır; projeyi açan herkes aynı tasarım kurallarıyla çalışır. Aynı adlı kişisel skill'ler de kuruluysa Claude Code listesinde iki kez görünebilirler. Next.js 16, bir AI ajanı `next dev` çalıştırdığında kökte `AGENTS.md`/`CLAUDE.md` bulamazsa bunları yeniden oluşturur; böyle bir durumda kökte oluşan kopyalar silinebilir, güncel talimatlar `.claude/` altındadır.

Marka kitinin Python ortamı `brand/.venv` altındadır. Marka dosyalarını yeniden üretmek için `brand/` klasöründen çalıştırın:

```powershell
cd brand
.\.venv\Scripts\python.exe scripts\build_brand.py
.\.venv\Scripts\python.exe scripts\package_brand.py
cd ..
npm run sync:brand
```

## Marka varlıkları

`npm run sync:brand`, `brand/output/` içindeki zorunlu dosyaları adlarını ve içeriklerini değiştirmeden `public/` altına kopyalar. Eksik dosya olursa yerine başka dosya koymaz, uyarı verir.

| Kaynak | Web yolu | Kullanım |
|---|---|---|
| `brand/output/orkeflow-logo-dark.svg` | `/brand/orkeflow-logo-dark.svg` | Header, footer, mobil menü, paylaşım görseli |
| `brand/output/orkeflow-logo-light.svg`, `-white.svg`, `-black.svg` | `/brand/…` | Açık zemin ve tek renk kullanımlar için hazır |
| `brand/output/orkeflow-mark.svg` | `/brand/orkeflow-mark.svg` | Etkileşimli örnekteki ajan düğümü, iş yükü satırları, hakkımızda |
| `brand/output/orkeflow-logo-transparent.png` | `/brand/orkeflow-logo-transparent.png` | Yapılandırılmış veri logosu |
| `brand/output/favicon.svg`, `favicon.png` | `/favicon.svg`, `/favicon.png` | Tarayıcı ikonları |
| `brand/output/orkeflow-hero-1080p.mp4` | `/media/orkeflow-hero-1080p.mp4` | Ana sayfa filmi |
| `brand/output/orkeflow-hero-poster.jpg` | `/media/orkeflow-hero-poster.jpg` | Film posteri ve hata durumu |

Köken: Sitede yayımlanan raster dosyaların (logo PNG, favicon PNG, film posteri) hepsi marka kitinden birebir kopyadır; nasıl üretildikleri `brand/README.md`, `brand/PROMPTLAR.md` ve `brand/scripts/build_brand.py` içinde anlatılır (Python/Pillow ve FFmpeg ile programlı üretim, görsel üretim modeli kullanılmadı). PRD kaynak içeriklerin korunmasını istediği için bu dosyalara ek metadata gömülmedi. Paylaşım görseli (`/opengraph-image`) derleme sırasında `src/app/opengraph-image.tsx` koduyla logo SVG'si ve marka renklerinden üretilir. Sitede başka fotoğraf veya üretilmiş görsel yoktur.

Film kuralları: ayrı 16:9 çerçeve, `object-fit: contain`, üzerine yazı veya düğme yok; film sessiz ve döngülü olarak otomatik oynar. Görünür alandan veya sekmeden çıkınca durur. Yüklenemezse poster kalır, “Tekrar dene” ve “Video dosyasını aç” seçenekleri çıkar.

4 Ekim 2026 video kalite güncellemesi: `brand/output/orkeflow-hero-4k-60fps.mp4` kaynak çizimlerden yeniden üretilmiş 4K/60 fps ana dosyadır. Siteye sunulan `public/media/orkeflow-hero-1080p.mp4`, bu kaynaktan türetilmiş 1080p/60 fps sürümdür. İnce çizgiler ve yazılar supersampling ile temizlenir; kareler doğal 60 fps olarak hesaplanır. Logo, sahne içeriği ve 12 saniyelik döngü korunur. Önceki video `brand/output/previous/` altında yedeklidir. Yalnızca film için `brand/.venv/Scripts/python.exe brand/scripts/render_video_hq.py`, ardından `npm run sync:brand` çalıştırın. Film ve poster URL'leri eski önbellek kopyalarını atlamak için birlikte sürümlenir. İki MP4'ün decode/kare kontrolleri `brand/output/video-hq-validation.json` içindedir.

Tipografi: Barlow (OFL, Türkçe destekli, Bahnschrift'e yakın DIN ailesi) `next/font` ile sitenin kendi sunucusundan yüklenir; Bahnschrift yedek olarak tanımlıdır. Font dosyası projeye elle eklenmedi.

## İçerik düzenleme

Bütün metinler `src/content/` altındaki TypeScript dosyalarındadır; bileşenlere dağılmış metin yoktur.

- **Hizmet:** `services.ts`. Alanlar: `slug`, `name`, `summary`, `usage`, `pipe`, `forWhom`, `problems`, `examples` (girdi/işlem/çıktı), `humanApproval`, `deliverables`, `relatedScenarios`, `faqs`.
- **Senaryo:** `scenarios.ts`. Her senaryo `isExample: true` taşır ve sitede “Örnek senaryo” etiketiyle gösterilir. Gerçek bir vaka çalışması eklenecekse ayrı bir model açılmalıdır.
- **Yazı:** `articles.ts`. `status: "draft"` olan yazılar listede, sitemap'te ve rotalarda yer almaz. `author` ve `publishedAt` yalnızca doğrulanmış bilgi varsa doldurulur; boşken sayfada gösterilmez.
- **Ana sayfa, süreç, SSS, etkileşimli örnek talepleri:** `home.ts`.
- **Ekip:** `about.ts` içindeki `team` dizisi boşken ekip bölümü görünmez. Gerçek bilgiler girildiğinde otomatik çıkar.

Yeni bir hizmet veya senaryo eklerken `types.ts` içindeki `ServiceSlug` / `ScenarioSlug` birliğine de ekleyin; TypeScript eksik alanları gösterir. Rotalar, sitemap ve form seçenekleri içerikten otomatik üretilir.

## Ortam değişkenleri

Tam liste ve açıklamalar `.env.example` dosyasındadır. Özet:

| Değişken | Ne işe yarar | Boşken |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical, sitemap, yapılandırılmış veri | `http://localhost:3000` kullanılır, site indekslenmez |
| `NEXT_PUBLIC_SITE_ENV` | `production` olunca indekslemeye izin verilir | Önizleme sayılır: `noindex` ve `Disallow: /` |
| `NEXT_PUBLIC_CONTACT_*`, `NEXT_PUBLIC_SOCIAL_*` | Footer ve iletişim sayfasındaki kanallar | İlgili satır hiç gösterilmez |
| `NEXT_PUBLIC_COMPANY_LEGAL_NAME`, `NEXT_PUBLIC_LEGAL_TEXTS_APPROVED` | Yasal sayfalar | “Taslak bilgilendirme” notu görünür |
| `NEXT_PUBLIC_ANALYTICS_ENABLED` | Çerez bandı ve ölçüm olayları | Ölçüm kapalı, çerez yazılmaz |
| `LEAD_DELIVERY` ve ilgili anahtarlar | Form teslimatı | Geliştirmede yerel dosya, üretimde teslimat kapalı |

`NEXT_PUBLIC_` ile başlayan değişkenler tarayıcı paketine girer. Form anahtarları (`LEAD_*`, `RESEND_API_KEY`) yalnızca sunucuda okunur; derlenmiş istemci paketinde bulunmadıkları kontrol edildi.

## Proje formu ve veri akışı

1. Tarayıcı ve sunucu aynı doğrulama kurallarını kullanır (`src/lib/lead/schema.ts`).
2. `/api/lead` sırasıyla şunları yapar: içerik türü ve 16 KB boyut sınırı, IP başına 10 dakikada 5 istek, gizli alan (honeypot) ve 2 saniyeden kısa doldurma kontrolü, alan doğrulaması, idempotency anahtarıyla yinelenen kayıt kontrolü, teslimat.
3. Her talep `ORK-YYYYAAGG-XXXXXX` biçiminde bir talep kimliği alır.
4. Başarı mesajı yalnızca adaptör kaydı veya teslimatı doğruladığında gösterilir:
   - `file`: `.data/leads.jsonl` dosyasına satır eklenir (geliştirme varsayılanı, dosya git dışında).
   - `webhook`: gövde HMAC-SHA256 ile imzalanır, `Idempotency-Key` gönderilir; yalnızca 2xx yanıt teslim sayılır.
   - `resend`: e-posta gönderilir; sağlayıcı mesaj kimliği döndürmezse başarısız sayılır.
5. Teslimat yapılandırılmamışsa (üretimde `LEAD_DELIVERY` boş) form üstünde uyarı görünür, gönderim 503 döner, girilen bilgiler sayfada kalır.
6. Sağlayıcı hatasında 502 döner, bilgiler korunur, aynı idempotency anahtarıyla güvenle yeniden denenebilir.
7. Sunucu logları yalnızca talep kimliği, adaptör ve sonuç kodu içerir; ad, e-posta, telefon veya ihtiyaç metni loglanmaz.

Sınırlama: oran sınırlama ve yinelenen istek hafızası sunucu örneği başınadır. Birden çok örnekli veya sunucusuz bir barındırmada bunları paylaşılan bir depoya (ör. Redis) taşıyın.

Webhook alıcısında imza doğrulama örneği (Node):

```js
const expected = "sha256=" + crypto.createHmac("sha256", process.env.LEAD_WEBHOOK_SECRET).update(rawBody).digest("hex");
if (req.headers["x-orkeflow-signature"] !== expected) return res.status(401).end();
```

## Ölçüm

Olay sözleşmesi `src/lib/analytics.ts` içindedir: `cta_project_click`, `service_view`, `scenario_view`, `video_play`, `workflow_example_complete`, `estimator_complete`, `lead_form_start`, `lead_form_submit_success`, `lead_form_submit_error`. Olaylar yalnızca izin verilen anahtarları (`source`, `service`, `scenario`, `sample`, `error`) taşır; kişisel veri gönderilmez. Ölçüm varsayılan olarak kapalıdır ve üçüncü taraf betik yüklenmez. Bir sağlayıcı seçildiğinde `NEXT_PUBLIC_ANALYTICS_ENABLED=true` ile çerez bandı açılır, olaylar onaydan sonra `window.dataLayer` dizisine yazılır; sağlayıcı betiği bu diziyi okuyacak şekilde eklenmelidir. Reddetme ve sonradan değiştirme `/cerezler` sayfasında çalışır.

## Panel (Supabase)

`/giris` ile girilen, rol bazlı (`owner`, `team`, `client`) iç panel. Pazarlama sitesi panel olmadan da çalışır: Supabase değişkenleri boşken `/giris` "Panel henüz yapılandırılmadı" der.

| Rota | Kim açar |
|---|---|
| `/giris` | Herkes (şifre sıfırlama isteği de buradan). Giriş yapmış kullanıcı kendi panel ana sayfasına yönlendirilir: `owner` ve `team` için `/panel/agents`, `client` için `/panel/musteri` |
| `/panel` | Giriş yapmış herkes; role göre yönlendirir |
| `/panel/agents` | `owner` ve `team`; yanlış rolle girmiş kullanıcı 404 alır |
| `/api/panel/agents` | `owner` ve `team`; giriş yapmamış olan ve yanlış rolde olan 404 (JSON) alır |
| `/panel/musteri` | `client`; yalnızca kendi organizasyonunun projeleri. Yanlış rol 404 alır |
| `/panel/ekip` | Yalnızca `owner`: davet ve rol değişikliği. Yalnızca `team` ve `client` rolleri verilir; `owner` rolü panelden atanamaz ve başka bir `owner`'ın rolü değiştirilemez. Yanlış rol 404 alır |
| `/panel/sifre` | Giriş yapmış herkes |
| `/auth/confirm` | Davet ve şifre sıfırlama bağlantılarının açıldığı adres. Sayfa açılınca hiçbir şey doğrulanmaz: "Devam et" düğmesine basılınca bağlantı doğrulanır ve oturum açılır |

Giriş yapmamış kullanıcı `/panel*` sayfalarında `/giris?next=` adresine yönlendirilir (yalnızca API 404 döner). 404'ü yalnızca giriş yapmış ama yetkisiz rolde olan kullanıcı alır; böylece sayfanın varlığı da gizlenir. Panel sayfaları `noindex`'tir; `robots.txt` `/panel`, `/giris`, `/auth/` ve `/api/` yollarını dışarıda bırakır, sitemap'te yer almaz.

### Kurulum (bir kez)

Docker kurulu olmadığı için yerel Supabase çalıştırılmaz; uzak bir Supabase projesi kullanılır.

1. supabase.com'da bir proje oluşturun.
2. `.env.local` dosyasına şu değerleri girin: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SEED_PASSWORD` (en az 12 karakter) ve `SEED_ALLOW_PROJECT_REF=<proje kimliği>`. `db:seed` yalnızca `SEED_ALLOW_PROJECT_REF`, `NEXT_PUBLIC_SUPABASE_URL` içindeki proje kimliğine (`https://<ref>.supabase.co`) birebir eşitse çalışır; farklıysa hiçbir şeye dokunmadan durur. `NEXT_PUBLIC_SITE_ENV=production` iken de çalışmaz.
3. Terminalde `npx supabase login` ve `npx supabase link --project-ref <ref>` komutlarını çalıştırın.
4. Supabase dashboard ayarları:
   - **Authentication → Sign In / Providers → Email:** "Allow new users to sign up" kapalı olmalı. Hesapları yalnızca `owner` davet eder.
   - **Authentication → URL Configuration:** Site URL `http://localhost:3000` (üretimde gerçek alan adı). **Redirect URLs** listesine `/auth/confirm` adresini ekleyin: `http://localhost:3000/auth/confirm` ve üretimde `https://<alan-adı>/auth/confirm`.
   - **Authentication → Email Templates:** bağlantıları `token_hash` biçimine çevirin.
     - **Invite user:** `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/panel/sifre`
     - **Reset password:** `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/panel/sifre`
   - **Secure password change** seçeneğini açmanız önerilir.

E-posta şablonları ücretsiz planda yalnızca özel SMTP ile değiştirilebilir. Özel SMTP (ör. Resend), **Authentication → SMTP Settings** bölümünden yapılandırılır; yapılandırılana kadar Supabase varsayılan şablonları kalır; bu şablonların bağlantısı `/auth/confirm` rotasına gelmez, bu yüzden davet ve şifre sıfırlama e-postalarındaki bağlantılar çalışmaz. Şablonları yukarıdaki `token_hash` bağlantılarıyla değiştirmek bu yüzden zorunludur; özel SMTP olmadan değiştirilemiyorsa önce SMTP'yi bağlayın.

Bağlantı adımı: e-postadaki bağlantı `/auth/confirm?token_hash=…&type=…&next=…` adresine gider (şablon bağlantıları bu yüzden değişmez). Bu adres yalnızca bir "Bağlantıyı onaylayın" sayfası gösterir; bağlantı kişi "Devam et" düğmesine basınca doğrulanır. E-posta güvenlik tarayıcıları ve bağlantı önizlemeleri adresleri önceden açtığı için, doğrulama sayfa açılırken yapılsaydı tek kullanımlık bağlantı kişi tıklamadan harcanırdı. Geçersiz, süresi dolmuş veya zaten kullanılmış bağlantı `/giris?error=link` sayfasına düşer.

Süresi dolan davet: `/panel/ekip` sayfasında aynı e-postayla "Davet gönder" formunu yeniden gönderin. Hesap henüz onaylanmamışsa davet yeniden gönderilir ("Davet yeniden gönderildi."); hiçbir kayıt eklenmez veya silinir, rol ve organizasyon ilk davettekiyle kalır (değiştirmek için kişinin rol formunu kullanın). Hesabı onaylamış veya bir kez giriş yapmış kullanıcı için "Bu e-posta zaten kayıtlı." yanıtı döner; şifresini unutmuşsa giriş sayfasındaki "Şifremi unuttum" kullanılır.

Şifre değiştirme (`/panel/sifre`): normal bir oturumda mevcut şifre istenir. Şifre doğrulandıktan sonra aynı hesap için yeni oturum kurulur; böylece **Secure password change** açıkken 24 saatten eski oturumlarda da şifre değiştirilebilir. Davet veya şifre sıfırlama bağlantısıyla açılan oturumda, bağlantıdan sonraki 15 dakika içinde mevcut şifre sorulmaz.

### Komutlar

```
npm run db:push     # migration'ları bağlı projeye uygular
npm run db:types    # src/lib/supabase/database.types.ts dosyasını yeniden üretir
npm run db:seed     # demo hesaplar: owner@ / team@ / client@ / client2@orkeflow.test (şifre: SEED_PASSWORD)
npm test            # birim testleri
npm run test:rls    # RLS testleri (bağlı projeye karşı)
npm run qa:flows    # tarayıcı akışları; SEED_PASSWORD varsa rol erişimi de test edilir
npm run agent:learn # graphify-out/graph.json içeriğini Graf ajanına öğretir
```

**Ajan yetenekleri.** Owner ve team `/panel/agents` sayfasından yeni ajan ekler (ilk boş masaya oturur) ve bir ajana yetenek verir. Yeteneğin kaynağı bir GitHub reposu ya da GitHub'daki bir `.md` dosyasıdır; sunucu yalnızca GitHub'dan README'yi (ya da o dosyayı) okur, başlığını ve bölümlerini ajanın hafızasına yazar ve yeteneği "Öğrendi" yapar. "Öğret" düğmesi kaynağı yeniden okur. `learn_via = 'graphify'` olan yetenekler (Graf'ın graphify'ı) panelden öğretilmez, hafızaları yalnızca aşağıdaki yerel çalıştırmayla değişir. Bir ajanın yetenekleri `agent_skills` tablosunda, yetenekten öğrendikleri `memories` içinde `<skill_key>:<konu>` anahtarlarıyla durur ve `/panel/agents` altında "Yetenekler" bölümünde görünür. Graf ajanına graphify ([Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify), Apache-2.0) verilmiştir. Öğretmek için graphify kurulur (`uv tool install graphifyy`, `pipx install graphifyy` ya da `pip install --user graphifyy`; son durumda `graphify` PATH'te olmayabilir, Windows'ta `%APPDATA%\Python\Python3xx\Scripts` altındadır), repo kökünde `graphify extract . --code-only` çalıştırılır (yalnızca yerel AST, API anahtarı gerekmez, içerik dışarı gitmez), ardından `npm run agent:learn` en çok bağlantılı kavramları Graf'ın hafızasına yazar ve yeteneği "Öğrendi" yapar. `graphify-out/` git'e girmez.

`db:seed` demo verisini ve demo şifrelerini yeniden kurar; QA veya el ile deneme bir şifreyi değiştirdiyse bunu çalıştırmak hesapları ilk haline döndürür. `qa:flows` `.env.local` dosyasını kendisi okur; şifreyi yazdırmaz.

Yetki üç katmanda uygulanır: sayfa/handler'larda `src/lib/auth/dal.ts`, veride RLS (`supabase/migrations`), menüde `panelNavFor`. Menüyü gizlemek tek başına koruma değildir; yeni bir korumalı sayfa ya da handler ilk satırında `requireRole` veya `userWithRole` çağırmalıdır.

## Yapılan kontroller (3 Ekim 2026)

| Kontrol | Sonuç |
|---|---|
| `npm run typecheck` | Hatasız |
| `npm run lint` | Hatasız |
| `npm run build` | Başarılı, uyarısız; 27 sayfa statik/SSG, `/iletisim` ve `/api/lead` dinamik |
| Rota taraması: 21 rota × 320/375/768/1024/1440 px | Yatay taşma yok, konsol hatası yok, tüm durumlar 200 |
| Bilinmeyen sayfa, taslak yazı, olmayan hizmet | 404 sayfası |
| `qa:flows` geliştirme (dosya teslimatı) | Tümü geçti: film, mobil menü, SSS, örnek akış, hesaplayıcı, filtreler, form, API |
| `qa:flows` üretim derlemesi, teslimat yapılandırılmamış | 47/47 geçti; başarı mesajı gösterilmedi, bilgiler korundu |
| Bağımsız tasarım incelemesi (impeccable finish review) | İlk tur 7 düzeltme istedi; düzeltmeler uygulandı ve iki doğrulama turunda puanlandı |
| Webhook adaptörü (yerel sahte alıcıyla) | İmza geçerli, idempotency başlığı var; alıcı 500 dönünce 502 ve başarı yok |
| Kayıt izi | `.data/leads.jsonl` içinde talep kimlikli kayıtlar; loglarda kişisel veri yok |
| İstemci paketinde sunucu anahtarı | Bulunmadı |
| Önizleme indeksleme | `noindex, nofollow` meta ve `Disallow: /` |
| impeccable tasarım dedektörü | Bulgu yok |

Lighthouse 13.5 mobil laboratuvar ölçümü (yerel üretim sunucusu, simüle yavaş 4G). Bunlar laboratuvar sonuçlarıdır; gerçek kullanıcı verisi yerine geçmez.

| Sayfa | Performans | Erişilebilirlik | En iyi uygulamalar | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| `/` | 98 | 100 | 100 | 69* | 2,4 sn | 0 | 30 ms |
| `/cozumler` | 96 | 100 | 100 | 69* | 2,8 sn | 0 | 40 ms |
| `/yaklasimimiz` | 97 | 100 | 100 | 69* | 2,6 sn | 0 | 60 ms |
| `/iletisim` | 99 | 100 | 100 | 69* | 2,1 sn | 0 | 60 ms |

Laboratuvar sonuçları çalıştırmadan çalıştırmaya birkaç puan oynar (ana sayfada ölçülen aralık: performans 93–98, LCP 2,4–3,2 sn).

\* SEO puanındaki tek eksik `is-crawlable`: önizleme ortamı bilerek indekslemeye kapalıdır. Üretim değişkenleri tanımlanınca bu kontrol geçer.

Sapma: Bazı sayfalarda laboratuvar LCP değeri 2,5 sn hedefinin biraz üzerindedir (2,6–2,8 sn). Mobilde ana sayfanın LCP öğesi film posteridir (responsive AVIF/WebP, `fetchpriority="high"`); metin sayfalarında LCP, yavaş 4G simülasyonunda font ve CSS yüküne bağlıdır. PRD'deki LCP ≤ 2,5 sn hedefi saha verisi içindir; gerçek kullanıcı verisi (CrUX/RUM) toplanınca yeniden değerlendirilmelidir.

Bağımlılık denetimi: `npm audit --omit=dev` 0 açık bildirir. Geliştirme araç zincirinde (eslint bağımlılığı `braces`) bilinen bir açık vardır; yalnızca geliştirme ortamını etkiler, eslint güncellemesiyle kapanır.

## Yayından önce tamamlanacaklar

Bu kalemler kod üretimini durdurmaz, ancak canlı yayın kriterleri için gerçek bilgi gerekir.

| Konu | Durum | Yapılacak |
|---|---|---|
| Alan adı ve üretim URL'si | Yok | `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SITE_ENV=production` |
| E-posta, telefon, adres, sosyal hesaplar | Yok; sitede gizli | `NEXT_PUBLIC_CONTACT_*`, `NEXT_PUBLIC_SOCIAL_*` |
| Form teslimat kanalı | Adaptörler hazır, kimlik bilgisi yok | `LEAD_DELIVERY` ve ilgili anahtarlar; ardından gerçek bir test talebinin teslim izini doğrulayın |
| Şirket unvanı ve veri işleme süreci | Yok | Gizlilik ve çerez metinlerini hukuki onaydan geçirip `NEXT_PUBLIC_COMPANY_LEGAL_NAME`, `NEXT_PUBLIC_LEGAL_TEXTS_APPROVED=true` |
| Form onay mekanizması | Bilgilendirme metni var, onay kutusu yok | Hukuki değerlendirmeye göre gerekirse açık rıza kutusu eklenir |
| Ekip, referans, vaka çalışmaları | Yok | `about.ts` → `team`; vaka çalışması için ayrı içerik modeli |
| Fiyat, teklif koşulları, yanıt süresi | Bilerek yok | Kapsam belirlenmeden yayımlanmayacak |
| Randevu sistemi | Yok | Doğrulanmış bağlantı olmadan rezervasyon düğmesi eklenmez |
| Ölçüm sağlayıcısı ve onay politikası | Kapalı | Sağlayıcı seçilince `NEXT_PUBLIC_ANALYTICS_ENABLED=true` ve betik entegrasyonu |
| Hosting | Belirlenmedi | Node destekli bir platform (`npm run build` + `npm start`) veya Next.js destekli barındırma |
| Çok örnekli barındırma | — | Oran sınırlama/idempotency için paylaşılan depo |
| Supabase özel SMTP | Yok; Supabase'in varsayılan e-posta servisi yalnızca deneme içindir (çok düşük saatlik sınır) | **Authentication → SMTP Settings**'e gerçek bir SMTP sağlayıcısı (ör. Resend) bağlayın; davet ve sıfırlama e-postaları bu olmadan güvenilir gitmez |
| Supabase e-posta şablonları | Varsayılan şablonlar `/auth/confirm` rotasına gelmez | **Invite user** ve **Reset password** şablonlarını Kurulum bölümündeki `token_hash` bağlantılarıyla değiştirin (özel SMTP gerekir); ardından gerçek bir davet ve bir sıfırlama e-postasını uçtan uca deneyin |
| Supabase üretim URL'leri | Site URL `http://localhost:3000` | **Authentication → URL Configuration:** Site URL'yi üretim alan adına çevirin ve **Redirect URLs**'e `https://<alan-adı>/auth/confirm` ekleyin. Şablonlar `{{ .SiteURL }}` kullandığından yanlış Site URL, bağlantıları yanlış adrese götürür |
| Supabase Secure password change | Önerilir, panel buna göre yazıldı | **Authentication → Sign In / Providers → Email** altında açın; açıkken `/panel/sifre` şifreyi doğrulayıp oturumu yeniler |
| Supabase herkese açık kayıt | Kapalı olmalı | "Allow new users to sign up" kapalı kalmalı; hesaplar yalnızca `owner` davetiyle açılır (yerel `supabase/config.toml` de `enable_signup = false`) |
| Supabase auth oran sınırları | Varsayılanlar | Sınırlar IP başınadır, giriş ve bağlantı doğrulama istekleri ise sunucudan Supabase'e gider; barındırma sunucusunun IP'si tüm kullanıcılar için ortaktır, yani sınır herkes arasında paylaşılır (yerel `config.toml` varsayılanı: 5 dakikada 30 giriş ve 30 doğrulama). **Authentication → Rate Limits** değerlerini beklenen kullanıma göre ayarlayın ve üretimde izleyin |

## Yayın kontrol listesi

1. `.env.local` (veya barındırma paneli) üretim değerleriyle dolduruldu; `.env.example` ile karşılaştırıldı.
2. `npm ci && npm run typecheck && npm run lint && npm run build` hatasız.
3. Üretim ortamında `/robots.txt` sitemap satırı içeriyor, sayfalarda `noindex` yok; önizleme ortamlarında `NEXT_PUBLIC_SITE_ENV=preview` kaldı.
4. Gerçek teslimat kanalına bir test talebi gönderildi ve alıcı tarafta görüldü; ardından test kaydı silindi.
5. Yasal metinler onaylandı; taslak notu kalktı.
6. `npm run qa:flows -- --base <üretim-url>` çalıştırıldı (form testi gerçek bir talep oluşturur; teslimat kanalında ayrıca işaretleyin).
7. Supabase kalemleri (yukarıdaki tablo): özel SMTP, iki e-posta şablonu, üretim Site URL ve `/auth/confirm` Redirect URL, Secure password change, kayıt kapalı. Gerçek bir davet e-postasındaki bağlantı tıklanıp "Devam et" ile şifre belirleme sayfasına ulaşıldı.

Geri alma: Site durumsuzdur; önceki derlemeyi veya önceki git sürümünü yeniden yayımlamak yeterlidir. Form kayıtları (dosya adaptörü) proje kökündeki `.data/` altında tutulur ve dağıtımlar arasında korunmalıdır.
