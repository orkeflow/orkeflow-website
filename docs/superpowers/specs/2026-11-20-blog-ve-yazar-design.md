# Orkeflow blogu ve otomatik blog yazarı

Tarih: 2026-11-20. Yol: mimari (yeni alt sistem). Kaynak kit: `Projeler/SEO_GEO_AEO_Site_Kiti/site-seo-geo`.

## Kullanıcı kararları (kesin)

1. Sitede blog bölümü açılır. "Kaynaklar" bölümü "Blog" olur.
2. Araştırmayı Perplexity, yazımı OpenAI yapar. Yazar talimatı prompt-master ile hazırlanır.
3. Yayın onayı: ilk 4 yazı Telegram'dan "Yayınla / Reddet" ile onaylanır. 4. onaydan sonra yazar
   onaysız yayınlar, Telegram'a yalnız bilgi gelir.
4. Birinci elden bilgi: kullanıcıya bir kez 6 soru sorulur (kit `03-geo-icerik.md`), cevaplar
   "Orkeflow gerçekleri" listesi olur. Listede ya da araştırma kaynağında olmayan sayı yazılmaz.
5. Konular karışık ve satışa yakın: yarısı toptancı ve sipariş, yarısı genel otomasyon ve yapay
   zeka. Her yazı sitedeki bir hizmete bağlanır.
6. Yazar sunucuda (Railway) ayrı bir hizmet olarak çalışır; yazı sitenin koduna dosya olarak girer.
   Veritabanı kullanılmaz.
7. Günler (yazar kararı): salı ve perşembe 04:00 Europe/Istanbul.
8. Blog için ayrı Telegram botu (`BLOG_TG_BOT_TOKEN`, master.env'de). LinkedIn botu paylaşılmaz,
   çünkü LinkedIn şirket hattı aynı botta `getUpdates` okuyor.
9. Yazar adı: "Orkeflow Ekibi" (kurum). Kullanıcı sonra kendi adını isterse tek alan değişir.
10. Kapak görseli yapay zekaya çizdirilmez; site her yazı için başlıklı paylaşım görselini üretir.
11. LinkedIn: kişisel profil perşembe günü en yeni blog yazısını tanıtır (RSS'ten). Ayrıntı: "LinkedIn eki".

## Mimari

```
salı/perşembe 04:00
  yazar (Railway, Python 3.12, tek kopya, /data kalıcı disk)
    konu seç  >  Perplexity araştırma (yedek: OpenAI web araması)
    >  OpenAI yazım (yapılandırılmış çıktı)  >  kalite kontrolü (kalırsa 1 kez baştan)
    >  GitHub: taslak dalı `blog/<slug>` + yazı dosyası
  Vercel: dal için deneme kopyası (preview) kurar
  yazar: deneme kopyası READY olunca Telegram'a link + Yayınla / Reddet
  Yayınla  >  dal main'e birleştirilir  >  Vercel orkeflow.com'u kurar
           >  yazı canlıda 200 dönünce: IndexNow + Telegram "yayınlandı"
  Reddet   >  dal silinir, konu "reddedildi" işaretlenir
```

İki ayrı parça var, birbirine yalnız GitHub üzerinden bağlı:

- **Site** (`Projeler/Orkeflow_Web_Sitesi`, repo `orkeflow/orkeflow-website`, Vercel
  `orkeflow-website`, main'e push yayına alır).
- **Yazar** (yeni: `Projeler/Orkeflow_Blog_Yazari`, ayrı Railway projesi `orkeflow-blog-yazari`,
  servis `yazar`). Düzen LinkedIn çalışanını örnek alır (`sunucu.py` durum makinesi, `/data`,
  geç kalma, deneme sınırı) ama ondan kod içe aktarmaz.

## Bölüm A: Site

### İçerik biçimi
- Her yazı tek dosya: `src/content/blog/<slug>.json`. Şema mevcut `Article` tipinin genişlemesi:
  `slug, title, summary, topic, author, publishedAt, updatedAt?, body, sources, related,
  relatedServices`. Klasördeki her dosya yayındadır (taslaklar yalnız taslak dalında yaşar), bu
  yüzden `status` alanı yoktur. `readingMinutes` dosyada tutulmaz, kelime sayısından hesaplanır.
  `publishedAt` zorunludur; taşınan 3 yazıda git geçmişindeki ilk görünme tarihi kullanılır.
- `topic`: `toptanci-siparis | otomasyon | yapay-zeka` (blog listesindeki üç düğme).
- `body` blokları mevcut türler (`p, h2, ul, ol, note, compare`). Yazar `h2`'yi soru olarak yazar.
- `sources`: `{ name, url, date }[]`, yazı sonunda "Kaynaklar" olarak listelenir.
- Mevcut 3 yazı aynı biçime taşınır; `articles.ts` blog yükleyicisine dönüşür.
- Yükleyici her dosyayı şemayla doğrular. Bozuk dosya **derlemeyi durdurur**; bu sayede bozuk yazı
  deneme kopyasında yakalanır ve main'e hiç girmez. Aynı doğrulama vitest testinde de koşar.

### Sayfalar ve yönlendirme
- `/blog`: en yeni üstte; üç konu düğmesi (`?konu=` değil, ayrı statik yollar
  `/blog/konu/<topic>` ki her biri indekslenebilir sayfa olsun).
- `/blog/<slug>`: mevcut `ArticleLayout` + kaynaklar + ilgili hizmet + benzer yazılar.
- `/kaynaklar` ve `/kaynaklar/:slug` > `/blog` ve `/blog/:slug` kalıcı (308) yönlendirme,
  `next.config.ts` `redirects()`.
- Menü: `primaryNav`'a "Blog", alt bilgide "Kaynaklar" yerine "Blog".
- Görünüm: sitenin tek tasarımı (grafit/krem/turuncu, `.site-theme`); yeni tasarım dili yok.

### SEO
- `pageMetadata` ile başlık, açıklama, canonical. Açıklama 155 karakteri aşarsa kelime sınırında
  kırpılır (kit `parcalar/meta-aciklama-kirpma.ts.ornek`).
- JSON-LD: `BlogPosting` (headline, description, datePublished, dateModified, author =
  Organization "Orkeflow Ekibi", publisher, image, inLanguage tr-TR) + `BreadcrumbList`
  (Ana sayfa › Blog › Yazı). `FAQPage` ve `HowTo` **eklenmez** (kit yapma listesi 2, 3).
- Site haritası: her yazı `lastModified` = `updatedAt ?? publishedAt` (dosyadaki gerçek tarih,
  derleme tarihi değil: kit tuzak 3). `/blog` ve konu sayfaları eklenir, `/kaynaklar` çıkar.
- Paylaşım görseli: `src/app/(site)/blog/[slug]/opengraph-image.tsx`, Orkeflow renkleri, başlık,
  amblem.
- RSS: `/blog/rss.xml` route handler, son 20 yazı. LinkedIn perşembe postu buradan okur.
- IndexNow: anahtar dosyası `public/<anahtar>.txt`; yazar yayından sonra yeni adresi bildirir
  (Bing, Yandex; ChatGPT araması Bing'den beslenir). Google site haritasından bulur. Search
  Console erişim anahtarı bugün yok; bu yüzden bu sürümde Search Console'a gönderim yapılmaz.
- `robots.ts` değişmez: alıntı botları açık (kit `06-ai-bot-politikasi.md`). `llms.txt` yok.
- `isIndexable` mantığı korunur: deneme kopyaları indekslenmez.

### Deneme kopyası erişimi
Vercel'de deneme kopyaları Vercel girişi istiyor (`ssoProtection: all_except_custom_domains`).
Telefondan okunabilmesi için "otomasyon için koruma atlama" anahtarı açılır; Telegram'daki link
`?x-vercel-protection-bypass=<anahtar>&x-vercel-set-bypass-cookie=true` ekiyle gelir. Anahtar
yalnız yazarın Railway değişkeninde ve kullanıcının Telegram sohbetinde durur.

## Bölüm B: Yazar

### Dosyalar
- `sunucu.py`: zamanlama ve durum makinesi.
- `yazar.py`: konu seçimi, araştırma, yazım, kalite kontrolü. `--deneme [--konu <id>]` yerelde
  üretir, `cikti/`'ya yazar; GitHub'dan yalnız mevcut yazıları okur, Telegram'a ve siteye yazmaz.
- `yayin.py`: GitHub (dal, dosya, birleştirme, dal silme, deneme kopyası durumu), canlı
  kontrol, IndexNow.
- `telegram.py`: mesaj, düğme, komutlar (`getUpdates`, yalnız `BLOG_TG_CHAT_ID`).
- `prompts/arastirma.md`, `prompts/yazar.md` (prompt-master ile), `prompts/duzelt.md`.
- `bilgi/orkeflow_gercekleri.md`: 6 sorunun cevapları. `bilgi/hizmetler.json`: sitedeki hizmet
  adları ve adresleri (yazar yalnız bunlara link verir).
- `konular.json`: başlangıçta ~30 konu, `{id, soru, tur, hizmet, aci}`; tür `toptanci-siparis`
  ya da `otomasyon`/`yapay-zeka`. Kullanıcı bir kez göz atar.

### Konu seçimi
Sıra türler arasında dönüşümlüdür (toptancı/sipariş, sonra genel). Kullanılmış ve reddedilmiş
konular seçilmez. Kalan konu 6'nın altına inince Telegram'a "konu listesi azalıyor" yazılır ve
yazar 10 yeni konu önerir (kullanıcı onaylamadan listeye girmez).

### Araştırma
Perplexity Agent API (`/v1/responses`, LinkedIn'deki çağrı biçimi). İstenen: konuyla ilgili
güncel, doğrulanabilir bilgiler; her biri kaynak adı, adresi ve tarihiyle; Türkiye'de bu konuda
sık sorulan sorular. Cevap boşsa ya da 3'ten az kaynak dönerse OpenAI web araması tamamlar.

### Yazım
- Model tek ayarda (`MODEL_YAZAR`). Hesapta gpt-5.5 ve gpt-6 ailesi var; plan aşamasında aynı
  konuyla iki aday model karşılaştırılır, kullanıcıya iki örnek gösterilir, seçilen yazılır.
- Yapılandırılmış çıktı (JSON şema = site şeması). Model metin döndürür, dosyayı yazar kurar.
- Yapı (kit `03-geo-icerik.md`): başlık aranan soru; ilk paragraf 2-4 cümlede doğrudan cevap;
  4-7 soru başlıklı bölüm, her biri 200-400 kelime; en az bir "Orkeflow gerçeği"; kaynaklar;
  ilgili hizmete tek cümlelik yönlendirme. Toplam 1.200-1.800 kelime.
- Dil: sitenin dili (Türkçe, sitedeki mevcut yazım; "yapay zekâ" gibi). Uzun tire yok.

### Kalite kontrolü (boş liste = geçti)
- Şema geçerli; slug benzersiz ve Türkçe karaktersiz; başlık ≤ 70, açıklama 120-155 karakter.
- Kelime sayısı ve bölüm uzunlukları aralıkta; ilk paragraf ≤ 4 cümle.
- Her sayı (rakamla ya da "yüzde", "kat" gibi) ya araştırma metninde ya gerçekler listesinde
  geçiyor. Geçmeyen sayı = kalır.
- Fiyat (`TL`, `₺`, "fiyat", "ücret") yok; "müşterimiz/müşterilerimiz", uydurma vaka ve yorum yok.
- En az 3 kaynak, hepsi araştırmada dönen adreslerden.
- `relatedServices` yalnız `bilgi/hizmetler.json`'daki slug'lar.
- Uzun tire yok; anahtar kelime doldurma yok (aynı ifade 8'den fazla geçmez).
- Son 20 yazıyla benzerlik: küçük modelle tekrar kontrolü (LinkedIn'deki yöntem); çok benziyorsa kalır.
Kalırsa `prompts/duzelt.md` ile bir kez düzeltilir; yine kalırsa o gün yazı çıkmaz, Telegram'a
kalan maddeler yazılır.

### Durum makinesi (`/data/durum.json`, atomik yazım)
`bekliyor > uretim > taslak_kuruluyor > onay_bekliyor > yayinlaniyor > yayinlandi > bekliyor`.
Ek: `onay_sayisi` (4'e ulaşınca `onay_modu = false`), `duraklatildi`, `bekleyen_taslak`.
- `onay_bekliyor` varken yeni yazım günü gelirse yeni yazı yazılmaz, hatırlatma gider.
- Taslak 7 gün cevapsız kalırsa dal silinir, konu listeye geri döner.
- Onaysız modda da yayın deneme kopyası READY olmadan yapılmaz.
- Sunucu yeniden başlarsa durum diskten okunur. Yazım saatinden 4 saat geçtiyse o gün atlanır.
- Üretim en çok 3 kez denenir. Belirsiz birleştirme (ağ kopması) kendiliğinden tekrarlanmaz;
  önce GitHub'da main'de dosya var mı bakılır.

### Telegram
- Taslak mesajı: başlık, 2 cümlelik özet, kelime sayısı, kaynak sayısı, deneme linki,
  düğmeler [Yayınla] [Reddet]. Düğme verisi taslağın slug'ını taşır; eski düğme "Bu taslak eski"
  cevabı alır.
- Komutlar: `dur`, `devam`, `onayli` (her yazıyı kalıcı olarak onaya sunar), `otomatik` (onaysız moda döner), `durum`.
- Yalnız `BLOG_TG_CHAT_ID` sohbeti dinlenir. Chat ID, kullanıcı bota "merhaba" yazınca alınır.

### Hesap bilgileri (Railway değişkenleri; değerler yazılmaz)
`OPENAI_API_KEY`, `PERPLEXITY_API_KEY` (LinkedIn .env'inden), `BLOG_TG_BOT_TOKEN`,
`BLOG_TG_CHAT_ID`, `GITHUB_TOKEN` (orkeflow hesabı, repo üzerinde push yetkisi doğrulandı),
`VERCEL_BYPASS_SECRET`, `INDEXNOW_KEY`. Deneme kopyasının durumu ve adresi Vercel anahtarı
olmadan GitHub'ın "deployments" kayıtlarından okunur (Vercel bu kayıtları GitHub'a yazar). Hiçbiri kayda ya da Telegram hatasına yazılmaz.

## LinkedIn eki (2026-11-20 güncellendi)

Şirket sayfası iptal edildi; LinkedIn her şeyi kullanıcının kişisel profilinden paylaşır ve bunu
`Linkedin_Otomasyon` oturumu yürütür (bu iş LinkedIn dosyalarına dokunmaz). Perşembe 08:30 postu,
`https://orkeflow.com/blog/rss.xml` akışındaki en yeni ve daha önce paylaşılmamış yazının
tanıtımıdır (tekrar `guid` ile engellenir; yazı yoksa müşteri içeriğine düşer). Bu yüzden RSS
sözleşmesi sabittir: RSS 2.0, her `<item>`'da `title`, tam https `link`, düz metin `description`
(yazının `summary`'si), RFC 822 `pubDate`, kalıcı `guid` (yazı adresi). Akışta yalnız main'deki
yazılar bulunur, en yeni üstte. RSS canlıya çıkınca LinkedIn oturumuna haber verilir.

## Test

Dış hizmete bağlanmayan testler:
- Site: şema doğrulayıcı (geçerli/bozuk örnek), yönlendirmeler, site haritası tarihleri,
  RSS çıktısı, açıklama kırpma, `BlogPosting` alanları.
- Yazar: takvim (salı/perşembe 04:00, geç kalma), konu sırası ve atlama, kalite kontrolünün her
  kuralı ayrı ayrı, sayı kontrolü, durum geçişleri (onay, red, 7 gün, 4. onayda mod değişimi,
  bekleyen taslakta yeni yazı yazılmaması), eski Telegram düğmesi, yalnız doğru sohbetin dinlenmesi.
- Yayından sonra kitin denetçisi (`denetle.py`) canlı `/blog` ve bir yazı üzerinde koşar;
  kırmızı bulgu kalmaz.

## Uygulama sırası ve kapılar

1. Site değişiklikleri ayrı dalda; testler geçer; Vercel deneme kopyası.
   **Kapı 1: kullanıcı blog bölümünü deneme kopyasında görür, onaylar.** Sonra main'e birleşir.
2. Yazar kodu ve testleri (yerel, canlıya dokunmadan). Kullanıcıya 6 soru; gerçekler listesi.
   Konu listesi kullanıcıya gösterilir.
3. `--deneme` ile iki örnek yazı (biri toptancı, biri genel), model karşılaştırmasıyla.
   **Kapı 2: kullanıcı örnekleri okur, düzeltme ister ya da onaylar.**
4. Kullanıcı bota "merhaba" yazar; chat ID alınır. Vercel koruma atlama anahtarı açılır.
5. **Kapı 3: canlıya alma onayı.** Railway'e kurulur. İlk yazı bir sonraki salı ya da perşembe.
6. Kitin denetçisi canlı blogda koşar. README, hafıza notu. LinkedIn eki ilgili oturuma iletilir.

## Riskler

- Yapay zeka yazısı yanlış iddia içerebilir. Sayı kontrolü, kaynak zorunluluğu, ilk 4 onay ve
  `onayli` komutu bunu azaltır, sıfırlamaz.
- Google, yalnız araştırmadan derlenmiş yazıyı zayıf bulabilir. Gerçekler listesi her yazıya
  birinci elden bilgi koyar; liste zamanla büyütülmeli.
- Sıralama haftalar alır (kit `05-gerceklik-kontrolu.md`); ilk ay sonuç beklenmez.
- Yazar main'e doğrudan birleştirir. Yerel site klasörü geride kalır; site üzerinde elle çalışırken
  önce `origin/main` çekilir.
- GitHub ve Vercel anahtarlarının süresi dolarsa yayın durur; hata Telegram'a düşer.
