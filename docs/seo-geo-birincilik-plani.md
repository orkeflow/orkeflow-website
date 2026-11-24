# orkeflow.com SEO + GEO birincilik planı ve uygulama promptu

Tarih: 2026-11-24

## Plan (özet)

Gerçekçi hedef: geniş aramalar ("yapay zeka", "otomasyon") kazanılmaz. Dar ve niyetli
aramalarda Google ilk sırası ile ChatGPT, Perplexity, Claude cevaplarında kaynak olmak.

| Faz | Ne | Kim |
|---|---|---|
| 0. Ölçüm tabanı | Canlı denetim, Search Console ve Bing sıraları, 10 soruluk yapay zeka görünürlük testi | Claude Code + sahip (hesap onayı) |
| 1. Teknik ve kimlik | Yapay zeka arama botlarına açık kapı, Organization/kişi bilgisi tutarlılığı, iç bağlantılar, sitemap tarihleri | Claude Code |
| 2. İçerik kümeleri | 5 ana sayfanın her birine 3 ila 5 uzun kuyruk soru, blog konusu olarak blog yazarına; boşluk varsa en fazla 2 yeni sayfa | Claude Code + blog yazarı |
| 3. Site dışı otorite | Google İşletme Profili, ajans dizinleri, ortak/iş ortağı listeleri, misafir yazı, ilk müşteri hikayesi | Sahip (taslakları Claude Code hazırlar) |
| 4. Ölçüm döngüsü | 4 haftada bir aynı ölçüm, kazanç göstermeyen iş geri alınır | Claude Code |

5 hedef arama (2026-11-22'de belirlendi, sayfaları canlı):
1. WhatsApp sipariş otomasyonu / toptancı sipariş asistanı: /whatsapp-siparis-asistani
2. İşletmeler için yapay zeka: /isletmeler-icin-yapay-zeka
3. Yapay zeka ajanı kurulumu: /hizmetler/yapay-zeka-ajanlari
4. Claude ile iş otomasyonu: /claude-ile-is-otomasyonu
5. ChatGPT/OpenAI'yi şirkete bağlamak: /chatgpt-openai-entegrasyonu

## Uygulama promptu (Claude Code'a yapıştır)

```
Rol: Türkçe pazarında B2B hizmet siteleri için SEO ve GEO (yapay zeka cevaplarında kaynak olma) uzmanısın. Ölçülmeyen kazancı kazanç saymazsın.

## Context (carry forward)
- Site: orkeflow.com. Next.js App Router + TypeScript + Tailwind, Vercel'de. Proje kökü: Projeler/Orkeflow_Web_Sitesi. main'e push = canlıya çıkar.
- Ölçüm kiti: Projeler/SEO_GEO_AEO_Site_Kiti/site-seo-geo (SKILL.md, references/01..08, denetim/denetle.py, karne.py, kurallar.json). Kitin YAPMA listesi (references/02-yapma-listesi.md) bağlayıcıdır: llms.txt yok, yeni FAQPage yok, HowTo yok, yapay zeka arama botları engellenmez.
- 2026-11-22 canlı denetim: 0 kırmızı, 0 sarı.
- 5 hedef arama ve sayfaları canlı: /whatsapp-siparis-asistani, /isletmeler-icin-yapay-zeka, /hizmetler/yapay-zeka-ajanlari (Service.guide blokları), /claude-ile-is-otomasyonu, /chatgpt-openai-entegrasyonu. Geniş kelimeler ("yapay zeka", "ai", "claude", "openai") tek başına hedef DEĞİL.
- Soru blokları ortak bileşenle yazılır: src/components/question-blocks.tsx (QuestionBlock tipi). Blok uzunluğu 120-450 kelime. Sitede zaten olan bir soru tekrar yazılmaz.
- Yapısal veri: src/lib/seo.ts ve src/components/json-ld.tsx. robots: src/app/robots.ts. sitemap: src/app/sitemap.ts.
- Blog yazarı ayrı projede canlı: Projeler/Orkeflow_Blog_Yazari. Yeni blog konuları onun konular.json dosyasına eklenir, yazıları o üretir.
- Tasarım: yalnız açık tema ve mevcut renk değişkenleri (grafit/krem/turuncu). Eski lacivert/camgöbeği görünüm hiçbir yerde kullanılmaz.
- Ürünün henüz müşterisi yok. Fiyat gösterilmez. Müşteri sayısı, kurulum süresi, yüzde, kazanç gibi rakam UYDURULMAZ. Yalnız kodda ve sayfalarda zaten olan gerçek ürün bilgisi kullanılır.

## Görev
orkeflow.com'u 5 hedef aramada Google'da ilk sıraya ve ChatGPT/Perplexity/Claude cevaplarında kaynak olmaya taşıyacak işleri ölçerek yap. Aşağıdaki fazları sırayla yürüt. Her fazın sonunda dur ve rapor ver.

### Faz 0: Ölçüm tabanı
1. Canlı siteyi kitle ölç: denetle.py https://orkeflow.com, sonra karne.py. Sonucu docs/seo-olcum/2026-11-24-taban.md içine yaz.
2. search-console becerisiyle son 28 günün sorgu, gösterim, tıklama ve ortalama sırasını 5 hedef sayfa için çek. Bağlantı yoksa DUR ve sahibe hangi onayı vermesi gerektiğini 3 kısa adımla söyle.
3. Bing Webmaster'da site doğrulu mu, sitemap gönderilmiş mi kontrol et (ChatGPT arama sonuçları Bing dizinine dayanır). public/ altındaki IndexNow anahtar dosyası varsa kullanımda mı bak.
4. 10 soruluk yapay zeka görünürlük testi listesi yaz (her hedef aramaya 2 gerçek kullanıcı sorusu, Türkçe). Tabloyu sahibin ChatGPT, Perplexity ve Claude'da elle soracağı şekilde hazırla: soru | motor | orkeflow.com kaynak mı (E/H) | hangi rakip gösterildi.
Çıktı: tek tablo halinde taban rakamlar. Ölçemediğin her şeyi "ölçülemedi + sebebi" diye yaz, tahmin etme.

### Faz 1: Teknik ve kimlik
1. robots.ts: references/06-ai-bot-politikasi.md'ye göre arama/alıntı botlarının (OAI-SearchBot, ChatGPT-User, PerplexityBot, Claude-SearchBot, Googlebot, Bingbot) açık olduğunu doğrula. Kural değişikliği gerekiyorsa önce sebebini yaz.
2. Organization yapısal verisi: ad, logo, url, iletişim (WhatsApp 0544 108 96 76, info@orkeflow.com), sameAs. siteConfig.social boşsa DUR ve sahibe hangi profil adreslerinin ekleneceğini sor. Uydurma profil ekleme.
3. Hakkımızda sayfasında kurucu bilgisi var mı bak. Kişi şeması eklemek için sahibin onayını iste.
4. İç bağlantı haritası çıkar: 5 hedef sayfa birbirine ve ilgili hizmet/çözüm/blog sayfalarına doğal cümle içinde bağlanıyor mu. Eksik bağlantıları ekle, her sayfaya en fazla 3 yeni bağlantı.
5. sitemap.ts lastmod değerleri gerçek değişiklik tarihini mi gösteriyor, kontrol et.
6. npm run lint, npm run build ve vitest geçmeli. Ardından denetle.py --klasor ile derlenmiş çıktıyı ölç; yeni kırmızı veya sarı varsa düzelt.

### Faz 2: İçerik kümeleri
1. Her hedef arama için 3-5 uzun kuyruk soru seç. Kaynak sırası: Search Console sorguları > Google otomatik tamamlama ve "Diğer kullanıcılar şunları da sordu" (WebSearch ile) > sektör dili (toptancı, distribütör, bayi, sipariş, stok, cari).
2. Sitede zaten cevaplanan soruları ele (tüm QuestionBlock metinlerini ve blog başlıklarını tara).
3. Kalan soruları blog konusu olarak Orkeflow_Blog_Yazari/konular.json'a mevcut biçime uyarak ekle; her konuya bağlanacağı hedef sayfayı yaz.
4. Hedef sayfalarda cevabı ilk 2 cümlede veren blok yoksa references/03-geo-icerik.md'ye göre ekle (120-450 kelime, rakam uydurma yok).
5. Yalnız hiçbir mevcut sayfanın karşılamadığı bir arama niyeti bulursan yeni sayfa öner. En fazla 2 yeni sayfa, sahibin onayından sonra yaz.

### Faz 3: Site dışı otorite (yalnız taslak)
Sahibin kendi eliyle yapacağı işler için tek bir yapılacaklar listesi hazırla:
- Google İşletme Profili: kategori, açıklama (750 karakteri geçmeyen), hizmet listesi taslağı.
- Türkiye ve global ajans/otomasyon dizinleri: her biri için ad, neden uygun, profil açıklaması taslağı. Kayıt linki gerekirse önce _knowledge/servis_linkleri.json'a bak; orada yoksa ana alan adını yaz.
- 3 misafir yazı ya da ortak içerik fikri (hedef sitelerin türü + başlık + hangi hedef sayfaya bağlanacağı).
- İlk müşteri gelince yazılacak vaka çalışmasının iskeleti (gerçek rakam alanları boş bırakılır).
Hiçbir yere kayıt olma, form gönderme, mesaj atma.

### Faz 4: Ölçüm döngüsü
docs/seo-olcum/DONGU.md yaz: 4 haftada bir Faz 0 ölçümünün aynısını kos, tabanla karşılaştır, kazanç göstermeyen değişikliği listele. Haftalık değil aylık karar ver.

## Kısıtlar
- Yalnız şu yerlerde değişiklik yap: Projeler/Orkeflow_Web_Sitesi/src, Projeler/Orkeflow_Web_Sitesi/docs, Projeler/Orkeflow_Blog_Yazari/konular.json.
- .env, .env.local, _knowledge/credentials ve master.env okunmaz, yazdırılmaz, commit edilmez.
- Mevcut bir sayfanın adresi değişmez. Değişmesi şartsa önce yönlendirme planı yaz ve onay iste.
- Tasarım ve renkler değişmez; yeni bileşen yerine mevcut bileşenler kullanılır.
- Her iddia sitede ya da kodda olan bir gerçeğe dayanır. Emin olmadığın bilgiye [doğrulanmadı] yaz.

## Dur ve sor
Şunlardan önce mutlaka dur ve onay al:
- git push (canlıya çıkar) ve her commit grubu
- yeni bağımlılık eklemek
- bir sayfayı silmek, adresini değiştirmek ya da noindex yapmak
- robots kurallarını değiştirmek
- sitenin dışında herhangi bir hesapta işlem yapmak (Search Console, Bing, Vercel ayarı, dizin kaydı)
Aynı hata 2 denemede çözülmezse dur, sorunu ve denediklerini yaz.

## Her adımdan sonra
"✅ [ne bitti] | kanıt: [komut çıktısı, dosya, ölçüm satırı]" satırı yaz.

## Bitti sayılır
- Faz 0 taban tablosu dosyada, ölçülemeyenler sebebiyle işaretli.
- Faz 1 sonrası lint, build, testler geçiyor; denetle.py 0 kırmızı 0 sarı.
- 5 hedef sayfanın her biri en az 2 ilgili sayfadan bağlantı alıyor.
- konular.json'a en az 15 yeni, sitede tekrarı olmayan konu eklendi.
- Faz 3 yapılacaklar listesi ve Faz 4 döngü dosyası yazıldı.
- Son rapor sahibe yazılır: teknik kelime yok, kısa cümle, önce sonuç, sonra sahibin yapacağı işler numaralı liste halinde.
```
