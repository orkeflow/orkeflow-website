# Toplantı planlama: Google Takvim + Meet — tasarım

Tarih: 2026-10-07 · Dal: feat/panel-foundation · Durum: onaylandı (tasarım)

## Context

Alt proje 1'in spec'i ve planı onaylandı ve commit edildi (`docs/superpowers/specs/2026-10-07-lead-pipeline-foundation-design.md`, `docs/superpowers/plans/2026-10-07-lead-pipeline-foundation.md`). Kullanıcının yeni isteği şöyle: form gönderildikten sonra ziyaretçi bir tarih seçsin, toplantı takvime kaydedilsin ve Google Meet üzerinden oluşturulsun. Bu, ziyaretçinin gördüğü yeni bir alt sistem olduğu için ayrı bir alt proje olarak ele alınıyor.

Kullanıcıyla netleşen kararlar:
- Entegrasyon: **Google Calendar API'ye doğrudan bağlanılır.** Ekibin Google hesabı bir kez OAuth ile bağlanır. Composio ya da Cal.com kullanılmaz.
- Müsaitlik: hafta içi 10:00–18:00 (Europe/Istanbul), 30 dakikalık slotlar, önümüzdeki 14 gün, en erken ertesi iş günü. Ekip takviminde dolu olan saatler gösterilmez. Hepsi env ile değiştirilebilir.
- Sıra: önce alt proje 1 planının **Task 1–6**'sı (leads tablosu, pipeline modu, panel), sonra toplantı planlama, sonra motor (Task 7–12).

Güncel alt proje sırası:
1. Pipeline temeli (Task 1–6: DB, pipeline modu, panel)
2. **Toplantı planlama** ← bu doküman
3. Pipeline motoru (Task 7–12: Python, Modal, Intake, Scout)
4. Analyst, 5. Builder, 6. Composio OAuth

## Akış

```
Form gönder ──> /api/lead (pipeline modu) ──> create_lead_run(+ booking_token_hash)
     │                                          yanıt: { requestId, bookingToken }   ← yalnızca gönderen tarayıcıya
     ▼
Başarı ekranı: MeetingPicker
     │ GET /api/booking/slots  (Authorization: Bearer <bookingToken>)
     │   → çalışma saatleri − Google freebusy − dolu meetings  → gün/saat listesi
     │ POST /api/booking { start }  (aynı token)
     │   1) meetings satırı 'pending' (lead başına 1, aynı başlangıç saatine 1 → çifte rezervasyon DB'de engellenir)
     │   2) freebusy ile son kontrol
     │   3) Google events.insert (conferenceDataVersion=1, hangoutsMeet, attendees=[ziyaretçi], sendUpdates=all)
     │   4) meetings → 'scheduled' + google_event_id + meet_url
     ▼
Onay ekranı: tarih/saat, Meet linki, "Takvime ekle (.ics)" (Outlook/Apple/Google; her takvim uygulaması)
Google ziyaretçiye ve ekibe davet e-postasını kendisi gönderir.
Panel /panel/talepler/[id]: toplantı zamanı ve Meet linki.
```

- **Token:** `/api/lead`, 32 bayt rastgele bir `bookingToken` üretir. DB'de yalnızca sha256 özeti (`leads.booking_token_hash`) tutulur. Token sadece formu gönderen tarayıcıya döner. Böylece talep numarasını bilen biri rezervasyon yapamaz, ekip takvimi de herkese açık sorgulanamaz.
- Toplantı adımı yalnızca `pipeline` modunda **ve** Google yapılandırılmışsa gösterilir. Aksi halde başarı ekranı bugünkü gibi kalır.
- Ziyaretçi seçim yapmadan sayfadan çıkabilir. Bu durumda toplantı oluşmaz ve ekip talebe normal yoldan döner.

## Bileşenler

### Veritabanı (yeni migration `supabase/migrations/20261011000100_meetings.sql`)
- `leads.booking_token_hash text unique`
- `create_lead_run` aynı imzaya `p_booking_token_hash text default null` eklenerek yeniden oluşturulur (drop + create, yetkiler yine yalnızca service_role).
- enum `meeting_status`: `pending | scheduled | cancelled`
- `meetings` (id, lead_id fk unique, starts_at, ends_at, status, google_event_id, meet_url, created_at)
- Kısmi unique index `meetings(starts_at) where status <> 'cancelled'`: iki ziyaretçi aynı slotu alamaz.
- RLS: `is_internal()` deseni. Site service role ile yazar. Seed'e demo toplantı, RLS testine `meetings` tablosu eklenir.

### Google katmanı (`src/lib/google/`, bağımlılık eklenmez, `fetch` kullanılır; `delivery.ts` deseni)
- `calendar.ts` (server-only):
  - `googleConfigured()`
  - `accessToken()`: refresh token → `oauth2.googleapis.com/token`, kısa süreli bellekte cache.
  - `busyIntervals(from, to)`: `freeBusy.query`.
  - `createMeetEvent({ start, end, lead })`: `events.insert`, `conferenceDataVersion=1`, `sendUpdates=all`, `requestId=meeting.id`. Aynı istek tekrar edilirse Google aynı konferansı döndürür. Dönüş: `{ eventId, meetUrl }`.
- Kapsamlar: `calendar.events` ve `calendar.freebusy`.
- `scripts/google-auth.mjs`: tek seferlik yerel OAuth akışı (loopback). Refresh token'ı ekrana yazar, kullanıcı bunu `.env.local`'a koyar.
- Env: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `GOOGLE_CALENDAR_ID` (varsayılan `primary`), `MEETING_TIMEZONE`, `MEETING_HOURS` (`10-18`), `MEETING_SLOT_MINUTES` (30), `MEETING_DAYS_AHEAD` (14).

### Saf mantık (`src/lib/booking/`)
- `slots.ts`: `availableSlots(now, busy, config) → { start, end }[]`. İş günü, saat aralığı, minimum ön süre ve meşgul aralık çakışması burada. Test edilmesi kolay, saf bir fonksiyon.
- `ics.ts`: `buildIcs({ start, end, title, meetUrl, uid })`. Ziyaretçinin kendi takvim uygulaması için `.ics` metni üretir (istemci tarafında indirme).
- `token.ts`: `newBookingToken()` ve `hashToken()`.

### API
- `src/app/api/lead/route.ts` + `src/lib/lead/delivery.ts`: pipeline modunda token üretilir, hash'i rpc ile kaydedilir. `DeliveryResult`'a opsiyonel `bookingToken` eklenir, route bunu yanıta koyar (yalnızca Google yapılandırılmışsa).
- `src/app/api/booking/slots/route.ts` (GET) ve `src/app/api/booking/route.ts` (POST):
  - Bearer token, `guard.ts`'teki `rateLimit/clientKey` ve `no-store` kullanılır.
  - Seçilen saat, sunucunun yeniden hesapladığı listede yoksa 409 döner.
  - Lead zaten bir toplantıya sahipse var olanı döndürür (idempotent).
  - Google hata verirse `pending` satır silinir ve 502 döner.
  - Loglar yalnızca kimlik ve sonuç kodu içerir.

### Arayüz
- `src/components/meeting-picker.tsx` (client): gün sekmeleri → saat düğmeleri → "Toplantıyı onayla" → onay kartı (tarih, Meet linki, `.ics` indir).
  - Ekran okuyucu ve klavye uyumlu. Metinler Türkçe ve mevcut form tonunda.
  - Yükleme, boş müsaitlik ("Önümüzdeki 14 günde boş saat yok, size e-postayla döneceğiz") ve hata durumları ele alınır.
- `src/components/lead-form.tsx`: başarı ekranında `bookingToken` varsa `MeetingPicker` gösterilir.
- Panel `talepler/page.tsx` ve `talepler/[id]/page.tsx`: toplantı tarihi ve Meet linki (labels'a `MEETING_STATUS_LABEL`).

## Hata yönetimi
| Durum | Davranış |
|---|---|
| Google yapılandırılmamış | Seçici gösterilmez, form bugünkü gibi |
| Token yok, yanlış ya da süresi geçmiş | 404, "Bu bağlantı geçersiz" |
| Slot artık dolu (freebusy ya da unique index) | 409, liste yenilenir, "Bu saat az önce doldu" |
| Google insert hatası | pending satır silinir, 502, "Toplantı şu anda oluşturulamadı; talebiniz alındı, size e-postayla döneceğiz" |
| Aynı istek iki kez gelir | Var olan toplantı döner, ikinci etkinlik oluşmaz |

## Doğrulama
- vitest:
  - `slots`: hafta sonu, saat sınırları, ön süre, çakışma, gün sonu.
  - `ics`: format ve satır kaçışları.
  - `calendar`: mock fetch ile token yenileme, freebusy gövdesi, insert parametreleri.
  - Booking route'ları: geçersiz token, 409, idempotency, Google hatasında geri alma, rate limit.
  - `lead/route`: token yalnızca pipeline modunda ve Google yapılandırılmışken döner.
  - `MeetingPicker` render testleri, panel sayfası testleri, RLS testi (`meetings`).
- Uçtan uca (kullanıcıyla):
  1. `node scripts/google-auth.mjs` ile refresh token alınır.
  2. `npm run dev`, form doldurulur, bir saat seçilir.
  3. Google Takvim'de Meet linkli etkinlik ve davet e-postası kontrol edilir.
  4. `.ics` indirilir ve açılır.
  5. Panelde toplantı görünür.
  6. Aynı slot ikinci bir talepten seçilmeye çalışılır, 409 beklenir.

## Netleştirmeler (spec self-review)
- **Token süresi:** `bookingToken`, talebin `created_at` zamanından itibaren 7 gün geçerlidir. Talebe ait toplantı `scheduled` olduktan sonra `GET /api/booking/slots` yeni slot listesi yerine var olan toplantıyı döndürür, `POST` ise aynı toplantıyı döndürür (idempotent). Yeni bir rezervasyon açılmaz.
- **Minimum ön süre:** "En erken ertesi iş günü" şu anlama gelir: bugün hangi saatte olursa olsun ilk slot, `MEETING_TIMEZONE`'a göre bir sonraki iş gününün açılış saatidir. Hafta sonu gönderilen bir form için bu pazartesidir.
- **Dolu sayılan saatler:** Google freebusy'den gelen meşgul aralıklar ve `meetings` tablosunda `pending` ya da `scheduled` durumundaki her satır.
- **Etkinlik içeriği:** Ziyaretçi davetli olduğu için açıklamayı görür. Başlık `Orkeflow tanışma: <ad soyad>`. Açıklama talep numarası, ziyaretçinin kendi yazdığı proje metni ve Meet linkinden oluşur. Panel linki ve iç notlar konmaz.
- **Saat dilimi:** Slotlar `MEETING_TIMEZONE` (varsayılan `Europe/Istanbul`) ile hesaplanır, API'de ISO-8601 UTC olarak taşınır. Ziyaretçiye `tr-TR` biçiminde ve bu saat diliminde gösterilir, yanında "(İstanbul saati)" yazar.

## Kapsam dışı
- Toplantı iptali ya da yeniden planlama. Ekip bunu Google Takvim'den yapar. Panelle senkronizasyon sonraki iş.
- Birden fazla ekip üyesinin takvimi (round-robin). Tek takvim (`GOOGLE_CALENDAR_ID`) kullanılır.
- Hatırlatma e-postaları. Google'ın kendi davet ve hatırlatmaları yeterli.

## Sonraki adım
`superpowers:writing-plans` ile `docs/superpowers/plans/2026-10-07-meeting-booking.md` yazılır. Plan, alt proje 1 planının Task 1–6'sı bittikten sonra uygulanacak şekilde kurulur.
