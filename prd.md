# Orkeflow — Kapsamlı Web Sitesi Üretim Promptu ve PRD

**Proje:** Orkeflow Yapay Zekâ ve Otomasyon Ajansı Web Sitesi  
**Doküman tarihi:** 3 Ekim 2026  
**Sürüm:** 1.0  
**Durum:** Üretime başlanabilir ürün tanımı; işletmeye ait eksik bilgiler yayın öncesinde tamamlanacak.  
**Ana dil:** Türkçe  
**Hedef çıktı:** Mevcut marka kimliğini kullanan, çok sayfalı, mobil uyumlu ve çalışır dönüşüm akışlarına sahip ajans sitesi.

> Bu dosya hem bir geliştirme ajanına verilecek üretim promptunu hem de kapsamı, fazları ve kabul kriterlerini içerir. Önceki çalışmada üretilen logo ve video zorunlu proje varlıklarıdır. Yeni bir logo veya bunların yerine geçecek bir stok video üretme.

## 1. Kopyalanabilir ana üretim promptu

```text
Orkeflow adlı yapay zekâ ve otomasyon ajansı için kapsamlı, profesyonel,
çok sayfalı ve üretime hazırlanmış bir web sitesi geliştir.

Orkeflow; tekrar eden işleri otomatikleştiren, dijital yapay zekâ ajanları
kurabilen ve şirketlerin kullandığı araçları birbirine bağlayan bir ajanstır.
Marka yaklaşımı, arka planda çalışan dijital ajan zekâsını birbirine bağlanan
veri ve iş akışlarıyla birleştirir. Ziyaretçi sitenin ilk ekranında ne
yaptığımızı, hangi problemi çözdüğümüzü ve nasıl iletişime geçeceğini anlamalı.

ÖNEMLİ: Bu projede daha önce oluşturulmuş Orkeflow logosunu ve tanıtım
videosunu kullan. Kaynak dosyalar proje kökündeki output/ klasöründedir:

- output/orkeflow-logo-dark.svg: koyu zemindeki ana logo.
- output/orkeflow-logo-light.svg: açık zemindeki ana logo.
- output/orkeflow-logo-white.svg ve output/orkeflow-logo-black.svg:
  tek renkli logo varyantları.
- output/orkeflow-mark.svg: tek başına ajan ve akış amblemi.
- output/favicon.svg ve output/favicon.png: tarayıcı ikonları.
- output/orkeflow-hero-1080p.mp4: ana sayfadaki gerçek tanıtım videosu.
- output/orkeflow-hero-poster.jpg: videonun poster görseli.

Logonun oranlarını, vektör geometrisini ve marka yazısını değiştirme.
Koyu zeminde açık yazılı, açık zeminde koyu yazılı logo kullan.
Video 1920×1080, 16:9, 12 saniye, sessiz ve döngülüdür. Video içinde
zaten logo ve tanıtım metni vardır; üzerine ikinci bir başlık veya buton
bindirme. Videoyu ana sayfada görünür, ayrı bir medya alanında sun.
Kadrajını kırpma; mobilde de 16:9 oranını koru. Poster, oynatma/duraklatma
kontrolü ve hata durumunda erişilebilir bir alternatif sağla.
Varsayılan olarak kullanıcı eylemiyle oynat; hareket azaltma tercihinde
poster göster ve kullanıcının açık oynatma tercihini koru.

Görsel yön: gece laciverti #070C18 zemin, turkuaz #4FF0DB, elektrik mavisi
#4F8CFF, mor #A078FF ve dijital beyaz #F1F7FF. Neon geçişleri yalnızca
akış, bağlantı ve işlem vurgularında kullan. Temiz tipografi, kontrollü
ışık, geniş boşluklar ve akış hatlarından türetilmiş bir görsel dil oluştur.
Bahnschrift veya Türkçe karakterleri eksiksiz destekleyen uyumlu bir
sans serif kullan. Logo SVG'leri fonta bağımlı değildir.

Ana sayfa, hizmetler listesi ve detayları, çözüm senaryoları listesi ve
detayları, çalışma yaklaşımı, hakkımızda, kaynaklar, yazı detayları,
iletişim ve gerekli yasal bilgilendirme sayfalarını tasarla ve geliştir.
Detaylı rota, içerik ve özellik kapsamı prd.md'nin devamında tanımlıdır.

Ana sayfada net bir değer önerisi, mevcut tanıtım videosu, ana hizmetler,
somut otomasyon senaryoları, etkileşimli bir iş akışı örneği, çalışma
süreci, sık sorulan sorular ve iletişim çağrısı yer alsın. Kullanıcıyı
“Projenizi anlatın” ana eylemine veya “Çözümleri inceleyin” ikincil
eylemine yönlendir. Açıklanmamış ücretsiz hizmet, fiyat veya sonuç vaat etme.

İçeriği Türkçe ve sonuç odaklı yaz. Dijital ajan ve otomasyon kavramlarını
teknik olmayan ziyaretçinin anlayacağı somut iş örnekleriyle açıkla.
Güven için sahte müşteri logoları, referanslar, başarı oranları, ekip
biyografileri, sertifikalar veya proje sonuçları uydurma. Gerçek referans
yoksa içerikleri açıkça “Örnek senaryo” olarak sun.

Tüm gezinme bağlantıları, mobil menü, formlar, filtreler, SSS bölümü ve
etkileşimli örnek çalışmalı. Canlı API'ye bağlanmayan iş akışını
“Etkileşimli örnek” olarak etiketle. İletişim formunu gerçek bir sunucu
akışına hazırla; doğrulama, yükleniyor, başarı ve hata durumlarını tasarla.
Gerçek teslimat veya kalıcı kayıt olmadan başarı mesajı gösterme.
Eksik servis anahtarlarını istemciye koyma; yapılandırma eksiklerini
geliştirme notlarında açıkça belirt.

Erişilebilirliği, performansı, arama motorlarına uygun sayfa yapısını,
mobil kullanımını ve içerik yönetimini ürünün parçası olarak uygula.
Animasyonları yalnızca bir akışı veya kullanıcı eylemini anlatmak için
kullan; bütün bölümlere aynı giriş animasyonunu uygulama.

Projeyi prd.md'deki fazlara göre ilerlet. Her fazda çalışan bir çıktı
oluştur, ilgili kabul kriterlerini doğrula ve sonraki faza geç.
Önce mevcut dosyaları ve proje talimatlarını incele. Mevcut marka
önizlemesini koru; yeni siteyi ayrı bir uygulama dizininde geliştir.
İşin sonunda çalıştırma komutlarını, tamamlanan rotaları, yapılan
kontrolleri ve yayın için kalan gerçek bilgi veya entegrasyon ihtiyaçlarını
belgele. Bu talimat bir taslak ekran değil, tamamlanmış bir site üretimi
içindir; canlı yayına alma kararı ayrıca verilecek kapsamda ele alınır.
```

## 2. Ürün amacı ve konumlandırma

### 2.1. Temel amaç

Orkeflow'un yapay zekâ ajanları, otomasyon ve entegrasyon hizmetlerini anlaşılır biçimde sunmak; ziyaretçilerin kendi iş süreçleriyle ilişki kurmasını sağlamak ve nitelikli proje talepleri toplamak.

Sitenin ilk ekranı şu üç soruya cevap vermeli:

1. Orkeflow ne yapıyor?
2. Bu hizmet benim şirketimde hangi tekrar eden işi çözebilir?
3. Bir projeyi görüşmek için ne yapmalıyım?

### 2.2. Hedef kitle

| Kitle | İhtiyaç | Sitede karşılığı |
|---|---|---|
| KOBİ sahipleri ve yöneticileri | Tekrar eden iş yükünü azaltmak | Somut senaryolar, sade hizmet anlatımı, proje formu |
| Operasyon ekipleri | Dağınık araçlar ve manuel aktarım | İş akışı örnekleri, entegrasyon yaklaşımı |
| Satış ve müşteri hizmetleri ekipleri | Talepleri sınıflandırmak ve takip etmek | Ajan, CRM ve destek senaryoları |
| E-ticaret ve hizmet işletmeleri | Sipariş, talep ve raporlama süreçlerini bağlamak | Sektörel çözüm sayfaları |
| Teknik karar vericiler | Kontrol, entegrasyon, bakım ve veri kullanımı | Süreç, kapsam, insan onayı ve destek açıklamaları |

### 2.3. Konumlandırma cümlesi

**“Orkeflow, tekrar eden işleri yapay zekâ ajanları ve otomasyonla birbirine bağlı iş akışlarına dönüştürür.”**

Operiqo ve Leftflow, briefteki ajan ve akış kavramlarının referansıdır. Bu marka adlarını site içeriğine, navigasyona veya hizmet adlarına taşıma; Orkeflow'un özgün kimliğini koru.

### 2.4. Başarı ölçümü

- Nitelikli proje talepleri: şirket, ihtiyaç ve iletişim bilgisi içeren geçerli başvurular.
- Ana eylem tıklamaları ve iletişim formuna ulaşma oranı.
- Form başlangıcı, tamamlanması ve doğrulama hataları.
- Hizmet ve senaryo detaylarının okunması; videonun kullanıcı tarafından başlatılması.
- Teknik kalite: doğru rotalar, erişilebilirlik, mobil kullanım ve performans hedeflerinin karşılanması.

Trafik ve dönüşüm yüzdeleri için başlangıç verisi yoktur. Hedefleri ölçüm başladıktan sonra belirle; “%X daha fazla verim” gibi doğrulanmamış sonuçları pazarlama metni olarak kullanma.

## 3. Kapsam ve öncelik

| Öncelik | Kapsam |
|---|---|
| P0 — İlk yayın | Marka varlıkları, ana sayfa, hizmet listesi ve 5 hizmet detayı, senaryo listesi ve 4 senaryo detayı, çalışma yaklaşımı, hakkımızda, iletişim, SSS, 404, gereken yasal bilgilendirme |
| P1 — Kapsamlı sürüm | Kaynaklar ve 3 başlangıç yazısı, filtreler, etkileşimli iş akışı örneği, tahmini zaman kazanımı hesaplayıcısı, gerçek form entegrasyonu, temel ölçüm ve SEO |
| P2 — Sonraki geliştirmeler | Gerçek vaka çalışmaları, ikinci dil, CMS editör paneli, onaylanmış randevu sistemi, gerçek ajan demosu veya sohbet asistanı |

Bu PRD'nin hedef teslimatı P0 ve P1 kapsamının tamamıdır. P2, mevcut teslimatın çalışmasını engelleyecek bir bağımlılık değildir.

İlk sürümde üyelik, müşteri portalı, ödeme, ajans içi proje yönetimi veya sınırsız bir otomasyon kurucusu bulunmaz. Bu sistemler ayrı ürün kapsamları gerektirir.

## 4. Mevcut proje ve zorunlu marka varlıkları

### 4.1. Çalışma düzeni

Proje kökü `C:/Users/secca/Desktop/d/Orkeflow website` dizinidir. Mevcut `index.html` marka dosyalarının önizlemesidir; tam ajans sitesi değildir. `README.md`, `PROMPTLAR.md`, `output/` ve `scripts/` marka teslimatının parçasıdır.

- Tam siteyi önerilen `website/` uygulama dizininde geliştir.
- Mevcut marka önizlemesini ve kaynak görselleri koru.
- Mevcut bir uygulama altyapısı sonradan bulunursa önce onu incele ve uygun yapıya entegre ol.
- Web tarafından sunulan dosyaları uygulamanın statik varlık dizinine kopyala; kaynak dosyaları taşımak zorunlu değildir.

### 4.2. Varlık eşlemesi

| Kaynak dosya | Önerilen web yolu | Kullanım |
|---|---|---|
| `output/orkeflow-logo-dark.svg` | `/brand/orkeflow-logo-dark.svg` | Koyu header ve footer |
| `output/orkeflow-logo-light.svg` | `/brand/orkeflow-logo-light.svg` | Açık zeminli alanlar |
| `output/orkeflow-logo-white.svg` | `/brand/orkeflow-logo-white.svg` | Tek renk beyaz kullanım |
| `output/orkeflow-logo-black.svg` | `/brand/orkeflow-logo-black.svg` | Tek renk koyu kullanım |
| `output/orkeflow-mark.svg` | `/brand/orkeflow-mark.svg` | İş akışı merkezindeki ajan sembolü |
| `output/favicon.svg` | `/favicon.svg` | SVG favicon |
| `output/favicon.png` | `/favicon.png` | PNG favicon alternatifi |
| `output/orkeflow-hero-1080p.mp4` | `/media/orkeflow-hero-1080p.mp4` | Ana sayfa tanıtım filmi |
| `output/orkeflow-hero-poster.jpg` | `/media/orkeflow-hero-poster.jpg` | Poster ve video hata durumu |

Statik dosya yolları kullanılan framework'e göre uyarlanabilir. Dosya adlarını ve kaynak içerikleri koru. Eksik dosya varsa yerine rastgele varlık koyma; eksikliği bildir ve diğer işleri sürdür.

### 4.3. Logo kuralları

- Header logosu ana sayfaya bağlanmalı; erişilebilir adı “Orkeflow ana sayfa” olmalı.
- Ana logo için SVG kullan; PNG'yi gerekli paylaşım veya raster kullanımında tercih et.
- En-boy oranını koru; `height: auto` veya eşdeğer ölçülendirme kullan.
- Amblemin etrafında en az çizgi kalınlığı kadar boşluk bırak.
- Amblemin görünür kullanımında önerilen minimum yükseklik 32 px; favicon ayrı dosyadır.
- Marka yazısını HTML metin veya başka fontla yeniden oluşturma; mevcut logo dosyası fonttan bağımsızdır.
- Ana logoya ek gölge, üç boyutlu yüzey, yoğun parıltı veya rastgele renk uygulama.

### 4.4. Video kuralları

- Site dosyası 1920 × 1080, 16:9, 12 saniye, 60 fps, H.264 MP4; ses içermez. 4 Ekim 2026 kalite güncellemesinde kaynak çizimlerden yeniden üretilmiştir. 3840 × 2160 / 60 fps ana dosya `brand/output/orkeflow-hero-4k-60fps.mp4` yolundadır; sitede kullanılan kopya `public/media/orkeflow-hero-1080p.mp4` yolundadır.
- Ana sayfanın başlangıç bölümünde ayrı bir medya alanı olarak kullan; yalnızca footer'a veya erişilmesi zor bir sekmeye koyma.
- Dosyada “İş süreçleri, akıllı akışlara dönüşür.” metni ve Orkeflow logosu vardır. Aynı metni video üzerine tekrar bindirme.
- `aspect-ratio: 16/9` ve `object-fit: contain` ile tüm kadrajı koru.
- `muted`, `playsInline`, `loop`, poster ve oynatma/duraklatma kontrolü sağla.
- Varsayılan oynatma kullanıcı eylemiyle başlar; sayfa açıldığında zorunlu otomatik hareket oluşturma.
- `prefers-reduced-motion` tercihinde başlangıçta poster sun. Kullanıcı oynatmayı seçerse videoyu açabilsin.
- Mobilde video içindeki küçük metni tek bilgi kaynağı yapma; hizmet ve değer önerisi HTML metin olarak da anlaşılmalı.
- İlk render'da poster ve ölçüler hazır olmalı; video alanı sonradan sıçramamalı.
- Video yüklenemezse poster, açıklama ve yeniden deneme veya dosyayı açma bağlantısı göster.
- Kontrolü yalnızca hover'da görünür kılma; dokunmatik ve klavye kullanımını destekle.
- Sayfadan ayrılınca ya da medya görünür alandan çıkınca oynatmayı durdur. Kullanıcı duraklattıysa kendiliğinden tekrar başlatma.

## 5. Görsel tasarım sistemi

### 5.1. Renkler

| Token | Değer | Amaç |
|---|---|---|
| `background` | `#070C18` | Ana koyu zemin |
| `surface` | `#101A2D` | Gerekli yükseltilmiş yüzeyler |
| `flow-cyan` | `#4FF0DB` | Aktif bağlantı, ana eylem vurgusu |
| `process-blue` | `#4F8CFF` | Veri işleme ve bağlantı |
| `agent-violet` | `#A078FF` | Ajan ve sonuç vurgusu |
| `text-primary` | `#F1F7FF` | Başlık ve ana metin |
| `text-secondary` | `#91A2B9` | İkincil açıklama |
| `border` | `#253247` | Yapısal ayrım |

Neon bir kelimeyi rastgele boyamak için değil, bir bağlantıyı veya aktif durumu anlatmak için kullanılmalı. Metin ve eylemlerin kontrastını kullanılan gerçek yüzey üzerinde kontrol et.

### 5.2. Tipografi ve yerleşim

- Ana yön: geometrik, okunaklı, Türkçe karakterleri destekleyen sans serif.
- Bahnschrift yerel olarak varsa kullanılabilir; web erişimi için uyumlu sistem yedeği tanımla. Font dosyası mevcut marka paketinde yoktur.
- Ücretli veya dağıtım izni belirsiz font dosyalarını projeye ekleme; web fontu seçilirse kullanım hakkını ve Türkçe desteğini doğrula.
- Başlıklar kısa ve somut; paragraf satırları genellikle 60–75 karakteri aşmamalı.
- Metin ağırlıklı alanlar sola hizalı; akış şemaları kendi içinde dengeli kompozisyona sahip olmalı.
- Masaüstünde yaklaşık 1200–1360 px içerik genişliği; mobilde 20–24 px kenar boşluğu.
- Hizmetler, süreç ve içerikler aynı kutu düzenine sıkıştırılmamalı. Bölümün amacı yerleşimini belirlemeli.

### 5.3. Görsel karakter ve hareket

- Hatlar, bağlantı noktaları ve açık O halkası tasarımın tanınabilir öğeleridir.
- Süreç anlatımında numara kullanılabilir; birbirinden bağımsız hizmetleri dekoratif şekilde numaralama.
- Yoğun devre desenleri, rastgele robot stok fotoğrafları ve sürekli kayan müşteri logoları kullanma.
- Kullanıcı eylemine yanıt veren animasyonlara öncelik ver: akış başlatma, menü açma, SSS genişletme, form durumu.
- Neon parıltı videoda ve seçili veri bağlantısında ölçülü kalsın; metnin okunurluğunu bozmasın.
- Görsel alanlar içerik için gereklidir; boş alan doldurmak amacıyla sahte grafik veya metrik üretme.

## 6. Bilgi mimarisi ve rotalar

| Rota | İçerik ve amaç |
|---|---|
| `/` | Değer önerisi, video, hizmetler, senaryolar, örnek akış, süreç, SSS, iletişim çağrısı |
| `/hizmetler` | Hizmetlere genel bakış ve ihtiyaca göre yönlendirme |
| `/hizmetler/yapay-zeka-ajanlari` | Talep değerlendiren ve kontrollü aksiyon başlatan dijital ajanlar |
| `/hizmetler/is-akisi-otomasyonu` | Tekrar eden işlerin ve aktarımların otomasyonu |
| `/hizmetler/entegrasyonlar` | Araçlar ve sistemler arasında veri bağlantıları |
| `/hizmetler/raporlama` | Verilerin toplanması, düzenlenmesi ve rapor akışları |
| `/hizmetler/surec-danismanligi` | Mevcut sürecin analizi ve otomasyon planı |
| `/cozumler` | Örnek çözüm senaryoları ve ihtiyaca göre filtreleme |
| `/cozumler/satis-ve-crm` | Talep sınıflandırma, CRM kaydı, takip görevi senaryosu |
| `/cozumler/musteri-destegi` | Talep yönlendirme, taslak yanıt ve insan onayı senaryosu |
| `/cozumler/e-ticaret` | Sipariş ve operasyon bilgilendirme senaryosu |
| `/cozumler/operasyon-ve-raporlama` | Veri toplama ve düzenli rapor hazırlama senaryosu |
| `/yaklasimimiz` | Keşif, tasarım, pilot, devreye alma ve iyileştirme |
| `/hakkimizda` | Ajans yaklaşımı ve çalışma ilkeleri |
| `/kaynaklar` | Eğitim amaçlı içerik listesi |
| `/kaynaklar/[slug]` | Yazı detayı |
| `/iletisim` | Proje talep formu ve doğrulanmış iletişim kanalları |
| `/gizlilik` | Gerçek veri işleme akışına göre hazırlanacak bilgilendirme |
| `/cerezler` | Kullanılan teknolojilere göre gerekli çerez açıklaması ve tercihler |
| `/404` | Bulunamayan sayfa ve ana sayfa/hizmetlere dönüş |

Gereken ek aydınlatma veya kullanım metinleri işletmenin gerçek süreçleri doğrultusunda belirlenir. Yasal içerik için doğrulanmamış şirket bilgisi veya tamamlanmış uygunluk iddiası yayınlama.

### 6.1. Global navigasyon

**Header:** Logo, Hizmetler, Çözümler, Yaklaşımımız, Kaynaklar ve “Projenizi anlatın”. Hakkımızda sayfasına menü veya footer üzerinden ulaşılabilsin.

**Footer:** Doğru logo varyantı, kısa konumlandırma cümlesi, hizmet bağlantıları, kurumsal bağlantılar, doğrulanmış iletişim bilgileri ve gerekli yasal sayfalar. Sosyal medya bağlantısı ancak gerçek adresi verilmişse gösterilsin.

**Mobil menü:** Açılır/kapanır, klavyeyle erişilebilir, odak yönetimi doğru. `Escape` ile kapanmalı; kapandıktan sonra odak menü düğmesine dönmeli. Arka plandaki içerikle yanlışlıkla etkileşimi engellemeli.

## 7. Sayfa içerikleri ve davranışları

### 7.1. Ana sayfa

Önerilen sıra:

1. **Başlangıç alanı:** HTML H1, kısa açıklama, iki eylem ve mevcut videonun ayrı medya alanı.
2. **Çözülen iş yükü:** Manuel veri aktarımı, dağınık talepler, tekrar eden takip ve rapor işleri.
3. **Hizmet özeti:** Beş hizmet, somut birer kullanım cümlesi ve ilgili detay bağlantısı.
4. **Etkileşimli örnek:** Bir talebin sınıflandırılıp aksiyona dönüşmesi.
5. **Çözüm senaryoları:** Dört senaryo; örnek oldukları açıkça belirtilir.
6. **Çalışma yaklaşımı:** Keşif → tasarım → pilot → devreye alma → iyileştirme.
7. **Kontrol ve sürdürülebilirlik:** İnsan onayı gereken noktalar, kapsam tanımı, hata takibi ve bakım yaklaşımı.
8. **Zaman kazanımı hesaplayıcısı:** Varsayımlara dayalı, garanti sunmayan yardımcı araç.
9. **SSS:** Başlangıç, mevcut araçlar, süre, bakım ve insan kontrolü üzerine yanıtlar.
10. **Son iletişim çağrısı:** Kısa ihtiyaç tarifiyle proje formuna yönlendirme.

Başlangıç metni önerisi:

- H1: **“Tekrarlayan işleri akıllı akışlara dönüştürün.”**
- Açıklama: **“Orkeflow; yapay zekâ ajanları, otomasyon ve entegrasyonlarla ekiplerin günlük işlerini birbirine bağlar.”**
- Ana eylem: **“Projenizi anlatın”** → `/iletisim`.
- İkincil eylem: **“Çözümleri inceleyin”** → `/cozumler`.

Referanslar olmadığı sürece müşteri logo şeridi veya sayısal başarı bölümü ekleme. Güven bölümünü açıklanabilir süreç, açık kapsam ve insan kontrolü üzerine kur.

### 7.2. Hizmet listesi ve detayları

Her detay sayfası şu yapıyı taşımalı:

- Açık hizmet adı, kısa açıklama ve kimin için uygun olduğu.
- Çözdüğü tekrar eden işler veya darboğazlar.
- Tipik girdi, işlem ve çıktı örnekleri.
- Sürecin hangi noktasında insan onayı gerekebileceği.
- Entegrasyonların proje keşfinde doğrulanacağına dair açık ifade.
- Kapsam ve teslimat örneği: süreç haritası, kurulmuş akış, dokümantasyon ve devir.
- İlgili çözüm senaryoları ve hizmete özel SSS.
- Hizmet alanını önceden seçerek iletişim formuna yönlendiren eylem.

Fiyatlar, teslim süreleri ve destek koşulları verilmemiştir. Sabit paket fiyatı, garanti teslim süresi, sınırsız destek veya “her sisteme bağlanır” iddiası kullanma. İhtiyaca göre kapsam çıkarılacağını anlat.

### 7.3. Çözüm senaryoları

Her detay sayfası **“Örnek senaryo”** işaretini görünür şekilde taşımalı. Yapı: mevcut problem → tetikleyici → veri akışı → ajan değerlendirmesi → insan onayı → aksiyon → beklenen işleyiş.

| Senaryo | Örnek iş akışı |
|---|---|
| Satış ve CRM | Form talebi → alan kontrolü → talep sınıflandırma → CRM kaydı → takip görevi |
| Müşteri desteği | Gelen talep → konu belirleme → bilgi kaynağına bakma → yanıt taslağı → ekip onayı |
| E-ticaret | Sipariş olayı → veri kontrolü → operasyon görevi → bilgilendirme → durum takibi |
| Operasyon ve raporlama | Veri kaynakları → birleştirme → doğrulama → özet hazırlama → ekip paylaşımı |

Marka isimleri veya entegrasyon logoları kullanılacaksa gerçek kapsam ve kullanım izni doğrulanmalı. Bir araçtan söz etmek resmî ortaklık veya hazır entegrasyon garantisi gibi sunulmamalı.

### 7.4. Yaklaşımımız

Beş gerçek çalışma aşamasını anlat: keşif, akış tasarımı, pilot ve doğrulama, devreye alma, izleme ve iyileştirme. Her aşamada müşteri girdisi ve ortaya çıkan teslimat belirtilsin. Süreler projeye bağlıdır; doğrulanmamış gün veya hafta taahhüdü verme.

### 7.5. Hakkımızda

Orkeflow'un yaklaşımını, teknik işleri sadeleştirme ilkesini ve süreç kontrolüne bakışını anlat. Doğrulanmış kişi veya şirket bilgisi verilmeden kurucu hikâyesi, ekip büyüklüğü, deneyim yılı veya sertifika uydurma. Gerçek ekip bilgileri sonradan eklenecek düzenlenebilir alanlar olarak içerik modelinde yer alsın.

### 7.6. Kaynaklar

İlk üç içerik konusu:

1. “Hangi işler otomasyona uygundur?”
2. “Yapay zekâ ajanı ile kural tabanlı otomasyon arasındaki fark”
3. “Bir iş akışını otomatikleştirmeden önce neyi netleştirmelisiniz?”

İçerikler özgün, somut örnekli ve teknik olmayan okuyucuya uygun olmalı. Uydurma yazarlık, eski yayın tarihi veya kaynak göstermeden teknik istatistik kullanma. Taslaklar onay durumuyla yönetilsin; eksik bir yazıyı yayımlanmış içerik gibi listeleme.

Liste sayfasında konu filtresi ve açık boş sonuç durumu; detay sayfasında başlık, kısa özet, içerik, ilgili yazılar ve bağlamsal iletişim eylemi bulunmalı.

### 7.7. İletişim

Alanlar:

| Alan | Durum | Kural |
|---|---|---|
| Ad soyad | Zorunlu | Boş veya yalnızca boşluk olamaz |
| İş e-postası | Zorunlu | Geçerli e-posta biçimi; kişisel alan adlarını gerekçesiz engelleme |
| Şirket / organizasyon | Zorunlu | Kısa serbest metin |
| İlgilenilen hizmet | Zorunlu | Beş hizmet + “Henüz emin değilim” |
| Mevcut araçlar | İsteğe bağlı | Serbest metin; gizli anahtar veya parola istenmez |
| İhtiyaç açıklaması | Zorunlu | Somut süreç açıklaması; uzunluk sınırını kullanıcıya göster |
| Telefon | İsteğe bağlı | Uluslararası biçimleri destekle |
| Bütçe / zamanlama | İsteğe bağlı | Zorlayıcı fiyat aralıkları yerine serbest açıklama veya “Belirlenmedi” |

- Her alanın kalıcı etiketi olmalı; placeholder tek etiket olarak kullanılmamalı.
- Gerekli veri işleme bilgilendirmesi formun yanında erişilebilir olmalı; onay mekanizması gerçek süreçteki ihtiyaca göre belirlenmeli.
- Pazarlama izni varsa proje talebinden ayrı, isteğe bağlı ve başlangıçta seçilmemiş olmalı.
- Alan hataları ilgili alana bağlanmalı; form üstünde erişilebilir hata özeti bulunmalı.
- Gönderim sırasında tekrar gönderim engellensin; hata durumunda girilen bilgiler korunsun.
- Başarı mesajı yalnızca sunucu talebi gerçekten kabul edip kalıcı kayıt veya doğrulanmış teslimat oluşturduğunda gösterilsin.
- Onaylanmamış yanıt süresi veya toplantı vaadi verme.
- Gerçek telefon, e-posta, adres, sosyal medya ve rezervasyon URL'si sağlanmadan örnek değerleri yayına koyma.

## 8. Etkileşimli özellikler

### 8.1. İş akışı örneği

Ana sayfa veya çözüm sayfasında “Örneği çalıştır” düğmesiyle başlayan kontrollü bir simülasyon:

1. Önceden tanımlı örnek talep seçilir; gerçek kişisel veri kullanılmaz.
2. “Talep alındı” adımı işaretlenir.
3. “Sınıflandırıldı” adımında bir örnek kategori gösterilir.
4. Orkeflow amblemi ajan düğümü olarak kullanılır.
5. “İnsan onayına hazır” veya “Takip görevi hazır” sonucu görünür.
6. Kullanıcı örneği sıfırlayıp başka bir senaryoyu deneyebilir.

Bu özellik canlı bir yapay zekâ hizmeti gibi sunulmamalı; **“Etkileşimli örnek — gerçek sistemlere veri göndermez”** açıklaması görünür olmalı. Hareket azaltma tercihinde aşamalar statik vurguyla ilerleyebilmeli. Sonuç ekran okuyucuya ölçülü bir canlı bölgeyle duyurulmalı.

### 8.2. Tahmini zaman kazanımı hesaplayıcısı

Girdiler: aylık tekrar sayısı, işlem başına mevcut dakika, otomasyon sonrası tahmini dakika. Varsayılan değerler “örnek” olarak belirtilsin.

Formül:

```text
Aylık tahmini kazanılan saat =
aylık tekrar × max(mevcut dakika − tahmini yeni dakika, 0) / 60
```

Sonuç yalnızca zaman tahminidir; parasal kazanç veya kesin performans iddiasına dönüştürme. “Bu hesap, girdiğiniz varsayımlara dayalıdır; gerçek sonuç süreç analizinde belirlenir.” açıklamasını göster.

Negatif, boş veya sayısal olmayan değerleri doğrula. Sıfır farkta açıkça sıfır göster. Otomasyon süresi mevcut süreden uzunsa bunu açıklayan mesaj sun. Sonuç ve seçilen hizmet, kullanıcının tercihiyle iletişim formuna taşınabilir; otomatik veri gönderimi yapılmaz.

### 8.3. Filtreler ve SSS

- Çözüm ve kaynak filtreleri gerçekten listeyi güncellemeli; seçili durum ve boş sonuç açıklaması olmalı.
- SSS klavyeyle açılıp kapanmalı; açık durum programatik olarak anlaşılmalı.
- Filtrelerin durumu mümkünse URL parametresinde korunmalı; geri düğmesi beklendiği gibi davranmalı.
- Hizmetten iletişim formuna geçişte yalnızca hizmet seçimi taşınmalı; kişisel veri URL'ye yazılmamalı.

## 9. Teknik gereksinimler

### 9.1. Uygulama mimarisi

Başlangıç tercihi: TypeScript tabanlı, sayfaları sunucuda veya build sırasında HTML olarak oluşturabilen React uygulaması. Yeni proje gerekiyorsa Next.js bu yapı için kullanılabilir. Kullanılan sürümler uygulama başlangıcında mevcut ortam ve resmî dokümantasyonla doğrulanmalı; bu belge belirli bir sürüm numarası dayatmaz.

- Gerçek rotalar, ortak header/footer ve sayfa şablonları.
- Tasarım tokenları ve tekrar kullanılabilir, erişilebilir bileşenler.
- İçerikleri bileşen içine dağınık gömmek yerine tipli veri dosyaları veya Markdown/MDX içerikleriyle yönetme.
- Yalnızca etkileşim gereken alanlarda istemci JavaScript'i; içerik sayfalarında gereksiz bağımlılık kullanmama.
- Form için sunucu uç noktası; ortam değişkenleri ve entegrasyon adaptörü.
- Sabit marka varlıklarının uygulamanın statik dizininden sunulması.
- Site başlığı, temel URL ve işletme iletişim bilgileri için merkezi yapılandırma.

Önerilen modüller: `BrandLogo`, `SiteHeader`, `MobileMenu`, `SiteFooter`, `HeroFilm`, `ServiceSummary`, `WorkflowExample`, `ScenarioList`, `ProcessSteps`, `TimeEstimator`, `FAQ`, `LeadForm` ve `ArticleLayout`.

### 9.2. İçerik modeli

| Model | Temel alanlar |
|---|---|
| Hizmet | slug, ad, özet, problemler, örnek girdiler/çıktılar, teslimatlar, SSS, ilgili senaryolar |
| Senaryo | slug, başlık, problem, tetikleyici, aşamalar, insan onayı, beklenen işleyiş, örnek etiketi |
| Yazı | slug, başlık, özet, konu, içerik, taslak/yayın durumu, doğrulanmış yazar ve tarih varsa bu bilgiler |
| SSS | soru, yanıt, ilgili hizmet veya konu |
| Site yapılandırması | marka adı, temel URL, doğrulanmış iletişim kanalları, ölçüm ve entegrasyon durumu |
| Proje talebi | alanlar, kaynak sayfa, seçili hizmet, oluşturma zamanı, talep kimliği, iletim durumu |

CMS paneli ilk teslimat için zorunlu değildir. İçerik güncellemesi merkezi dosyalardan yapılabilmeli; ileride CMS'e geçişi engelleyen yapı kurulmasın.

### 9.3. Form arka ucu

- Hem istemcide hem sunucuda doğrulama.
- Uzunluk limitleri, istek boyutu sınırı, oran sınırlama ve temel spam önleme.
- Talep kimliği üretme ve tekrar denemelerde yinelenen kayıtları kontrol etme.
- Kayıt/iletim durumu için gerçek hata yönetimi; sağlayıcı başarısızlığını kullanıcıya genel fakat doğru mesajla açıklama.
- Kalıcı kayıt varsa teslimat hatasını operasyon ekibinin izleyebilmesi; yalnızca e-posta iletimine dayanıyorsa sağlayıcı kabulünü doğrulama.
- API anahtarları yalnızca sunucuda; `.env.example` dosyasında örnek değişken adları ve açıklamalar.
- Üretim entegrasyonu bağlanmadıysa geliştirme modunda bunun görünür olması; üretimde sahte başarı akışı olmaması.
- Teknik loglara başvuru metnini, telefon veya e-postayı gelişigüzel yazmama.

### 9.4. Arama motorları ve paylaşım

- Her sayfada özgün başlık, açıklama ve anlamlı heading hiyerarşisi.
- Her sayfada tek ana H1; içerik başlıklarında mantıklı sıra.
- Anlamlı URL'ler, canonical adresleri ve üretim temel URL'siyle sitemap.
- Robots yapılandırması; önizleme ortamının indekslenmesini önleme.
- Paylaşım görseli için mevcut logo ve renklerle siteye uygun bir kompozisyon; logo dosyasını rastgele kırpma.
- Gerçek bilgilerle Organization, Article veya Breadcrumb gibi uygun yapılandırılmış veriler; sahte değerlendirme yıldızları kullanmama.
- Yayınlanmamış yazıları veya eksik sayfaları sitemap'e eklememe.

### 9.5. Performans ve erişilebilirlik

Aşağıdakiler hedef kabul değerleridir; ölçülmüş sonuç olarak sunulmamalıdır:

- Mobil performans kontrolünde hedef: Lighthouse performans 90+, erişilebilirlik 95+.
- Temsilî saha verisi oluştuğunda hedef: LCP ≤ 2,5 sn, INP ≤ 200 ms, CLS ≤ 0,1.
- Bu hedefler lab ve saha raporlarında ayrı değerlendirilir; Lighthouse skoru gerçek kullanıcı performansı yerine geçmez.
- Poster ve temel içerik önce; ilk yüklemede tüm medya dosyalarını gereksiz indirmeme.
- Görsellere boyut tanımı, uygun format ve sayfa dışı görseller için tembel yükleme.
- Video için poster önceliği; gereksiz video ön yüklemesinden kaçınma.
- Klavyeyle tam kullanım, görünür odak, içerik atlama bağlantısı ve anlamlı landmark'lar.
- Metin kontrastında normal metin için en az 4,5:1; uygun büyük metin için en az 3:1 hedefi.
- Etkileşimli dokunma alanlarında en az 44 × 44 px tasarım hedefi.
- Bilgiyi yalnızca renkle aktarmama; örnek akış için okunabilir metin alternatifi.
- 320, 375, 768, 1024 ve 1440 px genişliklerde yatay taşma veya içerik örtüşmesi olmaması.
- Hareket azaltma tercihi, video kontrolü ve form durumları erişilebilir olmalı.

### 9.6. Ölçüm ve veri kullanımı

Ölçüm araçları varsayılan olarak kapalı yapılandırılabilir. Gerçek veri kullanımı ve tercih akışı belirlenmeden üçüncü taraf takip kodu ekleme.

Olaylar: `cta_project_click`, `service_view`, `scenario_view`, `video_play`, `workflow_example_complete`, `estimator_complete`, `lead_form_start`, `lead_form_submit_success`, `lead_form_submit_error`.

Analitik olaylarına isim, e-posta, telefon, ihtiyaç açıklaması veya URL'ye eklenmiş kişisel veri gönderme. Teknik olay adları site arayüzünde gösterilmez. Çerez tercihi gerekiyorsa reddetme ve sonradan değiştirme de çalışmalı.

## 10. Geliştirme fazları

Tüm fazların başlangıç durumu **bekliyor**. Her fazın çıkış kriteri doğrulanmadan tamamlandı işareti koyma. Takvim ve efor tahmini altyapı ve işletme bilgileri netleşince yapılacak; bu belge süre taahhüdü vermez.

### Faz 1 — Proje keşfi, varlıklar ve temel yapı

**Amaç:** Markayı ve mevcut dosyaları kaybetmeden tam site altyapısını kurmak.

**İşler:** Proje talimatlarını incele; varlık envanterini doğrula; `website/` yapısını oluştur; statik dosyaları eşle; rota ve içerik modellerini tanımla; tasarım tokenlarını ve site yapılandırmasını hazırla; eksik işletme bilgilerini kaydet.

**Çıktı:** Çalışan uygulama başlangıcı, doğru varlık yolları, rota listesi, merkezi yapılandırma ve ilk geliştirme notları.

**Çıkış kriterleri:**

- [ ] Mevcut SVG logo ve MP4 yeni uygulamada açılıyor.
- [ ] Kaynak marka önizlemesi korunuyor.
- [ ] Ana ve yardımcı renkler merkezi tokenlarda.
- [ ] Eksik işletme bilgileri uydurulmadan kayıtlı.
- [ ] Yerel başlatma komutu çalışıyor.

**Bağımlılık:** Yok.

### Faz 2 — Tasarım sistemi ve ana sayfa

**Amaç:** Markanın ayırt edici ilk ekranını ve ana dönüşüm yolunu kurmak.

**İşler:** Header, footer, mobil menü ve temel bileşenler; ana sayfa H1 ve eylemler; mevcut video ve poster; hizmet özetleri; senaryolar, süreç, SSS ve iletişim çağrısı. Masaüstü ve mobil düzeni birlikte tasarla.

**Çıktı:** İçeriği gerçek marka varlıklarıyla tamamlanmış, gezinmesi çalışan ana sayfa.

**Çıkış kriterleri:**

- [ ] Doğru logo varyantları kullanılıyor.
- [ ] Video görünür ve tüm kadrajıyla oynatılabiliyor; üzerine ikinci metin bindirilmemiş.
- [ ] Ana ve ikincil eylemler doğru rotaya gidiyor.
- [ ] Mobil menü ve SSS klavyeyle çalışıyor.
- [ ] Küçük ekranlarda taşma, kırpılmış metin veya örtüşme yok.

**Bağımlılık:** Faz 1.

### Faz 3 — Hizmetler, çözümler ve kurumsal sayfalar

**Amaç:** Kullanıcının kendi ihtiyacını bulabileceği kapsamlı sayfa yapısını tamamlamak.

**İşler:** Beş hizmet detayı; dört çözüm senaryosu; liste ve filtreler; yaklaşımımız; hakkımızda; ilgili içerik bağlantıları; 404. Şablonlar ortak, sayfa içerikleri konuya özgü olsun.

**Çıktı:** P0 içerik rotaları ve sayfalar arasında anlamlı gezinme.

**Çıkış kriterleri:**

- [ ] Beş hizmet ve dört senaryo detayı gerçek rotalarda mevcut.
- [ ] Tüm örnek senaryolar açıkça örnek olarak belirtilmiş.
- [ ] Her detay sayfasından bağlamsal iletişim eylemine ulaşılabiliyor.
- [ ] Filtre, boş sonuç ve bulunamayan içerik durumları çalışıyor.
- [ ] Sahte müşteri, sonuç, ekip veya fiyat içeriği yok.

**Bağımlılık:** Faz 1–2.

### Faz 4 — Etkileşimler ve içerik merkezi

**Amaç:** Otomasyon mantığını deneyimletmek ve içerik derinliğini artırmak.

**İşler:** Kontrollü iş akışı simülasyonu; tahmini zaman kazanımı hesaplayıcısı; kaynak listesi ve üç özgün yazı; taslak/yayın durumları; ilgili yazılar; URL'de korunan filtre durumu.

**Çıktı:** Çalışan örnek akış, doğru hesaplanan tahmin aracı ve düzenlenebilir içerik merkezi.

**Çıkış kriterleri:**

- [ ] Örnek akış başlatılabiliyor, tamamlanıyor ve sıfırlanabiliyor.
- [ ] Simülasyon canlı sistem gibi sunulmuyor ve gerçek kişisel veri kullanmıyor.
- [ ] Hesaplayıcı sıfır, geçersiz ve ters süre girdilerini doğru ele alıyor.
- [ ] Hareket azaltma ve ekran okuyucu davranışları kontrol edildi.
- [ ] Kaynaklar ve üç yazı rotası çalışıyor; yayın durumu doğru.

**Bağımlılık:** Faz 2–3.

### Faz 5 — İletişim, entegrasyon ve veri akışı

**Amaç:** Proje talebini güvenilir ve doğru bir iletişim sürecine dönüştürmek.

**İşler:** İletişim sayfası ve form durumları; sunucu doğrulaması; spam ve oran sınırlama; kayıt/teslimat adaptörü; ortam değişkenleri; ilgili bilgilendirme ve tercihler; isteğe bağlı ölçüm olayları.

**Çıktı:** Gerçek entegrasyona bağlanan veya bağımlılıkları açıkça belgelenmiş form altyapısı.

**Çıkış kriterleri:**

- [ ] Form istemci ve sunucuda doğrulanıyor.
- [ ] Yükleniyor, gerçek başarı ve hata durumları çalışıyor; tekrar gönderim kontrol ediliyor.
- [ ] Sağlayıcı hatasında sahte başarı gösterilmiyor; kullanıcı girdileri korunuyor.
- [ ] Sunucu anahtarları istemci paketinde yok; loglar gereksiz kişisel veri içermiyor.
- [ ] Test talebinin kayıt veya teslimat izi doğrulandı; sandbox ile üretim farkı açık.
- [ ] İşletme tarafından sağlanan gerçek iletişim bilgileri ve ilgili bilgilendirme metinleri bağlandı.

**Bağımlılık:** Faz 1–3 ve gerçek işletme/entegrasyon bilgileri. Bu bilgiler yoksa arayüz, sunucu adaptörü ve hata durumları tamamlanır; gerçek teslimat ve yayın kriteri açık kalır.

### Faz 6 — SEO, performans ve kapsamlı kalite kontrolü

**Amaç:** Sitenin bulunabilir, hızlı, erişilebilir ve işlevsel olmasını doğrulamak.

**İşler:** Başlıklar ve açıklamalar; sitemap/robots; paylaşım görseli; geçerli yapılandırılmış veri; medya yükleme optimizasyonu; responsive görsel inceleme; klavye testleri; kritik kullanıcı akışı kontrolleri; temiz kurulum ve build.

**Çıktı:** Kontrol edilmiş sürüm ve sonuçları içeren kalite notu.

**Çıkış kriterleri:**

- [ ] Tüm rota ve varlık bağlantıları çalışıyor.
- [ ] Marka görselleri ve video belirtilen boyutlarda görsel olarak incelendi.
- [ ] Form başarı/hata, mobil menü, filtre, örnek akış ve hesaplayıcı kontrol edildi.
- [ ] Build, lint ve tür kontrolleri geçiyor; ciddi konsol hatası yok.
- [ ] Performans ve erişilebilirlik ölçümleri hedeflerle karşılaştırıldı; sapmalar açıklandı.
- [ ] Önizleme ve üretim için indeksleme ayarları doğru ayrıldı.

**Bağımlılık:** Faz 2–5. Gerçek teslimat kontrolü için Faz 5'in entegrasyon gereksinimleri tamamlanmalı.

### Faz 7 — Yayına hazırlık ve devir

**Amaç:** Siteyi işletmenin kullanabileceği somut ve belgeli bir teslimata dönüştürmek.

**İşler:** Kurulum ve ortam değişkeni rehberi; içerik düzenleme notları; varlık listesi; üretim yapılandırması; açık bağımlılıklar; yayın kontrol listesi ve geri alma yaklaşımı. Hosting, alan adı ve yayın talimatı ayrıca belirlenir.

**Çıktı:** Yayına hazır kod, tamamlanmış dokümantasyon ve açık yayın kararı listesi.

**Çıkış kriterleri:**

- [ ] Marka ve içerik dosyalarının yerleri belgeli.
- [ ] Yeni bir geliştirici README ile projeyi çalıştırabiliyor.
- [ ] Üretim temel URL'si, gerçek iletişim ve teslimat kanalı hazır.
- [ ] Onaylanmış işletme içerikleri ve gerekli bilgilendirmeler tamamlandı.
- [ ] Kullanılmayan entegrasyonlar veya hayali iletişim kanalları yayında görünmüyor.
- [ ] Yayın ortamı ve yayınlama kapsamı net; canlı yayın yapıldıysa ayrıca doğrulandı.

**Bağımlılık:** Faz 1–6. Sadece dokümantasyonun bitmesi, canlı yayının gerçekleştiği anlamına gelmez.

## 11. Genel kabul kriterleri

### Marka ve içerik

- [ ] Bu projede üretilen Orkeflow logosu header ve footer'da kullanılıyor.
- [ ] Bu projede üretilen MP4 ana sayfada kullanılıyor; poster ve kontroller mevcut.
- [ ] Logo oranları, renk yönü ve video kadrajı korunmuş.
- [ ] Site Türkçe; hizmetler somut iş örnekleriyle açıklanmış.
- [ ] Hiçbir müşteri sonucu, fiyat, ekip bilgisi veya entegrasyon yeteneği uydurulmamış.

### Kullanıcı akışları

- [ ] Ana sayfa → hizmet detayı → ilgili senaryo → iletişim akışı tamamlanabiliyor.
- [ ] Hizmetten gelen seçim iletişim formunda önceden seçiliyor; değiştirilebiliyor.
- [ ] Her form hatası anlaşılır; sunucu hatasında kullanıcı verisi kaybolmuyor.
- [ ] Gerçek kayıt/teslimat olmadan başarı gösterilmiyor.
- [ ] Filtreler, SSS, mobil menü, örnek akış ve tahmin aracı işlevsel.

### Teknik kalite

- [ ] 320–1440 px kontrol aralığında yatay taşma yok.
- [ ] Klavye kullanımı, odak ve hareket azaltma davranışları doğrulanmış.
- [ ] Video oynatılmadığında gereksiz indirme veya alan sıçraması yok.
- [ ] Sunucu anahtarları ve kişisel veriler URL, istemci paketleri veya analitik olaylarında ifşa edilmiyor.
- [ ] Sayfa başlıkları, sitemap, gerçek URL'ler ve önizleme indeksleme ayarları doğru.
- [ ] Kurulum, içerik değişikliği ve üretim yapılandırması belgelenmiş.

## 12. Yayın öncesinde tamamlanacak gerçek bilgiler

Bu başlıklar tasarım ve kod üretimini durdurmaz; ilgili yayın kriterleri için gerçek veriler gerekir.

| Bilgi / karar | Eksikken izlenecek yol |
|---|---|
| Alan adı ve üretim URL'si | Merkezi yapılandırmada boş/tanımlı örnek değişken; gerçek canonical yayın öncesinde |
| Gerçek e-posta, telefon ve sosyal kanallar | Uydurma adres göstermeden ilgili alanları gizle |
| Form teslimat/kayıt sağlayıcısı ve kimlik bilgileri | Adaptörü, sandbox akışını ve durumları hazırla; gerçek teslimatı açık bağımlılık olarak tut |
| Şirket bilgileri ve veri işleme uygulaması | İlgili metinleri içerik taslağı olarak yönet; onaylanmadan nihai yasal metin gibi yayınlama |
| Gerçek ekip, referans ve vaka çalışmaları | Çalışma ilkeleri ve açıkça etiketli örnek senaryolar kullan |
| Fiyat, teklif koşulları ve yanıt süresi | “Projenizi anlatın”; kapsam belirlemeden rakam veya süre vaat etme |
| Randevu sistemi | Doğrulanmış bağlantı yoksa toplantı rezervasyonu düğmesi koyma |
| Analitik sağlayıcı ve tercih politikası | Ölçüm kodunu kapalı tut; olay sözleşmesini hazırla |
| Hosting ve canlı yayın talimatı | Yerel ve önizleme teslimatını tamamla; yayın adımını ayrı kaydet |

## 13. Beklenen teslimat

- `website/` içinde çalışır, çok sayfalı uygulama kaynakları.
- Mevcut logo/video/poster dosyalarının doğru statik eşlemeleri.
- P0 ve P1 kapsamındaki sayfalar, içerikler ve etkileşimler.
- Gerçek sunucu form adaptörü, doğrulama ve durum yönetimi.
- Yapılandırma örnekleri ve gizli bilgi içermeyen `.env.example`.
- Siteyi çalıştırma, içerik düzenleme ve yayına hazırlama rehberi.
- Kontrol edilen rotalar, test sonuçları, performans notları ve açık bağımlılıklar.
- İşletme bilgileri tamamlandıysa yayın kriterleri karşılanmış sürüm; tamamlanmadıysa açık kalemleri dürüstçe belirtilmiş teslimat.

**Tamamlanma tanımı:** Görsel olarak iyi görünen tek bir ekran yeterli değildir. Marka varlıkları gerçek dosyalardan kullanılmalı, tanımlanan rotalar ve etkileşimler çalışmalı, iletişim akışı gerçek durumları yansıtmalı ve teslimat başka bir geliştirici tarafından çalıştırılabilir olmalıdır.
