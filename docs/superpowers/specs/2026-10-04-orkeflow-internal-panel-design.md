# Orkeflow İç Panel: Roller, Agents Ofisi, Müşteri Paneli — Tasarım Spec

_Tarih: 2026-10-04 · Durum: İnceleme bekliyor_

## Context
İstek, var olan bir Agents sayfasını iç ekibe kapatmak ve yeniden tasarlamaktı. Ancak `Orkeflow website` yalnızca statik içerikli bir Next 16 pazarlama sitesi. Projede auth, rol, DB, Agents sayfası, müşteri paneli, görev/onay/rapor/hafıza sistemi ve SaaS/Product Lab bölümü yok (`prd.md:141` v1'de portalı kapsam dışı bırakıyor). Kullanıcı bunların bu projede **sıfırdan kurulmasını** seçti.

Kullanıcı kararları:
- Altyapı: **Supabase** (Postgres + Auth + RLS)
- Ajan verisi: DB kayıtları, iç ekip tarafından elle yönetilir; LLM çalıştırılmaz
- Roller: `owner`, `team`, `client`. Agents'a owner ve team erişir. Kullanıcı davet etme ve rol atama yalnızca owner'da.
- Görsel: SVG + gradient + gölge ile 3D görünümlü, **statik** maskotlar ve mobilyalar; karakter animasyonu yok

"SaaS ve Product Lab bölümlerini kaldır" maddesinin karşılığı yok. Bu bölümler hiç oluşturulmayacak; sitede de kaldırılacak bir şey yok.

Başarı ölçütleri:
1. client rolündeki kullanıcı `/panel/agents` sayfasına, Agents menü bağlantısına, ajan/görev/onay/rapor/hafıza verisine (sayfa, API ve doğrudan Supabase sorgusu dahil) erişemez.
2. client yalnızca kendi organizasyonunun projelerini, teslimlerini ve onay taleplerini görür.
3. Agents ofisi tek kesintisiz sahnedir: statik 3D maskotlar masalarında durur, durumları rozetlerle gösterilir. Command Center, koridorlar ve dinlenme alanı vardır, Orkeflow logosu kullanılır.

## Ayrıştırma: 3 alt proje (sırayla, her biri kendi spec → plan → uygulama döngüsüyle)
1. **Temel katman:** Supabase, auth, roller, proxy, yetki yardımcıları, RLS, şema
2. **Agents ofisi (iç ekip):** sahne + görev/onay/rapor/hafıza
3. **Müşteri paneli:** projeler, teslimler, onay talepleri

Aşağıdaki tasarım üçünü de kapsar. Önce alt proje 1 spec'lenip uygulanır.

## Mimari
- Route grupları: mevcut sayfalar `src/app/(site)/` altına taşınır. Header/footer/consent kök `layout.tsx`'ten `(site)/layout.tsx`'e iner. Yeni `src/app/(panel)/` grubu kendi kabuğunu (logolu sidebar) kullanır. URL'ler değişmez.
- Yeni rotalar: `/giris` (login), `/panel` (role göre yönlendirme), `/panel/agents` (owner|team), `/panel/ekip` (owner: davet ve roller), `/panel/musteri` (client), `/panel/sifre` (şifre belirleme), `/auth/confirm` (davet ve şifre sıfırlama bağlantısını doğrular).
- Paketler: `@supabase/supabase-js` ve `@supabase/ssr`. Env: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (yalnızca sunucuda, sadece davet işlemi için).
- `robots.ts`/`sitemap.ts`: `/panel` ve `/giris` hariç tutulur. Panel sayfalarına `noindex` eklenir.

## Erişim kontrolü (savunma katmanları)
1. **`src/proxy.ts`** (Next 16'da middleware yerine geçiyor): `/panel/:path*` için Supabase oturumunu tazeler. Oturum yoksa `/giris`'e yönlendirir. Yalnızca hızlı ön filtredir, tek başına güvenceye sayılmaz.
2. **`src/lib/auth/dal.ts`** (server-only data access layer): `getCurrentUser()`, `requireUser()`, `requireRole(roles)` ve route handler/action'lar için `userWithRole(roles)`. Rol bilgisi DB'deki `profiles.role` alanından okunur, JWT içindeki kullanıcı-düzenlenebilir metadata'ya güvenilmez. Yetkisiz kullanıcıda `notFound()` döner; sayfanın varlığı da sızdırılmaz.
3. **Sayfa:** Next 16 dokümanına göre layout kontrolleri sayfa geçişinde yeniden çalışmaz. Bu yüzden her korumalı `page.tsx` en başta `requireRole` çağırır: Agents için `requireRole(["owner","team"])`, müşteri paneli için `requireRole(["client"])`. Panel layout'u yalnızca `requireUser()` ile sidebar'ı kurar.
4. **API ve server action'lar:** her route handler ve `"use server"` fonksiyonu ilk satırda `userWithRole` ile kontrol yapar. Yetkisiz isteğe 404 (JSON) döner.
5. **RLS (asıl güvence):** tüm tablolarda RLS açıktır. `public.app_role()`, `public.app_org()` ve `public.is_internal()` SECURITY DEFINER yardımcı fonksiyonları tanımlanır (`current_role` Postgres'te ayrılmış sözcük olduğu için kullanılmaz). İç tablolar (`agents`, `agent_tasks`, `approvals`, `reports`, `memories`, `activity_log`) yalnızca `is_internal()` koşuluyla okunur ve yazılır. Müşteri tabloları client'a yalnızca `org_id = app_org()` satırlarını, iç ekibe hepsini gösterir.
6. **Menü:** sidebar linkleri sunucuda role göre üretilir. client'a Agents linki HTML'de hiç gönderilmez.

## Veri modeli (Supabase migration'ları `supabase/migrations/`)
- `organizations(id, name)` (müşteri firmaları)
- `profiles(id → auth.users, full_name, role enum[owner,team,client], org_id null|fk)`. client için `org_id` zorunludur (check constraint).
- İç: `agents(id, name, title, mascot_key, desk_slot, status enum[idle,working,waiting_approval,blocked,offline])`, `agent_tasks(id, agent_id, project_id?, title, detail, status, due_at)`, `approvals(id, task_id, requested_by, decision, decided_by, note)`, `reports(id, agent_id, task_id?, title, body_md)`, `memories(id, agent_id, key, content, updated_by)`, `activity_log`
- Müşteri: `projects(id, org_id, name, status)`, `deliverables(id, project_id, title, url, delivered_at)`, `client_approval_requests(id, project_id, title, body, status[pending,approved,changes_requested], responded_at)`
- İç onaylar (`approvals`) ile müşteri onay talepleri (`client_approval_requests`) **ayrı tablolardır**. Böylece iç çalışma notlarının müşteri tarafına sızması yapısal olarak engellenir.
- Seed: demo owner/team/client kullanıcıları, 6–8 ajan ve bir müşteri org'u.

## Agents ofisi (alt proje 2)
- Tek bir `<svg>` sahne (`viewBox` sabit, responsive ölçeklenir), izometrik / 3/4 perspektif. Ayrı kartlar kullanılmaz.
- Bölgeler: ortada Command Center (büyük ekran, Orkeflow logosu `BrandMark`/`BrandLogo` ile), iki yanda masa adacıkları (Pixel Agents düzeninde ekip grupları), aralarında ortak koridorlar, köşede dinlenme alanı (kanepe, bitki, kahve).
- `src/components/office/`: `OfficeScene.tsx` (yerleşim ve `desk_slot` → koordinat haritası), `Mascot.tsx` (`mascot_key` → statik SVG; katmanlı radial gradient, rim light, zemin gölgesi), `furniture/*.tsx`, `StatusBadge.tsx`.
- Animasyon yok: `animation`, `transition` ve rAF kullanılmaz. Yalnızca hover/focus için outline gösterilir. Durum, masanın üstündeki renk + ikon + metin rozetidir (yalnızca renge dayanmaz).
- Masaya tıklayınca/klavyeyle seçince yan panel açılır. Sekmeler: Görevler, Onaylar, Raporlar, Hafıza. CRUD işlemleri `requireRole` korumalı server action'larla yapılır.
- Mobilde sahne yatay kaydırılmaz. Sahne ölçeklenir, altında ajanların erişilebilir bir listesi bulunur.

## Müşteri paneli (alt proje 3)
- `/panel/musteri`: Projeler, Teslimler, Onay talepleri (onayla / değişiklik iste). Sorgular RLS'e dayanır, ek olarak `org_id` filtresi de uygulanır.
- İç tablolara hiçbir sorgu atılmaz ve iç bileşenler import edilmez.

## Test ve doğrulama
- Vitest eklenir: `dal.ts` rol mantığı ve server action'ların yetkisiz çağrıda reddettiği birim testlerle doğrulanır (TDD).
- RLS testleri: Supabase CLI ile yerel DB'de, client JWT'siyle `agents`/`memories`/`approvals` sorgularının boş döndüğü ve başka org'un `projects` satırlarının görünmediği doğrulanır (`supabase test db` / pgTAP).
- `scripts/qa-flows.mjs` genişletilir: client ile giriş → `/panel/agents` 404, sidebar'da Agents linki yok, `/api/...agents` 404 · team ile giriş → sahne render ediliyor, `animation-name` hesaplanan değeri `none`.
- `npm run typecheck`, `lint`, `build` çalıştırılır.

## Açık kararlar ve varsayımlar
- Kullanıcı hesapları yalnızca davetle açılır: owner, `/panel/ekip` üzerinden team veya client daveti gönderir. Herkese açık kayıt yoktur.
- Giriş yöntemi Supabase e-posta + şifredir. Şifre sıfırlama Supabase'in yerleşik akışıyla yapılır.
- Yetkisiz erişimde 403 değil 404 döner; böylece sayfanın varlığı da gizlenir.
- `SUPABASE_SERVICE_ROLE_KEY` yalnızca davet server action'ında kullanılır, istemci paketine girmez (`server-only`).
- Ajan durumları (`status`) iç ekip tarafından elle güncellenir. Otomatik durum değişimi kapsam dışıdır.

## Kapsam dışı
- Gerçek LLM ile ajan çalıştırma
- Ödeme, faturalama
- Gerçek zamanlı (realtime) güncellemeler; sayfa yenileme ve server action revalidate yeterli
- SaaS / Product Lab bölümleri (hiç oluşturulmaz)

## Uygulama sırası
1. Alt proje 1: Temel katman. İlk uygulama planı bunun için yazılır.
2. Alt proje 2: Agents ofisi
3. Alt proje 3: Müşteri paneli
