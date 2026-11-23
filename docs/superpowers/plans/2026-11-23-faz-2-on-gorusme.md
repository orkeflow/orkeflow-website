# Faz 2: Ön görüşme hattı Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** When someone sends the free-consultation form, the agent center emails them within seconds (Gmail, info@orkeflow.com) with a browser-call link, emails the owner the new request, and, if they ticked the consent box, an AI assistant ("Deniz", Turkish) phones them a few minutes later through Vapi or ElevenLabs (alternating), learns the need, offers free 30-minute slots from the owner's Google Calendar and books one with a Meet link; the result lands on a new Görüşmeler page and as a pending customer-memory suggestion.

**Architecture:** The site stores the lead and its consent through one SQL function that also queues an `on_gorusme/yeni_talep` job (new delivery mode `merkez`; Resend is retired). The center (Railway, phase 1) handles `yeni_talep`, `ara` and `gorusme_sonuc` jobs and gains three public webhook routes for the voice providers. A token-gated public page `/gorusme/[jeton]` starts the same assistant in the browser. Every provider-specific detail lives in one center module (`saglayicilar.py`) and one site component.

**Tech Stack:** Site: Next.js 16, React 19, TS, Supabase, Vitest, new deps `@vapi-ai/web@3.1.1`, `@elevenlabs/client@1.37.1`. Center: Python 3.12, requests, unittest. External: Vapi, ElevenLabs Agents, Twilio (numbers), Google Calendar (existing `calendar.events` grant for info@orkeflow.com, verified 2026-11-23), Gmail (phase 1).

**Spec:** `docs/superpowers/specs/2026-11-23-yonetim-ajan-merkezi-design.md` section "2. Ön görüşme hattı". **API facts:** `docs/superpowers/specs/2026-11-23-arama-api-notlari.md` (read the section for the provider you touch; items marked [doğrulanamadı] must be confirmed at the live gate).

## Global Constraints

- Owner decisions: both Vapi and ElevenLabs, switch `ON_GORUSME_SAGLAYICI=vapi|elevenlabs|sirayla` (default `sirayla`); phone call + web link; the first customer email and the call go out WITHOUT owner approval (the only exception to the approval rule); calls only 09:00–20:00 Europe/Istanbul every day; outside the window the call is queued for the next 09:00; one retry 2 hours after no answer (only if still inside the window), then stop; no new call to the same phone within 30 days; consent checkbox unchecked by default, no call without it; the assistant opens with "Orkeflow'un yapay zeka asistanı Deniz" and that the call is recorded; booking: weekdays 10:00–18:00 Istanbul, 30 min, next 14 days, earliest the next business day, busy times skipped, Google Meet link, customer invited (`sendUpdates=all`).
- Email: Gmail API as info@orkeflow.com (phase 1 `eposta.gonder`). Resend MUST NOT be used; the site's Resend path stays in code but is no longer selected.
- Turkish caller ID is impossible: numbers are US/UK Twilio numbers, one per provider.
- Web link token: 32 random bytes (urlsafe), only its sha256 hex stored, valid 7 days, closed once a call for that lead is `tamamlandi`; page is `noindex`.
- Logs never contain names, emails, phone numbers, transcripts or summaries: ids, types, codes only. Webhook bodies are never logged.
- Every webhook is authenticated: Vapi `X-Vapi-Secret` == `VAPI_SUNUCU_ANAHTARI`; ElevenLabs tools send header `X-Merkez-Anahtari` == `ELEVENLABS_ARAC_ANAHTARI`; ElevenLabs post-call HMAC `ElevenLabs-Signature: t=<ts>,v0=<hex>` = HMAC-SHA256(secret, f"{t}.{raw_body}"), 30-minute tolerance. Compare with `hmac.compare_digest`. Unauthenticated → 401, nothing processed.
- Call minutes are recorded in `harcama` with `kalem='arama'` (USD) and are not capped. ElevenLabs `metadata.cost` is credits: record USD only from a fiat field, otherwise record nothing and keep the raw credit number in `gorusmeler`.
- Customer-facing Turkish text (two emails, assistant prompt, first message) is shown to the owner at the gate before going live.
- UI: current graphite/cream/orange tokens only; Turkish; "Okunamadı" for unreadable values; owner-only pages use `requireRole(["owner"], path)`.
- Site commits end with `Co-Authored-By: Claude Opus 5.5 (1M context) <noreply@anthropic.com>`; same for the center.

## Review Focus

- A customer submits twice in a row (double click / retry) → one lead, one email, one call (submission_id unique + `talep_kaydet` idempotent).
- Same phone number submits again within 30 days → email with link still goes, no second call.
- A provider is not configured yet (e.g. no Vapi key or no phone number) → `sirayla` falls back to the configured one; with none configured the customer gets the link-only email and the owner email, no crash.
- Webhook arrives twice (providers retry) → `gorusme_sonuc` is idempotent: one memory suggestion, one cost row.
- A tool call for a slot that became busy meanwhile → `randevu_olustur` re-checks and answers with fresh alternatives instead of double-booking.

---

## File Structure

Site worktree `Projeler/_wt_yonetim_faz2` (branch `yonetim/faz-2` from `main`):
- Create `supabase/migrations/20261124000100_on_gorusme.sql`
- Modify `src/lib/lead/schema.ts`, `src/lib/lead/delivery.ts`, `src/app/api/lead/route.ts`, `src/components/landing/lead-form.tsx`, `.env.example`
- Create `src/lib/gorusme/jeton.ts` (hash + lookup), `src/app/gorusme/[jeton]/page.tsx`, `src/app/gorusme/[jeton]/web-gorusme.tsx` (client), `src/app/api/gorusme/elevenlabs/route.ts`
- Create `src/app/(panel)/panel/gorusmeler/page.tsx`; modify `src/lib/auth/access.ts`, `src/lib/merkez/etiketler.ts`
- Modify `src/app/(site)/gizlilik/page.tsx` (one section)
- Tests: `tests/lead/*.test.ts` (extend), `tests/gorusme/*.test.ts`, `tests/merkez/gorusmeler.test.ts`, `tests/auth/access.test.ts`, `tests/rls/rls.test.ts`

Center `Projeler/Orkeflow_Ajan_Merkezi` (branch `faz-2`):
- Create `telefon.py`, `takvim.py`, `saglayicilar.py`, `on_gorusme.py`, `web.py`, `prompts/on_gorusme.md`, `prompts/eposta_musteri.md`, `prompts/eposta_sahip.md`, `araclar/asistan_kur.py`
- Modify `config.py`, `isleyiciler.py`, `sunucu.py`, `.env.example`, `README.md`
- Tests: `tests/test_telefon.py`, `tests/test_takvim.py`, `tests/test_saglayicilar.py`, `tests/test_on_gorusme.py`, `tests/test_web.py`, `tests/test_asistan_kur.py`

---

### Task 1 (site): migration

**Files:** Create `supabase/migrations/20261124000100_on_gorusme.sql`; modify `tests/rls/rls.test.ts` (add `gorusmeler` to `OWNER_ONLY`).

**Produces:** `leads.arama_izni boolean not null default false`, `leads.gorusme_jeton_ozeti text unique`, `leads.gorusme_jeton_bitis timestamptz`, `leads.gorusme_saglayici text check (gorusme_saglayici in ('vapi','elevenlabs'))`; table `gorusmeler`; agent row `on_gorusme`; function `talep_kaydet(...) returns uuid`.

- [ ] **Step 1: Write the migration**

```sql
-- Phase 2: the free-consultation pre-call. A lead with its call consent is stored and queued for the
-- center in one statement; every call attempt (phone or web) is one gorusmeler row. Owner only.
alter table public.leads
  add column arama_izni boolean not null default false,
  add column gorusme_jeton_ozeti text unique,
  add column gorusme_jeton_bitis timestamptz,
  add column gorusme_saglayici text check (gorusme_saglayici in ('vapi', 'elevenlabs'));

create table public.gorusmeler (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  saglayici text not null check (saglayici in ('vapi', 'elevenlabs')),
  yol text not null check (yol in ('telefon', 'web')),
  durum text not null default 'planlandi'
    check (durum in ('planlandi', 'ariyor', 'cevapsiz', 'tamamlandi', 'basarisiz')),
  deneme int not null default 1,
  saglayici_id text unique,
  baslangic timestamptz,
  sure_sn int,
  ozet text,
  transkript text,
  kayit_url text,
  bitis_nedeni text,
  randevu_baslangic timestamptz,
  meet_url text,
  maliyet_usd numeric(10, 4),
  maliyet_kredi numeric(12, 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index gorusmeler_lead_idx on public.gorusmeler (lead_id, created_at desc);
create index gorusmeler_created_idx on public.gorusmeler (created_at desc);

alter table public.gorusmeler enable row level security;
create policy gorusmeler_owner on public.gorusmeler for select to authenticated
  using ((select public.app_role()) = 'owner');

insert into public.ajanlar (anahtar, ad, aciklama, zamanlama) values
  ('on_gorusme', 'Ön görüşme', 'Ücretsiz danışmanlık talebine ilk e-postayı gönderir, izin verilmişse yapay zeka asistanıyla arar, randevu koyar.', null);

-- The form's single write in "merkez" mode: the lead and its center job together.
-- A repeated submission_id returns the existing lead and queues nothing.
create function public.talep_kaydet(
  p_request_id text, p_submission_id text, p_name text, p_email text, p_site text, p_need text,
  p_service text, p_source_page text default null, p_phone text default null, p_arama_izni boolean default false
) returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  v_lead uuid;
begin
  select id into v_lead from public.leads where submission_id = p_submission_id;
  if found then return v_lead; end if;
  insert into public.leads (request_id, submission_id, name, email, site, need, service, source_page, phone, arama_izni)
  values (p_request_id, p_submission_id, p_name, p_email, p_site, p_need, p_service, p_source_page, nullif(btrim(coalesce(p_phone, '')), ''), coalesce(p_arama_izni, false))
  returning id into v_lead;
  insert into public.ajan_isleri (ajan, tur, girdi) values ('on_gorusme', 'yeni_talep', jsonb_build_object('lead_id', v_lead));
  return v_lead;
end $$;

revoke execute on function public.talep_kaydet(text, text, text, text, text, text, text, text, text, boolean) from public, anon, authenticated;
grant execute on function public.talep_kaydet(text, text, text, text, text, text, text, text, text, boolean) to service_role;
```

- [ ] **Step 2:** Add `"gorusmeler"` to `OWNER_ONLY` in `tests/rls/rls.test.ts` and extend the "does not let %s take agent jobs" test with `talep_kaydet` (anon, team, owner session all refused). Typecheck will fail until types are regenerated: that is the controller gate.
- [ ] **Step 3:** Commit `feat(db): on gorusme tablosu, talep_kaydet ve arama izni`.
- [ ] **Step 4 (CONTROLLER GATE):** owner OK → `apply_migration` (name `on_gorusme`) → security advisors (no new warning on `gorusmeler`/`talep_kaydet`) → regenerate `src/lib/supabase/database.types.ts` with the Supabase CLI (as in phase 1) → `npm run typecheck` → commit `chore(db): tipler on gorusme`.

---

### Task 2 (site): consent checkbox and the `merkez` delivery mode

**Files:** Modify `src/lib/lead/schema.ts`, `src/lib/lead/delivery.ts`, `src/app/api/lead/route.ts`, `src/components/landing/lead-form.tsx`, `.env.example`; tests in `tests/lead/delivery.test.ts`, `tests/lead/schema.test.ts` (or a new `tests/lead/merkez.test.ts`).

**Requirements:**
- `LeadPayload` gains `aramaIzni?: boolean`; `LeadRecord` gains `aramaIzni: boolean`. The route reads `payload.aramaIzni === true` (anything else → false). It requires a phone only when `aramaIzni` is true; then the phone must contain 10–15 digits (error key `phone`, message "Arayabilmemiz için telefon numaranızı yazın."). Add `phone` to `LeadErrors`/validation only for that case.
- `DeliveryMode` gains `"merkez"`. `resolveDeliveryMode()` returns `"merkez"` when `LEAD_DELIVERY=merkez` and Supabase + `SUPABASE_SERVICE_ROLE_KEY` are configured (checked first, before the other modes).
- `deliverToMerkez(lead)` calls `createSupabaseAdminClient().rpc("talep_kaydet", { p_request_id, p_submission_id, p_name, p_email, p_site, p_need, p_service, p_source_page: lead.sourcePage ?? undefined, p_phone: lead.phone || undefined, p_arama_izni: lead.aramaIzni })`. Success: a uuid string → `{ ok: true, status: "stored", reference }`. Error → `{ ok: false, code: "delivery_failed", detail: "merkez_store_<code>" }`. Nothing else is called (no email from the site: the center emails the customer and the owner).
- `findStoredSubmission` uses the `leads` lookup for both `pipeline` and `merkez`.
- Form (`lead-form.tsx`): a native checkbox below the phone field, unchecked by default, label: "Yapay zeka asistanımızın beni bu numaradan aramasına izin veriyorum. Görüşme kayda alınır." Sends `aramaIzni`. The success screen text adds: "E-posta adresinize görüşme bağlantısını gönderdik." Keep current styling tokens; the checkbox must be keyboard reachable and labelled.
- `.env.example`: document `LEAD_DELIVERY=merkez` ("talebi Supabase'e kaydeder; e-postaları ajan merkezi Gmail ile gönderir").

**Tests (Vitest, mock the admin client like `tests/lead/delivery.test.ts` does):** merkez mode selected when configured; rpc called with exactly those args including `p_arama_izni: true/false`; rpc error → delivery_failed with code; route rejects `aramaIzni: true` without a valid phone (422, `errors.phone`), accepts `aramaIzni: false` without phone; non-boolean `aramaIzni` ("true", 1) is treated as false; duplicate `submissionId` in merkez mode returns the stored request id (findStoredSubmission).

- [ ] TDD: failing tests → implement → `npx vitest run tests/lead && npm run typecheck` → eslint touched files → commit `feat(form): arama izni ve merkez teslim modu`.

---

### Task 3 (site): the web-call page `/gorusme/[jeton]`

**Files:** Create `src/lib/gorusme/jeton.ts`, `src/app/gorusme/[jeton]/page.tsx`, `src/app/gorusme/[jeton]/web-gorusme.tsx`, `src/app/api/gorusme/elevenlabs/route.ts`; add deps `@vapi-ai/web@3.1.1` and `@elevenlabs/client@1.37.1` (exact versions, `npm install --save-exact`); tests `tests/gorusme/jeton.test.ts`, `tests/gorusme/page.test.ts`, `tests/gorusme/elevenlabs-route.test.ts`. Read AGENTS.md and `node_modules/next/dist/docs` for dynamic route params in this Next.js version before writing the page.

**`jeton.ts` (server-only):**
```ts
import "server-only";
import { createHash } from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type GorusmeHedefi = { leadId: string; ad: string; saglayici: "vapi" | "elevenlabs" };
export type JetonSonucu = { durum: "gecerli"; hedef: GorusmeHedefi } | { durum: "yok" | "suresi_doldu" | "tamamlandi" };

const BICIM = /^[A-Za-z0-9_-]{40,64}$/;
export const jetonOzeti = (jeton: string) => createHash("sha256").update(jeton).digest("hex");

/** Resolves a web-call token. Unknown and malformed tokens look the same from outside. */
export async function jetonCoz(jeton: string, simdi = new Date()): Promise<JetonSonucu> {
  if (!BICIM.test(jeton)) return { durum: "yok" };
  const db = createSupabaseAdminClient();
  const { data: lead } = await db.from("leads")
    .select("id, name, gorusme_jeton_bitis, gorusme_saglayici").eq("gorusme_jeton_ozeti", jetonOzeti(jeton)).maybeSingle();
  if (!lead || !lead.gorusme_saglayici) return { durum: "yok" };
  if (!lead.gorusme_jeton_bitis || Date.parse(lead.gorusme_jeton_bitis) <= simdi.getTime()) return { durum: "suresi_doldu" };
  const { data: biten } = await db.from("gorusmeler").select("id").eq("lead_id", lead.id).eq("durum", "tamamlandi").limit(1);
  if (biten && biten.length > 0) return { durum: "tamamlandi" };
  const ad = lead.name.trim().split(/\s+/)[0] ?? "";
  return { durum: "gecerli", hedef: { leadId: lead.id, ad, saglayici: lead.gorusme_saglayici as "vapi" | "elevenlabs" } };
}
```
(The center generates tokens with `secrets.token_urlsafe(32)` = 43 chars, matching `BICIM`.)

**Page (`page.tsx`, server component, outside the `(site)` and `(panel)` groups so it has neither the marketing chrome nor the login):** `export const metadata = { title: "Ön görüşme", robots: { index: false, follow: false } }`. Calls `jetonCoz`. States (Turkish, centered card on the cream/graphite tokens, Orkeflow logo via `BrandLogo`):
- `yok` → "Bu bağlantı geçerli değil." + mailto info@orkeflow.com.
- `suresi_doldu` → "Bu bağlantının süresi doldu. Bize info@orkeflow.com adresinden yazabilirsiniz."
- `tamamlandi` → "Ön görüşmeniz tamamlandı. Teşekkür ederiz."
- `gecerli` → greeting "Merhaba {ad}," + one sentence ("Yapay zeka asistanımız Deniz ile 5 dakikalık bir ön görüşme yapacaksınız. Görüşme kayda alınır.") + `<WebGorusme>` with props `{ saglayici, leadId, ad, jeton, vapiPublicKey, vapiAsistanId }` where the Vapi values come from `process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY` and `process.env.VAPI_ASISTAN_ID`. If the chosen provider is not configured (missing env), render "Görüşme şu an hazır değil. Ekibimiz sizi en kısa sürede arayacak." instead of the component.

**`web-gorusme.tsx` ("use client"):** one "Görüşmeyi başlat" button and a status line (`hazir | baglaniyor | konusuyor | bitti | hata`), a "Görüşmeyi bitir" button while talking, microphone-permission error text "Mikrofon izni gerekli. Tarayıcınızın adres çubuğundan izin verip tekrar deneyin." Provider branches, loaded with dynamic `import()` on click so the page stays light:
- Vapi: `const { default: Vapi } = await import("@vapi-ai/web"); const vapi = new Vapi(vapiPublicKey); vapi.on("call-start"…); vapi.on("call-end"…); vapi.on("error"…); await vapi.start(vapiAsistanId, { variableValues: { ad, lead_id: leadId }, metadata: { lead_id: leadId } })`.
- ElevenLabs: `POST /api/gorusme/elevenlabs` with `{ jeton }` → `{ signedUrl }`; then `const { Conversation } = await import("@elevenlabs/client"); const c = await Conversation.startSession({ signedUrl, dynamicVariables: { ad, lead_id: leadId }, onConnect, onDisconnect, onError })`; end with `c.endSession()`.
Verify the exact SDK method names against the installed packages' type definitions (`node_modules/@vapi-ai/web/dist/*.d.ts`, `node_modules/@elevenlabs/client/dist/*.d.ts`) and adapt; note any difference in the report.

**`/api/gorusme/elevenlabs/route.ts` (POST):** body `{ jeton }`; `jetonCoz` must return `gecerli` with `saglayici === "elevenlabs"`, else 404 `{ ok:false }`. Then `fetch("https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=" + ELEVENLABS_AJAN_ID, { headers: { "xi-api-key": ELEVENLABS_API_KEY } })` → `{ signed_url }` → respond `{ ok: true, signedUrl }` with `Cache-Control: no-store`. Missing env → 503. Upstream error → 502 (log status only).

**Robots:** ensure `/gorusme/` is disallowed in the site's robots config (find it with Grep for `disallow`).

**Tests:** jetonCoz: malformed → yok without a DB call; unknown hash → yok; expired → suresi_doldu; completed call → tamamlandi; valid → first name + provider. Page: each state's Turkish text; provider not configured message. Route: invalid token 404 (no upstream call); vapi lead 404; success passes `xi-api-key` and agent id and returns signedUrl; upstream 500 → 502.

- [ ] TDD → `npx vitest run tests/gorusme && npm run typecheck` → eslint touched files → commit `feat(gorusme): tarayicidan on gorusme sayfasi`.

---

### Task 4 (site): Görüşmeler page and privacy text

**Files:** Create `src/app/(panel)/panel/gorusmeler/page.tsx`; modify `src/lib/auth/access.ts` (owner menu: Yönetim, Ajanlar, Onaylar, Görüşmeler, Hafıza, Şifre), `src/lib/merkez/etiketler.ts` (add `GORUSME_DURUM_ETIKETI: Record<"planlandi"|"ariyor"|"cevapsiz"|"tamamlandi"|"basarisiz", string>` = Planlandı / Arıyor / Cevapsız / Tamamlandı / Başarısız, `SAGLAYICI_ETIKETI` = Vapi / ElevenLabs, `YOL_ETIKETI` = Telefon / Tarayıcı), `src/app/(site)/gizlilik/page.tsx`; tests `tests/merkez/gorusmeler.test.ts`, `tests/auth/access.test.ts`.

**Page:** `requireRole(["owner"], "/panel/gorusmeler")` first. Query `gorusmeler` select `id, saglayici, yol, durum, deneme, baslangic, sure_sn, ozet, kayit_url, randevu_baslangic, meet_url, maliyet_usd, maliyet_kredi, created_at, leads(name, email, phone)` order created_at desc limit 50. Above the list: counts for the last 30 days per provider (tamamlandi / toplam, average duration) so the owner can compare Vapi vs ElevenLabs. Each item: name, date, provider, way, status label, attempt, duration (mm:ss or "—"), cost (`usd`, or credits "N kredi" when only credits), summary (pre-wrap, or "Özet yok"), recording link ("Kaydı dinle", `rel="noreferrer"`) when present, appointment time + Meet link when present. Read error → "Görüşmeler okunamadı." Empty → "Henüz görüşme yok." Never select `transkript` here (long).

**Privacy (`gizlilik/page.tsx`):** add one section in the page's existing structure, heading "Yapay zeka ön görüşmesi", body: formda izin verilirse Orkeflow'un yapay zeka asistanının telefonla aradığı; görüşmenin kayda alındığı ve yazıya döküldüğü; kayıt ve dökümün yalnız talebin değerlendirilmesi için kullanıldığı ve 90 gün sonra silindiği; aramayı sağlayan hizmetlerin (Vapi, ElevenLabs, Twilio) yurt dışında olduğu; izin vermeyen kişinin aranmadığı ve görüşmeyi dilediği an bitirebileceği. Keep the page's legal-draft notice behaviour unchanged.

**Tests:** owner gate before queries; provider comparison numbers; each optional field rendered/omitted; read error text; menu order.

- [ ] TDD → `npx vitest run tests/merkez tests/auth && npm run typecheck` → commit `feat(panel): Gorusmeler sayfasi ve gizlilik metni`.

---

### Task 5 (center): phone numbers and the call window

**Files:** Create `telefon.py`, `tests/test_telefon.py`. Branch `faz-2` in the center repo.

**Produces:**
- `normalize(ham: str) -> str | None`: Turkish numbers to E.164. Strip spaces, dashes, dots, parentheses. Accept `+90XXXXXXXXXX`, `0090…`, `90XXXXXXXXXX` (12 digits), `0XXXXXXXXXX` (11 digits), `XXXXXXXXXX` (10 digits starting with 5, 2, 3 or 4). Mobile and landline both allowed (10 national digits, first digit 2–5). Any other `+<country>` number with 8–15 digits is returned as `+<digits>`. Everything else → None.
- `PENCERE = (time(9, 0), time(20, 0))`; `arama_zamani(simdi: datetime) -> datetime`: if `09:00 <= simdi(Istanbul) < 20:00` return `simdi`, if before 09:00 return today 09:00, else tomorrow 09:00 (all Istanbul tz-aware).
- `pencere_icinde(an: datetime) -> bool`.

**Tests:** each accepted format (`0532 123 45 67`, `+90 (532) 123-45-67`, `905321234567`, `5321234567`, `0212 555 00 00`), rejects (`123`, `0532`, letters, empty), foreign `+44 20 7946 0958` → `+442079460958`; window at 08:59, 09:00, 19:59, 20:00, 23:30 → correct results incl. date roll-over.

- [ ] TDD → full suite → commit `Telefon bicimi ve arama penceresi`.

---

### Task 6 (center): Google Calendar slots and booking

**Files:** Create `takvim.py`, `tests/test_takvim.py`; modify `config.py` (`GOOGLE_TAKVIM_*` from `GOOGLE_TAKVIM_TOKEN_JSON` or the local `_knowledge/credentials/oauth/orkeflow-takvim-token.json`, same pattern as Gmail; add to `eksik_ayarlar` as `GOOGLE_TAKVIM_TOKEN_JSON`), `.env.example`.

**Produces:**
- `RANDEVU_DK = 30`, `GUN_SAYISI = 14`, `MESAI = (time(10, 0), time(18, 0))`.
- `adaylar(simdi) -> list[datetime]`: every 30-minute start from the next business day (Mon–Fri, Istanbul) 10:00 to 17:30, for 14 calendar days.
- `bos_saatler(simdi, adet=6, getir=requests) -> list[datetime]`: fetch events with `GET https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=…&timeMax=…&singleEvents=true&orderBy=startTime&maxResults=250` (access token from refresh token, cached like `eposta.py`), drop events whose `transparency == "transparent"` or whose own attendee entry has `responseStatus == "declined"`, treat all-day events (`start.date`) as busy for that whole day, then return the first `adet` candidates that overlap no busy interval; spread them: at most 2 per day.
- `slot_metni(slotlar) -> str`: Turkish one-line list for the assistant, e.g. "Salı 25 Kasım 10:00, Salı 25 Kasım 14:30, …" (day names Pazartesi…Cuma, month names as `ozet.AYLAR`).
- `randevu_olustur(baslangic: datetime, ad: str, eposta: str, aciklama: str, simdi, getir=requests) -> dict`: reject a start that is not one of `adaylar(simdi)` or overlaps a busy event (re-fetch) → raise `SlotDolu`; else `POST …/events?conferenceDataVersion=1&sendUpdates=all` with summary "Orkeflow ön görüşme: {ad}", description `aciklama`, start/end with `timeZone: "Europe/Istanbul"`, attendees `[{email}]`, `conferenceData.createRequest {requestId: uuid4 hex, conferenceSolutionKey {type: "hangoutsMeet"}}`; return `{"baslangic": iso, "meet_url": hangoutLink or "", "etkinlik_id": id}`. HTTP errors raise `TakvimHatasi("HTTP <code>")` without the body.

**Tests (mock HTTP):** candidate generation skips weekends and today; busy timed event removes overlapping slots; all-day event removes the day; transparent/declined ignored; max 2 per day; `slot_metni` Turkish names; booking posts the right query and body; booking a slot that became busy raises `SlotDolu` and posts nothing; booking a non-candidate time raises `SlotDolu`.

- [ ] TDD → full suite → commit `Takvim: bos saatler ve randevu`.

---

### Task 7 (center): provider adapters

**Files:** Create `saglayicilar.py`, `tests/test_saglayicilar.py`; modify `config.py` (+ `.env.example`): `ON_GORUSME_SAGLAYICI` (default `sirayla`), `VAPI_API_KEY`, `VAPI_ASISTAN_ID`, `VAPI_NUMARA_ID`, `VAPI_SUNUCU_ANAHTARI`, `ELEVENLABS_API_KEY`, `ELEVENLABS_AJAN_ID`, `ELEVENLABS_NUMARA_ID`, `ELEVENLABS_ARAC_ANAHTARI`, `ELEVENLABS_WEBHOOK_SECRET`, `SITE_URL` (default `https://orkeflow.com`). None of these are in `eksik_ayarlar` (phase 2 degrades gracefully).

**Produces (read `2026-11-23-arama-api-notlari.md` sections A and B first):**
- `hazir(saglayici: str, yol: str) -> bool`: web needs (vapi: `VAPI_ASISTAN_ID`; elevenlabs: `ELEVENLABS_API_KEY` + `ELEVENLABS_AJAN_ID`); telefon additionally needs the API key and `*_NUMARA_ID`.
- `sec(db, yol: str) -> str | None`: if `ON_GORUSME_SAGLAYICI` is `vapi`/`elevenlabs` and `hazir` → that one; `sirayla` → among the ready ones, the provider with fewer `gorusmeler` rows (`db.sec("gorusmeler", select="saglayici")` and count; tie → vapi); none ready → None.
- `telefonla_ara(saglayici, numara_e164, lead_id, ad) -> str` (provider call id):
  - vapi: `POST https://api.vapi.ai/call` `{"assistantId": VAPI_ASISTAN_ID, "phoneNumberId": VAPI_NUMARA_ID, "customer": {"number": numara}, "assistantOverrides": {"variableValues": {"ad": ad, "lead_id": lead_id}}, "metadata": {"lead_id": lead_id}}` → `id`.
  - elevenlabs: `POST https://api.elevenlabs.io/v1/convai/twilio/outbound-call` `{"agent_id": …, "agent_phone_number_id": …, "to_number": numara, "conversation_initiation_client_data": {"dynamic_variables": {"ad": ad, "lead_id": lead_id}}}` → `conversation_id`.
  - Non-2xx → `SaglayiciHatasi("<saglayici> HTTP <code>")`, no body.
- `detay(saglayici, saglayici_id) -> dict` normalized `{"durum": "tamamlandi"|"cevapsiz"|"basarisiz", "sure_sn": int|None, "ozet": str, "transkript": str, "kayit_url": str, "bitis_nedeni": str, "maliyet_usd": float|None, "maliyet_kredi": float|None, "lead_id": str|None, "baslangic": iso|None}`:
  - vapi: `GET https://api.vapi.ai/call/{id}`; `endedReason` in (`customer-did-not-answer`, `customer-busy`, `voicemail`, `customer-did-not-give-microphone-permission`) → cevapsiz; other reasons with a transcript of ≥ 2 turns → tamamlandi; else basarisiz. Summary from `analysis.summary` (fallback `summary`), transcript from `transcript` or join of `messages`, recording `recordingUrl` (fallback `artifact.recordingUrl`), cost `cost`, duration from `startedAt`/`endedAt`, lead id from `metadata.lead_id` or `assistantOverrides.variableValues.lead_id`. Every path must tolerate missing keys.
  - elevenlabs: `GET https://api.elevenlabs.io/v1/convai/conversations/{id}`; `metadata.phone_call.call_result` / status (`no_answer`, `busy`, `voicemail` → cevapsiz; `answered` or a web conversation with transcript → tamamlandi; else basarisiz); summary `analysis.transcript_summary`; transcript join of `transcript[].message` with role prefixes "Asistan:"/"Müşteri:"; duration `metadata.call_duration_secs`; `maliyet_kredi` from `metadata.cost`; `maliyet_usd` from `metadata.cost_fiat` only if numeric else None; recording: `kayit_url` = `""` (audio is fetched on demand, not stored); lead id from `conversation_initiation_client_data.dynamic_variables.lead_id`.
- `vapi_dogrula(basliklar) -> bool`, `elevenlabs_arac_dogrula(basliklar) -> bool`, `elevenlabs_imza_dogrula(ham_govde: bytes, baslik: str, simdi_ts: int) -> bool` (format `t=<ts>,v0=<hex>`, HMAC-SHA256 of `f"{t}.".encode() + ham_govde` with `ELEVENLABS_WEBHOOK_SECRET`, reject if `|simdi - t| > 1800`, empty secret → False). All use `hmac.compare_digest`.

**Tests:** `sec` for each mode incl. fallback and none; `hazir` matrix; request URLs/headers/bodies for both calls; error without body; `detay` mapping for answered/no-answer/voicemail/failed for both providers with realistic minimal payloads (missing keys tolerated); signature: valid, wrong secret, tampered body, stale timestamp, malformed header; Vapi secret check.

- [ ] TDD → full suite → commit `Sesli arama saglayicilari: Vapi ve ElevenLabs`.

---

### Task 8 (center): the pre-call agent (jobs)

**Files:** Create `on_gorusme.py`, `prompts/eposta_musteri.md`, `prompts/eposta_sahip.md`, `tests/test_on_gorusme.py`; modify `isleyiciler.py`.

**Handlers (registered as `("on_gorusme","yeni_talep")`, `("on_gorusme","ara")`, `("on_gorusme","gorusme_sonuc")`):**

`yeni_talep(db, is_)` — girdi `{lead_id}`:
1. Read lead (`id,name,email,phone,need,service,site,arama_izni,gorusme_jeton_ozeti,created_at`). Missing → `IslemHatasi("Talep bulunamadı")`.
2. Idempotency: if `gorusme_jeton_ozeti` is already set, return `{"atlandi": "zaten_islendi"}` (a retried job sends no second email).
3. `numara = telefon.normalize(phone)`; `ara = arama_izni and numara is not None`. If `ara`: 30-day rule: any other lead with the same normalized phone (compare by normalizing `phone` of leads created in the last 30 days, `select=id,phone&created_at=gte.<30d>&id=neq.<lead>`) that has a `gorusmeler` row → `ara = False`, reason `son_30_gun`.
4. `yol_saglayici = saglayicilar.sec(db, "telefon" if ara else "web")`; if `ara` and that is None → `ara = False` and `yol_saglayici = saglayicilar.sec(db, "web")`.
5. If a provider is available: token `secrets.token_urlsafe(32)`; update lead `{gorusme_jeton_ozeti: sha256hex, gorusme_jeton_bitis: now+7d, gorusme_saglayici: saglayici}`; link `f"{SITE_URL}/gorusme/{token}"`.
6. Customer email (Gmail, to the lead's email) from `prompts/eposta_musteri.md` with placeholders `{{AD}}`, `{{ARAMA_CUMLESI}}`, `{{BAGLANTI_PARAGRAFI}}`; `ARAMA_CUMLESI` = "Yapay zeka asistanımız Deniz 5 dakika içinde sizi arayıp kısa bir ön görüşme yapacak." inside the window, "Yapay zeka asistanımız Deniz yarın sabah 09.00'dan sonra sizi arayıp kısa bir ön görüşme yapacak." outside it, empty when not calling; `BAGLANTI_PARAGRAFI` = the link paragraph, or "Ekibimiz en kısa sürede size dönecek." when no provider is ready. Subject: "Orkeflow ön görüşmeniz".
7. Owner email (to `OZET_KIME`) from `prompts/eposta_sahip.md`: subject "Yeni talep: {ad}", body with name, email, phone, site, service, need, consent yes/no, call planned yes/no (+ reason), link to `https://orkeflow.com/panel/yonetim`.
8. If `ara`: insert job `{"ajan": "on_gorusme", "tur": "ara", "girdi": {"lead_id": …, "deneme": 1}, "calisma_zamani": max(now + 2 min, telefon.arama_zamani(now + 2 min))}`.
9. Return `{"musteri_eposta": id, "sahip_eposta": id, "arama": bool, "neden": str}`. If the customer email fails, still send the owner email, then raise so the job retries — but steps 5 and 8 must not repeat: guard by setting the token first (step 2 check) and inserting the `ara` job before sending emails. Order therefore: 3 → 4 → 5 → 8 → 7 → 6. On retry (token already set) only re-send what failed is NOT tracked; accept that a retry after a customer-email failure resends the owner email once (document in the module docstring).

`ara(db, is_)` — girdi `{lead_id, deneme}`:
1. Lead missing → IslemHatasi. Any `gorusmeler` row for the lead with `durum='tamamlandi'` → return `{"atlandi": "tamamlandi"}`.
2. Not `telefon.pencere_icinde(now)` → insert a new `ara` job at `telefon.arama_zamani(now)` with the same girdi and return `{"ertelendi": iso}`.
3. `saglayici = lead.gorusme_saglayici` if `saglayicilar.hazir(it, "telefon")` else `saglayicilar.sec(db, "telefon")`; None → return `{"atlandi": "saglayici_yok"}`.
4. Insert `gorusmeler` `{lead_id, saglayici, yol: "telefon", durum: "ariyor", deneme}` → id; `saglayici_id = saglayicilar.telefonla_ara(...)`; update the row with `saglayici_id`, `baslangic`. On `SaglayiciHatasi` update the row `durum: "basarisiz", bitis_nedeni: str(exc)` and re-raise (job retry policy applies).
5. Return `{"gorusme_id": …}`.

`gorusme_sonuc(db, is_)` — girdi `{saglayici, saglayici_id}` (queued by the webhook route):
1. `d = saglayicilar.detay(...)`.
2. Find the row by `saglayici_id`; if missing and `d["lead_id"]` exists (web call) insert `{lead_id, saglayici, yol: "web", deneme: 1, saglayici_id}`; if no lead id → IslemHatasi("Görüşmenin talebi bulunamadı").
3. Idempotency: if the row is already `tamamlandi`/`cevapsiz`/`basarisiz` with the same `saglayici_id`, return `{"atlandi": "zaten_islendi"}`.
4. Update the row with `durum, sure_sn, ozet, transkript, kayit_url, bitis_nedeni, maliyet_usd, maliyet_kredi, updated_at`.
5. `maliyet_usd` → `butce.kaydet(db, "on_gorusme", "arama", maliyet_usd, is_["id"])`.
6. `cevapsiz` and `deneme == 1` and the row is a phone call: retry at `now + 2h` only if `telefon.pencere_icinde(now + 2h)`; insert `ara` job with `deneme: 2`.
7. `tamamlandi` and `ozet`: insert `onaylar` `{tur: "hafiza", ajan: "on_gorusme", lead_id, baslik: f"Ön görüşme: {lead name}", icerik: {"tur": "musteri", "konu": f"{lead name} ön görüşme", "icerik": ozet[:4000]}}`.
8. Return `{"durum": d["durum"]}`.

**Email templates (Turkish, plain text; the owner reviews them at the gate):**

`prompts/eposta_musteri.md`:
```
Merhaba {{AD}},

Ücretsiz danışmanlık talebiniz bize ulaştı, teşekkür ederiz.

{{ARAMA_CUMLESI}}

{{BAGLANTI_PARAGRAFI}}

Orkeflow
info@orkeflow.com
```
Link paragraph text: "Şu an uygun değilseniz ya da tarayıcınızdan konuşmak isterseniz, bu bağlantıdan istediğiniz an görüşebilirsiniz:\n{{BAGLANTI}}\nBağlantı 7 gün geçerlidir. Görüşme yaklaşık 5 dakika sürer ve kayda alınır." Collapse empty lines when a sentence is empty.

`prompts/eposta_sahip.md`: plain list as described in step 7.

**Tests:** for each branch above with `SahteDb`, mocked `eposta.gonder`, `saglayicilar`, `telefon` (use real `telefon`), fixed `now`: consent+window → ara job at +2 min and the 5-minute sentence; consent outside window → ara job next 09:00 and the "yarın sabah" sentence; no consent → no job, no call sentence, link present; no provider → no token, "Ekibimiz… dönecek"; 30-day duplicate → no job, reason `son_30_gun`; idempotent second run sends nothing; `ara` outside window reschedules; completed lead skipped; provider error marks row basarisiz and raises; `gorusme_sonuc` completed → row updated, cost recorded, memory suggestion with `tur: musteri`; no-answer first attempt in window → retry job deneme 2; no-answer second attempt → no job; duplicate webhook → `zaten_islendi`; web call row created from `lead_id`.

- [ ] TDD → full suite → commit `On gorusme ajani: ilk e-posta, arama, sonuc`.

---

### Task 9 (center): webhook routes

**Files:** Create `web.py` (move `_Saglik` handler here, rename `Isleyici`), `tests/test_web.py`; modify `sunucu.py` (use `web.sunucu(port, db)`).

**Routes (POST bodies ≤ 1 MB, JSON):**
- `GET /saglik` → 200 ok (unchanged).
- `POST /arama/vapi` → `vapi_dogrula` else 401. Body `{"message": {...}}`:
  - `message.type == "tool-calls"`: for each `toolCallList[]` item `{id, function: {name, arguments}}` (arguments may be a JSON string or object) run `bos_saatler` or `randevu_olustur` (below) and answer 200 `{"results": [{"toolCallId": id, "result": "<one-line Turkish text>"}]}`; unknown tool → `{"toolCallId": id, "error": "bilinmeyen arac"}`.
  - `message.type == "end-of-call-report"`: queue job `on_gorusme/gorusme_sonuc` `{saglayici: "vapi", saglayici_id: message.call.id}`; 200 `{}`.
  - anything else → 200 `{}`.
- `POST /arama/elevenlabs/arac/bos_saatler` and `/arama/elevenlabs/arac/randevu_olustur` → `elevenlabs_arac_dogrula` else 401; body is the tool's parameters object; answer 200 JSON `{"sonuc": "<one-line Turkish text>"}`.
- `POST /arama/elevenlabs/sonuc` → `elevenlabs_imza_dogrula(raw, header, now)` else 401; body `type == "post_call_transcription"` → queue `gorusme_sonuc` `{saglayici: "elevenlabs", saglayici_id: data.conversation_id}`; `type == "call_initiation_failure"` → also queue it (detay maps to cevapsiz); 200 `{}`.
- Everything else → 404.

**Tool semantics (shared function `araclar_calistir(ad, parametreler, db, simdi) -> str`):**
- `bos_saatler` (params `{lead_id}`): returns `"Uygun saatler: " + takvim.slot_metni(takvim.bos_saatler(simdi))`, or "Önümüzdeki iki hafta uygun saat yok. Ekibimiz e-postayla dönecek." when empty; calendar error → "Takvime şu an ulaşamıyorum. Ekibimiz e-postayla saat önerecek."
- `randevu_olustur` (params `{lead_id, baslangic}` where `baslangic` is ISO 8601 with offset, e.g. `2026-11-25T14:30:00+03:00`): lead must exist (else "Kaydınızı bulamadım, ekibimiz sizi arayacak."); books with the lead's name and email, description = need (first 500 chars) + "Ön görüşme asistanı ayarladı."; updates the latest `gorusmeler` row of that lead with `randevu_baslangic`, `meet_url`; returns "Randevunuz {Salı 25 Kasım 14:30} için oluşturuldu. Davet ve Meet bağlantısı e-postanıza gönderildi."; `SlotDolu` → "Bu saat doldu. Uygun saatler: …" (fresh list); bad `baslangic` → "Saati anlayamadım. Uygun saatler: …".
- The handler must answer within 15 s (Vapi default tool timeout 20 s); calendar calls use `timeout=8`.

**Tests (real `ThreadingHTTPServer` on port 0 like phase 1, `SahteDb`, mocked `takvim`):** 401 without secret on each route; Vapi tool-calls with string and object arguments → result shape with toolCallId; unknown tool → error entry; end-of-call queues the job; ElevenLabs tools with header → `{"sonuc": …}`; valid HMAC queues job, invalid → 401 and nothing queued; oversize body → 413; health still ok; 404 otherwise.

- [ ] TDD → full suite → commit `Sesli arama webhooklari ve takvim araclari`.

---

### Task 10 (center): assistant definitions and setup script

**Files:** Create `prompts/on_gorusme.md`, `araclar/__init__.py`, `araclar/asistan_kur.py`, `tests/test_asistan_kur.py`; modify `README.md`, `Dockerfile` (no change needed if `araclar/` is not imported at runtime; it is a local tool), `.env.example`.

**`prompts/on_gorusme.md`** (system prompt, Turkish; the owner reviews it). It must say, in this order: you are Deniz, Orkeflow's AI assistant (Orkeflow: AI and automation agency for SMEs, WhatsApp order assistant, AI agents, workflow automation); address the customer by first name only (no Bey/Hanım guessing); first sentence of every call: "Merhaba {{ad}}, ben Orkeflow'un yapay zeka asistanı Deniz. Ücretsiz danışmanlık talebiniz için arıyorum. Görüşmemiz kayda alınıyor. Birkaç dakikanız var mı?"; if not a good time → offer the email link and end politely; ask at most these, one at a time, short: işletme ve sektör; bugün hangi işi elle yapıyorlar; en çok zaman kaybettiren ne; ne kadar acil; then say an Orkeflow expert will do a 30-minute online meeting, call `bos_saatler` with `lead_id` = `{{lead_id}}`, read at most 3 options, when the customer picks one call `randevu_olustur` with `lead_id` = `{{lead_id}}` and `baslangic` in ISO 8601 with +03:00; confirm; thank and end. Rules: speak Turkish, short sentences, never give prices or promises, never claim to be human, if asked "Are you a robot?" say yes, total under 5 minutes, if the customer asks to stop calling, apologise, confirm they will not be called again, end.

**`araclar/asistan_kur.py`** (run locally at the gate; reads config; prints only ids, never keys):
- `vapi_asistan_govdesi(sunucu_url) -> dict` and `elevenlabs_ajan_govdesi(arac_idleri) -> dict`, `elevenlabs_arac_govdesi(ad, sunucu_url, anahtar) -> dict` — pure builders (tested) following the API notes: Turkish transcriber (Vapi: deepgram `nova-3`, language `tr`; ElevenLabs: agent `language: "tr"`), voice ElevenLabs `eleven_flash_v2_5` with a Turkish-capable voice id from env `SES_ID` (owner picks at the gate), LLM `gpt-4o-mini`-class from env `MODEL_SES` (verify the provider's current list; do not hardcode an unverified name — default to the provider's documented default if unset), first message as above with variables, `maxDurationSeconds`/`max_duration_seconds` = 420, recording on (Vapi `artifactPlan.recordingEnabled: true`), Vapi `server: {url: sunucu_url + "/arama/vapi", secret: VAPI_SUNUCU_ANAHTARI, timeoutSeconds: 20}`, Vapi tools `bos_saatler(lead_id)`, `randevu_olustur(lead_id, baslangic)` of type `function` pointing at the same server; ElevenLabs webhook tools POST to `sunucu_url + "/arama/elevenlabs/arac/<ad>"` with request header `X-Merkez-Anahtari`, `response_timeout_secs: 20`, `lead_id` sourced from the dynamic variable where the API supports it.
- Commands: `python -m araclar.asistan_kur vapi` (create or PATCH by `VAPI_ASISTAN_ID`), `elevenlabs` (create/update tools + agent + post-call webhook; never print the webhook secret: write it into the local `.env` with a small helper that adds or replaces one line, and print only "ELEVENLABS_WEBHOOK_SECRET kaydedildi"), `numara vapi <+E164> ` / `numara elevenlabs <+E164>` (import a Twilio number using `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, print the number id).

**Tests:** builders contain the Turkish settings, the first message with `{{ad}}`, the two tools with correct URLs and the secret header, durations, recording flag; no network in tests.

- [ ] TDD → full suite → commit `Asistan tanimlari ve kurulum araci`.

---

## Phase gate (controller, with the owner)

Every external step needs the owner's OK in this session; keys are asked one at a time when the step needs them.

1. **Texts:** show the owner, in plain Turkish, the customer email (both window variants), the owner email and the assistant's opening + questions. Apply their edits before going on.
2. **DB:** apply the Task 1 migration (Task 1 Step 4).
3. **Accounts:** (a) Vapi: owner signs up at https://vapi.ai (not in `servis_linkleri.json`), gives the private API key and the public key. (b) ElevenLabs: key exists in master.env; owner picks a Turkish voice (list voices with the ElevenLabs connector, offer 3). (c) Twilio: owner signs up, buys two US voice numbers, enables Turkey in Voice Geo Permissions, gives Account SID + Auth Token. Without (c) the system runs link-only; that is acceptable to start.
4. **Center:** Railway public domain for `merkez` (generate-domain); set variables (`VAPI_*`, `ELEVENLABS_*`, `GOOGLE_TAKVIM_TOKEN_JSON`, `SITE_URL`, `ON_GORUSME_SAGLAYICI=sirayla`); run `asistan_kur` for both; import numbers; deploy (`railway up --service merkez --detach`); confirm `/saglik` on the public domain and a 401 on `/arama/vapi` without the secret.
5. **Site:** Vercel env: `LEAD_DELIVERY=merkez`, `NEXT_PUBLIC_VAPI_PUBLIC_KEY`, `VAPI_ASISTAN_ID`, `ELEVENLABS_API_KEY`, `ELEVENLABS_AJAN_ID` (production); push to main; deployment READY.
6. **Live test with the owner's own phone and email:** submit the form twice (once with Vapi turn, once with ElevenLabs turn); both emails arrive; both calls ring; book one slot in each; Meet events appear in info@orkeflow.com's calendar; Görüşmeler shows both with summaries; Onaylar shows two "Ön görüşme" memory suggestions; one web-link call from a laptop works. Fix field mappings marked [doğrulanamadı] in the API notes here if live payloads differ.
7. Owner chooses the provider (or keeps `sirayla`); report in plain Turkish; update memory; STOP before phase 3.
