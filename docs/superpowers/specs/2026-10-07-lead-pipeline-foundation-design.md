# Talep pipeline temeli: Intake + Scout + panel — tasarım

Tarih: 2026-10-07 · Dal: feat/panel-foundation · Durum: onaylandı (tasarım)

## Context

Sitedeki proje formu (Ad soyad, E-posta, Web siteniz, Projenizi anlatın) bugün `/api/lead` ile doğrulanıp `file | webhook | resend` modlarından birine teslim ediliyor. Hedef: her talep geldiğinde arka planda çok ajanlı bir **satış ön analizi** çalışsın (Scout → Analyst → Builder) ve sonuç **iç ekibe Orkeflow panelinde** sunulsun. Hiçbir üretilen kod insan onayı olmadan deploy edilmez.

Netleşen kararlar (kullanıcıyla):
- Amaç: iç ekip için satış ön analizi (müşteriye otomatik gönderim yok).
- Sonuç yeri: mevcut panelde yeni sayfa, veri Supabase'de.
- LLM: Claude (Anthropic API), Modal içinde Python SDK.
- Builder: taslak kod + Composio toolkit listesi; panelden "Onayla" ile sandbox/dry-run deploy. Composio OAuth sonraki faz.
- Mimari: **A — orkestrasyon Modal'da**, iş 4 alt projeye bölünür. Bu doküman yalnızca **alt proje 1**'i tasarlar.

Alt projeler (her biri kendi spec → plan → uygulama döngüsü):
1. **Temel + Intake + Scout + panel listesi** ← bu doküman
2. Analyst (Claude, yapılandırılmış darboğaz analizi + otomasyon haritası)
3. Builder (Modal fonksiyon taslağı, Composio toolkit listesi, onayla sandbox deploy + dry-run test)
4. Composio OAuth köprüsü

Uygulama sırası (2026-10-07 güncellemesi): bu dokümanın planındaki Task 1–6 (DB, pipeline modu, panel) → toplantı planlama (`2026-10-07-meeting-booking-design.md`) → bu planın Task 7–12'si (Python motoru) → Analyst → Builder → Composio OAuth.

## Mimari ve veri akışı

```
Tarayıcı formu ──POST──> /api/lead (Next.js, mevcut doğrulama/spam/rate-limit/idempotency)
                           │  LEAD_DELIVERY=pipeline
                           ├─ 1) leads + pipeline_runs(queued) satırı yaz (service role, submission_id unique)
                           └─ 2) imzalı POST {runId} ──> Modal web endpoint `start`
                                                           │ HMAC doğrula, run'ı idempotent al
                                                           └─ run_pipeline.spawn(run_id)  (Modal = kuyruk)
                                                                 ├─ intake  (savunma amaçlı yeniden doğrulama)
                                                                 ├─ scout   (Apify website-content-crawler | açıklamaya odaklan)
                                                                 └─ [analyst, builder → alt proje 2/3]
                                                                 her adım → pipeline_steps (durum, çıktı, hata)
Panel /panel/talepler ──(RLS: yalnızca owner/team)──> leads, pipeline_runs, pipeline_steps, lead_pages
```

- **Lead kabulü pipeline'dan bağımsız:** Lead Supabase'e yazıldıysa form başarı döner (gerçek kayıt var). Modal'a POST başarısız olursa run `queued` kalır, panelde "Yeniden başlat" görünür. Form kullanıcısı motor hatası yüzünden hata görmez.
- Modal'a yalnızca `runId` gider; kişisel veri ağda dolaşmaz, Modal veriyi Supabase'den okur.
- Mevcut HMAC imzalama mantığı (`src/lib/lead/delivery.ts` → `deliverToWebhook`) ortak bir `sign()` yardımcısına çıkarılıp yeniden kullanılır.

## Bileşenler

### Next.js tarafı (mevcut dosyalar genişletilir)
- `src/lib/lead/delivery.ts`: `DeliveryMode`'a `"pipeline"` eklenir. `resolveDeliveryMode()` `PIPELINE_START_URL` + `PIPELINE_WEBHOOK_SECRET` + Supabase service role varsa `pipeline` döner. `deliverToPipeline()`: lead + run insert, sonra imzalı start POST (8 sn timeout). `findStoredSubmission()` pipeline modunda `leads.submission_id` ile arar.
- `src/app/api/lead/route.ts`: değişmez (teslimat soyutlaması sayesinde).
- `src/lib/pipeline/start.ts` (yeni): `startRun(runId)` imzalı POST; hem delivery hem panel "yeniden başlat" aksiyonu kullanır.
- `src/lib/auth/access.ts`: owner/team nav'ına `{ href: "/panel/talepler", label: "Talepler" }`.
- `src/app/(panel)/panel/talepler/page.tsx` (yeni): talep listesi (ad, site, tarih, run durumu).
- `src/app/(panel)/panel/talepler/[id]/page.tsx` (yeni): lead bilgisi, adım zaman çizelgesi (ajan, durum, süre, hata), Scout çıktısı (taranan sayfa listesi), "Yeniden çalıştır" server action (yeni run oluşturur + `startRun`). Run aktifken istemci bileşeni 5 sn'de bir `router.refresh()`.
- Mevcut panel desenleri izlenir: `agents/[id]/page.tsx`, `lib/agents/actions.ts`, `lib/panel/labels.ts` (durum etiketleri).

### Supabase (yeni migration `supabase/migrations/20261010000100_lead_pipeline.sql`)
- enum `pipeline_status`: `queued | running | succeeded | failed`
- enum `step_status`: `running | succeeded | failed | skipped`
- enum `pipeline_agent`: `intake | scout | analyst | builder`
- `leads` (id, request_id unique, submission_id unique, name, email, site, need, service, source_page, created_at)
- `pipeline_runs` (id, lead_id fk, status, error, created_at, started_at, finished_at)
- `pipeline_steps` (id, run_id fk, agent, status, output jsonb, error, started_at, finished_at; unique(run_id, agent))
- `lead_pages` (id, run_id fk, url, title, markdown — sayfa başına en fazla 20 000 karakter, run başına en fazla 25 sayfa)
- RLS: hepsinde mevcut `is_internal()` deseni (`*_internal for all to authenticated`). client/anon hiçbir şey görmez. Modal service role ile yazar.
- `src/lib/supabase/database.types.ts` güncellenir.

### Python motoru (yeni klasör `engine/`, bu repoda)
```
engine/
  pyproject.toml          # uv; modal, apify-client, supabase, pydantic, pytest
  .env.example            # Modal Secret "orkeflow-engine" içeriğinin belgesi
  orkeflow_engine/
    app.py                # modal.App, image, secrets; `start` web endpoint; `run_pipeline` @app.function(retries, timeout)
    signing.py            # HMAC-SHA256 doğrulama (sabit zamanlı karşılaştırma)
    db.py                 # Supabase deposu: claim_run (queued→running koşullu update), start_step, finish_step, save_pages
    pipeline.py           # saf orkestratör: STEPS listesi, bağımlılıklar enjekte → Modal'sız test edilebilir
    agents/
      base.py             # Agent protokolü: name, run(ctx) -> StepResult
      intake.py           # alanları yeniden doğrular; eksikse run'ı failed yapar
      scout.py            # site varsa Apify actor.call(startUrls, maxCrawlPages=25, timeout); yoksa skipped + {source:"description"}
  tests/                  # pytest: signing, pipeline (sahte db/apify), scout dalları
```
- Scout hatası (Apify zaman aşımı vb.) adımı `failed` yapar ama pipeline proje açıklamasıyla devam eder (Analyst geldiğinde degrade girdi). Intake hatası pipeline'ı durdurur.
- `claim_run` (queued→running koşullu update) yalnızca `start` endpoint'inde, `spawn`'dan önce çalışır; tekrarlanan POST ikinci kez spawn etmez. `run_pipeline` claim yapmaz: Modal retry'ında `pipeline_steps` üzerinden (unique(run_id, agent)) `succeeded` olan adımları atlar, kalanları upsert ederek yeniden çalıştırır.
- Loglar yalnızca id ve sonuç kodu içerir (mevcut `/api/lead` kuralı); form içeriği/e-posta loglanmaz.
- Uygulamadan önce güncel Modal (`fastapi_endpoint`, `Secret`, `spawn`) ve Apify Python client dokümanları doğrulanacak; Next.js tarafında AGENTS.md gereği `node_modules/next/dist/docs/` okunacak.

### Ortam değişkenleri
- Kök `.env.example`: `LEAD_DELIVERY=pipeline` açıklaması, `PIPELINE_START_URL`, `PIPELINE_WEBHOOK_SECRET`.
- Modal Secret `orkeflow-engine`: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `APIFY_TOKEN`, `PIPELINE_WEBHOOK_SECRET` (alt proje 2'de `ANTHROPIC_API_KEY`).

## Hata yönetimi (özet)
| Durum | Davranış |
|---|---|
| Supabase insert başarısız | form 502 (mevcut `delivery_failed` metni), hiçbir şey kaydedilmez |
| Modal start POST başarısız | form başarılı; run `queued` kalır; panelde "Yeniden başlat" |
| Geçersiz imza | Modal 401, run'a dokunulmaz |
| Aynı runId iki kez | ikinci `claim_run` boş döner, 200 no-op |
| Scout/Apify hatası | adım `failed`, pipeline açıklamayla devam |
| Beklenmeyen istisna | Modal `retries=2`; sonunda run `failed` + hata kodu |

## Doğrulama
- `vitest`: `tests/lead/` altında pipeline teslimat modu (insert + imzalı POST, POST hatasında yine başarı, idempotency), `tests/auth/access.test.ts` nav, `tests/panel/` sayfa erişimi (client → not_found), `tests/rls/rls.test.ts` yeni tablolar için client/anon erişemez.
- `pytest` (`engine/`): signing, claim_run idempotency, pipeline adım sırası ve hata dalları, scout site var/yok/hata (sahte Apify).
- Uçtan uca: `modal serve engine/orkeflow_engine/app.py` → `.env.local`'da `PIPELINE_START_URL` serve URL'si → `npm run dev`, formu siteli ve sitesiz doldur → `/panel/talepler/[id]`'de intake ✓, scout ✓/skipped, `lead_pages` dolu.

## Kapsam dışı (bu alt proje)
- Analyst (Claude) ve Builder adımları: `pipeline_agent` enum ve `STEPS` listesi bunlara yer bırakır, ama kodları alt proje 2 ve 3'te.
- Composio OAuth, müşteriye otomatik gönderim, Vercel'e rapor deploy'u.
- Supabase Realtime: panel aktif run sırasında 5 sn'lik `router.refresh()` ile yetinir.

## Sonraki adım
`superpowers:writing-plans` ile uygulama planı.
