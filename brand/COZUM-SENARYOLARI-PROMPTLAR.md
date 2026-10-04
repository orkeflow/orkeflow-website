# Orkeflow — Çözüm senaryoları video promptları

4 Ekim 2026 · Kaynak: `src/content/scenarios.ts`

Sitedeki dört örnek senaryo için ayrı video briefleri. Her prompt, bir işin nereden geldiğini, nasıl kontrol edildiğini, hangi noktada ekip onayı gerektiğini ve ardından hangi aksiyonun alındığını anlatır.

## Ortak görsel yön

Orkeflow'un mevcut logosunu ve renklerini kullan. Gece laciverti `#070C18` üzerinde turkuaz `#4FF0DB` veri girişini, elektrik mavisi `#4F8CFF` kontrolü, mor `#A078FF` çıktıyı temsil etsin. Ana yazılar `#F1F7FF`, yardımcı yazılar `#91A2B9`, hata işareti `#FF8F8F` olsun. Logo geometrisini değiştirme. Bahnschrift veya Barlow ile Türkçe karakterleri doğru, keskin ve okunaklı yaz.

Üç aşamalı, soldan sağa ilerleyen bir kompozisyon kur. Ekran kartlarının arasında kısa veri yolları, kartların altında görünür bir ekip onayı alanı bulunsun. İlgili adımlar sırayla belirsin; 14 pikselden fazla olmayan küçük konum değişimi ve yumuşak hızlanıp yavaşlama kullan. Kontrol sırasında ince bir tarama çizgisi, bağlantılarda hareketli veri işareti, onay beklerken sakin dönen bir halka kullan. Gereken onay alınmadan sonuç kartı görünmesin. Kamera sabit kalsın; metinlerin okunmasını hareketten daha önemli tut.

Teslim: 16:9, 12 saniye, gerçek 60 fps, yerel 3840 × 2160 ana dosya. 1920 × 1080 web kopyasını ana dosyadan kaliteli küçültmeyle üret. H.264 MP4, yuv420p, BT.709, hızlı web başlangıcı. Sessiz olsun. Son 0,7 saniyede hareketli katmanlar açılış durumuna yumuşak biçimde dönsün. İlk ve döngü sonu aynı kompozisyona bağlansın. Sonuç sahnesinden bir poster üret.

Gerçek müşteri verisi, uydurma başarı oranları, gerçek entegrasyon çalışıyormuş izlenimi, okunamayan yazılar, robot fotoğrafları, yoğun neon, lens parlaması, titreme, sert kamera hareketleri ve stok görüntüler kullanma. Ekranda “ÖRNEK AKIŞ · Temsili veriler” yazısı bulunsun. Grafikler ölçülmüş sonuç gibi sunulmasın.

## 1. Satış ve CRM

**Kullanıma hazır prompt**

> Orkeflow için “Satış ve CRM” çözüm senaryosunu anlatan, 12 saniyelik, sessiz, 16:9, yerel 4K/60 fps hareketli grafik videosu üret. Mevcut Orkeflow logosunu koru. Gece laciverti zemin, turkuaz giriş, mavi kontrol ve mor sonuç renkleri; geniş boşluklar ve okunaklı Türkçe Bahnschrift/Barlow tipografisi kullan. Sabit kamerada soldan sağa üç kart kur: “FORM TALEBİ”, “KONTROL & SINIFLANDIRMA”, “CRM & TAKİP”. Büyük başlık tam olarak “Bir talep. Net bir sonraki adım.” olsun.
>
> İlk 2,6 saniyede “Yeni proje talebi” kartı yumuşakça belirsin. Şirket “Örnek şirket”, ihtiyaç “Satış süreçlerini bağlamak” olsun. Turkuaz veri işareti ikinci karta ilerlesin. 2,6–5,8 saniyede zorunlu alanlar ve e-posta biçimi kontrol edilsin, talep “yeni proje” olarak sınıflandırılsın. Belirsiz taleplerin ekip incelemesine ayrıldığını küçük bir notla göster. İnce mavi tarama çizgisi kontrol hareketini anlatsın.
>
> 5,8–8,6 saniyede alttaki “EKİP ONAYI” alanı belirsin. Yeni şirket kaydının CRM'e yazılmadan önce satış ekibinin onayını beklediğini açıkça göster. Onaydan önce üçüncü kart boş kalsın. Onay durumu “ONAYLANDI” olduğunda 8,6–11,3 saniyede CRM kaydı ve takip görevi belirsin. Görev bir satış sorumlusuna bağlı, son tarihi “yarın” olan temsili bir görev olsun. Kapanış mesajı “Onaylanan talep kayda dönüşür; takip görevi bir sorumluya atanır.” olsun. Son 0,7 saniyede katmanları açılışa döndür ve döngüyü yumuşakça bağla.
>
> Gerçek CRM ekranı veya müşteri bilgisi kullanma; başarı yüzdesi gösterme. “ÖRNEK AKIŞ · Temsili veriler” yazısını koru. Ana dosyayı H.264, yuv420p, BT.709 ve faststart ile dışa aktar. Aynı kaynaktan 1080p/60 fps web sürümü ve bir poster teslim et.

**Üretilen dosyalar:** `output/scenarios/satis-ve-crm-4k-60fps.mp4`, `../public/media/scenarios/satis-ve-crm-1080p.mp4`.

## 2. Müşteri desteği

**Kullanıma hazır prompt**

> Orkeflow için “Müşteri desteği” çözüm senaryosunu anlatan, 12 saniyelik, sessiz, 16:9, yerel 4K/60 fps hareketli grafik videosu üret. Mevcut Orkeflow logosunu, gece laciverti zemini, turkuaz veri girişini, mavi değerlendirmeyi ve mor sonucu kullan. Türkçe metinler keskin ve okunaklı olsun. Sabit kamerada üç kart göster: “DESTEK TALEBİ”, “KAYNAK & YANIT TASLAĞI”, “ONAYLANAN YANIT”. Büyük başlık “Bilgiye dayanan yanıt. Ekip onayı.” olsun.
>
> 0–2,6 saniyede temsili bir müşteri mesajı belirsin: “Siparişim ne zaman teslim edilecek?” Mesajın konusu “teslimat” olarak işaretlensin ve turkuaz veri işareti kontrol kartına ilerlesin. 2,6–5,8 saniyede sipariş durumu bilgi kaynağı olarak gösterilsin. Kaynak durumu “kargoya verildi” olsun; bu bilgiye dayanan bir yanıt taslağının hazırlandığını belirt. Bilgi kaynağında yanıt bulunamazsa talebin doğrudan ekibe aktarılacağını kısa bir notla göster.
>
> 5,8–8,6 saniyede “EKİP ONAYI” alanında taslak inceleme aşamasını göster. Müşteriye hiçbir yanıt bu onaydan önce gitmesin. Destek temsilcisinin taslağı incelemesi ve onaylaması, onay durumu değişimiyle anlatılsın. 8,6–11,3 saniyede sonuç kartı açılsın: “Siparişiniz kargoya verildi. Durumunu takip bağlantısından görüntüleyebilirsiniz.” Kartta “Ekip onayıyla gönderildi” durumu görünsün. Son 0,7 saniyede açılış kompozisyonuna dönerek temiz bir döngü oluştur.
>
> Temsili ekranlar kullan; gerçek müşteri verisi, sahte yanıt süresi veya memnuniyet oranı gösterme. Okunamayan yazılar, robotlar ve yoğun parlamalardan kaçın. “ÖRNEK AKIŞ · Temsili veriler” yazısını koru. H.264, yuv420p, BT.709 ve faststart ile ana dosyayı, aynı kaynaktan 1080p/60 fps web sürümünü ve bir posteri teslim et.

**Üretilen dosyalar:** `output/scenarios/musteri-destegi-4k-60fps.mp4`, `../public/media/scenarios/musteri-destegi-1080p.mp4`.

## 3. E-ticaret

**Kullanıma hazır prompt**

> Orkeflow için “E-ticaret” çözüm senaryosunu anlatan, 12 saniyelik, sessiz, 16:9, yerel 4K/60 fps hareketli grafik videosu üret. Mevcut logo, gece laciverti zemin, turkuaz giriş, mavi kurallı kontrol, mor aksiyon ve mercan hata vurgusu kullan. Türkçe tipografi temiz ve büyük olsun. Sabit kamerada üç kart kur: “YENİ SİPARİŞ”, “KURALLI VERİ KONTROLÜ”, “OPERASYON KUYRUĞU”. Başlık “Siparişten operasyona, bağlı bir akış.” olsun.
>
> İlk 2,6 saniyede temsili “Sipariş #ÖRNEK” kartı açılsın. Bir ürün, onaylı ödeme ve “Bina numarası eksik” adres durumu gösterilsin. 2,6–5,8 saniyede stok ve ödeme kontrolleri mavi onay işaretleriyle geçsin; adres kontrolü mercan renkte “inceleme gerekli” olarak ayrılsın. Bu kontrolün kurallı otomasyon olduğunu belirt. Serbest metinli sipariş notlarının operasyon görevine aktarılabileceğini kısa bir notla göster.
>
> 5,8–8,6 saniyede alttaki ekip onayı alanı, adres sorunu için hazırlanan müşteri mesajının operasyon ekibinin onayını beklediğini anlatsın. Siparişin sorunu kendiliğinden çözülmüş gibi gösterilmesin. 8,6–11,3 saniyede operasyon kontrol listesinde “Adres düzeltme görevi” ve sorumlu ekip belirsin. Yalnızca ekip onayından sonra adres düzeltme mesajının müşteriye gönderildiğini göster. Sorunlu sipariş kargoya verilmiş veya tamamlanmış gibi sunulmasın. Son 0,7 saniyede katmanları açılış durumuna döndür ve döngüyü bağla.
>
> Gerçek sipariş veya kişisel adres kullanma; yapay başarı oranları gösterme. “ÖRNEK AKIŞ · Temsili veriler” yazısı sürekli görünür olsun. Kontrollü hareket, küçük veri işaretleri ve temiz kenarlar kullan. H.264, yuv420p, BT.709, faststart ana dosya; aynı kaynaktan 1080p/60 fps web sürümü ve poster teslim et.

**Üretilen dosyalar:** `output/scenarios/e-ticaret-4k-60fps.mp4`, `../public/media/scenarios/e-ticaret-1080p.mp4`.

## 4. Operasyon ve raporlama

**Kullanıma hazır prompt**

> Orkeflow için “Operasyon ve raporlama” çözüm senaryosunu anlatan, 12 saniyelik, sessiz, 16:9, yerel 4K/60 fps hareketli grafik videosu üret. Mevcut logo ve gece laciverti zemin üzerinde turkuaz veri kaynakları, mavi doğrulama, mor rapor çıktısı kullan. Eksik veri işareti mercan renkte olsun. Okunaklı Türkçe Bahnschrift/Barlow tipografisi ve sabit kamera kullan. Üç kart “VERİ KAYNAKLARI”, “BİRLEŞTİR & DOĞRULA”, “HAFTALIK ÖZET” olarak etiketlensin. Başlık “Dağınık veriden, ortak bir rapora.” olsun.
>
> 0–2,6 saniyede “Pazartesi · 09.00” tetikleyicisi ile satış, destek ve sipariş kaynakları gösterilsin. Bunlar önceki haftanın kayıtlarını temsil etsin. 2,6–5,8 saniyede kaynaklar ortak tanımlarla tek tabloda birleştirilsin. Kurallı hesaplama ile ajan açıklama taslağının rolleri ayrı yazılsın: hesaplamalar kurallı adımlarda yapılır; ajan yalnızca açıklama taslağı hazırlar. Eksik bir satır mercan renkte işaretlensin.
>
> 5,8–8,6 saniyede işaretli satırların ve açıklama taslağının operasyon sorumlusunun onayına sunulduğu gösterilsin. Onay verilmeden rapor paylaşılmış gibi görünmesin. 8,6–11,3 saniyede onaylı haftalık özet belirsin. Satış, destek ve sipariş için üç sakin büyüyen çubuk “Örnek veri görünümü” olarak etiketlensin; ölçülmüş sonuç veya başarı iddiası yapılmasın. Onaylanan raporun ekiple paylaşıldığı ve işaretli satır için düzeltme görevi açıldığı yazsın. Son 0,7 saniyede açılış durumuna dönerek döngüyü bağla.
>
> Gerçek şirket rakamları, uydurma tasarruf yüzdeleri ve okunamayan tablolar kullanma. “ÖRNEK AKIŞ · Temsili veriler” yazısı görünür kalsın. H.264, yuv420p, BT.709 ve faststart ile ana dosyayı, aynı kaynaktan 1080p/60 fps web sürümünü ve bir posteri teslim et.

**Üretilen dosyalar:** `output/scenarios/operasyon-ve-raporlama-4k-60fps.mp4`, `../public/media/scenarios/operasyon-ve-raporlama-1080p.mp4`.

## Teslim ve yeniden üretim

Videolar bu briefler esas alınarak Python/Pillow ile kare kare çizildi ve FFmpeg ile kodlandı. Üretken video modeli kullanılmadı. Türkçe metinler ve logo doğrudan çizildi; düşük çözünürlüklü bir video büyütülmedi veya kareleri çoğaltılmadı. Ana sayfanın mevcut videosu ve sayfa bileşenleri değiştirilmedi.

- Önizleme ve 1080p indirmeler: `../public/media/scenarios/index.html`.
- 4K ana dosyalar, sahne görselleri ve teknik doğrulamalar: `output/scenarios/`.
- Sitede sunulmaya hazır web dosyaları ve posterler: `../public/media/scenarios/`.
- Üretim betiği: `scripts/render_scenario_films.py`.
- Taşınabilir teslim paketi: `orkeflow-scenario-videos.zip`; önce çıkarın, sonra `web/index.html` dosyasını açın. `4k/` klasöründe ana dosyalar bulunur.

Proje kökünden yeniden üretim:

```powershell
& brand/.venv/Scripts/python.exe brand/scripts/render_scenario_films.py
```

Yalnızca sahne görsellerini üretmek için `--stills`, tek bir film için `--slug satis-ve-crm` kullanılabilir.

Her MP4 tam olarak decode edilerek 720 kare, 12 saniye, 60 fps, çözünürlük, H.264/yuv420p, sessizlik ve faststart kontrol edilir. Açılış ve döngü sonunun çizilen görüntüleri karşılaştırılır. Dosya bazında sonuçlar `output/scenarios/*-validation.json` dosyalarına yazılır.

Web videoları Edge tarayıcısında 1440 ve 390 piksel genişlikte oynatıldı; çözünürlük, süre, görüntülenen kareler ve hata durumu doğrulandı. Önizleme sayfasında yatay taşma bulunmadı. Tarayıcı kontrolünü yeniden çalıştırmak için proje kökünden `node scripts/qa-scenario-videos.mjs` komutunu kullanın.
