-- Agent center, phase 1: agents, their job queue, owner approvals, approved memory and spend.
-- Owner only. The center (service role) writes; the owner reads and decides from the panel.
create extension if not exists vector with schema extensions;

create table public.ajanlar (
  anahtar text primary key check (anahtar ~ '^[a-z_]{2,40}$'),
  ad text not null,
  aciklama text not null default '',
  aktif boolean not null default true,
  -- Daily start time "HH:MM" Europe/Istanbul; null = runs only on demand or from other jobs.
  zamanlama text check (zamanlama is null or zamanlama ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  son_planlama timestamptz,
  created_at timestamptz not null default now()
);

create table public.ajan_isleri (
  id uuid primary key default gen_random_uuid(),
  ajan text not null references public.ajanlar (anahtar) on delete cascade,
  tur text not null check (tur ~ '^[a-z_]{2,40}$'),
  girdi jsonb not null default '{}',
  durum text not null default 'bekliyor' check (durum in ('bekliyor', 'calisiyor', 'bitti', 'hata', 'iptal')),
  calisma_zamani timestamptz not null default now(),
  deneme int not null default 0,
  hata text,
  sonuc jsonb,
  maliyet_usd numeric(10, 4) not null default 0,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
create index ajan_isleri_sira_idx on public.ajan_isleri (calisma_zamani) where durum = 'bekliyor';
create index ajan_isleri_ajan_idx on public.ajan_isleri (ajan, created_at desc);

create table public.onaylar (
  id uuid primary key default gen_random_uuid(),
  tur text not null check (tur in ('eposta', 'blog', 'hafiza', 'teklif', 'diger')),
  ajan text not null references public.ajanlar (anahtar),
  lead_id uuid references public.leads (id) on delete set null,
  baslik text not null,
  icerik jsonb not null,
  -- The owner's corrected version; the original stays in icerik so a lesson can compare both.
  duzeltilmis jsonb,
  durum text not null default 'bekliyor' check (durum in ('bekliyor', 'onaylandi', 'duzeltildi', 'reddedildi')),
  sahip_notu text,
  karar_zamani timestamptz,
  created_at timestamptz not null default now()
);
create index onaylar_bekleyen_idx on public.onaylar (created_at desc) where durum = 'bekliyor';
create index onaylar_karar_idx on public.onaylar (karar_zamani desc) where durum <> 'bekliyor';

create table public.hafiza (
  id uuid primary key default gen_random_uuid(),
  tur text not null check (tur in ('musteri', 'tercih', 'sirket', 'is_kaydi')),
  konu text not null check (char_length(konu) between 1 and 200),
  icerik text not null check (char_length(icerik) between 1 and 4000),
  kaynak_onay uuid references public.onaylar (id) on delete set null,
  lead_id uuid references public.leads (id) on delete set null,
  gomme extensions.vector(1536),
  durum text not null default 'aktif' check (durum in ('aktif', 'silindi')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index hafiza_tur_idx on public.hafiza (tur, created_at desc) where durum = 'aktif';

create table public.harcama (
  id uuid primary key default gen_random_uuid(),
  gun date not null default (now() at time zone 'Europe/Istanbul')::date,
  ajan text not null references public.ajanlar (anahtar),
  kalem text not null check (kalem in ('yapay_zeka', 'arama')),
  tutar_usd numeric(10, 4) not null check (tutar_usd >= 0),
  is_id uuid references public.ajan_isleri (id) on delete set null,
  created_at timestamptz not null default now()
);
create index harcama_gun_idx on public.harcama (gun);

-- One row: the center's last heartbeat and its configured monthly budget, so the panel never hardcodes it.
create table public.merkez_nabiz (
  id int primary key default 1 check (id = 1),
  zaman timestamptz,
  butce_usd numeric(10, 2) not null default 20
);
insert into public.merkez_nabiz (id) values (1);

alter table public.ajanlar enable row level security;
alter table public.ajan_isleri enable row level security;
alter table public.onaylar enable row level security;
alter table public.hafiza enable row level security;
alter table public.harcama enable row level security;
alter table public.merkez_nabiz enable row level security;

create policy ajanlar_owner on public.ajanlar for all to authenticated
  using ((select public.app_role()) = 'owner') with check ((select public.app_role()) = 'owner');
create policy ajan_isleri_owner on public.ajan_isleri for all to authenticated
  using ((select public.app_role()) = 'owner') with check ((select public.app_role()) = 'owner');
create policy onaylar_owner on public.onaylar for all to authenticated
  using ((select public.app_role()) = 'owner') with check ((select public.app_role()) = 'owner');
create policy hafiza_owner on public.hafiza for all to authenticated
  using ((select public.app_role()) = 'owner') with check ((select public.app_role()) = 'owner');
create policy harcama_owner on public.harcama for select to authenticated
  using ((select public.app_role()) = 'owner');
create policy merkez_nabiz_owner on public.merkez_nabiz for select to authenticated
  using ((select public.app_role()) = 'owner');

-- The center's only way to take work: the oldest due job of an active agent, locked so it runs once.
create function public.ajan_is_al() returns setof public.ajan_isleri
language sql security invoker set search_path = ''
as $$
  update public.ajan_isleri set durum = 'calisiyor', started_at = now()
  where id = (
    select i.id from public.ajan_isleri i join public.ajanlar a on a.anahtar = i.ajan
    where i.durum = 'bekliyor' and i.calisma_zamani <= now() and a.aktif
    order by i.calisma_zamani
    limit 1
    for update of i skip locked
  )
  returning *;
$$;

-- Records a cost and adds it to the job that caused it, in one statement.
create function public.harcama_ekle(p_ajan text, p_kalem text, p_tutar numeric, p_is uuid default null) returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  insert into public.harcama (ajan, kalem, tutar_usd, is_id) values (p_ajan, p_kalem, p_tutar, p_is);
  if p_is is not null then
    update public.ajan_isleri set maliyet_usd = maliyet_usd + p_tutar where id = p_is;
  end if;
end $$;

-- This Istanbul month's spend per agent and cost type.
create function public.ay_harcamalari() returns table (ajan text, kalem text, toplam numeric)
language sql stable security invoker set search_path = ''
as $$
  select h.ajan, h.kalem, sum(h.tutar_usd)
  from public.harcama h
  where h.gun >= date_trunc('month', now() at time zone 'Europe/Istanbul')::date
  group by h.ajan, h.kalem;
$$;

-- The owner's decision. Only a pending item changes; a second click finds nothing and returns 'yok'.
-- Approved memory suggestions become memory (and an embedding job); a corrected or rejected draft
-- asks its agent for a lesson, which comes back as a new memory suggestion.
create function public.onay_karar(p_id uuid, p_karar text, p_not text default null, p_duzeltilmis jsonb default null)
returns text
language plpgsql security invoker set search_path = ''
as $$
declare
  v public.onaylar;
  v_son jsonb;
  v_hafiza uuid;
begin
  if p_karar not in ('onaylandi', 'duzeltildi', 'reddedildi') then raise exception 'gecersiz_karar'; end if;
  if p_karar = 'duzeltildi' and p_duzeltilmis is null then raise exception 'duzeltme_gerekli'; end if;

  update public.onaylar
  set durum = p_karar, sahip_notu = nullif(btrim(coalesce(p_not, '')), ''), karar_zamani = now(),
      duzeltilmis = case when p_karar = 'duzeltildi' then p_duzeltilmis else null end
  where id = p_id and durum = 'bekliyor'
  returning * into v;
  if not found then return 'yok'; end if;

  if v.tur = 'hafiza' and p_karar <> 'reddedildi' then
    v_son := coalesce(v.duzeltilmis, v.icerik);
    insert into public.hafiza (tur, konu, icerik, kaynak_onay, lead_id)
    values (v_son ->> 'tur', btrim(v_son ->> 'konu'), btrim(v_son ->> 'icerik'), v.id, v.lead_id)
    returning id into v_hafiza;
    insert into public.ajan_isleri (ajan, tur, girdi)
    values ('hafiza', 'hafiza_gom', jsonb_build_object('hafiza_id', v_hafiza));
  elsif v.tur <> 'hafiza' and p_karar <> 'onaylandi' then
    insert into public.ajan_isleri (ajan, tur, girdi)
    values ('hafiza', 'ders_cikar', jsonb_build_object('onay_id', v.id));
  end if;
  return 'tamam';
end $$;

-- Owner edits a memory: text changes, the old embedding is dropped and a new one is queued.
create function public.hafiza_duzelt(p_id uuid, p_konu text, p_icerik text) returns boolean
language plpgsql security invoker set search_path = ''
as $$
begin
  update public.hafiza set konu = btrim(p_konu), icerik = btrim(p_icerik), gomme = null, updated_at = now()
  where id = p_id and durum = 'aktif';
  if not found then return false; end if;
  insert into public.ajan_isleri (ajan, tur, girdi)
  values ('hafiza', 'hafiza_gom', jsonb_build_object('hafiza_id', p_id));
  return true;
end $$;

revoke execute on function public.ajan_is_al(), public.harcama_ekle(text, text, numeric, uuid)
  from public, anon, authenticated;
grant execute on function public.ajan_is_al(), public.harcama_ekle(text, text, numeric, uuid) to service_role;
revoke execute on function public.ay_harcamalari(), public.onay_karar(uuid, text, text, jsonb),
  public.hafiza_duzelt(uuid, text, text) from public, anon;
grant execute on function public.ay_harcamalari(), public.onay_karar(uuid, text, text, jsonb),
  public.hafiza_duzelt(uuid, text, text) to authenticated, service_role;

insert into public.ajanlar (anahtar, ad, aciklama, zamanlama) values
  ('ozet', 'Sabah özeti', 'Her sabah dünkü talepleri, bekleyen onayları, hataları ve harcamayı özetler, e-postayla gönderir.', '07:30'),
  ('hafiza', 'Hafıza', 'Onaylanan bilgileri aranabilir hale getirir, düzeltmelerinden ders önerir.', null);
