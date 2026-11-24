-- Müşteri Listesi kaldırıldı (sahip kararı 2026-11-24, "hiç saklamadan sil"): kişiler, mailler, ayrılanlar listesi,
-- araştırma kayıtları ve ajanın kuyruk/harcama satırları silinir. /abonelik/cik artık veritabanına dokunmaz.

delete from public.harcama where ajan = 'musteri_bulma';
delete from public.onaylar where ajan = 'musteri_bulma';
-- ajan_isleri satırları ON DELETE CASCADE ile gider.
delete from public.ajanlar where anahtar = 'musteri_bulma';

drop function if exists public.outbound_onayla(uuid[]);
drop function if exists public.outbound_isaretle(uuid, text);
drop function if exists public.outbound_cikis(text);
drop function if exists public.outbound_arama_say(uuid, text, jsonb);

drop table if exists public.outbound_mails;
drop table if exists public.outbound_leads;
drop table if exists public.outbound_searches;
drop table if exists public.outbound_suppressions;
drop table if exists public.outbound_scanned_domains;
drop table if exists public.outbound_settings;
drop table if exists public.musteri_projeleri;
