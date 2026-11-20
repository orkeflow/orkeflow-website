# Orkeflow Blog Yazarı Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Salı ve perşembe 04:00'te konu seçip Perplexity ile araştıran, OpenAI ile GEO biçiminde yazan, kendini denetleyen, yazıyı sitenin GitHub deposuna taslak dalı olarak koyan, Telegram onayıyla (ilk 4 yazı) ya da onaysız yayınlayan Railway çalışanı.

**Architecture:** Tek süreçli Python çalışanı (`sunucu.py`) diskteki durum dosyasıyla (`/data/durum.json`) bir durum makinesi yürütür. Üretim `uret.py` içinde: `konular` > `arastirma` > `yazim` > `kalite`. Yayın `yayin.py` ile yalnız GitHub API üzerinden: dal + dosya > Vercel'in GitHub'a yazdığı deneme kopyası kaydı > birleştirme > canlı kontrol > IndexNow. Telegram ayrı bir botla düğme ve komut okur.

**Tech Stack:** Python 3.12, `openai` (Responses API, yapılandırılmış çıktı), `requests`, `python-dotenv`, `tzdata`, `unittest`. Railway (Dockerfile, kalıcı disk).

**Spec:** `Projeler/Orkeflow_Web_Sitesi/docs/superpowers/specs/2026-11-20-blog-ve-yazar-design.md` (Bölüm B). Önkoşul: `docs/superpowers/plans/2026-11-20-blog-site.md` yayında (blog dosya biçimi, RSS, IndexNow anahtar dosyası, `VERCEL_BYPASS_SECRET`, doğrulanmış GitHub deployment yanıtı).

## Global Constraints

- Proje klasörü: `C:/Users/secca/Desktop/d/Antigravity/Projeler/Orkeflow_Blog_Yazari`. Kendi git deposu. `Linkedin_Otomasyon` dosyalarına dokunulmaz, oradan kod içe aktarılmaz.
- Takvim: `GUNLER = (1, 3)` (salı, perşembe), `YAZIM_SAATI = "04:00"`, Europe/Istanbul. Geç kalma 4 saat. Üretim en çok 3 deneme.
- Onay: ilk `ONAY_ESIGI = 4` yazı Telegram'dan onaylı; sonra onaysız. Taslak ömrü `TASLAK_OMRU_GUN = 7`.
- Telegram: yalnız `BLOG_TG_BOT_TOKEN` / `BLOG_TG_CHAT_ID`. LinkedIn botu asla kullanılmaz. Yalnız bu sohbetten gelen düğme ve mesajlar işlenir.
- Repo `orkeflow/orkeflow-website`, dal adı `blog/<slug>`, dosya `src/content/blog/<slug>.json`.
- Yazı dosyası şeması (site doğrulayıcısıyla birebir): `slug, title, summary, topic, author, publishedAt, body, sources, related, relatedServices`. `author = "Orkeflow Ekibi"`. `status`, `readingMinutes`, `updatedAt` yazılmaz. Blok türleri: `p, h2, ul, ol, note`. Kaynak: `{name, url, date}`.
- Konu anahtarları: `toptanci-siparis`, `otomasyon`, `yapay-zeka`.
- Yazı kuralları (kit `03-geo-icerik.md`): başlık soru ve ≤ 70 karakter; açıklama 120-155 karakter; ilk paragraf ≤ 4 cümle; 4-7 soru başlıklı bölüm, her biri 200-400 kelime; toplam 1.200-1.800 kelime; ≥ 3 kaynak, hepsi araştırmadan; kaynakta ya da gerçekler listesinde olmayan sayı yok (10 ve altı tam sayılar hariç); fiyat, "müşterimiz", uzun tire yok.
- Hesap bilgileri hiçbir zaman kayda, Telegram'a ya da hata mesajına yazılmaz; hata kaydında yalnız `type(exc).__name__`.
- Kullanıcıya giden Telegram metinleri sade Türkçe, teknik kelimesiz, uzun tiresiz.
- `$SCRATCH`: oturumun geçici klasörü. Komutlardan önce `SCRATCH="C:/Users/secca/AppData/Local/Temp/claude/C--Users-secca-Desktop-d-Antigravity/088377b5-df31-4004-8f1d-ea6020816315/scratchpad"` (yeni oturumda o oturumun scratchpad yolu).
- Commit mesajlarının sonu: `Co-Authored-By: Claude Opus 5.5 (1M context) <noreply@anthropic.com>`

## Review Focus

1. **Sunucu yazının ortasında yeniden başlar** (üretim, dal açma, birleştirme sırasında): kaldığı aşamadan devam etmeli, aynı yazıyı iki kez yayınlamamalı, belirsiz birleştirmeyi tekrar etmemeli. Test: Task 7 `yayinlaniyor` yeniden başlama testleri ve `taslak_kuruluyor` commit'in tekrar yazılmaması testi.
2. **Kullanıcı eski bir Telegram mesajındaki düğmeye basar** (önceki taslağın "Yayınla"sı): yeni taslağı yayınlamamalı. Test: Task 7 eski düğme testi.
3. **Model kaynakta olmayan bir sayı ya da araştırmada geçmeyen bir kaynak adresi uydurur**: yazı geçmemeli. Test: Task 4 sayı ve kaynak testleri.
4. **Deneme kopyası hiç hazır olmaz ya da derleme hata verir** (bozuk JSON): yazı main'e asla girmemeli, dal silinmeli, kullanıcı haberdar olmalı. Test: Task 7 önizleme hata ve zaman aşımı testleri.
5. **Onay beklerken yeni yazım günü gelir**: ikinci taslak açılmamalı, hatırlatma bir kez gitmeli. Test: Task 7 hatırlatma testi.

---

## File Structure

| Dosya | Sorumluluk |
|---|---|
| `config.py` | Ayarlar, `prompt()`, `bilgi()`, `env_yaz()`. |
| `durum.py` | Durum dosyası (atomik yazım), `log()`. |
| `konular.py` + `konular.json` | Konu listesi ve seçim sırası. |
| `arastirma.py` | Perplexity (ana), OpenAI web araması (yedek), kaynak ayıklama. |
| `yazim.py` | Yapılandırılmış yazım, düzeltme, benzerlik, siteye çeviri, slug. |
| `kalite.py` | Saf kurallar; hata listesi döner. |
| `uret.py` | Üretim hattı (`hazirla`) ve `--deneme` komutu; konu önerisi. |
| `yayin.py` | GitHub dal/dosya/birleştirme/deployment, canlı kontrol, IndexNow. |
| `telegram.py` | Mesaj, düğme, güncellemeler. |
| `telegram_kimlik.py` | "merhaba" yazan sohbetin kimliğini `.env`'e yazar. |
| `sunucu.py` | Takvim, durum makinesi, düğme ve komutlar, ana döngü. |
| `prompts/arastirma.md`, `prompts/yazar.md`, `prompts/duzelt.md` | Talimatlar. |
| `bilgi/orkeflow_gercekleri.md`, `bilgi/hizmetler.json` | Birinci elden bilgi, hizmet listesi. |
| `tests/test_*.py` | Ağa çıkmayan testler. |
| `Dockerfile`, `requirements.txt`, `.env.example`, `.gitignore`, `README.md` | |

---

### Task 1: İskelet, ayarlar, durum dosyası

**Files:**
- Create: `config.py`, `durum.py`, `requirements.txt`, `.env.example`, `.gitignore`, `Dockerfile`, `tests/__init__.py`, `tests/test_durum.py`

**Interfaces:**
- Produces: `config.*` sabitleri (aşağıda), `config.prompt(ad, **degerler) -> str`, `config.bilgi(ad) -> str`, `config.env_yaz(anahtar, deger)`; `durum.YOL`, `durum.oku(yol=None) -> dict`, `durum.yaz(s, yol=None)`, `durum.log(mesaj)`

- [ ] **Step 1: Klasör ve sanal ortam**

```bash
mkdir -p "C:/Users/secca/Desktop/d/Antigravity/Projeler/Orkeflow_Blog_Yazari"/{prompts,bilgi,tests}
cd "C:/Users/secca/Desktop/d/Antigravity/Projeler/Orkeflow_Blog_Yazari"
git init
python -m venv .venv
.venv/Scripts/pip install openai requests python-dotenv tzdata
.venv/Scripts/pip freeze | grep -i -E "^(openai|requests|python-dotenv|tzdata)==" > requirements.txt
cat requirements.txt
```

Expected: dört satır, her biri `==` ile sabit sürüm.

- [ ] **Step 2: `.gitignore`, `.env.example`, `Dockerfile`**

`.gitignore`:

```
.venv/
__pycache__/
.env
cikti/
```

`.env.example`:

```
# Bu proje önce _knowledge/credentials/master.env'i okur, sonra bu .env'i.
OPENAI_API_KEY=            # master.env'de var
PERPLEXITY_API_KEY=        # araştırma (ana kaynak); LinkedIn projesindeki değer
BLOG_TG_BOT_TOKEN=         # master.env'de var; blog için ayrı bot
BLOG_TG_CHAT_ID=           # python telegram_kimlik.py ile yazılır
GITHUB_TOKEN=              # master.env'de var; orkeflow/orkeflow-website push yetkili
VERCEL_BYPASS_SECRET=      # deneme sayfasını girişsiz açmak için
INDEXNOW_KEY=              # sitedeki /<anahtar>.txt ile aynı
MODEL_YAZAR=               # boşsa gpt-5.5
CIKTI_DIR=                 # sunucuda /data
```

`Dockerfile`:

```dockerfile
FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 TZ=Europe/Istanbul CIKTI_DIR=/data
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY *.py konular.json ./
COPY prompts ./prompts
COPY bilgi ./bilgi
CMD ["python", "sunucu.py"]
```

- [ ] **Step 3: `config.py`**

```python
import os
from pathlib import Path

from dotenv import load_dotenv

PROJE = Path(__file__).resolve().parent
KOK = PROJE.parent.parent
load_dotenv(KOK / "_knowledge" / "credentials" / "master.env")
load_dotenv(PROJE / ".env", override=True)

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
PERPLEXITY_API_KEY = os.getenv("PERPLEXITY_API_KEY", "")
PERPLEXITY_EFFORT = os.getenv("PERPLEXITY_EFFORT", "medium")
TG_TOKEN = os.getenv("BLOG_TG_BOT_TOKEN", "")
TG_CHAT_ID = os.getenv("BLOG_TG_CHAT_ID", "")
GITHUB_TOKEN = os.getenv("GITHUB_TOKEN", "")
REPO = os.getenv("BLOG_REPO", "orkeflow/orkeflow-website")
SITE = os.getenv("BLOG_SITE", "https://orkeflow.com").rstrip("/")
BYPASS = os.getenv("VERCEL_BYPASS_SECRET", "")
INDEXNOW_KEY = os.getenv("INDEXNOW_KEY", "")

# Europe/Istanbul. Salı ve perşembe.
YAZIM_SAATI = os.getenv("YAZIM_SAATI", "04:00")
GUNLER = (1, 3)
GEC_KALMA_SAAT = float(os.getenv("GEC_KALMA_SAAT", "4"))
ONAY_ESIGI = 4
TASLAK_OMRU_GUN = 7
ONIZLEME_BEKLEME_DK = 20
CANLI_BEKLEME_DK = 20
KONU_UYARI_ESIGI = 6

MODEL_YAZAR = os.getenv("MODEL_YAZAR") or "gpt-5.5"
MODEL_ARASTIRMA = os.getenv("MODEL_ARASTIRMA") or "gpt-5.5"
MODEL_KUCUK = os.getenv("MODEL_KUCUK") or "gpt-5.4-mini"

YAZAR_ADI = "Orkeflow Ekibi"
BLOG_YOLU = "src/content/blog"
CIKTI = Path(os.getenv("CIKTI_DIR") or PROJE / "cikti")


def prompt(ad: str, **degerler: str) -> str:
    """prompts/<ad>.md dosyasını okur, {{ANAHTAR}} yerlerini doldurur."""
    metin = (PROJE / "prompts" / f"{ad}.md").read_text(encoding="utf-8")
    for k, v in degerler.items():
        metin = metin.replace("{{" + k + "}}", v)
    return metin


def bilgi(ad: str) -> str:
    return (PROJE / "bilgi" / ad).read_text(encoding="utf-8")


def env_yaz(anahtar: str, deger: str) -> None:
    """Projenin .env dosyasında bir satırı ekler ya da günceller."""
    yol = PROJE / ".env"
    satirlar = yol.read_text(encoding="utf-8").splitlines() if yol.exists() else []
    satirlar = [s for s in satirlar if not s.startswith(anahtar + "=")]
    satirlar.append(f"{anahtar}={deger}")
    yol.write_text("\n".join(satirlar) + "\n", encoding="utf-8")
```

- [ ] **Step 4: Başarısız test**

`tests/__init__.py` boş. `tests/test_durum.py`:

```python
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import durum


class DurumTest(unittest.TestCase):
    def test_bos_dosya_bos_sozluk(self):
        with tempfile.TemporaryDirectory() as d:
            self.assertEqual(durum.oku(Path(d) / "yok.json"), {})

    def test_yaz_oku_ve_gecici_dosya_kalmaz(self):
        with tempfile.TemporaryDirectory() as d:
            yol = Path(d) / "alt" / "durum.json"
            durum.yaz({"asama": "bekliyor", "ad": "çğış"}, yol)
            self.assertEqual(durum.oku(yol), {"asama": "bekliyor", "ad": "çğış"})
            self.assertFalse(yol.with_suffix(".tmp").exists())

    def test_log_dosyaya_yazar(self):
        with tempfile.TemporaryDirectory() as d:
            with patch.object(durum.config, "CIKTI", Path(d)):
                durum.log("merhaba")
            self.assertIn("merhaba", (Path(d) / "kayit.log").read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
```

Run: `.venv/Scripts/python -m unittest tests.test_durum -v` → FAIL (`No module named 'durum'`).

- [ ] **Step 5: `durum.py`**

```python
"""Kalıcı durum dosyası ve iş kaydı."""
import json
import os
from datetime import datetime
from pathlib import Path

import config

YOL = config.CIKTI / "durum.json"


def oku(yol: Path | None = None) -> dict:
    yol = yol or YOL
    return json.loads(yol.read_text(encoding="utf-8")) if yol.exists() else {}


def yaz(s: dict, yol: Path | None = None) -> None:
    yol = yol or YOL
    yol.parent.mkdir(parents=True, exist_ok=True)
    gecici = yol.with_suffix(".tmp")
    with gecici.open("w", encoding="utf-8") as f:
        json.dump(s, f, ensure_ascii=False)
        f.flush()
        os.fsync(f.fileno())
    gecici.replace(yol)


def log(mesaj: str) -> None:
    satir = f"[{datetime.now():%Y-%m-%d %H:%M:%S}] {mesaj}"
    print(satir, flush=True)
    config.CIKTI.mkdir(parents=True, exist_ok=True)
    with open(config.CIKTI / "kayit.log", "a", encoding="utf-8") as f:
        f.write(satir + "\n")
```

Run: `.venv/Scripts/python -m unittest tests.test_durum -v` → PASS.

- [ ] **Step 6: Commit**

```bash
git add .
git commit -m "İskelet: ayarlar ve kalıcı durum dosyası

Co-Authored-By: Claude Opus 5.5 (1M context) <noreply@anthropic.com>"
```

---

### Task 2: Hizmet listesi ve konu listesi

**Files:**
- Create: `bilgi/hizmetler.json`, `konular.json`, `konular.py`, `tests/test_konular.py`

**Interfaces:**
- Consumes: `config.PROJE`, `config.bilgi`
- Produces:
  - `bilgi/hizmetler.json`: `[{"slug": str, "name": str, "summary": str}]`
  - `konular.json`: `[{"id": str, "soru": str, "tur": "toptanci-siparis"|"otomasyon"|"yapay-zeka", "hizmet": str, "aci": str}]`
  - `konular.yukle() -> list[dict]`, `konular.grup(tur) -> "toptanci"|"genel"`, `konular.kalanlar(liste, kullanilan, reddedilen) -> list[dict]`, `konular.sec(liste, kullanilan, reddedilen, son_tur) -> dict | None`, `konular.bul(liste, kimlik) -> dict | None`

- [ ] **Step 1: Hizmet listesini siteden çıkar**

Site yayındaki `main`'den (Plan 1 bitti) `src/content/services.ts`'i okuyan betik:

```bash
cd "C:/Users/secca/Desktop/d/Antigravity/Projeler/Orkeflow_Web_Sitesi"
git fetch -q origin && git show origin/main:src/content/services.ts > "$SCRATCH/services.ts"
git show origin/main:src/content/types.ts > "$SCRATCH/types.ts"
SCRATCH="$SCRATCH" node -e "
import('file:///' + process.env.SCRATCH.replace(/\\\\/g,'/') + '/services.ts').then(m => {
  const out = m.services.map(s => ({ slug: s.slug, name: s.name, summary: s.summary }));
  require('fs').writeFileSync(process.argv[1], JSON.stringify(out, null, 2) + '\n');
});" "C:/Users/secca/Desktop/d/Antigravity/Projeler/Orkeflow_Blog_Yazari/bilgi/hizmetler.json"
```

Expected: 6 kayıt (`yapay-zeka-ajanlari`, `is-akisi-otomasyonu`, `entegrasyonlar`, `raporlama`, `surec-danismanligi`, `web-sitesi-olusturma`). `services.ts` başka değer modülü içe aktarıyorsa (yalnız `import type` değilse) bu betik hata verir; o zaman 6 kaydı `services.ts`'ten elle kopyala.

- [ ] **Step 2: Konu listesi**

`konular.json` (30 konu; 15 toptancı/sipariş, 8 otomasyon, 7 yapay zekâ):

```json
[
  {"id": "whatsapp-siparis-duzeni", "soru": "WhatsApp'tan gelen siparişler nasıl düzenli tutulur?", "tur": "toptanci-siparis", "hizmet": "is-akisi-otomasyonu", "aci": "Dağınık mesajlar, kaybolan sipariş, elle deftere yazma; düzenli akışın adımları."},
  {"id": "toptanci-siparis-hatalari", "soru": "Toptancılarda yanlış ürün ve eksik kalem hatası neden olur, nasıl azalır?", "tur": "toptanci-siparis", "hizmet": "is-akisi-otomasyonu", "aci": "Serbest yazılan ürün adları, benzer ürünler, kontrol noktası."},
  {"id": "bayi-siparis-onayi", "soru": "Bayiden gelen siparişte onay adımı nasıl kurulur?", "tur": "toptanci-siparis", "hizmet": "is-akisi-otomasyonu", "aci": "Bayinin siparişi onaylaması, özet, geri dönüş süresi."},
  {"id": "yogun-saatte-siparis", "soru": "Yoğun saatlerde gelen siparişler kaçmadan nasıl karşılanır?", "tur": "toptanci-siparis", "hizmet": "yapay-zeka-ajanlari", "aci": "Sabah yoğunluğu, bekleyen mesajlar, anında karşılama."},
  {"id": "mesai-disi-siparis", "soru": "Mesai dışında gelen siparişler nasıl kaybedilmez?", "tur": "toptanci-siparis", "hizmet": "yapay-zeka-ajanlari", "aci": "Akşam ve hafta sonu gelen mesajlar, ertesi sabaha kalan iş."},
  {"id": "gecen-seferki-siparis", "soru": "Tekrarlayan siparişler (\"geçen seferki gibi\") nasıl hızlandırılır?", "tur": "toptanci-siparis", "hizmet": "yapay-zeka-ajanlari", "aci": "Düzenli müşterinin aynı listeyi tekrar istemesi."},
  {"id": "stok-bilgisi-siparis-aninda", "soru": "Bayi sipariş verirken stok bilgisini nasıl anında görür?", "tur": "toptanci-siparis", "hizmet": "entegrasyonlar", "aci": "Stokta olmayan ürüne sipariş, sonradan arama, iptal."},
  {"id": "iskonto-hesabi-siparis", "soru": "Bayi iskontoları siparişe otomatik nasıl yansıtılır?", "tur": "toptanci-siparis", "hizmet": "entegrasyonlar", "aci": "Bayiye özel iskonto, elle hesap hatası, özet."},
  {"id": "olagan-disi-miktar-kontrolu", "soru": "Olağan dışı sipariş miktarları nasıl yakalanır?", "tur": "toptanci-siparis", "hizmet": "is-akisi-otomasyonu", "aci": "Fazladan sıfır, yanlış birim; son kararı personelin vermesi."},
  {"id": "gun-sonu-siparis-ozeti", "soru": "Gün sonu sipariş özeti nasıl otomatik hazırlanır?", "tur": "toptanci-siparis", "hizmet": "raporlama", "aci": "Akşam sayım, depoya liste, yöneticiye özet."},
  {"id": "siparis-muhasebe-baglantisi", "soru": "Siparişler muhasebe programına elle girmeden nasıl aktarılır?", "tur": "toptanci-siparis", "hizmet": "entegrasyonlar", "aci": "Çift giriş, yazım hatası, fatura gecikmesi."},
  {"id": "personel-elle-giris", "soru": "Sipariş girişinde personelin elle yaptığı işler nasıl azaltılır?", "tur": "toptanci-siparis", "hizmet": "is-akisi-otomasyonu", "aci": "Mesajı okuyup sisteme yazmak; personelin zamanı nereye gidiyor."},
  {"id": "siparis-takibi-bayi", "soru": "Bayiler sipariş durumunu sormadan nasıl öğrenir?", "tur": "toptanci-siparis", "hizmet": "yapay-zeka-ajanlari", "aci": "\"Siparişim nerede\" telefonları, durum bildirimi."},
  {"id": "toptanci-dijitallesme-nereden", "soru": "Bir toptancı dijitalleşmeye nereden başlamalı?", "tur": "toptanci-siparis", "hizmet": "surec-danismanligi", "aci": "Her şeyi bir anda değiştirmemek; ilk adım sipariş."},
  {"id": "whatsapp-katalog-mu-asistan-mi", "soru": "WhatsApp katalog mu, sipariş asistanı mı: toptancı için hangisi?", "tur": "toptanci-siparis", "hizmet": "yapay-zeka-ajanlari", "aci": "Katalogun yaptığı ve yapmadığı; serbest yazılan sipariş."},
  {"id": "musteri-karsilama-mesaji", "soru": "Yeni müşteriye karşılama mesajı otomatik nasıl gönderilir?", "tur": "otomasyon", "hizmet": "is-akisi-otomasyonu", "aci": "İlk izlenim, unutulan hoş geldin mesajı, doğru zamanlama."},
  {"id": "teklif-istegine-hizli-donus", "soru": "Teklif isteklerine aynı gün nasıl dönülür?", "tur": "otomasyon", "hizmet": "is-akisi-otomasyonu", "aci": "Bekleyen teklif, kaybedilen müşteri, hazır taslak."},
  {"id": "fatura-odeme-hatirlatma", "soru": "Fatura ve ödeme hatırlatmaları nasıl otomatik gönderilir?", "tur": "otomasyon", "hizmet": "is-akisi-otomasyonu", "aci": "Geciken tahsilat, unutulan hatırlatma, kibar dil."},
  {"id": "e-posta-ayirma", "soru": "Gelen e-postalar doğru kişiye otomatik nasıl yönlendirilir?", "tur": "otomasyon", "hizmet": "yapay-zeka-ajanlari", "aci": "Ortak posta kutusu, etiketleme, sorumluya iletme."},
  {"id": "haftalik-rapor-otomatik", "soru": "Haftalık rapor elle hazırlamadan nasıl çıkar?", "tur": "otomasyon", "hizmet": "raporlama", "aci": "Dağınık tablolar, pazartesi sabahı rapor."},
  {"id": "randevu-hatirlatma", "soru": "Randevu hatırlatmaları ve gelmeyen müşteri nasıl azaltılır?", "tur": "otomasyon", "hizmet": "is-akisi-otomasyonu", "aci": "Unutulan randevu, boş saat, hatırlatma zamanı."},
  {"id": "form-basvurulari-dagitma", "soru": "Web sitesi form başvuruları ekibe nasıl otomatik dağıtılır?", "tur": "otomasyon", "hizmet": "entegrasyonlar", "aci": "Kimsenin bakmadığı form, ilk 5 dakika, sorumlu atama."},
  {"id": "otomasyon-bakimi", "soru": "Kurulan bir otomasyonun bakımı nasıl planlanır?", "tur": "otomasyon", "hizmet": "surec-danismanligi", "aci": "Değişen araçlar, sessiz bozulma, sorumlu kişi."},
  {"id": "yapay-zeka-ajani-gunluk-isler", "soru": "Yapay zekâ ajanı bir işletmede günlük hangi işleri üstlenir?", "tur": "yapay-zeka", "hizmet": "yapay-zeka-ajanlari", "aci": "Somut günlük işler, karar ve eylem, insan onayı noktası."},
  {"id": "yapay-zeka-hata-yapar-mi", "soru": "Yapay zekâ hata yaparsa ne olur, nasıl kontrol edilir?", "tur": "yapay-zeka", "hizmet": "yapay-zeka-ajanlari", "aci": "Emin olmadığında sorması, onay noktası, kayıt."},
  {"id": "musteri-mesajlarina-yapay-zeka", "soru": "Müşteri mesajlarına yapay zekâyla cevap vermek güvenli mi?", "tur": "yapay-zeka", "hizmet": "yapay-zeka-ajanlari", "aci": "Ne zaman otomatik, ne zaman insan; yanlış bilgi riski."},
  {"id": "kucuk-isletme-yapay-zeka-baslangic", "soru": "Küçük işletme yapay zekâyı nereden kullanmaya başlamalı?", "tur": "yapay-zeka", "hizmet": "surec-danismanligi", "aci": "Tek bir iş seçmek, ölçmek, büyütmek."},
  {"id": "yapay-zeka-veri-gizliligi", "soru": "Yapay zekâ kullanırken müşteri verisi nasıl korunur?", "tur": "yapay-zeka", "hizmet": "surec-danismanligi", "aci": "KVKK, hangi veri paylaşılır, saklama."},
  {"id": "chatgpt-ile-is-akisi-farki", "soru": "ChatGPT kullanmak ile işe özel yapay zekâ kurmak arasındaki fark ne?", "tur": "yapay-zeka", "hizmet": "yapay-zeka-ajanlari", "aci": "Genel sohbet aracı ile kendi verisine bağlı sistem."},
  {"id": "yapay-zeka-ile-raporlama", "soru": "Yapay zekâ satış ve sipariş verisinden nasıl özet çıkarır?", "tur": "yapay-zeka", "hizmet": "raporlama", "aci": "Sayıları okuyup sade özet, dikkat edilecek noktalar."}
]
```

- [ ] **Step 3: Başarısız testler**

`tests/test_konular.py`:

```python
import json
import unittest

import config
import konular

L = [
    {"id": "t1", "tur": "toptanci-siparis"}, {"id": "t2", "tur": "toptanci-siparis"},
    {"id": "g1", "tur": "otomasyon"}, {"id": "g2", "tur": "yapay-zeka"},
]


class SecimTest(unittest.TestCase):
    def test_ilk_secim_toptanci(self):
        self.assertEqual(konular.sec(L, [], [], None)["id"], "t1")

    def test_turler_donusumlu(self):
        self.assertEqual(konular.sec(L, ["t1"], [], "toptanci-siparis")["id"], "g1")
        self.assertEqual(konular.sec(L, ["t1", "g1"], [], "otomasyon")["id"], "t2")

    def test_kullanilan_ve_reddedilen_atlanir(self):
        self.assertEqual(konular.sec(L, ["t1"], ["t2"], "otomasyon")["id"], "g1")

    def test_grup_bitince_oteki_grup(self):
        self.assertEqual(konular.sec(L, ["g1", "g2"], [], "toptanci-siparis")["id"], "t1")

    def test_liste_bitince_none(self):
        self.assertIsNone(konular.sec(L, ["t1", "t2", "g1"], ["g2"], None))

    def test_bul(self):
        self.assertEqual(konular.bul(L, "g2")["tur"], "yapay-zeka")
        self.assertIsNone(konular.bul(L, "yok"))


class DosyaTest(unittest.TestCase):
    def test_konu_listesi_gecerli(self):
        liste = konular.yukle()
        hizmetler = {h["slug"] for h in json.loads(config.bilgi("hizmetler.json"))}
        self.assertGreaterEqual(len(liste), 30)
        self.assertEqual(len({k["id"] for k in liste}), len(liste))
        for k in liste:
            self.assertIn(k["tur"], ("toptanci-siparis", "otomasyon", "yapay-zeka"), k["id"])
            self.assertIn(k["hizmet"], hizmetler, k["id"])
            self.assertTrue(k["soru"].endswith("?"), k["id"])
            self.assertTrue(k["aci"].strip(), k["id"])
        self.assertGreaterEqual(sum(k["tur"] == "toptanci-siparis" for k in liste), 15)


if __name__ == "__main__":
    unittest.main()
```

Run: `.venv/Scripts/python -m unittest tests.test_konular -v` → FAIL.

- [ ] **Step 4: `konular.py`**

```python
"""Konu listesi. Sıra: toptancı/sipariş ile genel (otomasyon, yapay zekâ) dönüşümlü."""
import json

import config


def yukle() -> list[dict]:
    return json.loads((config.PROJE / "konular.json").read_text(encoding="utf-8"))


def grup(tur: str) -> str:
    return "toptanci" if tur == "toptanci-siparis" else "genel"


def kalanlar(liste: list[dict], kullanilan, reddedilen) -> list[dict]:
    atla = set(kullanilan) | set(reddedilen)
    return [k for k in liste if k["id"] not in atla]


def sec(liste: list[dict], kullanilan, reddedilen, son_tur: str | None) -> dict | None:
    kalan = kalanlar(liste, kullanilan, reddedilen)
    if not kalan:
        return None
    istenen = "genel" if son_tur and grup(son_tur) == "toptanci" else "toptanci"
    return next((k for k in kalan if grup(k["tur"]) == istenen), kalan[0])


def bul(liste: list[dict], kimlik: str) -> dict | None:
    return next((k for k in liste if k["id"] == kimlik), None)
```

Run: `.venv/Scripts/python -m unittest tests.test_konular -v` → PASS.

- [ ] **Step 5: Commit**

```bash
git add bilgi/hizmetler.json konular.json konular.py tests/test_konular.py
git commit -m "Konu listesi ve dönüşümlü konu seçimi

Co-Authored-By: Claude Opus 5.5 (1M context) <noreply@anthropic.com>"
```

---

### Task 3: Araştırma

**Files:**
- Create: `arastirma.py`, `prompts/arastirma.md`, `tests/test_arastirma.py`

**Interfaces:**
- Consumes: `config.PERPLEXITY_API_KEY`, `config.PERPLEXITY_EFFORT`, `config.MODEL_ARASTIRMA`, `config.prompt`, `durum.log`
- Produces:
  - `class ArastirmaHatasi(Exception)`
  - `kaynaklari_ayikla(metin: str) -> list[dict]` (`{"name","url","date"}`, URL'ye göre tekil)
  - `adres_normal(url: str) -> str` (sondaki `/`, `.`, `,`, `)` atılır; küçük harf ana makine)
  - `arastir(konu: dict) -> dict` → `{"metin": str, "kaynaklar": list[dict]}`; 3'ten az kaynakta `ArastirmaHatasi`

- [ ] **Step 1: Talimat**

`prompts/arastirma.md`:

```markdown
Bugünün tarihi {{TARIH}}. Türkiye'deki küçük ve orta ölçekli işletme sahipleri için bir blog yazısı hazırlanacak.

Yazının cevaplayacağı soru: {{SORU}}
İşlenecek açı: {{ACI}}

Web'de araştır ve aşağıdaki üç bölümü Türkçe yaz.

## BİLGİLER
Bu soruyu cevaplamak için gereken doğrulanabilir bilgiler. Her bilgi tek madde.
Sayı, oran ya da tarih içeren her maddenin sonunda köşeli parantez içinde kaynağın adı olsun.
Türkiye'ye ait bilgi varsa onu öne al (TÜİK, Ticaret Bakanlığı, KOSGEB, BTK, sektör dernekleri).
Emin olmadığın bilgiyi yazma. Tahmin yazma.

## SIK SORULANLAR
İnsanların bu konuda Google'a ya da ChatGPT'ye yazdığı 5 ila 8 soru, her biri tek satır.

## KAYNAKLAR
Kullandığın her kaynak tam olarak şu biçimde, her biri ayrı satırda:
- Kaynağın adı | tam adres | yayın tarihi (YYYY ya da YYYY-AA ya da YYYY-AA-GG)
En az 4 kaynak. Yalnız gerçekten açtığın sayfalar. Adresi kısaltma.
```

- [ ] **Step 2: Başarısız testler**

`tests/test_arastirma.py`:

```python
import unittest
from unittest.mock import patch

import arastirma

METIN = """## BİLGİLER
- Türkiye'de KOBİ sayısı 3,5 milyon [TÜİK]
## KAYNAKLAR
- TÜİK Girişim İstatistikleri | https://data.tuik.gov.tr/Bulten/Index?p=123 | 2025-11
- KOSGEB Rapor | https://www.kosgeb.gov.tr/rapor/ | 2024
- Ticaret Bakanlığı | https://ticaret.gov.tr/haber/x. | 2026-03-02
- TÜİK Girişim İstatistikleri | https://data.tuik.gov.tr/Bulten/Index?p=123 | 2025-11
- Bozuk satır | adres yok | 2025
"""


class AyiklaTest(unittest.TestCase):
    def test_kaynak_satirlari(self):
        k = arastirma.kaynaklari_ayikla(METIN)
        self.assertEqual(len(k), 3)
        self.assertEqual(k[0], {"name": "TÜİK Girişim İstatistikleri",
                                "url": "https://data.tuik.gov.tr/Bulten/Index?p=123", "date": "2025-11"})
        self.assertEqual(k[2]["url"], "https://ticaret.gov.tr/haber/x")

    def test_adres_normal(self):
        self.assertEqual(arastirma.adres_normal("https://WWW.Kosgeb.gov.tr/rapor/"), "https://www.kosgeb.gov.tr/rapor")


KONU = {"soru": "Soru?", "aci": "Açı"}
IKI = "## KAYNAKLAR\n- A | https://a.com/1 | 2025\n- B | https://b.com/2 | 2025\n"
IKI_BASKA = "## KAYNAKLAR\n- C | https://c.com/3 | 2024\n- D | https://d.com/4 | 2024\n"


class ArastirTest(unittest.TestCase):
    def setUp(self):
        self.p = [patch.object(arastirma.durum, "log"), patch.object(arastirma.config, "PERPLEXITY_API_KEY", "x")]
        for p in self.p:
            p.start()

    def tearDown(self):
        for p in self.p:
            p.stop()

    def test_perplexity_yeterliyse_openai_cagrilmaz(self):
        with patch.object(arastirma, "perplexity_ara", return_value=METIN), \
             patch.object(arastirma, "openai_ara") as oa:
            sonuc = arastirma.arastir(KONU)
        oa.assert_not_called()
        self.assertEqual(len(sonuc["kaynaklar"]), 3)

    def test_perplexity_hata_verirse_openai(self):
        with patch.object(arastirma, "perplexity_ara", side_effect=RuntimeError), \
             patch.object(arastirma, "openai_ara", return_value=METIN):
            self.assertEqual(len(arastirma.arastir(KONU)["kaynaklar"]), 3)

    def test_az_kaynakta_iki_sonuc_birlesir(self):
        with patch.object(arastirma, "perplexity_ara", return_value=IKI), \
             patch.object(arastirma, "openai_ara", return_value=IKI_BASKA):
            self.assertEqual(len(arastirma.arastir(KONU)["kaynaklar"]), 4)

    def test_ikisi_de_azsa_hata(self):
        with patch.object(arastirma, "perplexity_ara", return_value=IKI), \
             patch.object(arastirma, "openai_ara", return_value=""):
            with self.assertRaises(arastirma.ArastirmaHatasi):
                arastirma.arastir(KONU)


if __name__ == "__main__":
    unittest.main()
```

Run: `.venv/Scripts/python -m unittest tests.test_arastirma -v` → FAIL.

- [ ] **Step 3: `arastirma.py`**

```python
"""Perplexity ana kaynak, OpenAI web araması yedek. Kaynak satırlarını ayıklar."""
import re
from datetime import date
from urllib.parse import urlsplit, urlunsplit

import requests
from openai import OpenAI

import config
import durum

KAYNAK = re.compile(
    r"^\s*[-*]\s*(?P<ad>[^|\n]+?)\s*\|\s*(?P<url>https?://\S+?)\s*\|\s*(?P<tarih>\d{4}(?:-\d{2}(?:-\d{2})?)?)\s*$",
    re.M,
)
EN_AZ_KAYNAK = 3


class ArastirmaHatasi(Exception):
    pass


def adres_normal(url: str) -> str:
    url = url.strip().rstrip("/.,);")
    p = urlsplit(url)
    return urlunsplit((p.scheme, p.netloc.lower(), p.path.rstrip("/"), p.query, ""))


def kaynaklari_ayikla(metin: str) -> list[dict]:
    gorulen, sonuc = set(), []
    for m in KAYNAK.finditer(metin or ""):
        url = adres_normal(m["url"])
        if url in gorulen:
            continue
        gorulen.add(url)
        sonuc.append({"name": m["ad"].strip(), "url": url, "date": m["tarih"]})
    return sonuc


def perplexity_ara(istek: str) -> str:
    r = requests.post("https://api.perplexity.ai/v1/responses", timeout=300,
                      headers={"Authorization": f"Bearer {config.PERPLEXITY_API_KEY}"},
                      json={"effort": config.PERPLEXITY_EFFORT, "input": istek,
                            "tools": [{"type": "web_search", "filters": {"search_recency_filter": "year"}}]})
    r.raise_for_status()
    return "\n".join(c["text"] for o in r.json()["output"] if o["type"] == "message"
                     for c in o["content"] if c.get("type") == "output_text")


def openai_ara(istek: str) -> str:
    ai = OpenAI(api_key=config.OPENAI_API_KEY)
    return ai.responses.create(model=config.MODEL_ARASTIRMA, input=istek, tools=[{"type": "web_search"}]).output_text


def arastir(konu: dict) -> dict:
    istek = config.prompt("arastirma", SORU=konu["soru"], ACI=konu["aci"], TARIH=date.today().isoformat())
    metin = ""
    if config.PERPLEXITY_API_KEY:
        try:
            metin = perplexity_ara(istek)
        except Exception as exc:
            durum.log(f"Perplexity araması başarısız: {type(exc).__name__}")
    if len(kaynaklari_ayikla(metin)) < EN_AZ_KAYNAK:
        try:
            metin = (metin + "\n\n" + openai_ara(istek)).strip()
        except Exception as exc:
            durum.log(f"OpenAI araması başarısız: {type(exc).__name__}")
    kaynaklar = kaynaklari_ayikla(metin)
    if len(kaynaklar) < EN_AZ_KAYNAK:
        raise ArastirmaHatasi(f"Araştırmada {len(kaynaklar)} kaynak bulundu, en az {EN_AZ_KAYNAK} gerekiyor.")
    return {"metin": metin, "kaynaklar": kaynaklar}
```

Run: `.venv/Scripts/python -m unittest tests.test_arastirma -v` → PASS.

- [ ] **Step 4: Gerçek bir deneme (ağ)**

`.env`'e `PERPLEXITY_API_KEY` satırını LinkedIn projesinden kopyala (değeri ekrana basma):

```bash
grep -E "^PERPLEXITY_API_KEY=" ../Linkedin_Otomasyon/.env >> .env
.venv/Scripts/python -c "import arastirma, konular; s = arastirma.arastir(konular.yukle()[0]); print(len(s['kaynaklar'])); print(s['metin'][:1500])"
```

Expected: ≥ 3 ve okunur bir araştırma. Kaynak satırları biçime uymuyorsa `prompts/arastirma.md`'deki biçim tarifini sıkılaştır ve tekrar dene; regex'i gevşetme.

- [ ] **Step 5: Commit**

```bash
git add arastirma.py prompts/arastirma.md tests/test_arastirma.py
git commit -m "Araştırma: Perplexity ana, OpenAI yedek, kaynak ayıklama

Co-Authored-By: Claude Opus 5.5 (1M context) <noreply@anthropic.com>"
```

---

### Task 4: Kalite kontrolü

**Files:**
- Create: `kalite.py`, `tests/test_kalite.py`

**Interfaces:**
- Consumes: `arastirma.adres_normal`
- Produces: `kalite.kontrol(yazi: dict, arastirma_metni: str, kaynaklar: list[dict], gercekler: str, mevcut_sluglar: set[str], hizmet_sluglari: set[str]) -> list[str]` (boş = geçti), `kalite.kelime_say(metin) -> int`, `kalite.govde_metinleri(body) -> list[str]`

- [ ] **Step 1: Başarısız testler**

`tests/test_kalite.py`:

```python
import copy
import unittest

import kalite

BOLUM = " ".join(["kelime"] * 250)
ARASTIRMA = "KOBİ'lerin yüzde 42'si [TÜİK]. 2025 verisi."
KAYNAKLAR = [{"name": "A", "url": "https://a.com/1", "date": "2025"},
             {"name": "B", "url": "https://b.com/2", "date": "2025"},
             {"name": "C", "url": "https://c.com/3", "date": "2024"}]


def yazi():
    body = [{"type": "p", "text": "Evet, mümkün. Sebebi basit. Ayrıntısı aşağıda."}]
    for i in range(5):
        body += [{"type": "h2", "id": f"b{i}", "text": f"Bölüm {i} neden önemli?"}, {"type": "p", "text": BOLUM}]
    return {
        "slug": "siparisler-nasil-duzenli-tutulur", "title": "WhatsApp siparişleri nasıl düzenli tutulur?",
        "summary": "x" * 140, "topic": "toptanci-siparis", "author": "Orkeflow Ekibi", "publishedAt": "2026-11-24",
        "body": body, "sources": copy.deepcopy(KAYNAKLAR), "related": [], "relatedServices": ["is-akisi-otomasyonu"],
    }


def kontrol(y, gercekler="Kurulum 4 iş günü sürdü.", mevcut=frozenset()):
    return kalite.kontrol(y, ARASTIRMA, KAYNAKLAR, gercekler, set(mevcut), {"is-akisi-otomasyonu"})


class KaliteTest(unittest.TestCase):
    def test_gecerli_yazi_gecer(self):
        self.assertEqual(kontrol(yazi()), [])

    def bozuk(self, degistir, beklenen):
        y = yazi()
        degistir(y)
        hatalar = kontrol(y)
        self.assertTrue(any(beklenen in h for h in hatalar), hatalar)

    def test_slug(self):
        self.bozuk(lambda y: y.update(slug="Sipariş"), "adres")

    def test_slug_zaten_var(self):
        self.assertTrue(any("zaten" in h for h in kontrol(yazi(), mevcut={"siparisler-nasil-duzenli-tutulur"})))

    def test_baslik_uzun(self):
        self.bozuk(lambda y: y.update(title="Uzun " * 20 + "?"), "Başlık")

    def test_baslik_soru_degil(self):
        self.bozuk(lambda y: y.update(title="WhatsApp siparişleri"), "soru")

    def test_ozet_kisa(self):
        self.bozuk(lambda y: y.update(summary="kısa"), "Açıklama")

    def test_ilk_paragraf_uzun(self):
        self.bozuk(lambda y: y["body"][0].update(text="Bir. İki. Üç. Dört. Beş."), "İlk paragraf")

    def test_bolum_sayisi(self):
        self.bozuk(lambda y: y.update(body=y["body"][:5]), "bölüm")

    def test_bolum_kisa(self):
        self.bozuk(lambda y: y["body"][2].update(text="kısa"), "Bölüm 0")

    def test_toplam_uzunluk(self):
        def uzat(y):
            for b in y["body"]:
                if b["type"] == "p" and len(b["text"]) > 1000:
                    b["text"] = " ".join(["kelime"] * 390)
            y["body"] += [{"type": "h2", "id": "b9", "text": "Ek?"}, {"type": "p", "text": " ".join(["kelime"] * 390)}]
        self.bozuk(uzat, "Toplam")

    def test_ara_baslik_soru_degil(self):
        self.bozuk(lambda y: y["body"][1].update(text="Bölüm başlığı"), "soru")

    def test_kaynak_az(self):
        self.bozuk(lambda y: y.update(sources=y["sources"][:2]), "kaynak")

    def test_kaynak_arastirmada_yok(self):
        self.bozuk(lambda y: y["sources"].__setitem__(0, {"name": "X", "url": "https://uydurma.com", "date": "2025"}), "araştırmada")

    def test_uydurma_sayi(self):
        self.bozuk(lambda y: y["body"][2].update(text=BOLUM + " Oran yüzde 73."), "73")

    def test_kaynakli_ve_kucuk_sayilar_gecer(self):
        y = yazi()
        y["body"][2]["text"] = BOLUM + " KOBİ'lerin yüzde 42'si, 2025 verisi, 3 adım, kurulum 4 iş günü."
        self.assertEqual(kontrol(y), [])

    def test_fiyat(self):
        self.bozuk(lambda y: y["body"][2].update(text=BOLUM + " Fiyatı 500 TL."), "Fiyat")

    def test_uydurma_musteri(self):
        self.bozuk(lambda y: y["body"][2].update(text=BOLUM + " Müşterimiz çok memnun."), "müşteri")

    def test_uzun_tire(self):
        self.bozuk(lambda y: y["body"][2].update(text=BOLUM + " a — b"), "tire")

    def test_hizmet(self):
        self.bozuk(lambda y: y.update(relatedServices=["yok"]), "hizmet")

    def test_ilgili_yazi_yok(self):
        self.bozuk(lambda y: y.update(related=["olmayan-yazi"]), "İlgili")

    def test_kelime_doldurma(self):
        self.bozuk(lambda y: y["body"][2].update(text=" ".join(["whatsapp sipariş asistanı"] * 90)), "tekrar")


if __name__ == "__main__":
    unittest.main()
```

Run: `.venv/Scripts/python -m unittest tests.test_kalite -v` → FAIL.

- [ ] **Step 2: `kalite.py`**

```python
"""Yazı kuralları. Saf fonksiyonlar; ağa çıkmaz. Boş liste = geçti."""
import re
from collections import Counter

from arastirma import adres_normal

SLUG = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
SAYI = re.compile(r"(?<![\w.,])(\d+(?:[.,]\d+)*)(\s*%)?")
CUMLE = re.compile(r"[.!?]+(?:\s|$)")
YASAK = [
    (re.compile(r"\bTL\b|₺|\bfiyat|\bücret", re.I), "Fiyat ya da ücret yazılmış."),
    (re.compile(r"müşterimiz|müşterilerimiz", re.I), "Uydurma müşteri ifadesi var (müşterimiz)."),
    (re.compile("—"), "Uzun tire kullanılmış."),
]


def kelime_say(metin: str) -> int:
    return len(re.findall(r"\w+", metin))


def govde_metinleri(body: list[dict]) -> list[str]:
    out = []
    for b in body:
        if b["type"] in ("p", "h2"):
            out.append(b["text"])
        elif b["type"] in ("ul", "ol"):
            out.extend(b["items"])
        elif b["type"] == "note":
            out += [b["title"], b["text"]]
    return out


def bolumler(body: list[dict]) -> list[tuple[str, int]]:
    """Her h2 ve altındaki blokların kelime sayısı (başlık hariç)."""
    out = []
    for b in body:
        if b["type"] == "h2":
            out.append([b["text"], 0])
        elif out:
            out[-1][1] += sum(kelime_say(t) for t in govde_metinleri([b]))
    return [(a, n) for a, n in out]


def _sayi_kontrol(metin: str, kaynak_metni: str) -> list[str]:
    eksik = []
    for m in SAYI.finditer(metin):
        sayi, yuzde = m.group(1), m.group(2)
        if not yuzde and sayi.isdigit() and int(sayi) <= 10:
            continue
        if sayi not in kaynak_metni and sayi not in eksik:
            eksik.append(sayi)
    return eksik


def kontrol(yazi: dict, arastirma_metni: str, kaynaklar: list[dict], gercekler: str,
            mevcut_sluglar: set[str], hizmet_sluglari: set[str]) -> list[str]:
    h = []
    body = yazi["body"]
    if not SLUG.fullmatch(yazi["slug"]):
        h.append("Sayfa adresi (slug) yalnız küçük harf, rakam ve tire içermeli.")
    if yazi["slug"] in mevcut_sluglar:
        h.append("Bu sayfa adresi zaten kullanılıyor.")
    if len(yazi["title"]) > 70:
        h.append(f"Başlık {len(yazi['title'])} karakter, en çok 70 olmalı.")
    if not yazi["title"].strip().endswith("?"):
        h.append("Başlık aranan bir soru olmalı ve soru işaretiyle bitmeli.")
    if not 120 <= len(yazi["summary"]) <= 155:
        h.append(f"Açıklama {len(yazi['summary'])} karakter, 120 ile 155 arasında olmalı.")

    if not body or body[0]["type"] != "p":
        h.append("Yazı doğrudan cevap veren bir paragrafla başlamalı.")
    elif len([c for c in CUMLE.split(body[0]["text"]) if c.strip()]) > 4:
        h.append("İlk paragraf en çok 4 cümle olmalı.")

    bl = bolumler(body)
    if not 4 <= len(bl) <= 7:
        h.append(f"Yazıda {len(bl)} bölüm var, 4 ile 7 arasında olmalı.")
    for i, (baslik, n) in enumerate(bl):
        if not baslik.strip().endswith("?"):
            h.append(f"Ara başlık soru olmalı: {baslik}")
        if not 200 <= n <= 400:
            h.append(f"Bölüm {i} ({baslik}) {n} kelime, 200 ile 400 arasında olmalı.")
    toplam = sum(kelime_say(t) for t in govde_metinleri(body))
    if not 1200 <= toplam <= 1800:
        h.append(f"Toplam {toplam} kelime, 1.200 ile 1.800 arasında olmalı.")

    if len(yazi["sources"]) < 3:
        h.append("En az 3 kaynak gerekli.")
    izinli = {adres_normal(k["url"]) for k in kaynaklar}
    for k in yazi["sources"]:
        if adres_normal(k["url"]) not in izinli:
            h.append(f"Kaynak araştırmada yok: {k['url']}")

    if not yazi["relatedServices"] or not set(yazi["relatedServices"]) <= hizmet_sluglari:
        h.append("İlgili hizmet sitedeki hizmetlerden biri olmalı.")
    for s in yazi["related"]:
        if s not in mevcut_sluglar:
            h.append(f"İlgili yazı sitede yok: {s}")

    tum = "\n".join([yazi["title"], yazi["summary"], *govde_metinleri(body)])
    for desen, mesaj in YASAK:
        if desen.search(tum):
            h.append(mesaj)
    eksik = _sayi_kontrol(tum, arastirma_metni + "\n" + gercekler)
    if eksik:
        h.append("Kaynakta ya da Orkeflow gerçeklerinde olmayan sayı: " + ", ".join(eksik))

    kelimeler = re.findall(r"\w+", tum.lower())
    # Yalnız üç farklı kelimeden oluşan ifadeler sayılır ("çok çok çok" doldurma sayılmaz).
    ucluler = Counter(u for u in zip(kelimeler, kelimeler[1:], kelimeler[2:]) if len(set(u)) == 3)
    if ucluler and ucluler.most_common(1)[0][1] > 8:
        h.append("Aynı ifade çok fazla tekrar ediyor: " + " ".join(ucluler.most_common(1)[0][0]))
    return h
```

Run: `.venv/Scripts/python -m unittest tests.test_kalite -v` → PASS (hepsi). Bir test kırmızıysa kuralı testle uyumlu hale getir, testi gevşetme.

- [ ] **Step 3: Commit**

```bash
git add kalite.py tests/test_kalite.py
git commit -m "Kalite kontrolü: GEO biçimi, kaynak, sayı ve yasak kuralları

Co-Authored-By: Claude Opus 5.5 (1M context) <noreply@anthropic.com>"
```

---

### Task 5: Yazım (talimat prompt-master ile), üretim hattı ve deneme komutu

**Files:**
- Create: `yazim.py`, `uret.py`, `prompts/yazar.md`, `prompts/duzelt.md`, `bilgi/orkeflow_gercekleri.md` (geçici içerik, Task 8'de dolar), `tests/test_yazim.py`, `tests/test_uret.py`

**Interfaces:**
- Consumes: `konular.*`, `arastirma.arastir`, `kalite.kontrol`, `kalite.govde_metinleri`, `kalite.kelime_say`, `yayin.mevcut_yazilar` (Task 6; testte sahte), `config.*`, `durum.log`
- Produces:
  - `yazim.slugla(metin: str) -> str`
  - `yazim.siteye_cevir(ham: dict, konu: dict, tarih: str) -> dict` (site şeması, anahtar sırası sabit)
  - `yazim.yaz(konu, arastirma, mevcut, gercekler, hizmetler, model=None) -> dict` (ham)
  - `yazim.duzelt(ham, hatalar, arastirma, gercekler, hizmetler, model=None) -> dict` (ham)
  - `yazim.benzer_mi(yazi: dict, mevcut: list[dict]) -> bool`
  - `uret.hazirla(konu_id=None, model=None, kullanilan=(), reddedilen=(), son_tur=None) -> tuple[Path, dict, dict, list[str]]` → `(klasor, konu, yazi, hatalar)`; `klasor/yazi.json` yazılmış olur
  - `uret.konu_oner(kalan: int) -> str`
  - `class uret.KonuYok(Exception)`

- [ ] **Step 1: Geçici gerçekler dosyası**

`bilgi/orkeflow_gercekleri.md` (Task 8'de kullanıcının cevaplarıyla değişir):

```markdown
# Orkeflow gerçekleri

Bu dosyadaki bilgiler birinci elden ve doğrulanmıştır. Yazıda en az biri kullanılır.
Burada olmayan hiçbir sayı, müşteri ya da sonuç yazılmaz.

(Henüz doldurulmadı. Kullanıcıya 6 soru sorulacak.)
```

- [ ] **Step 2: Yazar talimatının taslağı**

`prompts/yazar.md`:

```markdown
Sen Orkeflow blogunun yazarısın. Orkeflow, Türkiye'deki küçük ve orta ölçekli işletmelerin tekrar eden işlerini yapay zekâ destekli otomasyonla bağlar. Okurun işletme sahibi ya da yöneticisi; teknik değil, zamanı az.

GÖREV
Aşağıdaki soruyu cevaplayan bir blog yazısı yaz. Yazı hem Google'da hem ChatGPT, Perplexity gibi yapay zekâ cevaplarında kaynak gösterilecek biçimde olmalı.

SORU: {{SORU}}
AÇI: {{ACI}}
KONU TÜRÜ: {{TUR}}
YÖNLENDİRİLECEK HİZMET: {{HIZMET}}

YAPI (kesin)
1. title: okurun arama kutusuna yazacağı soru. En çok 70 karakter, soru işaretiyle biter.
2. summary: 120-155 karakter, sorunun cevabını tek cümlede verir.
3. body ilk blok bir "p": soruyu 2-4 cümlede doğrudan cevaplar. İlk cümle net bir cevap. Giriş cümlesi, "bu yazıda" gibi önsöz yok.
4. Sonra 4-7 bölüm. Her bölüm bir "h2" ile başlar; h2 metni bir sorudur ve soru işaretiyle biter; id alanı başlığın küçük harf, Türkçe karaktersiz, tireli halidir.
5. Her bölüm 200-400 kelime: önce 2-3 cümlelik doğrudan cevap, sonra somut bir örnek, sonra ayrıntı ya da koşul. Gerekirse "ul" ya da "ol" listesi, en fazla bir "note" kutusu.
6. Toplam 1.200-1.800 kelime.
7. ORKEFLOW GERÇEKLERİ bölümünden en az bir bilgiyi, ilgili bölümün doğrudan cevabının içine koy. Bu yazıyı başka yazılardan ayıran şey budur.
8. Son bölümün son paragrafı okuru tek cümleyle "{{HIZMET}}" hizmetine yönlendirir; hizmetin adını kullan, adres yazma.
9. sources: yalnız ARAŞTIRMA'daki KAYNAKLAR satırlarından, en az 3, adresleri birebir.
10. relatedServices: HİZMETLER listesindeki slug'lardan 1 ya da 2, ilki {{HIZMET}}.
11. related: MEVCUT YAZILAR listesinden konuyla gerçekten ilgili en çok 3 slug; yoksa boş.
12. slug: başlığın küçük harf, Türkçe karaktersiz, tireli kısa hali (en çok 8 kelime).

KESİN YASAKLAR
- ARAŞTIRMA'da ya da ORKEFLOW GERÇEKLERİ'nde geçmeyen hiçbir sayı, oran, tarih ya da istatistik yazma. Emin değilsen sayısız yaz.
- Fiyat, ücret, TL yazma. "Müşterimiz", uydurma müşteri, yorum, vaka, başarı hikâyesi yazma.
- Uzun tire (—) kullanma. Virgül ya da nokta kullan.
- Aynı ifadeyi tekrar tekrar yazarak anahtar kelime doldurma.
- Teknik terim gerekiyorsa ilk geçtiği yerde tek cümleyle açıkla. Sorunun kendisi gerektirmiyorsa araç ya da model adı yazma.
- Abartılı vaat ("hayatınızı değiştirecek", "devrim") yazma.

ÜSLUP
Sitenin dili: sade, sakin, saygılı. "Siz" diye hitap et. Kısa cümleler. Sitedeki yazım: "yapay zekâ".

ARAŞTIRMA
{{ARASTIRMA}}

ORKEFLOW GERÇEKLERİ
{{GERCEKLER}}

HİZMETLER
{{HIZMETLER}}

MEVCUT YAZILAR (aynı soruyu tekrar etme)
{{MEVCUT}}
```

- [ ] **Step 3: prompt-master ile güçlendir**

`prompt-master` becerisini çağır. Hedef araç: OpenAI `gpt-5.5` (Responses API, JSON şemalı yapılandırılmış çıktı). Ona Step 2'deki taslağı ve şu kısıtları ver: `{{SORU}} {{ACI}} {{TUR}} {{HIZMET}} {{ARASTIRMA}} {{GERCEKLER}} {{HIZMETLER}} {{MEVCUT}}` yer tutucuları aynen kalacak; YAPI ve KESİN YASAKLAR maddelerinin hiçbiri gevşemeyecek; çıktı Türkçe. Dönen talimatı `prompts/yazar.md`'ye yaz. Yer tutucuların eksiksiz kaldığını doğrula:

```bash
for k in SORU ACI TUR HIZMET ARASTIRMA GERCEKLER HIZMETLER MEVCUT; do grep -q "{{$k}}" prompts/yazar.md || echo "EKSİK $k"; done
```

Expected: çıktı yok.

- [ ] **Step 4: Düzeltme talimatı**

`prompts/duzelt.md`:

```markdown
Aşağıdaki blog yazısı kalite kontrolünden geçmedi. Yalnız listelenen sorunları düzelt; geri kalan metni, yapıyı ve iyi çalışan cümleleri koru. Aynı JSON şemasıyla tam yazıyı döndür.

SORUNLAR
{{HATALAR}}

KURALLAR
- Kaynakta olmayan sayı uyarısı varsa o sayıyı sil ya da sayısız anlatıma çevir. Yeni sayı ekleme.
- Uzunluk uyarısı varsa ilgili bölümü örnekle genişlet ya da tekrarları atarak kısalt.
- Kaynak uyarısı varsa yalnız ARAŞTIRMA'daki KAYNAKLAR satırlarını kullan.

YAZI
{{YAZI}}

ARAŞTIRMA
{{ARASTIRMA}}

ORKEFLOW GERÇEKLERİ
{{GERCEKLER}}

HİZMETLER
{{HIZMETLER}}
```

- [ ] **Step 5: Başarısız testler**

`tests/test_yazim.py`:

```python
import unittest

import yazim

KONU = {"id": "k", "tur": "toptanci-siparis", "hizmet": "is-akisi-otomasyonu", "soru": "S?", "aci": "A"}
HAM = {
    "slug": "WhatsApp Siparişleri Nasıl Düzenli Tutulur?",
    "title": " WhatsApp siparişleri nasıl düzenli tutulur? ",
    "summary": "Özet.",
    "body": [
        {"type": "p", "text": " Cevap. ", "id": "", "items": [], "title": ""},
        {"type": "h2", "text": "Neden dağılır?", "id": "", "items": [], "title": ""},
        {"type": "ul", "text": "", "id": "", "items": ["a", " ", "b"], "title": ""},
        {"type": "note", "text": "Not metni", "id": "", "items": [], "title": "Dikkat"},
    ],
    "sources": [{"name": "A", "url": "https://a.com/1", "date": "2025"}],
    "related": [], "relatedServices": ["is-akisi-otomasyonu"],
}


class YazimTest(unittest.TestCase):
    def test_slugla(self):
        self.assertEqual(yazim.slugla("Çiğ Ürün Şöyle mi? İyi!"), "cig-urun-soyle-mi-iyi")
        self.assertLessEqual(len(yazim.slugla("kelime " * 30)), 70)
        self.assertFalse(yazim.slugla("kelime " * 30).endswith("-"))

    def test_siteye_cevir(self):
        y = yazim.siteye_cevir(HAM, KONU, "2026-11-24")
        self.assertEqual(list(y), ["slug", "title", "summary", "topic", "author", "publishedAt",
                                   "body", "sources", "related", "relatedServices"])
        self.assertEqual(y["slug"], "whatsapp-siparisleri-nasil-duzenli-tutulur")
        self.assertEqual(y["title"], "WhatsApp siparişleri nasıl düzenli tutulur?")
        self.assertEqual(y["topic"], "toptanci-siparis")
        self.assertEqual(y["author"], "Orkeflow Ekibi")
        self.assertEqual(y["body"][0], {"type": "p", "text": "Cevap."})
        self.assertEqual(y["body"][1], {"type": "h2", "id": "neden-dagilir", "text": "Neden dağılır?"})
        self.assertEqual(y["body"][2], {"type": "ul", "items": ["a", "b"]})
        self.assertEqual(y["body"][3], {"type": "note", "title": "Dikkat", "text": "Not metni"})

    def test_ayni_h2_idleri_tekillesir(self):
        ham = dict(HAM, body=[HAM["body"][1], HAM["body"][1]])
        ids = [b["id"] for b in yazim.siteye_cevir(ham, KONU, "2026-11-24")["body"]]
        self.assertEqual(ids, ["neden-dagilir", "neden-dagilir-2"])


if __name__ == "__main__":
    unittest.main()
```

`tests/test_uret.py`:

```python
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import uret

KONU = {"id": "k1", "tur": "otomasyon", "hizmet": "is-akisi-otomasyonu", "soru": "S?", "aci": "A"}
AR = {"metin": "m", "kaynaklar": []}
YAZI = {"slug": "s", "title": "T?", "summary": "x", "sources": [], "body": []}


class HazirlaTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.ps = [
            patch.object(uret.config, "CIKTI", Path(self.tmp.name)),
            patch.object(uret.konular, "yukle", return_value=[KONU]),
            patch.object(uret.arastirma, "arastir", return_value=AR),
            patch.object(uret.yayin, "mevcut_yazilar", return_value=[]),
            patch.object(uret.yazim, "yaz", return_value={"ham": 1}),
            patch.object(uret.yazim, "duzelt", return_value={"ham": 2}),
            patch.object(uret.yazim, "siteye_cevir", return_value=YAZI),
            patch.object(uret.yazim, "benzer_mi", return_value=False),
            patch.object(uret.durum, "log"),
        ]
        for p in self.ps:
            p.start()

    def tearDown(self):
        for p in self.ps:
            p.stop()
        self.tmp.cleanup()

    def test_ilk_seferde_gecerse_duzeltme_yok(self):
        with patch.object(uret.kalite, "kontrol", return_value=[]):
            k, konu, yazi, hatalar = uret.hazirla()
        uret.yazim.duzelt.assert_not_called()
        self.assertEqual(hatalar, [])
        self.assertEqual(json.loads((k / "yazi.json").read_text(encoding="utf-8")), YAZI)

    def test_kalirsa_bir_kez_duzeltilir(self):
        with patch.object(uret.kalite, "kontrol", side_effect=[["sorun"], []]):
            *_, hatalar = uret.hazirla()
        uret.yazim.duzelt.assert_called_once()
        self.assertEqual(hatalar, [])

    def test_yine_kalirsa_hatalar_doner(self):
        with patch.object(uret.kalite, "kontrol", side_effect=[["a"], ["b"]]):
            *_, hatalar = uret.hazirla()
        self.assertEqual(hatalar, ["b"])

    def test_benzerlik_hata_sayilir(self):
        uret.yazim.benzer_mi.return_value = True
        with patch.object(uret.kalite, "kontrol", return_value=[]):
            *_, hatalar = uret.hazirla()
        self.assertTrue(any("benziyor" in h for h in hatalar))

    def test_konu_kalmadiysa_hata(self):
        with self.assertRaises(uret.KonuYok):
            uret.hazirla(kullanilan=["k1"])


if __name__ == "__main__":
    unittest.main()
```

Run: `.venv/Scripts/python -m unittest tests.test_yazim tests.test_uret -v` → FAIL.

- [ ] **Step 6: `yazim.py`**

```python
"""OpenAI ile yazım ve düzeltme. Model düz bloklar döndürür; siteye çeviri burada yapılır."""
import json
import re

from openai import OpenAI

import config

TR = str.maketrans("çğıİöşüâîûÇĞÖŞÜÂÎÛ", "cgiiosuaiucgosuaiu")

BLOK = {
    "type": "object", "additionalProperties": False,
    "required": ["type", "text", "id", "items", "title"],
    "properties": {
        "type": {"type": "string", "enum": ["p", "h2", "ul", "ol", "note"]},
        "text": {"type": "string"}, "id": {"type": "string"},
        "items": {"type": "array", "items": {"type": "string"}}, "title": {"type": "string"},
    },
}
SEMA = {
    "type": "json_schema", "name": "blog_yazisi", "strict": True,
    "schema": {
        "type": "object", "additionalProperties": False,
        "required": ["slug", "title", "summary", "body", "sources", "related", "relatedServices"],
        "properties": {
            "slug": {"type": "string"}, "title": {"type": "string"}, "summary": {"type": "string"},
            "body": {"type": "array", "items": BLOK},
            "sources": {"type": "array", "items": {
                "type": "object", "additionalProperties": False, "required": ["name", "url", "date"],
                "properties": {"name": {"type": "string"}, "url": {"type": "string"}, "date": {"type": "string"}}}},
            "related": {"type": "array", "items": {"type": "string"}},
            "relatedServices": {"type": "array", "items": {"type": "string"}},
        },
    },
}
BENZER = {
    "type": "json_schema", "name": "benzerlik", "strict": True,
    "schema": {"type": "object", "additionalProperties": False, "required": ["benzer", "neden"],
               "properties": {"benzer": {"type": "boolean"}, "neden": {"type": "string"}}},
}


def _ai() -> OpenAI:
    return OpenAI(api_key=config.OPENAI_API_KEY)


def _json(model: str, girdi: str, sema: dict) -> dict:
    cevap = _ai().responses.create(model=model, input=girdi, text={"format": sema})
    return json.loads(cevap.output_text)


def slugla(metin: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", metin.translate(TR).lower()).strip("-")
    if len(s) > 70:
        s = s[:70].rsplit("-", 1)[0]
    return s


def _blok(b: dict) -> dict:
    t = b["type"]
    if t == "p":
        return {"type": "p", "text": b["text"].strip()}
    if t == "h2":
        return {"type": "h2", "id": slugla(b["id"] or b["text"]), "text": b["text"].strip()}
    if t in ("ul", "ol"):
        return {"type": t, "items": [i.strip() for i in b["items"] if i.strip()]}
    return {"type": "note", "title": b["title"].strip(), "text": b["text"].strip()}


def siteye_cevir(ham: dict, konu: dict, tarih: str) -> dict:
    body, gorulen = [], {}
    for b in ham["body"]:
        blok = _blok(b)
        if blok["type"] == "h2":
            n = gorulen.get(blok["id"], 0) + 1
            gorulen[blok["id"]] = n
            if n > 1:
                blok["id"] = f"{blok['id']}-{n}"
        body.append(blok)
    return {
        "slug": slugla(ham["slug"] or ham["title"]),
        "title": ham["title"].strip(),
        "summary": ham["summary"].strip(),
        "topic": konu["tur"],
        "author": config.YAZAR_ADI,
        "publishedAt": tarih,
        "body": body,
        "sources": [{"name": s["name"].strip(), "url": s["url"].strip(), "date": s["date"].strip()} for s in ham["sources"]],
        "related": ham["related"],
        "relatedServices": ham["relatedServices"],
    }


def _hizmet_metni(hizmetler: list[dict]) -> str:
    return "\n".join(f"- {h['slug']}: {h['name']}. {h['summary']}" for h in hizmetler)


def _mevcut_metni(mevcut: list[dict]) -> str:
    return "\n".join(f"- {m['slug']}: {m['title']}" for m in mevcut) or "(yok)"


def yaz(konu, arastirma, mevcut, gercekler, hizmetler, model=None) -> dict:
    hizmet = next((h["name"] for h in hizmetler if h["slug"] == konu["hizmet"]), konu["hizmet"])
    girdi = config.prompt("yazar", SORU=konu["soru"], ACI=konu["aci"], TUR=konu["tur"], HIZMET=hizmet,
                          ARASTIRMA=arastirma["metin"], GERCEKLER=gercekler,
                          HIZMETLER=_hizmet_metni(hizmetler), MEVCUT=_mevcut_metni(mevcut))
    return _json(model or config.MODEL_YAZAR, girdi, SEMA)


def duzelt(ham, hatalar, arastirma, gercekler, hizmetler, model=None) -> dict:
    girdi = config.prompt("duzelt", HATALAR="\n".join(f"- {h}" for h in hatalar),
                          YAZI=json.dumps(ham, ensure_ascii=False), ARASTIRMA=arastirma["metin"],
                          GERCEKLER=gercekler, HIZMETLER=_hizmet_metni(hizmetler))
    return _json(model or config.MODEL_YAZAR, girdi, SEMA)


def benzer_mi(yazi: dict, mevcut: list[dict]) -> bool:
    if not mevcut:
        return False
    liste = "\n".join(f"- {m['title']}: {m['summary']}" for m in mevcut[:20])
    girdi = ("Yeni blog yazısı, aşağıdaki mevcut yazılardan biriyle AYNI soruyu mu cevaplıyor? "
             "Konu yakın ama soru farklıysa benzer sayılmaz.\n\n"
             f"YENİ: {yazi['title']}: {yazi['summary']}\n\nMEVCUT:\n{liste}")
    return bool(_json(config.MODEL_KUCUK, girdi, BENZER)["benzer"])
```

- [ ] **Step 7: `uret.py`**

```python
"""Üretim hattı: konu > araştırma > yazım > kalite (bir kez düzeltme).

python uret.py --deneme [--konu <id>] [--model <ad>]
  Üretir ve cikti/uretim/ altına kaydeder. GitHub'dan yalnız mevcut yazıları OKUR; Telegram'a ve
  siteye hiçbir şey yazmaz.
"""
import argparse
import json
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from openai import OpenAI

import arastirma
import config
import durum
import kalite
import konular
import yayin
import yazim

SAAT = ZoneInfo("Europe/Istanbul")


class KonuYok(Exception):
    pass


def _kaydet(k: Path, ad: str, icerik: str) -> None:
    (k / ad).write_text(icerik, encoding="utf-8")


def _denetle(yazi, ar, gercekler, mevcut, hizmetler) -> list[str]:
    h = kalite.kontrol(yazi, ar["metin"], ar["kaynaklar"], gercekler,
                       {m["slug"] for m in mevcut}, {x["slug"] for x in hizmetler})
    if not h and yazim.benzer_mi(yazi, mevcut):
        h.append("Sitedeki bir yazıya çok benziyor.")
    return h


def hazirla(konu_id=None, model=None, kullanilan=(), reddedilen=(), son_tur=None):
    liste = konular.yukle()
    konu = konular.bul(liste, konu_id) if konu_id else konular.sec(liste, kullanilan, reddedilen, son_tur)
    if not konu:
        raise KonuYok("Yazılacak konu kalmadı.")
    simdi = datetime.now(SAAT)
    k = config.CIKTI / "uretim" / f"{simdi:%Y-%m-%d_%H%M}_{konu['id']}"
    k.mkdir(parents=True, exist_ok=True)
    durum.log(f"Konu: {konu['id']}")

    ar = arastirma.arastir(konu)
    _kaydet(k, "arastirma.md", ar["metin"])
    mevcut = yayin.mevcut_yazilar()
    gercekler = config.bilgi("orkeflow_gercekleri.md")
    hizmetler = json.loads(config.bilgi("hizmetler.json"))
    tarih = simdi.date().isoformat()

    ham = yazim.yaz(konu, ar, mevcut, gercekler, hizmetler, model)
    yazi = yazim.siteye_cevir(ham, konu, tarih)
    hatalar = _denetle(yazi, ar, gercekler, mevcut, hizmetler)
    if hatalar:
        _kaydet(k, "ilk_hatalar.txt", "\n".join(hatalar))
        ham = yazim.duzelt(ham, hatalar, ar, gercekler, hizmetler, model)
        yazi = yazim.siteye_cevir(ham, konu, tarih)
        hatalar = _denetle(yazi, ar, gercekler, mevcut, hizmetler)

    _kaydet(k, "yazi.json", json.dumps(yazi, ensure_ascii=False, indent=2) + "\n")
    _kaydet(k, "hatalar.txt", "\n".join(hatalar))
    return k, konu, yazi, hatalar


def konu_oner(kalan: int) -> str:
    """Konu listesi azalınca kullanıcıya gönderilecek 10 yeni soru önerisi."""
    mevcut = "\n".join(f"- {k['soru']}" for k in konular.yukle())
    girdi = ("Türkiye'deki toptancılar ve KOBİ'ler için blog konusu öner. Yarısı toptancı ve sipariş, "
             "yarısı genel otomasyon ve yapay zekâ olsun. Her biri insanın Google'a yazacağı bir soru. "
             f"Aşağıdakileri tekrar etme. Yalnız 10 satır, her satır bir soru.\n\nMEVCUT:\n{mevcut}")
    cevap = OpenAI(api_key=config.OPENAI_API_KEY).responses.create(model=config.MODEL_KUCUK, input=girdi)
    return f"Blog konu listesinde {kalan} konu kaldı. Yeni konu önerileri:\n\n{cevap.output_text.strip()}\n\nEklemek istediklerini bana söyle."


def _ozet(k: Path, yazi: dict, hatalar: list[str]) -> None:
    kelime = sum(kalite.kelime_say(t) for t in kalite.govde_metinleri(yazi["body"]))
    print(f"\nKlasör: {k}\nBaşlık: {yazi['title']}\nKelime: {kelime}  Kaynak: {len(yazi['sources'])}")
    print("Kalite: geçti" if not hatalar else "Kalite: KALDI\n- " + "\n- ".join(hatalar))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--deneme", action="store_true", required=True)
    ap.add_argument("--konu")
    ap.add_argument("--model")
    a = ap.parse_args()
    k, _, yazi, hatalar = hazirla(konu_id=a.konu, model=a.model)
    _ozet(k, yazi, hatalar)
```

Bu adımda `yayin` modülü henüz yok. Testlerin çalışması için `yayin.py`'yi şu kadarıyla oluştur (Task 6 tamamlar):

```python
"""GitHub üzerinden yayın. Task 6'da tamamlanır."""


def mevcut_yazilar() -> list[dict]:
    raise NotImplementedError
```

Run: `.venv/Scripts/python -m unittest tests.test_yazim tests.test_uret -v` → PASS.

- [ ] **Step 8: Commit**

```bash
git add yazim.py uret.py yayin.py prompts/yazar.md prompts/duzelt.md bilgi/orkeflow_gercekleri.md tests/test_yazim.py tests/test_uret.py
git commit -m "Yazım (prompt-master ile talimat), üretim hattı ve deneme komutu

Co-Authored-By: Claude Opus 5.5 (1M context) <noreply@anthropic.com>"
```

---

### Task 6: GitHub ile yayın, canlı kontrol, IndexNow

**Files:**
- Modify: `yayin.py` (tamamı)
- Create: `tests/test_yayin.py`

**Interfaces:**
- Consumes: `config.GITHUB_TOKEN`, `config.REPO`, `config.BLOG_YOLU`, `config.SITE`, `config.BYPASS`, `config.INDEXNOW_KEY`
- Produces:
  - `class OnizlemeHatasi(Exception)`, `class CakismaHatasi(Exception)`
  - `mevcut_yazilar() -> list[dict]` (`{"slug","title","summary"}`, main'deki her `.json`)
  - `main_sha() -> str`
  - `dal_ac(dal: str, sha: str) -> None` (dal varsa sessiz geçer)
  - `dosya_yaz(dal: str, slug: str, icerik: str, mesaj: str) -> str` (commit sha)
  - `onizleme(dal: str, sha: str) -> str | None` (hazırsa adres; bekliyorsa `None`; hata durumunda `OnizlemeHatasi`)
  - `onizleme_linki(taban: str, slug: str) -> str`
  - `birlestir(dal: str, mesaj: str) -> None` (409'da `CakismaHatasi`)
  - `mainde_var_mi(slug: str) -> bool`
  - `dal_sil(dal: str) -> None` (yoksa sessiz)
  - `canli_mi(slug: str) -> bool`
  - `indexnow(urller: list[str]) -> int`

- [ ] **Step 1: Site planındaki doğrulanmış yanıtı oku**

`Orkeflow_Web_Sitesi/docs/superpowers/plans/2026-11-20-blog-site.md` sonundaki "Doğrulanan GitHub yanıtı" bölümünü oku. `onizleme()` aşağıda `environment` değeri `"Preview"` içeren kayıtları ve `statuses[0]["environment_url"]` alanını kullanıyor. Doğrulanan yanıt farklıysa (ör. ortam adı `"Preview – orkeflow-website"`), filtre ve alan adını ona göre düzelt ve testteki sahte yanıtı da aynı biçime getir.

**Yedek yol (yalnız GitHub'da deployment kaydı hiç yoksa):** kullanıcıdan Vercel'de bir erişim anahtarı iste (adım adım), `VERCEL_TOKEN` olarak kaydet, `onizleme()`'yi `GET https://api.vercel.com/v6/deployments?projectId=prj_Ja4jfEiZJj7ejIE8iw2z9ALZRYnc&teamId=team_dhCVpb8LuhRDMdRAsDmhcyPI&sha=<sha>` ile yaz (`readyState` `READY` → `https://` + `url`; `ERROR`/`CANCELED` → `OnizlemeHatasi`). Tasarım belgesindeki hesap bilgileri listesine `VERCEL_TOKEN`'ı ekle.

- [ ] **Step 2: Başarısız testler**

`tests/test_yayin.py`:

```python
import base64
import json
import unittest
from unittest.mock import MagicMock, patch

import yayin


def yanit(kod=200, veri=None, metin=""):
    r = MagicMock()
    r.status_code = kod
    r.json.return_value = veri if veri is not None else {}
    r.text = metin or json.dumps(veri or {})
    r.ok = 200 <= kod < 300

    def hata():
        if not r.ok:
            raise RuntimeError(kod)
    r.raise_for_status.side_effect = hata
    return r


class YayinTest(unittest.TestCase):
    def setUp(self):
        self.ps = [patch.object(yayin.config, "GITHUB_TOKEN", "t"), patch.object(yayin.config, "BYPASS", "gizli"),
                   patch.object(yayin.config, "INDEXNOW_KEY", "k")]
        for p in self.ps:
            p.start()

    def tearDown(self):
        for p in self.ps:
            p.stop()

    def test_dal_ac_varsa_sessiz(self):
        with patch.object(yayin.requests, "request", return_value=yanit(422, {"message": "Reference already exists"})):
            yayin.dal_ac("blog/x", "abc")

    def test_dal_ac_baska_hata_yukselir(self):
        with patch.object(yayin.requests, "request", return_value=yanit(403, {"message": "no"})):
            with self.assertRaises(RuntimeError):
                yayin.dal_ac("blog/x", "abc")

    def test_dosya_yaz_yeni(self):
        with patch.object(yayin.requests, "request", return_value=yanit(201, {"commit": {"sha": "c1"}})) as rq:
            self.assertEqual(yayin.dosya_yaz("blog/x", "x", "{}", "m"), "c1")
        govde = rq.call_args.kwargs["json"]
        self.assertEqual(base64.b64decode(govde["content"]).decode(), "{}")
        self.assertEqual(govde["branch"], "blog/x")
        self.assertNotIn("sha", govde)

    def test_dosya_yaz_varsa_sha_ile_gunceller(self):
        cevaplar = [yanit(422, {"message": "sha wasn't supplied"}), yanit(200, {"sha": "eski"}),
                    yanit(200, {"commit": {"sha": "c2"}})]
        with patch.object(yayin.requests, "request", side_effect=cevaplar) as rq:
            self.assertEqual(yayin.dosya_yaz("blog/x", "x", "{}", "m"), "c2")
        self.assertEqual(rq.call_args.kwargs["json"]["sha"], "eski")

    def onizle(self, kayitlar, durumlar=None):
        cevaplar = [yanit(200, kayitlar)] + ([yanit(200, durumlar)] if durumlar is not None else [])
        with patch.object(yayin.requests, "request", side_effect=cevaplar):
            return yayin.onizleme("blog/x", "c1")

    def test_onizleme_kayit_yoksa_bekle(self):
        self.assertIsNone(self.onizle([]))

    def test_onizleme_bekliyor(self):
        self.assertIsNone(self.onizle([{"id": 1, "environment": "Preview"}], [{"state": "pending"}]))

    def test_onizleme_hazir(self):
        self.assertEqual(self.onizle([{"id": 1, "environment": "Preview"}],
                                     [{"state": "success", "environment_url": "https://x.vercel.app"}]),
                         "https://x.vercel.app")

    def test_onizleme_hata(self):
        with self.assertRaises(yayin.OnizlemeHatasi):
            self.onizle([{"id": 1, "environment": "Preview"}], [{"state": "failure"}])

    def test_uretim_kaydi_sayilmaz(self):
        self.assertIsNone(self.onizle([{"id": 1, "environment": "Production"}]))

    def test_onizleme_linki(self):
        self.assertEqual(yayin.onizleme_linki("https://x.vercel.app/", "yazi"),
                         "https://x.vercel.app/blog/yazi?x-vercel-protection-bypass=gizli&x-vercel-set-bypass-cookie=true")

    def test_birlestir(self):
        for kod in (201, 204):
            with patch.object(yayin.requests, "request", return_value=yanit(kod)):
                yayin.birlestir("blog/x", "m")
        with patch.object(yayin.requests, "request", return_value=yanit(409)):
            with self.assertRaises(yayin.CakismaHatasi):
                yayin.birlestir("blog/x", "m")

    def test_mainde_var_mi(self):
        with patch.object(yayin.requests, "request", return_value=yanit(200, {"sha": "a"})):
            self.assertTrue(yayin.mainde_var_mi("x"))
        with patch.object(yayin.requests, "request", return_value=yanit(404)):
            self.assertFalse(yayin.mainde_var_mi("x"))

    def test_dal_sil_yoksa_sessiz(self):
        with patch.object(yayin.requests, "request", return_value=yanit(422)):
            yayin.dal_sil("blog/x")

    def test_mevcut_yazilar(self):
        liste = [{"name": "a.json", "path": "src/content/blog/a.json"}, {"name": "README.md", "path": "x"}]
        icerik = {"slug": "a", "title": "A?", "summary": "s", "body": []}
        with patch.object(yayin.requests, "request", side_effect=[yanit(200, liste), yanit(200, icerik)]):
            self.assertEqual(yayin.mevcut_yazilar(), [{"slug": "a", "title": "A?", "summary": "s"}])

    def test_indexnow_govdesi(self):
        with patch.object(yayin.requests, "post", return_value=yanit(202)) as rq:
            self.assertEqual(yayin.indexnow(["https://orkeflow.com/blog/a"]), 202)
        g = rq.call_args.kwargs["json"]
        self.assertEqual(g["host"], "orkeflow.com")
        self.assertEqual(g["keyLocation"], "https://orkeflow.com/k.txt")


if __name__ == "__main__":
    unittest.main()
```

Run: `.venv/Scripts/python -m unittest tests.test_yayin -v` → FAIL.

- [ ] **Step 3: `yayin.py`**

```python
"""Yalnız GitHub API ile yayın. Vercel deneme kopyası durumunu GitHub deployment kayıtlarından okur."""
import base64
from urllib.parse import urlsplit

import requests

import config

API = "https://api.github.com"


class OnizlemeHatasi(Exception):
    pass


class CakismaHatasi(Exception):
    pass


def _istek(metot: str, yol: str, **kw) -> requests.Response:
    basliklar = {"Authorization": f"Bearer {config.GITHUB_TOKEN}", "Accept": "application/vnd.github+json",
                 "X-GitHub-Api-Version": "2022-11-28", **kw.pop("headers", {})}
    return requests.request(metot, f"{API}/repos/{config.REPO}{yol}", headers=basliklar, timeout=60, **kw)


def _dosya_yolu(slug: str) -> str:
    return f"{config.BLOG_YOLU}/{slug}.json"


def mevcut_yazilar() -> list[dict]:
    r = _istek("GET", f"/contents/{config.BLOG_YOLU}", params={"ref": "main"})
    r.raise_for_status()
    out = []
    for f in r.json():
        if not f["name"].endswith(".json"):
            continue
        d = _istek("GET", f"/contents/{f['path']}", params={"ref": "main"},
                   headers={"Accept": "application/vnd.github.raw+json"})
        d.raise_for_status()
        y = d.json()
        out.append({"slug": y["slug"], "title": y["title"], "summary": y["summary"]})
    return out


def main_sha() -> str:
    r = _istek("GET", "/git/ref/heads/main")
    r.raise_for_status()
    return r.json()["object"]["sha"]


def dal_ac(dal: str, sha: str) -> None:
    r = _istek("POST", "/git/refs", json={"ref": f"refs/heads/{dal}", "sha": sha})
    if r.status_code == 422 and "already exists" in r.text:
        return
    r.raise_for_status()


def dosya_yaz(dal: str, slug: str, icerik: str, mesaj: str) -> str:
    govde = {"message": mesaj, "branch": dal, "content": base64.b64encode(icerik.encode("utf-8")).decode()}
    r = _istek("PUT", f"/contents/{_dosya_yolu(slug)}", json=govde)
    if r.status_code == 422:
        var = _istek("GET", f"/contents/{_dosya_yolu(slug)}", params={"ref": dal})
        var.raise_for_status()
        r = _istek("PUT", f"/contents/{_dosya_yolu(slug)}", json={**govde, "sha": var.json()["sha"]})
    r.raise_for_status()
    return r.json()["commit"]["sha"]


def onizleme(dal: str, sha: str) -> str | None:
    r = _istek("GET", "/deployments", params={"sha": sha, "per_page": 10})
    r.raise_for_status()
    kayitlar = [d for d in r.json() if "preview" in str(d.get("environment", "")).lower()]
    if not kayitlar:
        return None
    s = _istek("GET", f"/deployments/{kayitlar[0]['id']}/statuses", params={"per_page": 1})
    s.raise_for_status()
    durumlar = s.json()
    if not durumlar:
        return None
    son = durumlar[0]
    if son["state"] == "success":
        return son.get("environment_url") or son.get("target_url")
    if son["state"] in ("failure", "error", "inactive"):
        raise OnizlemeHatasi(son["state"])
    return None


def onizleme_linki(taban: str, slug: str) -> str:
    adres = f"{taban.rstrip('/')}/blog/{slug}"
    if config.BYPASS:
        adres += f"?x-vercel-protection-bypass={config.BYPASS}&x-vercel-set-bypass-cookie=true"
    return adres


def birlestir(dal: str, mesaj: str) -> None:
    r = _istek("POST", "/merges", json={"base": "main", "head": dal, "commit_message": mesaj})
    if r.status_code == 409:
        raise CakismaHatasi(dal)
    r.raise_for_status()


def mainde_var_mi(slug: str) -> bool:
    r = _istek("GET", f"/contents/{_dosya_yolu(slug)}", params={"ref": "main"})
    if r.status_code == 404:
        return False
    r.raise_for_status()
    return True


def dal_sil(dal: str) -> None:
    r = _istek("DELETE", f"/git/refs/heads/{dal}")
    if r.status_code in (404, 422):
        return
    r.raise_for_status()


def canli_mi(slug: str) -> bool:
    try:
        return requests.get(f"{config.SITE}/blog/{slug}", timeout=30).status_code == 200
    except requests.RequestException:
        return False


def indexnow(urller: list[str]) -> int:
    host = urlsplit(config.SITE).netloc
    r = requests.post("https://api.indexnow.org/indexnow", timeout=30, json={
        "host": host, "key": config.INDEXNOW_KEY,
        "keyLocation": f"{config.SITE}/{config.INDEXNOW_KEY}.txt", "urlList": urller})
    return r.status_code
```

Run: `.venv/Scripts/python -m unittest tests.test_yayin -v` → PASS. Bütün testler: `.venv/Scripts/python -m unittest discover -s tests -v` → PASS.

- [ ] **Step 4: Gerçek okuma denemesi (yalnız okuma)**

```bash
.venv/Scripts/python -c "import yayin; print([y['slug'] for y in yayin.mevcut_yazilar()]); print(yayin.main_sha()[:7])"
```

Expected: sitedeki 3 yazının slug'ı ve main'in kısa sha'sı.

- [ ] **Step 5: Commit**

```bash
git add yayin.py tests/test_yayin.py
git commit -m "Yayın: GitHub dal, dosya, deneme kopyası, birleştirme, canlı kontrol, IndexNow

Co-Authored-By: Claude Opus 5.5 (1M context) <noreply@anthropic.com>"
```

---

### Task 7: Telegram ve sunucu durum makinesi

**Files:**
- Create: `telegram.py`, `telegram_kimlik.py`, `sunucu.py`, `tests/test_sunucu.py`

**Interfaces:**
- Consumes: `uret.hazirla`, `uret.konu_oner`, `uret.KonuYok`, `yayin.*`, `konular.yukle`, `konular.kalanlar`, `kalite.kelime_say`, `kalite.govde_metinleri`, `durum.*`, `config.*`
- Produces:
  - `telegram.mesaj(metin, dugmeler=None) -> int`, `telegram.guncellemeler(offset) -> list`, `telegram.dugme_cevapla(kimlik, metin)`
  - `sunucu.sonraki(an) -> datetime`, `sunucu.yeni_durum(an) -> dict`, `sunucu.adim(s, an)`, `sunucu.guncellemeleri_isle(s)`, `sunucu.dugme(s, veri) -> str`, `sunucu.komut(s, metin) -> str`, `sunucu.calis()`
  - Durum alanları: `asama ∈ {bekliyor, uretim, taslak_kuruluyor, onay_bekliyor, yayinlaniyor, yayinlandi}`, `sonraki`, `gun`, `deneme`, `taslak{id, slug, dal, konu, tur, baslik, ozet, dosya, olusturma, kelime, kaynak, commit?, dal_zamani?, onizleme?, birlestirme?, yayin_zamani?}`, `onay_modu`, `onay_sayisi`, `kalici_onay`, `duraklatildi`, `offset`, `kullanilan`, `reddedilen`, `son_tur`

- [ ] **Step 1: `telegram.py` ve `telegram_kimlik.py`**

`telegram.py`:

```python
"""Blog botu. LinkedIn botundan ayrıdır; yalnız BLOG_TG_CHAT_ID sohbeti işlenir."""
import json

import requests

import config

API = "https://api.telegram.org/bot{}/{}"


def _cagir(metot: str, **kw):
    r = requests.post(API.format(config.TG_TOKEN, metot), timeout=kw.pop("timeout", 60), **kw)
    veri = r.json()
    if not veri.get("ok"):
        raise RuntimeError(f"Telegram {metot} hatası: {veri.get('description')}")
    return veri["result"]


def mesaj(metin: str, dugmeler: list[tuple[str, str]] | None = None) -> int:
    veri = {"chat_id": config.TG_CHAT_ID, "text": metin[:4000]}
    if dugmeler:
        veri["reply_markup"] = json.dumps({"inline_keyboard": [[{"text": y, "callback_data": d} for y, d in dugmeler]]})
    return _cagir("sendMessage", data=veri)["message_id"]


def guncellemeler(offset: int) -> list:
    return _cagir("getUpdates", data={"offset": offset, "timeout": 0,
                                      "allowed_updates": json.dumps(["callback_query", "message"])})


def dugme_cevapla(kimlik: str, metin: str) -> None:
    try:
        _cagir("answerCallbackQuery", data={"callback_query_id": kimlik, "text": metin})
    except Exception:
        pass
```

`telegram_kimlik.py`:

```python
"""Bota "merhaba" yazan sohbetin kimliğini .env'e BLOG_TG_CHAT_ID olarak yazar."""
import config
import telegram

if __name__ == "__main__":
    for g in reversed(telegram.guncellemeler(0)):
        m = g.get("message") or {}
        if "merhaba" in (m.get("text") or "").lower():
            config.env_yaz("BLOG_TG_CHAT_ID", str(m["chat"]["id"]))
            print("Sohbet kimliği kaydedildi.")
            break
    else:
        print("Bota önce 'merhaba' yaz, sonra bunu yeniden çalıştır.")
```

- [ ] **Step 2: Başarısız testler**

`tests/test_sunucu.py`:

```python
import tempfile
import unittest
from datetime import datetime, timedelta
from pathlib import Path
from unittest.mock import patch

import sunucu as w


def an(gun, saat, dakika=0):
    # 2026-11-24 salı, 2026-11-26 perşembe
    return datetime(2026, 11, gun, saat, dakika, tzinfo=w.SAAT)


YAZI = {"slug": "yazi", "title": "Yazı?", "summary": "Özet", "sources": [1, 2, 3],
        "body": [{"type": "p", "text": "bir iki"}]}
KONU = {"id": "k1", "tur": "toptanci-siparis"}


class Temel(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.ps = [
            patch.object(w.durum, "YOL", Path(self.tmp.name) / "durum.json"),
            patch.object(w.durum, "log"),
            patch.object(w.tg, "mesaj", return_value=1),
            patch.object(w.tg, "dugme_cevapla"),
            patch.object(w.config, "TG_CHAT_ID", "111"),
            patch.object(w.config, "SITE", "https://orkeflow.com"),
            patch.object(w.uret, "hazirla", return_value=(Path(self.tmp.name), KONU, YAZI, [])),
            patch.object(w.uret, "konu_oner", return_value="öneriler"),
            patch.object(w.konular, "yukle", return_value=[{"id": f"k{i}", "tur": "otomasyon"} for i in range(20)]),
            patch.object(w.yayin, "main_sha", return_value="m1"),
            patch.object(w.yayin, "dal_ac"),
            patch.object(w.yayin, "dosya_yaz", return_value="c1"),
            patch.object(w.yayin, "onizleme", return_value="https://p.vercel.app"),
            patch.object(w.yayin, "onizleme_linki", return_value="https://p.vercel.app/blog/yazi?b"),
            patch.object(w.yayin, "dal_sil"),
            patch.object(w.yayin, "birlestir"),
            patch.object(w.yayin, "mainde_var_mi", return_value=True),
            patch.object(w.yayin, "canli_mi", return_value=True),
            patch.object(w.yayin, "indexnow", return_value=202),
        ]
        for p in self.ps:
            p.start()
        (Path(self.tmp.name) / "yazi.json").write_text("{}", encoding="utf-8")

    def tearDown(self):
        for p in self.ps:
            p.stop()
        self.tmp.cleanup()

    def durum(self, **ek):
        s = w.yeni_durum(an(23, 12))
        s.update(ek)
        return s

    def taslak(self, **ek):
        t = {"id": "t1", "slug": "yazi", "dal": "blog/yazi", "konu": "k1", "tur": "toptanci-siparis",
             "baslik": "Yazı?", "ozet": "Özet", "dosya": str(Path(self.tmp.name) / "yazi.json"),
             "olusturma": an(24, 4, 10).isoformat(), "kelime": 1500, "kaynak": 4}
        t.update(ek)
        return t


class Takvim(Temel):
    def test_sonraki(self):
        self.assertEqual(w.sonraki(an(23, 10)), an(24, 4))
        self.assertEqual(w.sonraki(an(24, 3, 59)), an(24, 4))
        self.assertEqual(w.sonraki(an(24, 4)), an(26, 4))
        self.assertEqual(w.sonraki(an(26, 5)), an(26, 4) + timedelta(days=5))

    def test_vakti_gelince_uretime_gecer(self):
        s = self.durum()
        w.adim(s, an(24, 4, 1))
        self.assertEqual(s["asama"], "uretim")
        self.assertEqual(s["gun"], an(24, 4).isoformat())
        self.assertEqual(s["sonraki"], an(26, 4).isoformat())

    def test_duraklatildiysa_atlar(self):
        s = self.durum(duraklatildi=True)
        w.adim(s, an(24, 4, 1))
        self.assertEqual(s["asama"], "bekliyor")
        self.assertEqual(s["sonraki"], an(26, 4).isoformat())
        w.uret.hazirla.assert_not_called()


class Uretim(Temel):
    def uretimde(self, **ek):
        return self.durum(asama="uretim", gun=an(24, 4).isoformat(), deneme=0, **ek)

    def test_gec_kaldiysa_atlar(self):
        s = self.uretimde()
        w.adim(s, an(24, 8, 1))
        self.assertEqual(s["asama"], "bekliyor")
        w.uret.hazirla.assert_not_called()

    def test_uc_denemeden_sonra_birakir(self):
        s = self.uretimde()
        s["deneme"] = 3
        w.adim(s, an(24, 5))
        self.assertEqual(s["asama"], "bekliyor")
        w.uret.hazirla.assert_not_called()

    def test_kalite_kalirsa_bildirir(self):
        w.uret.hazirla.return_value = (Path(self.tmp.name), KONU, YAZI, ["sorun"])
        s = self.uretimde()
        w.adim(s, an(24, 4, 5))
        self.assertEqual(s["asama"], "bekliyor")
        self.assertIn("sorun", w.tg.mesaj.call_args.args[0])

    def test_basarili_uretim_taslak_kurar(self):
        s = self.uretimde()
        w.adim(s, an(24, 4, 5))
        self.assertEqual(s["asama"], "taslak_kuruluyor")
        self.assertEqual(s["taslak"]["dal"], "blog/yazi")
        self.assertEqual(s["taslak"]["konu"], "k1")
        self.assertEqual(s["deneme"], 1)

    def test_konu_kalmadiysa_bildirir(self):
        w.uret.hazirla.side_effect = w.uret.KonuYok("yok")
        s = self.uretimde()
        w.adim(s, an(24, 4, 5))
        self.assertEqual(s["asama"], "bekliyor")
        self.assertIn("konu", w.tg.mesaj.call_args.args[0].lower())


class Taslak(Temel):
    def kurulurken(self, **ek):
        return self.durum(asama="taslak_kuruluyor", taslak=self.taslak(**ek))

    def test_onay_modunda_dugmeli_mesaj(self):
        s = self.kurulurken()
        w.adim(s, an(24, 4, 20))
        self.assertEqual(s["asama"], "onay_bekliyor")
        self.assertEqual(s["taslak"]["commit"], "c1")
        dugmeler = w.tg.mesaj.call_args.kwargs["dugmeler"]
        self.assertEqual([d[1] for d in dugmeler], ["y:t1", "r:t1"])

    def test_onaysiz_modda_dogrudan_yayina(self):
        s = self.kurulurken()
        s["onay_modu"] = False
        w.adim(s, an(24, 4, 20))
        self.assertEqual(s["asama"], "yayinlaniyor")
        w.tg.mesaj.assert_not_called()

    def test_commit_tekrar_yazilmaz(self):
        s = self.kurulurken(commit="c0", dal_zamani=an(24, 4, 15).isoformat())
        w.yayin.onizleme.return_value = None
        w.adim(s, an(24, 4, 20))
        w.yayin.dosya_yaz.assert_not_called()
        self.assertEqual(s["asama"], "taslak_kuruluyor")

    def test_onizleme_zaman_asimi(self):
        s = self.kurulurken(commit="c0", dal_zamani=an(24, 4, 15).isoformat())
        w.yayin.onizleme.return_value = None
        w.adim(s, an(24, 4, 36))
        self.assertEqual(s["asama"], "bekliyor")
        w.yayin.dal_sil.assert_called_once_with("blog/yazi")

    def test_onizleme_hatasi(self):
        s = self.kurulurken()
        w.yayin.onizleme.side_effect = w.yayin.OnizlemeHatasi("failure")
        w.adim(s, an(24, 4, 20))
        self.assertEqual(s["asama"], "bekliyor")
        w.yayin.dal_sil.assert_called_once_with("blog/yazi")
        w.yayin.birlestir.assert_not_called()


class Onay(Temel):
    def bekleyen(self, **ek):
        return self.durum(asama="onay_bekliyor", taslak=self.taslak(onizleme="https://p/blog/yazi"),
                          sonraki=an(26, 4).isoformat(), **ek)

    def test_yeni_gun_gelince_hatirlatir_yeni_yazi_yazmaz(self):
        s = self.bekleyen()
        w.adim(s, an(26, 4, 1))
        self.assertEqual(s["asama"], "onay_bekliyor")
        self.assertEqual(s["sonraki"], (an(26, 4) + timedelta(days=5)).isoformat())
        w.uret.hazirla.assert_not_called()
        self.assertEqual(w.tg.mesaj.call_count, 1)
        w.adim(s, an(26, 4, 2))
        self.assertEqual(w.tg.mesaj.call_count, 1)

    def test_yedi_gun_sonra_silinir(self):
        s = self.bekleyen()
        w.adim(s, an(24, 4, 10) + timedelta(days=7, minutes=1))
        self.assertEqual(s["asama"], "bekliyor")
        w.yayin.dal_sil.assert_called_once_with("blog/yazi")
        self.assertNotIn("k1", s["reddedilen"] + s["kullanilan"])

    def test_yayinla_dugmesi(self):
        s = self.bekleyen()
        self.assertEqual(w.dugme(s, "y:t1"), "Yayınlanıyor.")
        self.assertEqual(s["asama"], "yayinlaniyor")
        self.assertEqual(s["onay_sayisi"], 1)
        self.assertTrue(s["onay_modu"])

    def test_dorduncu_onayda_onaysiz_moda_gecer(self):
        s = self.bekleyen(onay_sayisi=3)
        w.dugme(s, "y:t1")
        self.assertFalse(s["onay_modu"])

    def test_kalici_onayda_mod_degismez(self):
        s = self.bekleyen(onay_sayisi=3, kalici_onay=True)
        w.dugme(s, "y:t1")
        self.assertTrue(s["onay_modu"])

    def test_reddet_dugmesi(self):
        s = self.bekleyen()
        w.dugme(s, "r:t1")
        self.assertEqual(s["asama"], "bekliyor")
        self.assertIn("k1", s["reddedilen"])
        w.yayin.dal_sil.assert_called_once_with("blog/yazi")

    def test_eski_dugme_gecersiz(self):
        s = self.bekleyen()
        self.assertIn("geçerli değil", w.dugme(s, "y:eski"))
        self.assertEqual(s["asama"], "onay_bekliyor")

    def test_yanlis_sohbet_yok_sayilir(self):
        s = self.bekleyen()
        g = [{"update_id": 5, "callback_query": {"id": "q", "data": "y:t1", "message": {"chat": {"id": 999}}}}]
        with patch.object(w.tg, "guncellemeler", return_value=g):
            w.guncellemeleri_isle(s)
        self.assertEqual(s["asama"], "onay_bekliyor")
        self.assertEqual(s["offset"], 6)

    def test_dogru_sohbetin_dugmesi_islenir(self):
        s = self.bekleyen()
        g = [{"update_id": 5, "callback_query": {"id": "q", "data": "y:t1", "message": {"chat": {"id": 111}}}}]
        with patch.object(w.tg, "guncellemeler", return_value=g):
            w.guncellemeleri_isle(s)
        self.assertEqual(s["asama"], "yayinlaniyor")


class Komut(Temel):
    def test_komutlar(self):
        s = self.durum()
        w.komut(s, "dur")
        self.assertTrue(s["duraklatildi"])
        w.komut(s, "devam")
        self.assertFalse(s["duraklatildi"])
        s["onay_modu"] = False
        w.komut(s, "onayli")
        self.assertTrue(s["onay_modu"] and s["kalici_onay"])
        w.komut(s, "otomatik")
        self.assertFalse(s["onay_modu"] or s["kalici_onay"])
        self.assertIn("Sonraki yazı", w.komut(s, "durum"))
        self.assertIn("dur", w.komut(s, "selam"))


class Yayin(Temel):
    def yayinda(self, **ek):
        return self.durum(asama="yayinlaniyor", taslak=self.taslak(**ek))

    def test_birlestirir(self):
        s = self.yayinda()
        w.adim(s, an(24, 9))
        w.yayin.birlestir.assert_called_once()
        self.assertEqual(s["asama"], "yayinlandi")

    def test_yeniden_baslamada_dosya_mainde_ise_devam(self):
        s = self.yayinda(birlestirme=True)
        w.adim(s, an(24, 9))
        w.yayin.birlestir.assert_not_called()
        self.assertEqual(s["asama"], "yayinlandi")

    def test_yeniden_baslamada_belirsizse_durur(self):
        w.yayin.mainde_var_mi.return_value = False
        s = self.yayinda(birlestirme=True)
        w.adim(s, an(24, 9))
        w.yayin.birlestir.assert_not_called()
        self.assertEqual(s["asama"], "bekliyor")
        self.assertIn("belirsiz", w.tg.mesaj.call_args.args[0])

    def test_cakisma(self):
        w.yayin.birlestir.side_effect = w.yayin.CakismaHatasi("x")
        s = self.yayinda()
        w.adim(s, an(24, 9))
        self.assertEqual(s["asama"], "bekliyor")

    def test_canliya_cikinca_kapanir(self):
        s = self.durum(asama="yayinlandi", taslak=self.taslak(yayin_zamani=an(24, 9).isoformat()))
        w.adim(s, an(24, 9, 3))
        self.assertEqual(s["asama"], "bekliyor")
        self.assertIn("k1", s["kullanilan"])
        self.assertEqual(s["son_tur"], "toptanci-siparis")
        w.yayin.indexnow.assert_called_once()
        w.yayin.dal_sil.assert_called_once_with("blog/yazi")
        self.assertIn("https://orkeflow.com/blog/yazi", w.tg.mesaj.call_args.args[0])

    def test_canli_degilse_bekler_sonra_uyarir(self):
        w.yayin.canli_mi.return_value = False
        s = self.durum(asama="yayinlandi", taslak=self.taslak(yayin_zamani=an(24, 9).isoformat()))
        w.adim(s, an(24, 9, 5))
        self.assertEqual(s["asama"], "yayinlandi")
        w.adim(s, an(24, 9, 21))
        self.assertEqual(s["asama"], "bekliyor")
        w.yayin.indexnow.assert_not_called()

    def test_konu_azalinca_oneri(self):
        w.konular.yukle.return_value = [{"id": "k1", "tur": "otomasyon"}] + [{"id": f"x{i}", "tur": "otomasyon"} for i in range(5)]
        s = self.durum(asama="yayinlandi", taslak=self.taslak(yayin_zamani=an(24, 9).isoformat()))
        w.adim(s, an(24, 9, 3))
        self.assertTrue(any("öneriler" in c.args[0] for c in w.tg.mesaj.call_args_list))


if __name__ == "__main__":
    unittest.main()
```

Run: `.venv/Scripts/python -m unittest tests.test_sunucu -v` → FAIL.

- [ ] **Step 3: `sunucu.py`**

```python
"""Blog yazarı çalışanı. Salı ve perşembe 04:00'te yazar.

İlk ONAY_ESIGI yazı Telegram'daki "Yayınla" ile yayınlanır, sonra onaysız.
Komutlar: dur, devam, onayli, otomatik, durum.
"""
import hashlib
import time
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import config
import durum
import kalite
import konular
import telegram as tg
import uret
import yayin

SAAT = ZoneInfo("Europe/Istanbul")
MAX_DENEME = 3
YARDIM = "Komutlar: dur, devam, onayli, otomatik, durum"


def sonraki(an: datetime) -> datetime:
    s, d = map(int, config.YAZIM_SAATI.split(":"))
    for i in range(8):
        aday = (an + timedelta(days=i)).replace(hour=s, minute=d, second=0, microsecond=0)
        if aday.weekday() in config.GUNLER and aday > an:
            return aday
    raise RuntimeError("Takvimde gün yok")


def yeni_durum(an: datetime) -> dict:
    return {"asama": "bekliyor", "sonraki": sonraki(an).isoformat(), "onay_modu": True, "onay_sayisi": 0,
            "kalici_onay": False, "duraklatildi": False, "offset": 0, "kullanilan": [], "reddedilen": [],
            "son_tur": None}


def bildir(metin: str, dugmeler=None) -> None:
    durum.log(metin.splitlines()[0])
    try:
        tg.mesaj(metin, dugmeler=dugmeler) if dugmeler else tg.mesaj(metin)
    except Exception as exc:
        durum.log(f"Telegram mesajı gitmedi: {type(exc).__name__}")


def beklemeye(s: dict, mesaj: str | None = None) -> None:
    s["asama"] = "bekliyor"
    for k in ("taslak", "gun", "deneme"):
        s.pop(k, None)
    durum.yaz(s)
    if mesaj:
        bildir(mesaj)


def _zaman(t: str) -> datetime:
    return datetime.fromisoformat(t)


def _vakit_geldi(s: dict, an: datetime) -> bool:
    return an >= _zaman(s["sonraki"])


def _onay_iste(s: dict) -> None:
    t = s["taslak"]
    sayac = "" if s["kalici_onay"] else f" ({s['onay_sayisi'] + 1}/{config.ONAY_ESIGI}. onay)"
    metin = (f"Yeni blog yazısı hazır{sayac}:\n\n{t['baslik']}\n\n{t['ozet']}\n\n"
             f"{t['kelime']} kelime, {t['kaynak']} kaynak.\nOku: {t['onizleme']}")
    tg.mesaj(metin, dugmeler=[("Yayınla", f"y:{t['id']}"), ("Reddet", f"r:{t['id']}")])


def _kapat(s: dict, t: dict, mesaj: str) -> None:
    try:
        yayin.dal_sil(t["dal"])
    except Exception as exc:
        durum.log(f"Taslak dalı silinemedi: {type(exc).__name__}")
    if t["konu"] not in s["kullanilan"]:
        s["kullanilan"].append(t["konu"])
    s["son_tur"] = t["tur"]
    beklemeye(s, mesaj)
    kalan = len(konular.kalanlar(konular.yukle(), s["kullanilan"], s["reddedilen"]))
    if kalan < config.KONU_UYARI_ESIGI:
        try:
            bildir(uret.konu_oner(kalan))
        except Exception as exc:
            durum.log(f"Konu önerisi hazırlanamadı: {type(exc).__name__}")


def adim(s: dict, an: datetime) -> None:
    a = s["asama"]
    if a == "bekliyor":
        if not _vakit_geldi(s, an):
            return
        gun = s["sonraki"]
        s["sonraki"] = sonraki(an).isoformat()
        if s["duraklatildi"]:
            durum.yaz(s)
            bildir("Yazar durdurulmuş, bugünkü blog yazısı atlandı. Yeniden başlatmak için: devam")
            return
        s.update(asama="uretim", gun=gun, deneme=0)
        durum.yaz(s)

    elif a == "uretim":
        if an > _zaman(s["gun"]) + timedelta(hours=config.GEC_KALMA_SAAT):
            beklemeye(s, "Yazım saati kaçırıldı, bugünkü blog yazısı atlandı.")
            return
        if s["deneme"] >= MAX_DENEME:
            beklemeye(s, f"Blog yazısı {MAX_DENEME} denemede hazırlanamadı, bugün yazı yok.")
            return
        s["deneme"] += 1
        durum.yaz(s)  # hata olursa deneme sayısı korunur
        try:
            k, konu, yazi, hatalar = uret.hazirla(kullanilan=s["kullanilan"], reddedilen=s["reddedilen"],
                                                  son_tur=s["son_tur"])
        except uret.KonuYok:
            beklemeye(s, "Yazılacak blog konusu kalmadı. Yeni konular eklenmeli.")
            return
        if hatalar:
            beklemeye(s, "Blog yazısı kalite kontrolünden geçmedi, bugün yazı yok:\n- " + "\n- ".join(hatalar))
            return
        kelime = sum(kalite.kelime_say(x) for x in kalite.govde_metinleri(yazi["body"]))
        s.update(asama="taslak_kuruluyor", taslak={
            "id": hashlib.sha1(f"{yazi['slug']}{an.isoformat()}".encode()).hexdigest()[:10],
            "slug": yazi["slug"], "dal": f"blog/{yazi['slug']}", "konu": konu["id"], "tur": konu["tur"],
            "baslik": yazi["title"], "ozet": yazi["summary"], "dosya": str(k / "yazi.json"),
            "olusturma": an.isoformat(), "kelime": kelime, "kaynak": len(yazi["sources"])})
        durum.yaz(s)

    elif a == "taslak_kuruluyor":
        t = s["taslak"]
        if not t.get("commit"):
            yayin.dal_ac(t["dal"], yayin.main_sha())
            icerik = Path(t["dosya"]).read_text(encoding="utf-8")
            t["commit"] = yayin.dosya_yaz(t["dal"], t["slug"], icerik, f"blog: {t['baslik']}")
            t["dal_zamani"] = an.isoformat()
            durum.yaz(s)
        try:
            url = yayin.onizleme(t["dal"], t["commit"])
        except yayin.OnizlemeHatasi:
            yayin.dal_sil(t["dal"])
            beklemeye(s, "Yazının deneme sayfası kurulamadı, site yazıyı kabul etmedi. Yazı yayınlanmadı.")
            return
        if url is None:
            if an > _zaman(t["dal_zamani"]) + timedelta(minutes=config.ONIZLEME_BEKLEME_DK):
                yayin.dal_sil(t["dal"])
                beklemeye(s, "Yazının deneme sayfası 20 dakikada hazır olmadı. Yazı yayınlanmadı.")
            return
        t["onizleme"] = yayin.onizleme_linki(url, t["slug"])
        if s["onay_modu"]:
            _onay_iste(s)
            s["asama"] = "onay_bekliyor"
        else:
            s["asama"] = "yayinlaniyor"
        durum.yaz(s)

    elif a == "onay_bekliyor":
        t = s["taslak"]
        if an > _zaman(t["olusturma"]) + timedelta(days=config.TASLAK_OMRU_GUN):
            yayin.dal_sil(t["dal"])
            beklemeye(s, f"\"{t['baslik']}\" 7 gün cevapsız kaldı, taslak silindi. Konu yeniden sıraya döndü.")
            return
        if _vakit_geldi(s, an):
            s["sonraki"] = sonraki(an).isoformat()
            durum.yaz(s)
            bildir(f"Onay bekleyen bir yazı var, bu yüzden yeni yazı yazılmadı:\n{t['baslik']}\n{t['onizleme']}")

    elif a == "yayinlaniyor":
        t = s["taslak"]
        if t.get("birlestirme"):
            if not yayin.mainde_var_mi(t["slug"]):
                beklemeye(s, "Yayın sonucu belirsiz. Çift yayını önlemek için durduruldu, kontrol gerekiyor.")
                return
        else:
            t["birlestirme"] = True
            durum.yaz(s)
            try:
                yayin.birlestir(t["dal"], f"blog: {t['baslik']}")
            except yayin.CakismaHatasi:
                beklemeye(s, "Yazı siteye eklenemedi (çakışma). Taslak duruyor, kontrol gerekiyor.")
                return
        t["yayin_zamani"] = an.isoformat()
        s["asama"] = "yayinlandi"
        durum.yaz(s)

    elif a == "yayinlandi":
        t = s["taslak"]
        link = f"{config.SITE}/blog/{t['slug']}"
        if not yayin.canli_mi(t["slug"]):
            if an > _zaman(t["yayin_zamani"]) + timedelta(minutes=config.CANLI_BEKLEME_DK):
                _kapat(s, t, f"Yazı siteye eklendi ama 20 dakikada sitede görünmedi. Kontrol gerekiyor:\n{link}")
            return
        try:
            yayin.indexnow([link, f"{config.SITE}/blog"])
        except Exception as exc:
            durum.log(f"IndexNow bildirimi gitmedi: {type(exc).__name__}")
        _kapat(s, t, f"Blogda yayınlandı ✅\n{t['baslik']}\n{link}")


def dugme(s: dict, veri: str) -> str:
    t = s.get("taslak") or {}
    eylem, _, kimlik = veri.partition(":")
    if s["asama"] != "onay_bekliyor" or kimlik != t.get("id"):
        return "Bu taslak artık geçerli değil."
    if eylem == "y":
        s["onay_sayisi"] += 1
        s["asama"] = "yayinlaniyor"
        if s["onay_modu"] and not s["kalici_onay"] and s["onay_sayisi"] >= config.ONAY_ESIGI:
            s["onay_modu"] = False
            bildir(f"{config.ONAY_ESIGI} yazı onaylandı. Bundan sonra yazılar onay beklemeden yayınlanacak. "
                   "Her yazıyı yine görmek istersen: onayli")
        durum.yaz(s)
        return "Yayınlanıyor."
    if eylem == "r":
        yayin.dal_sil(t["dal"])
        if t["konu"] not in s["reddedilen"]:
            s["reddedilen"].append(t["konu"])
        beklemeye(s, "Yazı reddedildi, taslak silindi. Bu konu bir daha seçilmeyecek.")
        return "Reddedildi."
    return "Bilinmeyen düğme."


def komut(s: dict, metin: str) -> str:
    m = metin.strip().lower()
    if m == "dur":
        s["duraklatildi"] = True
        return "Blog yazarı durdu. Yeniden başlatmak için: devam"
    if m == "devam":
        s["duraklatildi"] = False
        return f"Blog yazarı yeniden çalışıyor. Sonraki yazı: {_zaman(s['sonraki']):%d.%m.%Y %H:%M}"
    if m == "onayli":
        s["onay_modu"], s["kalici_onay"] = True, True
        return "Bundan sonra her yazı yayından önce sana gelecek."
    if m == "otomatik":
        s["onay_modu"], s["kalici_onay"] = False, False
        return "Yazılar onay beklemeden yayınlanacak."
    if m == "durum":
        mod = "her yazı onaylı" if s["onay_modu"] else "onaysız"
        dur = " Yazar durdurulmuş." if s["duraklatildi"] else ""
        return (f"Sonraki yazı: {_zaman(s['sonraki']):%d.%m.%Y %H:%M}. Mod: {mod}. "
                f"Yayınlanan: {len(s['kullanilan'])}.{dur}")
    return YARDIM


def guncellemeleri_isle(s: dict) -> None:
    for g in tg.guncellemeler(s["offset"]):
        s["offset"] = g["update_id"] + 1
        q = g.get("callback_query")
        if q:
            if str(q.get("message", {}).get("chat", {}).get("id")) == str(config.TG_CHAT_ID):
                tg.dugme_cevapla(q["id"], dugme(s, q.get("data", "")))
            continue
        m = g.get("message") or {}
        if str(m.get("chat", {}).get("id")) == str(config.TG_CHAT_ID) and m.get("text"):
            bildir(komut(s, m["text"]))
    durum.yaz(s)


def calis() -> None:
    config.CIKTI.mkdir(parents=True, exist_ok=True)
    import fcntl
    with (config.CIKTI / "sunucu.lock").open("w") as kilit:
        fcntl.flock(kilit, fcntl.LOCK_EX | fcntl.LOCK_NB)
        for ad in ("OPENAI_API_KEY", "TG_TOKEN", "TG_CHAT_ID", "GITHUB_TOKEN", "INDEXNOW_KEY"):
            if not getattr(config, ad):
                raise RuntimeError(f"Eksik ayar: {ad}")
        s = durum.oku() or yeni_durum(datetime.now(SAAT))
        durum.yaz(s)
        durum.log(f"Blog yazarı hazır. Aşama: {s['asama']}. Sonraki yazı: {s['sonraki']}")
        bildirildi, bekle = False, 0.0
        while True:
            if time.monotonic() >= bekle:
                try:
                    try:
                        guncellemeleri_isle(s)
                    except Exception as exc:
                        durum.log(f"Telegram okunamadı: {type(exc).__name__}")
                    adim(s, datetime.now(SAAT))
                    bildirildi = False
                except Exception as exc:
                    # Hata mesajları anahtar içeren adres taşıyabilir; yalnız türü yazılır.
                    durum.log(f"İş hatası: {type(exc).__name__}")
                    s = durum.oku()
                    bekle = time.monotonic() + 60
                    if not bildirildi:
                        bildir("Blog yazarında hata oluştu. Bağlantılar ve hesap yetkileri kontrol edilmeli.")
                        bildirildi = True
            time.sleep(20)


if __name__ == "__main__":
    calis()
```

Run: `.venv/Scripts/python -m unittest discover -s tests -v` → PASS (hepsi). Bir test kırmızıysa koda bak; testin beklediği davranış tasarım belgesindendir, testi gevşetme.

- [ ] **Step 4: Commit**

```bash
git add telegram.py telegram_kimlik.py sunucu.py tests/test_sunucu.py
git commit -m "Sunucu: takvim, onay düğmeleri, komutlar ve yayın durum makinesi

Co-Authored-By: Claude Opus 5.5 (1M context) <noreply@anthropic.com>"
```

---

### Task 8: Gerçekler listesi, model seçimi, örnek yazılar (Kapı 2)

**Files:**
- Modify: `bilgi/orkeflow_gercekleri.md`, `.env` (`MODEL_YAZAR`), gerekirse `prompts/yazar.md`
- Create: `README.md`

- [ ] **Step 1: Kullanıcıya 6 soru (sade dil, tek mesajda, numaralı)**

1. Bir otomasyonu kurmak genelde ne kadar sürüyor? Örneğin Sipariş Asistanı'nı bir toptancıya kurmak kaç gün sürdü?
2. Müşterilerin sana en sık sorduğu soru ne? En çok neyi yanlış biliyorlar?
3. Senin çalışma şeklinde herkesin yaptığından farklı olan ne?
4. Kabul etmediğin ya da önermediğin bir iş oldu mu? Neden?
5. İlk denemede ters giden bir şey oldu mu? İkincisinde neyi değiştirdin?
6. Paylaşabileceğin bir süre ya da adet var mı? (Fiyat blogda yazılmayacak.)

Cevapları `bilgi/orkeflow_gercekleri.md`'ye, kullanıcının sözünü bozmadan, her bilgi ayrı madde olacak şekilde yaz. Kullanıcının vermediği hiçbir sayıyı ekleme. Commit.

- [ ] **Step 2: Model adayları**

Aday A: `gpt-5.5`. Aday B: şu sırayla, yapılandırılmış çıktı deneme çağrısını ilk kabul eden model: `gpt-6.2-sol`, `gpt-6.2-astra`, `gpt-6.1-sol`, `gpt-6-sol`.

```bash
for m in gpt-6.2-sol gpt-6.2-astra gpt-6.1-sol gpt-6-sol; do
  .venv/Scripts/python -c "
import json, sys, yazim
s = {'type':'json_schema','name':'t','strict':True,'schema':{'type':'object','additionalProperties':False,'required':['ok'],'properties':{'ok':{'type':'boolean'}}}}
print(sys.argv[1], yazim._json(sys.argv[1], 'ok alanını true döndür', s))" $m && break
done
```

- [ ] **Step 3: İki örnek, iki model**

```bash
.venv/Scripts/python uret.py --deneme --konu whatsapp-siparis-duzeni --model gpt-5.5
.venv/Scripts/python uret.py --deneme --konu whatsapp-siparis-duzeni --model <aday B>
.venv/Scripts/python uret.py --deneme --konu musteri-mesajlarina-yapay-zeka --model gpt-5.5
.venv/Scripts/python uret.py --deneme --konu musteri-mesajlarina-yapay-zeka --model <aday B>
```

Kalite "KALDI" çıkan varsa nedenini oku. Kural aşırı katıysa (ör. bölüm aralığı yüzünden sürekli kalıyor) talimatı (`prompts/yazar.md`) güçlendir, kuralı gevşetme; değişikliği tekrar prompt-master'dan geçir.

- [ ] **Step 4: Kapı 2, kullanıcıya göster**

Her konu için iki modelin yazısını okunur biçimde yan yana bir sayfada göster (Artifact, yazı başına başlık, ilk paragraf, bölüm başlıkları ve tam metin; model adını "A" ve "B" diye gizle). Kullanıcıya iki soru: hangi yazar daha iyi, ve düzeltmek istediği bir şey var mı. **Onay gelmeden devam etme.** Seçilen modeli `.env`'e `MODEL_YAZAR=` olarak yaz; düzeltme isterse talimatı değiştir ve Step 3'ü o konuyla tekrarla.

- [ ] **Step 5: README**

`README.md`:

```markdown
# Orkeflow Blog Yazarı

Salı ve perşembe 04:00'te (İstanbul) orkeflow.com/blog için bir yazı hazırlar.

1. Konu seçer (`konular.json`, toptancı/sipariş ile genel konular dönüşümlü).
2. Perplexity ile araştırır; yetmezse OpenAI web araması.
3. OpenAI ile GEO biçiminde yazar (`prompts/yazar.md`, prompt-master ile hazırlandı).
4. Kalite kontrolü (`kalite.py`); kalırsa bir kez düzeltir.
5. Yazıyı `orkeflow/orkeflow-website` deposuna `blog/<slug>` dalı olarak koyar; Vercel deneme sayfası kurar.
6. İlk 4 yazı Telegram'dan "Yayınla / Reddet" ile onaylanır, sonra onaysız yayınlanır.
7. Yayından sonra canlı kontrol ve IndexNow.

Telegram komutları: dur, devam, onayli (her yazıyı sor), otomatik, durum.

## Çalıştırma
- Testler: `python -m unittest discover -s tests -v` (ağa çıkmaz)
- Deneme: `python uret.py --deneme [--konu <id>] [--model <ad>]` (siteye ve Telegram'a yazmaz)
- Sohbet kimliği: bota "merhaba" yaz, `python telegram_kimlik.py`
- Sunucu: Railway projesi `orkeflow-blog-yazari`, servis `yazar`, disk `/data`.

## Ayarlar
`.env.example`'a bak. Hesap bilgileri önce `_knowledge/credentials/master.env`'den okunur.

## Değiştirmek
- Konular: `konular.json`. Gerçekler: `bilgi/orkeflow_gercekleri.md`. Yazı tarzı: `prompts/yazar.md`.
- Tasarım: `Orkeflow_Web_Sitesi/docs/superpowers/specs/2026-11-20-blog-ve-yazar-design.md`.
```

Commit: `git add README.md bilgi prompts && git commit -m "Gerçekler listesi, model seçimi ve README ..."` (Co-Authored-By satırıyla).

---

### Task 9: Canlıya alma (Kapı 3), izleme, LinkedIn eki

**Files:** yok (kurulum). Gerekirse `README.md`.

- [ ] **Step 1: Sohbet kimliği**

Kullanıcıdan bota "merhaba" yazmasını iste (bot adı: BotFather'da verdiği ad). Sonra `.venv/Scripts/python telegram_kimlik.py`. Deneme: `.venv/Scripts/python -c "import telegram; telegram.mesaj('Blog yazarı bağlandı.')"`; kullanıcı mesajı gördüğünü onaylar.

- [ ] **Step 2: Uçtan uca deneme (canlıya dokunmadan sonuna kadar değil)**

Yerelde gerçek bir taslak dalı aç ve deneme sayfasını gör, ama birleştirme:

```bash
.venv/Scripts/python -c "
import json, yayin
from pathlib import Path
k = sorted(Path('cikti/uretim').glob('*whatsapp-siparis-duzeni'))[-1]
y = json.loads((k/'yazi.json').read_text(encoding='utf-8'))
dal = 'blog/deneme-' + y['slug']
yayin.dal_ac(dal, yayin.main_sha())
print(dal, yayin.dosya_yaz(dal, y['slug'], (k/'yazi.json').read_text(encoding='utf-8'), 'deneme'))"
```

`onizleme(dal, sha)` hazır olana kadar 30 sn arayla çağır; dönen adrese `onizleme_linki` ekle, `curl` ile `200` gör, linki kullanıcıya gönder (gerçek görünüm). Sonra `yayin.dal_sil(dal)`. Deneme sayfası hata verirse sitenin doğrulayıcı mesajını Vercel MCP build günlüğünden oku; sorun yazar tarafındaysa düzelt.

- [ ] **Step 3: Kapı 3, canlıya alma onayı**

Kullanıcıya sade dille: yazar hazır, ilk yazı şu tarihte (bir sonraki salı ya da perşembe 04:00) çıkacak, Telegram'a onay mesajı gelecek. **Onay gelmeden kurma.**

- [ ] **Step 4: Railway**

Railway MCP ile:
1. `create-project` adı `orkeflow-blog-yazari`.
2. `create-service` adı `yazar` (boş servis; kaynak yerel klasörden gönderilecek).
3. `create-volume` `/data` bağlama yoluyla `yazar` servisine.
4. `update-service`: tek kopya, uyku kapalı, yeniden başlatma `ON_FAILURE`.
5. `set-variables`: `OPENAI_API_KEY`, `PERPLEXITY_API_KEY`, `BLOG_TG_BOT_TOKEN`, `BLOG_TG_CHAT_ID`, `GITHUB_TOKEN`, `VERCEL_BYPASS_SECRET`, `INDEXNOW_KEY`, `MODEL_YAZAR`, `CIKTI_DIR=/data`. Değerleri `master.env` ve `.env`'den oku; ekrana basma.

Kodu gönder:

```bash
cd "C:/Users/secca/Desktop/d/Antigravity/Projeler/Orkeflow_Blog_Yazari"
railway link   # orkeflow-blog-yazari / yazar
railway up --service yazar --detach
```

`get-logs` ile "Blog yazarı hazır. Aşama: bekliyor. Sonraki yazı: <salı ya da perşembe 04:00>" satırını gör. Telegram'dan `durum` yaz, cevap geldiğini gör.

- [ ] **Step 5: İlk yazının izlenmesi**

İlk yazım gününde 04:00'ten sonra Railway günlüklerini ve Telegram mesajını kontrol et. Kullanıcı "Yayınla" dedikten sonra yazının canlıda açıldığını, site haritasında göründüğünü ve RSS'te ilk sırada olduğunu doğrula. Kitin denetçisini yeni yazıda koş:

```bash
python "C:/Users/secca/Desktop/d/Antigravity/Projeler/SEO_GEO_AEO_Site_Kiti/site-seo-geo/denetim/denetle.py" https://orkeflow.com/blog/<slug>
```

Kırmızı bulgu varsa nedenini bul; yazar tarafındaysa talimatı ya da kalite kurallarını düzelt ve Railway'e yeniden gönder.

- [ ] **Step 6: LinkedIn eki ve hafıza**

`Linkedin_Otomasyon` `sirket-sayfasi` dalı main'e birleşip canlıya alınmışsa (yoksa bekle ve kullanıcıya not düş), o işi yürüten oturuma (`antigravity-eb`) SendMessage ile tasarım belgesindeki "LinkedIn eki" bölümünü aynen gönder. LinkedIn dosyalarına bu oturumdan dokunma.

Hafıza notunu (`orkeflow-blog-yazari.md`) güncelle: canlı tarihi, Railway projesi, ilk yazının adresi, onay sayacının durumu.
