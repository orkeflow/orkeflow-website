# Orkeflow marka kimliği

Logo ve ana sayfa videosu için ilk marka konsepti. Önceki maskot görselleri proje klasöründe bulunmadığından, ajan karakteri iki sade gözle yeniden yorumlandı.

## Önizleme

`index.html` dosyasını tarayıcıda açın. İnternet bağlantısı gerekmez. Video oynat düğmesiyle başlar; ses içermez. Dosyaların tamamı `orkeflow-brand-kit.zip` paketindedir.

## Dosyalar

| Dosya | Kullanım |
|---|---|
| `output/orkeflow-mark.svg` | Şeffaf, ölçeklenebilir amblem |
| `output/orkeflow-logo-dark.svg` | Koyu zemin için renkli logo, açık yazı |
| `output/orkeflow-logo-light.svg` | Açık zemin için renkli logo, koyu yazı |
| `output/orkeflow-logo-white.svg` | Tek renk beyaz logo |
| `output/orkeflow-logo-black.svg` | Tek renk koyu logo |
| `output/orkeflow-logo-transparent.png` | Koyu zemine yerleştirilecek şeffaf logo |
| `output/orkeflow-logo-dark.png` | Koyu zeminli PNG |
| `output/orkeflow-logo-light.png` | Açık zeminli PNG |
| `output/orkeflow-mark.png` | 1024 × 1024 şeffaf amblem |
| `output/favicon.svg`, `output/favicon.png` | Tarayıcı ikonu |
| `output/orkeflow-hero-1080p.mp4` | 1920 × 1080, 16:9, 12 saniye, 60 fps, H.264, sessiz; site sürümü |
| `output/orkeflow-hero-4k-60fps.mp4` | 3840 × 2160, 16:9, 12 saniye, 60 fps, H.264; yüksek çözünürlüklü ana dosya |
| `output/orkeflow-hero-poster.jpg` | Ana sayfa video posteri |
| `PROMPTLAR.md` | Tekrar kullanılabilecek logo ve video promptları |

SVG dosyalarındaki yazı vektör yollarına dönüştürüldü; görüntülenmeleri için bir font kurulması gerekmez. Paket font dosyası içermez.

## Görsel dil

Açık O halkası, iş akışının yeni bağlantılara açılmasını; içerideki iki göz, yapay zekâ ajanını temsil eder. Aynı sembol video merkezindeki işlem düğümü olarak kullanılır. Operiqo ve Leftflow, kullanıcının verdiği ajan ve iş akışı kavramları üzerinden yorumlandı; bu markalara ait bir logo veya varlık kopyalanmadı.

| Renk | HEX | Rol |
|---|---|---|
| Gece laciverti | `#070C18` | Ana zemin |
| Akış turkuazı | `#4FF0DB` | Veri girişleri, vurgu |
| Elektrik mavisi | `#4F8CFF` | İşleme, bağlantılar |
| Ajan moru | `#A078FF` | Akış çıkışları |
| Dijital beyaz | `#F1F7FF` | Marka yazısı, ana metin |
| Yardımcı gri | `#91A2B9` | İkincil metin |

Tipografi: Bahnschrift. Amblemin çevresinde en az çizgi kalınlığı kadar boşluk bırakın. Amblem için önerilen minimum yükseklik 32 px; daha küçük boyutlarda tek renkli sürümü tercih edin. Logo oranlarını değiştirmeyin. Durağan logoya parıltı eklemeyin; hareketli sahnede parıltıyı kontrollü tutun.

## Web sitesinde kullanım

```html
<img src="output/orkeflow-logo-dark.svg" alt="Orkeflow">
<video muted loop playsinline controls preload="metadata"
       poster="output/orkeflow-hero-poster.jpg">
  <source src="output/orkeflow-hero-1080p.mp4" type="video/mp4">
</video>
```

Bu MP4 tanıtım yazısını içerir. Sayfada ek başlık kullanılacaksa videonun üzerine aynı başlığı tekrar yerleştirmeyin. Hareket azaltma tercihini gözetmek için önizlemede otomatik oynatma kullanılmadı.

## Yeniden üretim

Windows, Python 3.12+ ve yerel Bahnschrift fontu gerekir. Başka bir sistemde `scripts/build_brand.py` içindeki font yolunu değiştirin.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe scripts\build_brand.py
```

Yalnızca videoyu yeniden üretmek için `.\.venv\Scripts\python.exe scripts\render_video_hq.py` çalıştırın. Video, eski MP4 büyütülerek değil; metin ve geometri 8K örneklenip 4K'ya indirilerek oluşturulur. Hareketler 60 ayrı kare/saniye olarak hesaplanır. Web sürümü 4K kaynaktan Lanczos ile 1080p'ye indirilir; H.264, BT.709 ve fast-start ile dışa aktarılır. İlk 24 fps sürümü `output/previous/` içinde korunur. `output/video-hq-validation.json` iki sürümün tam decode kontrolünü, kare sayısını ve dosya özetini içerir.

Video üretken bir video modeliyle değil, programlı hareket tasarımıyla üretildi. Kaynak kod düzenlenebilir; yeniden üretim için API anahtarı gerekmez. İlk ve 12. saniyedeki kaynak karelerin aynı olması otomatik olarak kontrol edilir. Kodlanmış MP4'ten 0, 4 ve 8. saniye kareleri çıkarılıp incelenir; codec ve süre bilgileri `output/video-metadata.txt` içine yazılır.
