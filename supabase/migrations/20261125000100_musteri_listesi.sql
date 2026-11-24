-- Müşteri Listesi: leads are now researched by the owner in a Claude Code conversation (no paid search services)
-- and grouped by project. The rest of Müşteri Bulma stays: drafts, owner approval, sending, one follow-up, opt-out.

-- One row per thing Orkeflow sells. `teklif` is the only offer the draft writer may mention for a lead of this project.
create table public.musteri_projeleri (
  anahtar text primary key check (anahtar ~ '^[a-z0-9-]{2,40}$'),
  ad text not null check (char_length(btrim(ad)) between 2 and 80),
  teklif text not null check (char_length(btrim(teklif)) between 20 and 2000),
  -- Score labels: [{"anahtar": "yetki", "etiket": "...", "en_cok": 30}, ...], adding up to 100.
  olcutler jsonb not null default '[]',
  -- The research instruction used in the conversation; shown on the project card.
  arastirma_promptu text not null default '',
  sira int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.musteri_projeleri enable row level security;
create policy musteri_projeleri_owner on public.musteri_projeleri for select to authenticated
  using ((select public.app_role()) = 'owner');

alter table public.outbound_leads add column proje text references public.musteri_projeleri (anahtar) on update cascade;
create index outbound_leads_proje_idx on public.outbound_leads (proje, puan desc);

-- The button search is gone; leads come from the conversation.
drop function public.outbound_arama_baslat(text, text, int);

-- "Arandı" is a note, not a status: the mail flow keeps its own status, so a phone call does not break a draft.
create or replace function public.outbound_isaretle(p_lead uuid, p_durum text) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_eposta text;
begin
  if (select public.app_role()) is distinct from 'owner' then raise exception 'yetki_yok'; end if;
  if p_durum = 'arandi' then
    update public.outbound_leads
      set durum_notu = 'Telefonla arandı · ' || to_char(now() at time zone 'Europe/Istanbul', 'DD.MM.YYYY'), updated_at = now()
      where id = p_lead;
    return case when found then 'tamam' else 'yok' end;
  end if;
  if p_durum not in ('reddetti', 'cevap_geldi', 'kapali') then raise exception 'gecersiz_durum'; end if;
  update public.outbound_leads set durum = p_durum, updated_at = now() where id = p_lead returning eposta into v_eposta;
  if not found then return 'yok'; end if;
  update public.outbound_mails set durum = 'iptal', updated_at = now()
  where lead_id = p_lead and durum in ('taslak', 'onaylandi');
  if p_durum <> 'cevap_geldi' and v_eposta is not null then
    insert into public.outbound_suppressions (eposta, neden) values (v_eposta, p_durum) on conflict (eposta) do nothing;
  end if;
  return 'tamam';
end $$;

update public.ajanlar set
  ad = 'Müşteri listesi',
  aciklama = 'Sohbette bulunan karar vericilere kişiye özel mail taslağı yazar. Onaylanan mailleri gönderir, cevap gelmeyene tek takip yapar.'
where anahtar = 'musteri_bulma';

insert into public.musteri_projeleri (anahtar, ad, teklif, olcutler, sira) values (
  'siparis-asistani',
  'WhatsApp Sipariş Asistanı',
  'WhatsApp Sipariş Asistanı, işletmenin müşterilerinden ve bayilerinden WhatsApp''tan gelen siparişleri yapay zekayla karşılar. '
  'Serbest yazılmış, kısaltmalı ya da yazım hatalı mesajı anlar, ürünü işletmenin kataloğuyla eşleştirir, fiyatı, stoğu ve bayiye '
  'özel iskontoyu kontrol eder. Belirsiz üründe müşteriye sorar, sipariş özetini gönderip onay alır ve onaylanan siparişi web '
  'paneline aktarır. Personel gerektiğinde siparişi kontrol edip onaylar; gün sonunda sipariş icmali hazırlanır.',
  '[{"anahtar": "yetki", "etiket": "Satın alma kararını verme yetkisi", "en_cok": 30},
    {"anahtar": "ihtiyac", "etiket": "WhatsApp sipariş otomasyonuna uygunluk", "en_cok": 30},
    {"anahtar": "uygunluk", "etiket": "Bayi ağı ve sipariş operasyonunun karmaşıklığı", "en_cok": 20},
    {"anahtar": "iletisim", "etiket": "Doğrulanabilir profesyonel iletişim kanalı", "en_cok": 10},
    {"anahtar": "guncellik", "etiket": "Güncel görev bilgisinin güvenilirliği", "en_cok": 10}]',
  1
);
-- arastirma_promptu is filled from the research skill when the migration is applied.
