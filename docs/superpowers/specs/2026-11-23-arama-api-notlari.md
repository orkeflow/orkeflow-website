# Sesli arama API notlari: Vapi, ElevenLabs Agents, Twilio, Google Calendar
Tarih: 2026-11-23. Kaynak: yalniz resmi dokumanlar (WebFetch). Dogrulanamayan yerler [doğrulanamadı] ile isaretli.
Not: Dokuman okuyucu kucuk bir model oldugu icin bazi sayfalar ozetlenmis geldi. Canli denemeden once her govde bir kez gercek cagriyla test edilmeli.

---------------------------------------------------------------------
## A. VAPI
---------------------------------------------------------------------

### A1. Base URL ve auth
- Base: `https://api.vapi.ai`
- Header: `Authorization: Bearer <PRIVATE_API_KEY>` (https://docs.vapi.ai/api-reference/assistants/create)
- Tarayici icin ayri PUBLIC key (veya sunucunun imzaladigi kisa omurlu public JWT) kullanilir: https://docs.vapi.ai/quickstart/web.md
  Private key asla tarayiciya gitmez.

### A2. Assistant olusturma / guncelleme
- Olustur: `POST /assistant` -> 201, cevapta `id`. Guncelle: `PATCH /assistant/{id}` [PATCH yolu bu oturumda ayri sayfadan okunmadi: doğrulanamadı, ama standart REST].
- Belgelenen alanlar: name, model, voice, transcriber, firstMessage, firstMessageMode, server, serverMessages, maxDurationSeconds (varsayilan 600), voicemailDetection, voicemailMessage, endCallMessage, endCallPhrases, artifactPlan (recordingEnabled varsayilan true, recordingFormat wav;l16|mp3, transcriptPlan), analysisPlan (deprecated, summaryPlan), metadata, startSpeakingPlan, stopSpeakingPlan, backgroundSound, hooks.
- Arac baglama: `model.tools` (satir ici dizi) veya `model.toolIds` (once `POST /tool` ile olusturulur). https://docs.vapi.ai/tools.md
- Sistem prompt'u `model.messages` icinde (role system).

Minimal govde (alan adlari resmi sayfalardan; degerler ornek):
```json
{
  "name": "Randevu Asistani TR",
  "firstMessage": "Merhaba, {{musteri_adi}} Bey/Hanim, Orkeflow'dan ariyorum. Kisa bir gorusme icin uygun musunuz?",
  "maxDurationSeconds": 480,
  "model": {
    "provider": "openai",
    "model": "gpt-4o",
    "messages": [{"role": "system", "content": "Turkce konus. ... bos_saatler ve randevu_olustur araclarini kullan ..."}],
    "tools": [
      {
        "type": "function",
        "function": {
          "name": "bos_saatler",
          "description": "Bos 30 dakikalik randevu saatlerini getirir",
          "parameters": {"type": "object", "properties": {"tarih": {"type": "string", "description": "YYYY-MM-DD"}}, "required": ["tarih"]}
        },
        "server": {"url": "https://BIZIM-HOST/vapi/tool", "timeoutSeconds": 20}
      },
      {
        "type": "function",
        "function": {
          "name": "randevu_olustur",
          "description": "Randevuyu takvime yazar",
          "parameters": {"type": "object", "properties": {"baslangic": {"type": "string"}, "lead_id": {"type": "string"}}, "required": ["baslangic"]}
        },
        "server": {"url": "https://BIZIM-HOST/vapi/tool", "timeoutSeconds": 20}
      }
    ]
  },
  "voice": {"provider": "11labs", "model": "eleven_flash_v2_5", "voiceId": "<ELEVENLABS_VOICE_ID>", "language": "tr", "stability": 0.5, "similarityBoost": 0.75, "speed": 1.0},
  "transcriber": {"provider": "deepgram", "model": "nova-3", "language": "tr"},
  "artifactPlan": {"recordingEnabled": true, "transcriptPlan": {"enabled": true}},
  "server": {"url": "https://BIZIM-HOST/vapi/webhook", "timeoutSeconds": 20, "secret": "<RASTGELE_SECRET>"},
  "serverMessages": ["end-of-call-report", "tool-calls", "status-update"],
  "voicemailDetection": {"provider": "vapi"}
}
```
Notlar:
- Tool seviyesindeki `server.url` en yuksek oncelikli; sira: tool > assistant > phone number > org (https://docs.vapi.ai/server-url/setting-server-urls.md). Tool'a `server` vermezsek assistant `server.url`'ine gider.
- `serverMessages` varsayilan kapsamini dokumandan dogrulayamadim [doğrulanamadı]; acik yazmak guvenli. `end-of-call-report` ve `tool-calls` kesin gecerli mesaj tipleri.
- Vapi yalniz public adreslere yollar (localhost/private reddedilir).

### A2b. Tool istegi ve cevabi (https://docs.vapi.ai/tools/custom-tools , /server-url/events)
Bize gelen POST govdesi:
```json
{"message": {"type": "tool-calls",
  "toolCallList": [{"id": "toolu_01...", "type": "function", "function": {"name": "bos_saatler", "arguments": {"tarih": "2026-12-01"}}}],
  "toolWithToolCallList": [ ... ],
  "call": { ... }}}
```
(`message.call` icerigi tool-calls icin ayri ornekte gosterilmedi; end-of-call-report'ta `call` var. Tool-calls'ta da gelmesi beklenir [doğrulanamadı].)
Bizim cevabimiz (HTTP 200, her zaman):
```json
{"results": [{"toolCallId": "toolu_01...", "result": "09:00, 09:30, 10:00"}]}
```
- `result` TEK SATIR duz string olmali (nesne/dizi/satir sonu yok). Hata icin `error` alani (string), yine HTTP 200. Vapi hata varligini `error` alaninin varligina bakarak anlar. 200 disi kodlar tamamen yok sayilir. `toolCallId` birebir eslesmeli. (https://docs.vapi.ai/tools/custom-tools-troubleshooting.md)
- Zaman asimi: `server.timeoutSeconds` varsayilan 20 sn, 1-300 arasi ayarlanabilir; sabit IP acikken 10 sn tavan. `assistant-request` icin 7.5 sn sabit (bizi ilgilendirmiyor).
- Async tool: `"async": true` ise Vapi hemen "Success." doner, webhook cevabi kullanilmaz.

### A3. Giden telefon aramasi
- `POST https://api.vapi.ai/call` -> 201, cevapta `id` (https://docs.vapi.ai/api-reference/calls/create)
```json
{
  "assistantId": "<ASSISTANT_ID>",
  "phoneNumberId": "<VAPI_PHONE_NUMBER_ID>",
  "customer": {"number": "+905551234567", "name": "Ahmet Yilmaz"},
  "assistantOverrides": {"variableValues": {"musteri_adi": "Ahmet", "lead_id": "L-123"}},
  "metadata": {"lead_id": "L-123"}
}
```
- `metadata` alani belgede var ("custom data"); end-of-call-report icindeki `call` nesnesinde geri gelmesi [doğrulanamadı] (resmi ornek yok, ama call nesnesi tum alanlari tasir). Guvenli yol: `call.id`'yi kendi DB'mize lead_id ile eslestirip kaydetmek.
- Ek: `schedulePlan` (arama zaman penceresi) var.
- Cevap/call alanlari: id, status (scheduled|queued|ringing|in-progress|forwarding|ended), endedReason, cost, costs, artifact, analysis, startedAt, endedAt.

### A4. Tarayicidan web aramasi
- Gerekenler: PUBLIC key + assistantId. (https://docs.vapi.ai/sdk/web)
- npm: `@vapi-ai/web`. CDN (hazir buton): `https://cdn.jsdelivr.net/gh/VapiAI/html-script-tag@latest/dist/assets/index.js` -> `window.vapiSDK.run({apiKey, assistant, config})`. Bu hazir buton paketi; assistantOverrides gecirmek icin npm paketi/ESM kullanmak daha net. jsDelivr uzerinden ESM (`https://cdn.jsdelivr.net/npm/@vapi-ai/web`) bu oturumda dogrulanmadi [doğrulanamadı].
- Kod: `const vapi = new Vapi(PUBLIC_KEY); vapi.start(ASSISTANT_ID, { variableValues: { musteri_adi: "Ahmet", lead_id: "L-123" } });`
- Olaylar: `call-start`, `call-end`, `message` (type transcript). Mikrofon izni `start()` ile otomatik istenir. Kisa omurlu public JWT'yi sunucumuz imzalayabilir (lead'e ozel link icin iyi) ama JWT imzalama ayrintisi okunmadi [doğrulanamadı].
- Prompt'ta `{{musteri_adi}}` kullanilir; degiskenler yalniz API/SDK'dan verilir (panelden degil). Hazir degiskenler: now, date, time, customer.number, call.id.
- `end-of-call-report` web aramasi icin de assistant `server.url`'ine gelir.

### A5. Arama sonu webhook'u
- Mesaj: `message.type = "end-of-call-report"` (sunucuya POST, yanit gerekmez). (https://docs.vapi.ai/server-url/events.md)
- Resmi dokuman ornegi: `message.endedReason`, `message.call` (Call nesnesi), `message.artifact` {recording, transcript, messages}.
- Ozet/maliyet/sure/URL yollari resmi event sayfasinda acik yazmiyor. Su kaynaklara dayanarak (3. taraf blog + Ruby SDK arama sonucu, resmi degil) beklenen yollar:
  `message.analysis.summary` (resmi: call analysis sayfasinda `call.analysis.summary`, https://docs.vapi.ai/assistants/call-analysis.mdx), `message.artifact.recordingUrl` / `stereoRecordingUrl` (eski duz alanlar deprecated, yeni `artifact.recording`), `message.artifact.transcript`, `message.cost`, `message.costBreakdown`, `message.durationSeconds`, `message.startedAt`, `message.endedAt`. -> [doğrulanamadı resmi doc'ta]. Kodda hepsini `.get()` ile, hem `message.*` hem `message.call.*` hem `message.artifact.*` altinda aramak lazim. Kesin yol: webhook gelince `GET /call/{id}` ile tam call nesnesini cekmek (id `message.call.id`).
- Ozet uretimi: `analysisPlan.summaryPlan` (ozet prompt'u `summaryPrompt`); "birkac saniye" icinde biter. Yeni onerilen yol: structured outputs.
- Kayit URL'si imzali ve ~7 gun sonra bitiyor (3. taraf blog) -> hemen indirip kendi depomuza al.
- endedReason degerleri (https://docs.vapi.ai/calls/call-ended-reason.md): `customer-did-not-answer`, `customer-busy`, `voicemail`, `silence-timed-out`, `exceeded-max-duration`, `customer-ended-call`, `assistant-ended-call`, `customer-did-not-give-microphone-permission`, `twilio-failed-to-connect-call`, `twilio-reported-customer-misdialed`, `call.start.error-vapi-number-international` (yalniz Vapi'nin kendi numarasi; bizim Twilio numarasinda gecerli degil). Tam liste API referansinda.
- Dogrulama: `server.secret` (legacy) -> Vapi her istekte `X-Vapi-Secret: <secret>` gonderir. Yeni yontem: `credentialId` (bearer `Authorization: Bearer ...`, `X-Vapi-Secret` tipi, OAuth2, HMAC ozel header). Credential olusturma govdesi okunamadi [doğrulanamadı]. Not: "Vapi org credential'ini yalniz URL org konfigurasyonundan geliyorsa ekler; API'de satir ici URL'ye otomatik eklemez" -> biz `server.secret` kullanirsak sorun yok. Sunucuda sabit zamanli karsilastirma (hmac.compare_digest).
- `status-update` ile "ringing/in-progress/ended" canli izlenebilir.
- Voicemail: `voicemailDetection` {provider: vapi|google|openai|twilio|off, backoffPlan{startAtSeconds, frequencySeconds(min 2.5), maxRetries}, beepMaxAwaitSeconds (15-30 onerilir)}; `voicemailMessage` metin veya ses URL'si. Voicemail'de hangi endedReason'in cikacagi dokumanda yok -> `voicemail` bekleniyor [kismen doğrulanamadı].

### A6. Twilio numarasi iceri alma
- `POST https://api.vapi.ai/phone-number` (https://docs.vapi.ai/api-reference/phone-numbers/create). Govde:
```json
{"provider": "twilio", "number": "+14155551234", "twilioAccountSid": "AC...", "twilioAuthToken": "...", "name": "Orkeflow Giden", "server": {"url": "...", "timeoutSeconds": 20}}
```
  `assistantId` opsiyonel (gelen arama icin); `smsEnabled` opsiyonel. Cevap 201, `id` = phoneNumberId.
- Gereken Twilio bilgisi: Account SID + Auth Token (Console Dashboard Account Info). (https://docs.vapi.ai/phone-numbers/import-twilio.md)
- Dikkat: Vapi bu yolda Twilio numarasinin webhook'unu kendi adresine cevirir; ayni numarayi ElevenLabs'e de aktarirsak ikisi cakisir (bkz. C-notlar).

### A7. Turkce ayar
- Transcriber: `{"provider":"deepgram","model":"nova-3","language":"tr"}` — dokumana gore Turkce (tr) hem Nova-2 hem Nova-3'te destekli; `language: "multi"` da var (https://docs.vapi.ai/providers/transcriber/deepgram.md). Tek dilli Turkce icin `tr` secmek `multi`'den daha guvenli (kod-gecisi gerekmiyorsa).
- Alternatif: `{"provider":"11labs","model":"scribe_v2_realtime"}` — Vapi'de Scribe destekli, Turkce dahil (https://docs.vapi.ai/providers/transcriber/elevenlabs.md).
- Ses: `provider "11labs"`, model `eleven_flash_v2_5` (voice.language "tr" yalniz Flash v2.5'te zorlanabilir; diger modeller dili metinden anlar), `eleven_multilingual_v2`, `eleven_turbo_v2_5`, `eleven_v3` secenek (https://docs.vapi.ai/providers/voice/elevenlabs.md). voiceId: ElevenLabs voice id.
- LLM: gpt-4o (ornek); Turkce icin model kalitesi A/B ile olculmeli.

### A8. Fiyat
- Vapi hosting $0.05/dk (kullandikca ode), saglayicilar maliyetine gecer: Deepgram ~$0.0095-0.0099/dk, OpenAI ~$0.0077-0.0452/dk, ElevenLabs TTS ~$0.0146-0.0238/dk; Twilio giden "$0.014/dk" (ABD ornegi, Turkiye mobil icin gecerli degil, bkz. D). (https://vapi.ai/pricing)
- Tahmini toplam: ~$0.10-0.15/dk + Twilio Turkiye mobil $0.2875/dk => ~$0.40/dk civari.
- Ucretsiz: $5 kredi.

---------------------------------------------------------------------
## B. ELEVENLABS AGENTS (Conversational AI)
---------------------------------------------------------------------
Not: Dokuman yollari yeniden adlandirildi (agents-platform -> eleven-agents); eski URL'ler de aciliyor.

### B1. Base URL ve auth
- Base: `https://api.elevenlabs.io` (bolgesel: api.us.elevenlabs.io, api.eu.residency.elevenlabs.io, api.in.residency..., api.sg.residency...)
- Header: `xi-api-key: <API_KEY>`; Content-Type application/json.

### B2. Agent olusturma / guncelleme
- `POST /v1/convai/agents/create` -> 200 `{"agent_id": "..."}` (https://elevenlabs.io/docs/api-reference/agents/create). Guncelleme: `PATCH /v1/convai/agents/{agent_id}` [bu oturumda okunmadi: doğrulanamadı].
- Arac once olusturulur: `POST /v1/convai/tools` govde `{"tool_config": {...}}` -> `id`; agent'ta `conversation_config.agent.prompt.tool_ids: [id,...]` (https://elevenlabs.io/docs/api-reference/tools/create).
```json
// 1) tool
{"tool_config": {
  "type": "webhook", "name": "bos_saatler",
  "description": "Bos 30 dakikalik saatleri getirir",
  "response_timeout_secs": 20,
  "api_schema": {
    "url": "https://BIZIM-HOST/el/tool/bos_saatler", "method": "POST",
    "request_headers": {"X-Tool-Secret": "<SECRET>"},
    "request_body_schema": {"type":"object","properties":{"tarih":{"type":"string","description":"YYYY-MM-DD"}},"required":["tarih"]}
  }}}
// 2) agent
{"name": "Randevu Asistani TR",
 "conversation_config": {
   "agent": {"first_message": "Merhaba {{musteri_adi}}, ...", "language": "tr",
             "prompt": {"prompt": "Turkce konus ...", "llm": "gpt-4o", "tool_ids": ["<tool_id1>","<tool_id2>"],
                        "built_in_tools": {"end_call": {}}}},
   "tts": {"voice_id": "<VOICE_ID>", "model_id": "eleven_flash_v2_5"},
   "asr": {"provider": "scribe_realtime"},
   "conversation": {"max_duration_seconds": 480}},
 "platform_settings": {"auth": {"enable_auth": true},
   "overrides": {...},
   "workspace_overrides": {"webhooks": {"post_call_webhook_id": "<WEBHOOK_ID>"}}}}
```
- Dogrulananlar: alan yollari (first_message, language, prompt.prompt, prompt.llm, tool_ids, built_in_tools, tts.voice_id/model_id, asr, turn, conversation.max_duration_seconds default 600, platform_settings.auth/overrides/workspace_overrides.webhooks/data_collection/call_limits). TTS model_id seçenekleri: eleven_turbo_v2, eleven_flash_v2_5, eleven_multilingual_v2, eleven_v4_turbo (varsayilan). ASR provider seçenekleri: elevenlabs, scribe_realtime, scribe_v2_turbo, scribe_v3_live, scribe_v3_live_medical. LLM listesi: gpt-4o, claude, gemini ... (tam enum okunamadi).
- Kayit acma: Arama kaydi varsayilan olarak agent tarafinda tutulur (`has_audio`); Twilio tarafi kayit icin outbound-call govdesinde `call_recording_enabled`. Agent'ta "audio saving" ayarinin tam alan adi okunmadi [doğrulanamadı].
- Webhook arac cagrisi (https://elevenlabs.io/docs/eleven-agents/customization/tools/server-tools.md ve /webhook-tools):
  - `api_schema`: url, method (GET/POST/PUT/PATCH/DELETE; varsayilan GET), content_type (application/json | x-www-form-urlencoded), request_body_schema (LLM'in dolduracagi nesne), request_headers (sabit; secret'lar `secret__` onekli dinamik degiskenle verilebilir), path_params_schema, query_params_schema.
  - Sunucuya gelen: yalniz LLM'in uretdigi parametreler (body JSON / query / path) + bizim sabit header'larimiz. Vapi'deki gibi `toolCallId`/zarf YOK (zarf varligi dokumanda yok) [zarf yoklugu: doğrulanamadı ama dokuman sadece parametre gonderildigini soyluyor].
  - Beklenen cevap: gercek JSON (bos govde olmaz, aksi halde hata sayilir); govde LLM'e gider. Basarisizlik = 200 disi kod.
  - Zaman asimi: `response_timeout_secs` 5-300, varsayilan 20.
  - `dynamic_variables` / `assignments` ile cevaptan degisken saklanabilir.
- Not: Lead bilgisini (lead_id) araca tasimak icin dinamik degiskeni arac parametresi/header'da kullanabiliriz (`{{lead_id}}`) [header/parametre icinde degisken kullanimi dokumanda geciyor: "can be integrated into tool parameters and headers"].

### B3. Giden telefon aramasi
- `POST /v1/convai/twilio/outbound-call` (https://elevenlabs.io/docs/api-reference/twilio/outbound-call)
```json
{"agent_id": "<AGENT_ID>", "agent_phone_number_id": "<PHONE_NUMBER_ID>", "to_number": "+905551234567",
 "conversation_initiation_client_data": {"dynamic_variables": {"musteri_adi": "Ahmet", "lead_id": "L-123"}},
 "call_recording_enabled": true,
 "telephony_call_config": {"ringing_timeout_secs": 45}}
```
- Cevap: `{"success": true, "message": "...", "conversation_id": "...", "callSid": "CA..."}`. Bizim id: `conversation_id` (+ Twilio `callSid`).
- `telephony_call_config.ringing_timeout_secs` varsayilan 60; Twilio makine/voicemail tespit ayari de var (alan adi okunamadi).

### B4. Web aramasi
- Iki yol:
  1. Widget: `<elevenlabs-convai agent-id="..." dynamic-variables='{"musteri_adi":"Ahmet","lead_id":"L-123"}'></elevenlabs-convai><script src="https://unpkg.com/@elevenlabs/convai-widget-embed" async></script>`; auth kapali (public) agent gerekir, ya da `signed-url` attribute. Allowlist (10 host'a kadar, tam eslesme) (https://elevenlabs.io/docs/eleven-agents/customization/widget.md).
  2. JS SDK: `Conversation.startSession({ signedUrl, dynamicVariables: {...} })` (@elevenlabs/client).
- Imzali URL (agent'ta `enable_auth: true` ise sunucu tarafi): `GET /v1/convai/conversation/get-signed-url?agent_id=...` header `xi-api-key`; cevap `signed_url` (wss://...conversation_signature=...). **15 dakika gecerli** (baglanti sonradan acilmis olsa da oturum surer). `include_conversation_id=true` verirsek imza tek kullanimlik olur. (https://elevenlabs.io/docs/eleven-agents/customization/authentication.md, https://elevenlabs.io/docs/api-reference/conversations/get-signed-url)
- Dinamik degisken gecme: yukaridaki `dynamicVariables` / `dynamic-variables`. Prompt'ta `{{musteri_adi}}`. Sistem degiskenleri: system__conversation_id, system__caller_id, system__call_duration_secs, system__time, system__user_id. `secret__` onekli degiskenler LLM'e gitmez, yalniz arac header'larinda kullanilir.
- Web aramasinda signed URL ile `dynamicVariables` birlikte gecme biçimi ornek olarak tek sayfada gosterilmedi; SDK iki parametreyi birlikte kabul ediyor gibi [doğrulanamadı].

### B5. Arama sonu webhook'u
- Workspace webhook olusturma: `POST /v1/workspace/webhooks` govde `{"settings": {"auth_type": "hmac", "name": "...", "webhook_url": "https://BIZIM-HOST/el/post-call"}}` -> `webhook_id`, `webhook_secret` (https://elevenlabs.io/docs/api-reference/webhooks/create). Agent'a `platform_settings.workspace_overrides.webhooks.post_call_webhook_id` ile baglanir; olay tipleri (transcript, audio, call initiation failure, answering machine detection) secilir.
- Olaylar: `post_call_transcription`, `post_call_audio` (base64 ses, tam konusma), `call_initiation_failure` (https://elevenlabs.io/docs/eleven-agents/workflows/post-call-webhooks.md).
- post_call_transcription govdesi: `{"type":"post_call_transcription","event_timestamp":<unix>,"data":{"agent_id","conversation_id","status","transcript":[...],"metadata":{...},"analysis":{...},"conversation_initiation_client_data":{...}}}`
  - metadata (SDK tipi ConversationHistoryMetadataCommonModel): start_time_unix_secs, call_duration_secs, cost (int, kredi, USD DEGIL), cost_fiat (float), termination_reason (str), phone_call{type "twilio", direction, phone_number_id, agent_number, external_number, call_sid, stream_sid, call_result}, main_language, features_usage ...
  - `phone_call.call_result` degerleri: answered, voicemail, busy, no_answer, failed.
  - analysis: transcript_summary (str), call_summary_title, call_successful, call_success_score, data_collection_results, evaluation_criteria_results.
  - conversation_initiation_client_data.dynamic_variables: bizim verdigimiz degiskenler geri gelir (dokuman: "returned in post-call webhooks") -> lead_id round-trip OK. `secret__` olanlar `<REDACTED>`.
- Kayit URL'si YOK: ses ya `post_call_audio` ile base64 gelir ya da `GET /v1/convai/conversations/{conversation_id}/audio` (xi-api-key ile) cekilir. Kendi depomuza kaydetmeliyiz.
- Cevapsiz/mesgul: `call_initiation_failure` olayi; `data.failure_reason` = `busy` | `no-answer` | `unknown` (Twilio failed -> unknown). Voicemail/otomatik yanit icin bu olay GELMEZ (arama basarili baslatilmis sayilir); onun yerine post_call_transcription icinde call_result=voicemail beklenir [post_call_transcription'da voicemail'in tam alani: doğrulanamadı]. Twilio icin metadata {type:"twilio", body: StatusCallback govdesi}.
- Imza (HMAC): header `ElevenLabs-Signature`, bicim `t=<unix_ts>,v0=<hex>`; imzalanan metin `"{t}.{ham_govde}"`; algoritma HMAC-SHA256, anahtar webhook_secret; `v0=` + hexdigest karsilastirilir; zaman toleransi 30 dk. (Dogrulama: elevenlabs-python `webhooks_custom.py` kaynak kodu; resmi doc sadece SDK `construct_event` diyor.) HAM gövde ile hesapla (JSON parse etme). Python: `hmac.new(secret.encode(), f"{t}.{raw}".encode(), hashlib.sha256).hexdigest()`.
- Teslimat: 200 donmeli; ard arda 10+ hata ve son basari 7 gunden eskiyse webhook otomatik devre disi. Retry var.
- Ek: `GET /v1/convai/conversations/{id}` ile tam kayit cekilebilir (status: initiated|in-progress|processing|done|failed).

### B6. Twilio numarasi iceri alma
- `POST /v1/convai/phone-numbers` (https://elevenlabs.io/docs/api-reference/phone-numbers/create)
```json
{"provider": "twilio", "phone_number": "+14155551234", "label": "Orkeflow Giden", "sid": "AC...", "token": "<auth token>"}
```
  `sid` Account SID (AC) veya API Key SID (SK); `token` auth token veya API key secret (dokuman API key onerir). Cevap `phone_number_id`. `supports_inbound/outbound` deprecated (otomatik algilanir). (https://elevenlabs.io/docs/eleven-agents/phone-numbers/twilio-integration/native-integration.md)
- Satin alinan Twilio numaralari gelen+giden; dogrulanmis caller ID yalniz giden.
- ElevenLabs agent atamasi `PATCH /v1/convai/phone-numbers/{id}` ile [bu oturumda okunmadi: doğrulanamadı].

### B7. Turkce
- `conversation_config.agent.language = "tr"`.
- TTS: `eleven_flash_v2_5` (dusuk gecikme, cok dilli) veya `eleven_multilingual_v2` (kalite); varsayilan `eleven_v4_turbo`. Turkce destegi dillerin listesinde: sayfa 403 verdi, kesin liste [doğrulanamadı]; platform "70-90+ dil" diyor.
- ASR: `scribe_realtime` / `scribe_v2_turbo` / `scribe_v3_live`; Scribe 90+ dil (Turkce dahil, Vapi sayfasi teyit ediyor).
- Gercek Turkce ses kalitesi icin ElevenLabs "voice library" Turkce filtreli ses sec; `voice_id` ElevenLabs'ten.

### B8. Fiyat
- Platform $0.08/dk (tum ucretli planlarda), burst (concurrency asimi) $0.16/dk; LLM ayri faturalanir; telefon ElevenLabs tarafinda ucretsiz, Twilio ayri. Planlar: Free 15 dk, Starter $6/75 dk, Creator $22/275 dk, Pro $99/1238 dk, Scale $299/3738 dk, Business $990/12375 dk; ek dakika $0.08. (https://elevenlabs.io/pricing/agents)
- Tahmini toplam: $0.08 + LLM ~$0.01-0.05 + Twilio $0.2875 => ~$0.40/dk. Web aramasi Twilio'suz => ~$0.10-0.13/dk.

---------------------------------------------------------------------
## C. TWILIO
---------------------------------------------------------------------
- Giden fiyat (Turkiye'ye arama): Turkiye mobil $0.2875/dk, sabit (yerel/buyuk sehir) $0.0701/dk. Uluslararasi numara aylik $1.15'ten baslar. (https://www.twilio.com/en-us/voice/pricing/tr) -> sayfa ABD hesabindan Turkiye'ye aramalar icin. Fiyat gun gun degisebilir; satin almadan Console'da gor.
- Caller ID kurali: "Calls to Turkey cannot have a Turkish caller ID or Anonymous caller ID. This is a Turkish regulatory requirement." (https://www.twilio.com/en-us/guidelines/tr/voice). Yani +90 numarasi arama kimligi olarak KULLANILAMAZ (filtrelenir/bloklanir); anonim de olmaz. Bu yuzden +90 numarasi alma; ABD/Ingiltere gibi Turkiye disi sesli numara al.
- Hangi ulke numarasi: Turkiye disi herhangi bir sesli (voice) numara; kural +90'i yasakliyor, baska ulke yasagi dokumanda yok. Pratik: ABD yerel numara (kurulumu en kolay; regulatory bundle genelde gerekmiyor [doğrulanamadı]) veya Ingiltere. Turkiye numarasi alinirsa zaten kimlik/belge ister (birey: kimlik/pasaport; sirket: ticaret sicil + yetkili kimligi) ve bu numara Turkiye'ye aramada kullanilamaz. (https://www.twilio.com/en-us/guidelines/tr/regulatory)
- Mobil +90 5xx'e arama izni: Voice Geographic Permissions'ta Turkiye acik olmali. Kapaliysa arama 13225 / 21215 hatasi verir (https://help.twilio.com/articles/360013510753-Enabling-Voice-Geographic-Permissions). Console yolu (Voice > Settings > Geo permissions) ve hangi ulkelerin varsayilan acik oldugu okunamadi [doğrulanamadı]. API: `GET https://voice.twilio.com/v1/DialingPermissions/Countries` ulke listesi/risk sinifi (low-risk / high-risk special services / high-risk toll fraud) (https://www.twilio.com/docs/voice/api/dialingpermissions-country-resource).
- Twilio'nun Turkiye'de acil arama desteklenmez (bizi ilgilendirmiyor).
- Vapi ve ElevenLabs'e AYNI numarayi aktarma uyarisi: ikisi de numaranin Twilio ses webhook'unu kendine yonlendirir. A/B icin iki ayri Twilio numarasi almak veya yalniz giden aramalarda (outbound API cagrisi) ayni numarayi kullanip gelen aramayi kullanmamak gerekir; ikinci durumda bile aktarma sirasinda son aktarilan webhook'u ustune yazabilir [doğrulanamadı]. Guvenli oneri: iki numara.

---------------------------------------------------------------------
## D. GOOGLE CALENDAR (yalniz scope `https://www.googleapis.com/auth/calendar.events`)
---------------------------------------------------------------------
- `freebusy.query`: `calendar.events` ile YAPILAMAZ. Yetkili kapsamlar: calendar.readonly, calendar, calendar.events.freebusy, calendar.freebusy. (https://developers.google.com/workspace/calendar/api/v3/reference/freebusy/query) `calendar.events` listede yok.
  -> Ya `calendar.events.freebusy` (veya `calendar.freebusy`) scope'unu ekle (tek ek, dar kapsam: yalniz musaitlik), ya da `events.list` ile mesgul saatleri hesapla.
- `events.list` `calendar.events` ile calisir (events.list kapsamlari: calendar.readonly, calendar.events.readonly, calendar, ... ; `calendar.events` bu ailede; tam liste sayfada ozetlendi, `calendar.events` adini acik gormedim ama insert sayfasi ve scope tablosu "View and edit events on all your calendars" diyor, list okuma icerir) [list icin tam dogrulama: kismen doğrulanamadı; pratik olarak calisir].
  events.list: `singleEvents=true`, `orderBy=startTime`, `timeMin/timeMax` (RFC3339), `showDeleted=false`. Mesgul hesaplarken `status=cancelled` ve `transparency=transparent` (musait) olanlari atla; tum-gun etkinlikleri (`start.date`) ayri ele al.
- `events.insert` + Meet: `calendar.events` yetkili (insert kapsamlari: calendar, calendar.events, calendar.app.created, calendar.events.owned). Gerekenler: query `conferenceDataVersion=1`, govde `conferenceData.createRequest = {requestId: "<rastgele>", conferenceSolutionKey: {type: "hangoutsMeet"}}` (alan adi referansta `conferenceSolutionKey`, https://developers.google.com/workspace/calendar/api/v3/reference/events). Meet olusumu asenkron: ilk cevapta `status.statusCode = pending` olabilir, sonra `success`. (Rehber sayfasinin ozeti `conferenceSolution` yazdi; referanstaki dogru ad `conferenceSolutionKey`.) 
- `sendUpdates=all` ile attendees'e davet maili gider (https://developers.google.com/workspace/calendar/api/guides/create-events). Ek scope gerekmiyor. Servis hesabi kullanirsak attendee eklemek icin domain-wide delegation gerekir (insert sayfasi). OAuth (kullanici izni, refresh token) ile gider.
- Oneri: `calendar.events` + `calendar.events.freebusy` iki scope (tek ek, minimum yetki) veya yalniz `calendar.events` + events.list. Ikincisi daha az onay isteyen sadelik; ikincisinde recurring/tum-gun hesabi bize ait.

---------------------------------------------------------------------
## E. KISA OZET / A-B ICIN ONERI
---------------------------------------------------------------------
1. Vapi daha duz: tek assistant JSON'u icinde arac + server + secret; arac cevabi `results[{toolCallId,result}]`; tek webhook url. ElevenLabs'te once tool, sonra agent, sonra workspace webhook (3 adim) ve arac cagrisinda toolCallId yok (yalniz parametreler).
2. Sonuc alanlari: Vapi'de `GET /call/{id}` ile zengin nesne (cost USD, recording, analysis.summary); ElevenLabs'te post-call webhook'ta `analysis.transcript_summary`, `metadata.call_duration_secs`, `metadata.cost` (kredi), ses ayri indirilir.
3. Cevapsiz: Vapi `endedReason: customer-did-not-answer|customer-busy|voicemail`; ElevenLabs `call_initiation_failure.failure_reason: no-answer|busy|unknown` ve voicemail icin `call_result: voicemail`.
4. Webhook dogrulama: Vapi `X-Vapi-Secret` (duz paylasilan sir); ElevenLabs `ElevenLabs-Signature: t=..,v0=..` HMAC-SHA256 `t.govde`.
5. Her cagrida lead_id'yi iki saglayicida da dinamik degisken olarak ver; ayrica kendi DB'mizde call_id <-> lead_id eslemesi tut (Vapi `call.id`, ElevenLabs `conversation_id`).
