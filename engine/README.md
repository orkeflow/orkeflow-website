# Orkeflow motoru

Sitedeki proje formundan gelen her talep için ajanları sırayla çalıştırır: **Intake** (talebi yeniden doğrular) ve **Scout** (site varsa Apify ile tarar, yoksa proje açıklamasına geçer). Analyst ve Builder sonraki alt projelerde eklenecek. Sonuçlar Supabase'e yazılır ve `/panel/talepler` sayfasında görünür.

## Akış

`/api/lead` (LEAD_DELIVERY=pipeline) → `create_lead_run` → imzalı POST `{runId}` → `start` → `run_pipeline.spawn` → adımlar `pipeline_steps`'e yazılır.

## Kurulum

```bash
cd engine
python -m venv .venv
.venv/Scripts/python -m pip install -e ".[dev]"   # macOS/Linux: .venv/bin/python
.venv/Scripts/python -m pytest
```

Modal: `modal setup`, ardından `.env.example`'daki komutla `orkeflow-engine` secret'ını oluşturun.

## Çalıştırma

- Geliştirme: `modal serve -m orkeflow_engine.app`. Çıktıdaki `start` URL'sini sitenin `.env.local` dosyasına `PIPELINE_START_URL` olarak yazın.
- Üretim: `modal deploy -m orkeflow_engine.app`
- Supabase ve Modal olmadan deneme: `python -m orkeflow_engine.simulate --name "Test Kullanıcı" --site example.com --need "Teklif maillerini elle giriyorum"`

Loglar yalnızca çalışma kimliği ve sonuç kodları içerir; form içeriği loglanmaz.
