# Yönetim: ajan merkezi, hafıza, onaylar, ön görüşme ve Jarvis: tasarım

Tarih: 2026-11-23 · Durum: onaylandı; 1. aşama canlıda (2026-11-23, site 65d0c57, Railway orkeflow-ajan-merkezi)

## Amaç

Sahibin Yönetim bölümü (`/panel/yonetim`, yalnız `owner`) işleri sahibin yerine yürüten ajanların yönetildiği yer olur. Ajanlar ve hafıza **arka planda, siteden bağımsız, 7/24** çalışır. Site yalnız gösterir, onay alır ve iş kuyruğuna iş bırakır.

Bu yapı 10 Ekim'de kaldırılan "ajan ofisi"nin (`20261011000100_drop_agents.sql`) yerine geçmez, onu geri getirmez. Sıfırdan, daha dar ve onay odaklı kurulur.

## Kullanıcı kararları (2026-11-23)

| Konu | Karar |
|---|---|
| Ajan işleri | Talepleri karşılama, müşteri sistemlerini izleme, pazarlamayı tek yerden yönetme, günlük özet. İleride yeni ajanlar eklenecek: yapı yeni ajana sayfa açmadan açık olmalı. |
| Hafıza içeriği | Müşteri geçmişi, sahibin tercihleri, şirket bilgisi, ajanların iş kaydı. |
| Hafızaya yazma | Ajan **önerir**, sahip onaylar. Onaysız hiçbir bilgi hafızaya girmez. |
| Dışarıya giden her şey | Sahibin onayı olmadan çıkmaz. **Tek istisna:** ücretsiz danışmanlık formundan sonraki ilk e-posta ve ön görüşme araması. |
| Jarvis | Yazılı sohbet, Yönetim içinde. Ses ve telefon kanalı yok. |
| Uyarı ve özet kanalı | Yönetim sayfası + e-posta (info@orkeflow.com). |
| Yapay zeka bütçesi | Ayda 20 dolar. %80'de uyarı, %100'de yapay zeka isteyen işler durur. |
| Ön görüşme hizmeti | Vapi ve ElevenLabs Ajanları ikisi de kurulur, sahip deneyip seçer. |
| Ön görüşme yolu | Telefonla arama + e-postadaki bağlantıdan tarayıcıda görüşme, ikisi birden. |
| Görüşmenin sonu | Asistan sahibin Google Takvimi'nden boş saat önerir, randevuyu koyar. |
| Takvim | Google Takvim, info@orkeflow.com, Google Meet bağlantısıyla. |
| E-posta | Resend kullanılmaz. Merkezin bütün e-postaları (sahibe özet ve uyarı, müşteriye ilk e-posta) info@orkeflow.com Gmail hesabından, mevcut Google izniyle (Gmail API) gider. Sitenin bugünkü Resend talep bildirimi 2. aşamada merkeze (Gmail) taşınır. |
| Randevu saatleri | Hafta içi 10.00-18.00 (Europe/Istanbul), 30 dakika, takvimde dolu saatler atlanır. |

Asistan kendi kararımızla: konuşmaya "Orkeflow'un yapay zeka asistanıyım, görüşme kayda alınıyor" diye başlar; yalnız her gün 09.00-20.00 arası arar, dışında gelen talep ertesi sabah 09.00'da aranır ve e-posta bunu söyler. Formda ayrı, önceden işaretsiz bir izin kutusu olur: "Yapay zeka asistanının beni aramasına izin veriyorum." İşaretsizse arama yapılmaz, yalnız bağlantılı e-posta gider.

## Mimari (seçilen: ayrı ajan merkezi)

```
orkeflow.com (Vercel, Next.js)                 Ajan merkezi (Railway, Python)
 ├─ /api/lead ── leads + ajan_isleri(on_gorusme) ─┐
 ├─ /panel/yonetim/* (owner)  okur / onaylar      │  döngü: iş al (claim) → çalıştır → kaydet
 ├─ /gorusme/[jeton]  tarayıcıda görüşme          │  zamanlayıcı: sabah özeti, izleme taramaları
 └─ Jarvis (6. aşama)                            │  HTTP: /saglik, /arama/vapi, /arama/elevenlabs
                                                  ▼
                         Supabase orkeflow-website (ggucntftmmbauvviwggr)
                         tablolar + RLS (owner) + pgvector, merkez service role ile yazar
```

Elenen yollar: her şeyi Vercel içinde yapmak (cron günde bir, uzun iş kesilir, "arka planda sürekli" isteğine uymaz); eski Modal motorunu büyütmek (ikinci platform, şu an devrede değil). Eski `engine/` içindeki Intake/Scout mantığı 3. aşamada merkeze taşınır, `engine/` sonra emekliye ayrılır.

Merkez notları:
- Python 3.12, tek Railway servisi, kalıcı süreç: stdlib HTTP sunucusu (webhook + sağlık; blog yazarıyla aynı yapı) ve aynı süreçte iş döngüsü + zamanlayıcı.
- Supabase'e PostgREST (requests, service role) ile bağlanır. İş alma atomik olmalı: `ajan_is_al()` SQL fonksiyonu `for update skip locked` kullanır, RPC ile çağrılır. (Windows'ta psycopg DLL'i engelli; doğrudan Postgres sürücüsü gerekirse pg8000.)
- `railway.json` 2026-12-01'de bitiyor: başlatma komutu ve yeniden başlatma ayarı servise doğrudan yazılır.
- Merkez Supabase'i birkaç saniyede bir sorguladığı için ücretsiz planın 7 gün hareketsizlik duraklatması tetiklenmez.
- Yapay zeka: OpenAI (hesap mevcut). Model ortam değişkeniyle seçilir (`MODEL_AJAN`, `MODEL_GOMME`); ad, sağlayıcının güncel listesinden doğrulanır, uydurulmaz. Hafıza araması için gömme + pgvector.

## Veri modeli (yeni göç dosyası, ekleyici)

- `ajanlar`: anahtar (pk, ör. `on_gorusme`, `talep`, `izleme`, `pazarlama`, `ozet`), ad, açıklama, aktif, zamanlama (metin, ör. her gün 07:30), son_calisma, son_durum. Yönetim sayfası listeyi buradan çizer; yeni ajan = yeni satır, yeni sayfa değil.
- `ajan_isleri`: id, ajan, tur, girdi jsonb, durum (`bekliyor|calisiyor|bitti|hata|iptal`), calisma_zamani (ileri tarihli iş için), deneme, hata, sonuc jsonb, maliyet_usd, zaman damgaları. Aynı zamanda iş kaydı görevini görür.
- `onaylar`: id, tur (`eposta|blog|hafiza|teklif|diger`), ajan, lead_id null, baslik, icerik jsonb, durum (`bekliyor|onaylandi|duzeltildi|reddedildi`), sahip_notu, karar_zamani. Düzeltme ve red, ilgili ajana bir "ders önerisi" işi doğurur; ders de `onaylar`a `hafiza` türünde düşer.
- `hafiza`: id, tur (`musteri|tercih|sirket|is_kaydi`), konu, icerik, kaynak (onay id / iş id), lead_id null, gomme vector, durum (`aktif|silindi`), zaman damgaları. Yalnız onaylanan öneri buraya yazılır.
- `harcama`: gün, ajan, kalem (`yapay_zeka|arama`), tutar_usd. Bütçe kontrolü yalnız `yapay_zeka` kalemini sınırlar; arama ücreti ayrı gösterilir.
- `gorusmeler`: id, lead_id, saglayici (`vapi|elevenlabs`), yol (`telefon|web`), durum (`planlandi|ariyor|cevapsiz|tamamlandi|basarisiz`), deneme, baslangic, sure_sn, ozet, transkript, kayit_url, randevu_baslangic, meet_url, maliyet_usd.
- `leads`a eklenir: `arama_izni boolean default false`, `gorusme_jetonu_ozeti text` (yalnız sha256).

RLS: hepsinde yalnız `owner` okur/yazar (mevcut `profiles.role` deseni). Merkez service role kullanır. Tarayıcıya gizli anahtar gitmez.

## Aşamalar

Her aşama ayrı plan, ayrı canlıya alma, sonunda sahibin gördüğü bir kapı.

### 1. Temel
- Göç dosyası (yukarıdaki tablolar), `ajanlar`a başlangıç satırları.
- Ajan merkezi iskeleti: iş döngüsü, zamanlayıcı, bütçe koruyucu, `/saglik`, yapılandırılmış log (form içeriği loglanmaz).
- **Sabah özeti ajanı** (her gün 07:30): dünkü talepler, bekleyen onaylar, hatalar, harcama. Yönetim'de gösterilir ve e-postayla (Gmail API, info@orkeflow.com hesabından) gönderilir. Bu sahibe giden iç e-postadır, onay kuralına girmez.
- Sayfalar: Genel bakış (mevcut `/panel/yonetim` genişler: özet, bekleyen onay sayısı, uyarılar), Ajanlar, Onaylar, Hafıza. Sahibin menüsüne eklenir (`src/lib/auth/access.ts`).
- Kapı: sahip sayfaları görür, bir test hafıza önerisini onaylar, sabah özeti e-postası gelir.

### 2. Ön görüşme hattı
Akış:
1. Form gönderilir. `/api/lead` talebi kaydeder (sahibe giden talep bildirimi artık Resend'den değil, merkezden Gmail ile gider; Resend kaldırılır), `arama_izni`ni kaydeder, `ajan_isleri`ne `on_gorusme` işi bırakır.
2. Merkez işi birkaç saniye içinde alır. Kalıp e-posta (onaysız, tek istisna) müşteriye gider: "Talebiniz alındı. 5 dakika içinde yapay zeka müşteri asistanımız sizi arayıp kısa bir ön görüşme yapacak. Uygun değilseniz şu bağlantıdan istediğiniz an görüşebilirsiniz." Saat 09.00-20.00 dışıysa "yarın sabah 09.00'dan sonra" der. İzin yoksa arama cümlesi çıkar, yalnız bağlantı kalır.
3. İzin varsa ve saat uygunsa 2-3 dakika sonra arama başlar. Açılmazsa 2 saat sonra (pencere içindeyse) bir kez daha; sonra durur. Aynı telefona 30 gün içinde ikinci talep yeni arama başlatmaz.
4. Bağlantı `/gorusme/[jeton]`: jetonu merkez, ilk e-postayı gönderirken üretir; 32 bayt rastgele jeton, DB'de yalnız özeti, 7 gün geçerli, tamamlanmış görüşmeden sonra kapanır, `noindex`. Sayfa aynı asistanı tarayıcıda açar (Vapi web SDK ya da ElevenLabs widget; ElevenLabs için imzalı adres sunucudan alınır).
5. Asistan (adı "Deniz", Türkçe, en çok ~5 dk): işletme ve sektör, bugünkü süreç, en büyük zaman kaybı, aciliyet. Sonra iki araç çağırır: `bos_saatler` (mevcut `calendar.events` izniyle takvimdeki etkinlikler listelenip dolu saatler çıkarılır, hafta içi 10-18, 30 dk, 14 gün, en erken ertesi iş günü) ve `randevu_olustur` (events.insert, Meet, katılımcı müşteri, `sendUpdates=all`). Araçlar merkezin `/arama/vapi` ve `/arama/elevenlabs` uçlarına gelir, paylaşılan gizli anahtarla doğrulanır.
6. Görüşme sonu bildirimi → `gorusmeler` güncellenir, özet Onaylar'a "müşteri geçmişi" hafıza önerisi olarak düşer. Görüşmeler sayfası (Yönetim altında) listeyi, özeti, kaydı, randevuyu gösterir.

Takvim izni: mevcut Google izni (`_knowledge/credentials/oauth/orkeflow-takvim-token.json`, `calendar.events`). Boş saatler etkinlik listesinden hesaplanır; ek izin gerekirse sahip bir kez Google onay ekranından geçer.

Telefon: Türkiye kuralları nedeniyle Vapi/ElevenLabs Türk arayan numarası veremiyor. Başlangıçta Twilio numarası (yurtdışı arayan numarası) iki hizmete de bağlanır; Türkiye arama izni açılır. Türk numarasına geçiş (aracı SIP hizmeti üzerinden) ayrı, sonraki iş.

Hizmet seçimi: `ON_GORUSME_SAGLAYICI = vapi | elevenlabs | sirayla`. Deneme süresince `sirayla`. Kapı: sahip kendi numarasıyla iki hizmetten de test araması alır, bağlantıdan bir görüşme yapar, randevu takvime düşer; sonra birini seçer.

Yasal: gizlilik metnine yapay zeka araması, kayıt ve saklama süresi eklenir (`NEXT_PUBLIC_LEGAL_TEXTS_APPROVED` hala false; metin taslak olarak hazırlanır, sahip onaylar).

### 3. Talep ajanı
Görüşme özeti + form + (varsa) site taraması (eski Scout mantığı, Apify) → teklif/cevap taslağı Onaylar'a. Gönder tuşuna sahip basar. Düzeltmeler tercih dersi önerisi doğurur.

### 4. İzleme ajanı
Sipariş Asistanı (ayrı Railway Postgres) için: o serviste anahtarlı, salt okunur bir durum ucu (son mesaj zamanı, hata sayısı, deneme bitişi, bağlantı durumu). Merkez 15 dakikada bir okur, eşik aşılınca Yönetim'de uyarı + e-posta. Sipariş Asistanı'nın canlıya alma kuralları (yedek, açık onay) aynen geçerli.

### 5. Pazarlama
LinkedIn botunun durumu Yönetim'de görünür. LinkedIn kodu ancak o projenin kendi kurallarıyla değişir. Blog yazarı bu aşamanın dışında (sahip kararı 2026-11-23: kendi yönetim sayfasıyla zaten çalışıyor).

### 6. Jarvis
Yönetim içinde yazılı sohbet. Okuma araçları: hafıza araması, bekleyen onaylar, iş kaydı, görüşmeler, harcama. Yazma araçları: yalnız `ajan_isleri`ne iş bırakmak ve hafıza önerisi yapmak. Dışarıya kendisi hiçbir şey göndermez. Bütçeye tabidir.

## Hata durumları

- Merkez kapalıysa form yine çalışır; iş kuyrukta bekler. Genel bakış "merkez yanıt vermiyor" gösterir (son nabız > 2 dk).
- İş en çok 3 deneme; sonra `hata`, sabah özetinde ve Genel bakışta görünür.
- Bütçe dolunca yapay zeka işleri `bekliyor`da kalır, ön görüşme e-postası (kalıp, yapay zekasız) yine gider.
- Takvim ya da arama hizmeti hata verirse asistan "ekibimiz sizi arayacak" der, Onaylar'a uyarı düşer.
- Okunamayan sayı sıfır gösterilmez, "Okunamadı" yazılır (mevcut kural).

## Test

- Site: Vitest (yeni sayfalar, form izin kutusu, `/api/lead` iş bırakma, jeton doğrulama).
- Merkez: pytest; dış hizmetler (OpenAI, Gmail, Vapi, ElevenLabs, Google) sahte; iş alma yarışı, bütçe sınırı, saat penceresi, tekrar arama, 30 gün kuralı.
- Gerçek arama, e-posta ve takvim yalnız aşama kapısında, sahibin kendi numarası ve e-postasıyla.

## Kapsam dışı

Sesli Jarvis, telefondan Jarvis, ajan başına serbestlik anahtarı, Türk arayan numarası (2. aşamadan sonra ayrı iş), eski ajan ofisi / beceri kütüphanesi.
