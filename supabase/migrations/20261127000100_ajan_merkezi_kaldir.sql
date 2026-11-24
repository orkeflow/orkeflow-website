-- Sahip paneli ve ajan merkezi kaldırıldı (sahip kararı 2026-11-24, "hiç saklamadan sil"): iş kuyruğu, onaylar,
-- hafıza, harcama, nabız ve ön görüşme (Deniz) kayıtları silinir. İletişim formu create_lead_run ile çalışmaya devam eder.

drop function if exists public.talep_kaydet(text, text, text, text, text, text, text, text, text, boolean);
drop function if exists public.ajan_is_al();
drop function if exists public.ay_harcamalari();
drop function if exists public.hafiza_duzelt(uuid, text, text);
drop function if exists public.harcama_ekle(text, text, numeric, uuid);
drop function if exists public.onay_karar(uuid, text, text, jsonb);

drop table if exists public.gorusmeler;
drop table if exists public.hafiza;
drop table if exists public.harcama;
drop table if exists public.onaylar;
drop table if exists public.ajan_isleri;
drop table if exists public.merkez_nabiz;
drop table if exists public.ajanlar;

alter table public.leads
  drop column if exists arama_izni,
  drop column if exists gorusme_jeton_bitis,
  drop column if exists gorusme_jeton_ozeti,
  drop column if exists gorusme_saglayici;
