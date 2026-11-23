-- Müşteri bulma: the owner searches Turkish decision makers from Yönetim; the center (service role) researches,
-- scores and drafts one personal e-mail per person. Nothing is mailed until the owner approves it.
-- A lead is a PERSON, never a firm: candidates without a verifiable decision maker are not stored.
-- Owner only. `leads` (site form requests) is a different thing and is not touched here.

create table public.outbound_searches (
  id uuid primary key default gen_random_uuid(),
  sektor text not null check (char_length(btrim(sektor)) between 2 and 80),
  sehir text not null check (char_length(btrim(sehir)) between 2 and 60),
  adet int not null check (adet between 1 and 50),
  durum text not null default 'bekliyor' check (durum in ('bekliyor', 'calisiyor', 'bitti', 'hata')),
  apify_run_id text,
  aday_sayisi int not null default 0,
  islenen int not null default 0,
  eklenen int not null default 0,
  -- Why candidates were dropped, as {"neden": sayı}; no names or domains.
  elenen jsonb not null default '{}',
  -- Calls made per service, as {"firecrawl": 12, "hunter_arama": 4, ...}.
  kullanim jsonb not null default '{}',
  hata text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index outbound_searches_created_idx on public.outbound_searches (created_at desc);

create table public.outbound_leads (
  id uuid primary key default gen_random_uuid(),
  arama_id uuid references public.outbound_searches (id) on delete set null,
  ad_soyad text not null check (char_length(btrim(ad_soyad)) between 3 and 120),
  unvan text,
  sirket text not null check (char_length(btrim(sirket)) between 1 and 200),
  sehir text,
  linkedin text check (linkedin is null or linkedin ~ '^https://([a-z]{2,3}\.)?linkedin\.com/in/'),
  -- Corporate address on the firm's own domain only; free-mail and private addresses are never stored.
  eposta text check (eposta is null or (eposta = lower(eposta) and eposta ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  eposta_dogrulama text check (eposta_dogrulama is null or eposta_dogrulama in ('valid', 'risky', 'invalid', 'unknown')),
  eposta_turu text check (eposta_turu is null or eposta_turu in ('kisisel', 'genel')),
  web_sitesi text,
  -- What the research found about the web site, never a bare "yok".
  web_arastirma text not null default '',
  alan_adi text check (alan_adi is null or alan_adi = lower(alan_adi)),
  tespit_ihtiyac text,
  firma_ozeti text,
  puan int not null check (puan between 0 and 100),
  -- {"yetki": {"puan", "gerekce", "kaynak"}, "ihtiyac": ..., "uygunluk": ..., "iletisim": ..., "guncellik": ...}
  puan_detay jsonb not null default '{}',
  satis_gerekcesi text,
  -- [{"etiket": "...", "url": "https://..."}]
  kaynaklar jsonb not null default '[]',
  kaynak_servisler text[] not null default '{}',
  durum text not null default 'yeni' check (durum in ('yeni', 'puanlandi', 'beklet', 'taslak_hazir', 'onaylandi', 'gonderildi',
    'cevap_geldi', 'takip_gonderildi', 'kapali', 'reddetti')),
  durum_notu text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index outbound_leads_liste_idx on public.outbound_leads (puan desc, created_at desc);
create index outbound_leads_durum_idx on public.outbound_leads (durum);
-- The same person is never listed twice: by address, and by name within the same firm.
create unique index outbound_leads_eposta_uq on public.outbound_leads (eposta) where eposta is not null;
create unique index outbound_leads_kisi_uq on public.outbound_leads (coalesce(alan_adi, lower(sirket)), lower(ad_soyad));

create table public.outbound_mails (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.outbound_leads (id) on delete cascade,
  tur text not null check (tur in ('ilk', 'takip')),
  konu text not null check (char_length(konu) between 1 and 200),
  -- Greeting and body only; signature and the opt-out line are added by the center when it sends.
  metin text not null check (char_length(metin) between 1 and 5000),
  durum text not null default 'taslak' check (durum in ('taslak', 'onaylandi', 'gonderiliyor', 'gonderildi', 'iptal')),
  -- Set while the draft repeats another mail; such a draft cannot be approved until it is rewritten.
  benzerlik_engeli text,
  onay_zamani timestamptz,
  gonderim_denemesi timestamptz,
  gonderim_zamani timestamptz,
  gmail_id text,
  gmail_thread_id text,
  message_id text,
  cikis_jeton_ozeti text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (lead_id, tur),
  -- No mail leaves the draft stage without an owner approval time.
  constraint outbound_mails_onay_sart check (durum in ('taslak', 'iptal') or onay_zamani is not null)
);
create index outbound_mails_sira_idx on public.outbound_mails (onay_zamani) where durum = 'onaylandi';
create index outbound_mails_gonderim_idx on public.outbound_mails (gonderim_zamani desc) where durum = 'gonderildi';

-- Addresses that never get another mail: opted out, said no, closed after the follow-up, or bounced.
create table public.outbound_suppressions (
  eposta text primary key check (eposta = lower(eposta)),
  neden text not null check (neden in ('cikis', 'reddetti', 'kapali', 'geri_dondu')),
  created_at timestamptz not null default now()
);

-- Domains already researched, so a new search does not pay for them again. No personal data.
create table public.outbound_scanned_domains (
  alan_adi text primary key check (alan_adi = lower(alan_adi)),
  sonuc text not null,
  created_at timestamptz not null default now()
);

-- One row: the owner's limits and the center's view of which services have a key.
create table public.outbound_settings (
  id int primary key default 1 check (id = 1),
  gunluk_sinir int not null default 20 check (gunluk_sinir between 1 and 100),
  taslak_esigi int not null default 60 check (taslak_esigi between 1 and 100),
  beklet_esigi int not null default 40 check (beklet_esigi between 0 and 100),
  servisler jsonb not null default '{}',
  servis_zamani timestamptz,
  -- Up to when the center has read the inbox for replies and bounces.
  cevap_kontrol_zamani timestamptz,
  constraint outbound_settings_esik check (beklet_esigi < taslak_esigi)
);
insert into public.outbound_settings (id) values (1);

alter table public.outbound_searches enable row level security;
alter table public.outbound_leads enable row level security;
alter table public.outbound_mails enable row level security;
alter table public.outbound_suppressions enable row level security;
alter table public.outbound_scanned_domains enable row level security;
alter table public.outbound_settings enable row level security;

create policy outbound_searches_owner on public.outbound_searches for select to authenticated
  using ((select public.app_role()) = 'owner');
create policy outbound_leads_owner on public.outbound_leads for select to authenticated
  using ((select public.app_role()) = 'owner');
create policy outbound_mails_owner on public.outbound_mails for select to authenticated
  using ((select public.app_role()) = 'owner');
-- The owner edits draft text only; status changes go through the functions below.
create policy outbound_mails_owner_edit on public.outbound_mails for update to authenticated
  using ((select public.app_role()) = 'owner' and durum = 'taslak')
  with check ((select public.app_role()) = 'owner' and durum = 'taslak');
create policy outbound_suppressions_owner on public.outbound_suppressions for select to authenticated
  using ((select public.app_role()) = 'owner');
create policy outbound_scanned_domains_owner on public.outbound_scanned_domains for select to authenticated
  using ((select public.app_role()) = 'owner');
create policy outbound_settings_owner on public.outbound_settings for select to authenticated
  using ((select public.app_role()) = 'owner');
create policy outbound_settings_owner_edit on public.outbound_settings for update to authenticated
  using ((select public.app_role()) = 'owner') with check ((select public.app_role()) = 'owner');

-- The owner may only read these tables; the three owner functions below change them. They run as definer and
-- check the caller's role first, so the status rules live here and not in each page.

-- Starts a search: the search row and the center's job in one statement. One search at a time.
create function public.outbound_arama_baslat(p_sektor text, p_sehir text, p_adet int) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if (select public.app_role()) is distinct from 'owner' then raise exception 'yetki_yok'; end if;
  if exists (select 1 from public.outbound_searches where durum in ('bekliyor', 'calisiyor')) then return 'suren_var'; end if;
  insert into public.outbound_searches (sektor, sehir, adet) values (btrim(p_sektor), btrim(p_sehir), p_adet)
  returning id into v_id;
  insert into public.ajan_isleri (ajan, tur, girdi) values ('musteri_bulma', 'ara', jsonb_build_object('arama_id', v_id));
  return v_id::text;
end $$;

-- Counts one processed candidate on its search, atomically, and closes the search after the last one.
create function public.outbound_arama_say(p_arama uuid, p_sonuc text, p_kullanim jsonb default '{}') returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  update public.outbound_searches s set
    islenen = s.islenen + 1,
    eklenen = s.eklenen + (p_sonuc = 'eklendi')::int,
    elenen = case when p_sonuc = 'eklendi' then s.elenen
             else jsonb_set(s.elenen, array[p_sonuc], to_jsonb(coalesce((s.elenen ->> p_sonuc)::int, 0) + 1)) end,
    kullanim = coalesce((
      select jsonb_object_agg(k, coalesce((s.kullanim ->> k)::int, 0) + coalesce((p_kullanim ->> k)::int, 0))
      from (select jsonb_object_keys(s.kullanim) as k union select jsonb_object_keys(coalesce(p_kullanim, '{}'))) t
    ), '{}'),
    durum = case when s.islenen + 1 >= s.aday_sayisi then 'bitti' else s.durum end,
    finished_at = case when s.islenen + 1 >= s.aday_sayisi then now() else s.finished_at end
  where s.id = p_arama;
end $$;

-- The owner's approval. Only a clean draft of a person with a verified address who has not opted out changes.
-- Returns how many drafts were approved; the rest are left as they were.
create function public.outbound_onayla(p_ids uuid[]) returns int
language plpgsql security definer set search_path = ''
as $$
declare
  v_sayi int;
begin
  if (select public.app_role()) is distinct from 'owner' then raise exception 'yetki_yok'; end if;
  with onaylanan as (
    update public.outbound_mails m set durum = 'onaylandi', onay_zamani = now(), updated_at = now()
    from public.outbound_leads l
    where m.id = any (p_ids) and m.durum = 'taslak' and m.benzerlik_engeli is null
      and l.id = m.lead_id and l.eposta is not null and l.eposta_dogrulama = 'valid'
      and ((m.tur = 'ilk' and l.durum = 'taslak_hazir') or (m.tur = 'takip' and l.durum = 'gonderildi'))
      and not exists (select 1 from public.outbound_suppressions s where s.eposta = l.eposta)
    returning m.lead_id, m.tur
  ), lead_guncel as (
    update public.outbound_leads l set durum = 'onaylandi', updated_at = now()
    from onaylanan o where l.id = o.lead_id and o.tur = 'ilk'
    returning l.id
  )
  select count(*) into v_sayi from onaylanan;
  return v_sayi;
end $$;

-- Ends contact with a person: suppression for "no" and "closed", and any unsent mail is cancelled.
create function public.outbound_isaretle(p_lead uuid, p_durum text) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_eposta text;
begin
  if (select public.app_role()) is distinct from 'owner' then raise exception 'yetki_yok'; end if;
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

-- The recipient's own opt-out link (public page, service role). The link carries a token; only its hash is stored.
create function public.outbound_cikis(p_ozet text) returns text
language plpgsql security invoker set search_path = ''
as $$
declare
  v_lead uuid;
  v_eposta text;
begin
  select m.lead_id, l.eposta into v_lead, v_eposta
  from public.outbound_mails m join public.outbound_leads l on l.id = m.lead_id
  where m.cikis_jeton_ozeti = p_ozet;
  if v_lead is null then return 'yok'; end if;
  if v_eposta is not null then
    insert into public.outbound_suppressions (eposta, neden) values (v_eposta, 'cikis') on conflict (eposta) do nothing;
  end if;
  update public.outbound_leads set durum = 'reddetti', durum_notu = 'Çıkış bağlantısıyla ayrıldı', updated_at = now()
  where id = v_lead and durum <> 'reddetti';
  update public.outbound_mails set durum = 'iptal', updated_at = now() where lead_id = v_lead and durum in ('taslak', 'onaylandi');
  return 'tamam';
end $$;

revoke execute on function public.outbound_arama_say(uuid, text, jsonb), public.outbound_cikis(text) from public, anon, authenticated;
grant execute on function public.outbound_arama_say(uuid, text, jsonb), public.outbound_cikis(text) to service_role;
revoke execute on function public.outbound_arama_baslat(text, text, int), public.outbound_onayla(uuid[]),
  public.outbound_isaretle(uuid, text) from public, anon;
grant execute on function public.outbound_arama_baslat(text, text, int), public.outbound_onayla(uuid[]),
  public.outbound_isaretle(uuid, text) to authenticated, service_role;

insert into public.ajanlar (anahtar, ad, aciklama, zamanlama) values
  ('musteri_bulma', 'Müşteri bulma',
   'Türkiye''de karar verici kişileri bulur, puanlar ve kişiye özel mail taslağı yazar. Onaylanan mailleri gönderir, cevap gelmeyene tek takip yapar.',
   null);
