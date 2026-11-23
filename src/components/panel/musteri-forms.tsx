"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/lib/auth/actions";
import { aramaBaslat, ayarKaydet, leadIsaretle, taslakKaydet, taslakYenidenYaz, topluOnayla } from "@/lib/musteri/actions";
import { ADET_EN_COK, krediTahmini } from "@/lib/musteri/etiketler";
import { FormMessage } from "@/components/panel/form-message";

const sayiYaz = (n: number) => n.toLocaleString("tr-TR");
const dolar = (n: number) => `${n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $`;

export function AramaForm({ kapali }: { kapali: string | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(aramaBaslat, {});
  const [adet, setAdet] = useState(20);
  const t = krediTahmini(adet);
  return (
    <form action={action} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-[1.5fr_1fr_0.6fr]">
        <label className="grid gap-1">
          <span className="field-label">Sektör</span>
          <input name="sektor" required minLength={2} maxLength={80} placeholder="Örnek: diş kliniği" className="field-input" />
        </label>
        <label className="grid gap-1">
          <span className="field-label">Şehir</span>
          <input name="sehir" required minLength={2} maxLength={60} placeholder="Örnek: İzmir" className="field-input" />
        </label>
        <label className="grid gap-1">
          <span className="field-label">Adet</span>
          <input
            name="adet" type="number" min={1} max={ADET_EN_COK} required value={adet} className="field-input"
            onChange={(e) => setAdet(Math.min(ADET_EN_COK, Math.max(1, Number(e.target.value) || 1)))}
          />
        </label>
      </div>
      <div className="rounded-[6px] border border-rule bg-deep p-4 text-sm">
        <p className="text-ink">Bu arama en çok şu kadar harcar:</p>
        <ul className="mt-2 grid gap-1 text-mute">
          <li>Apify (Google Haritalar): yaklaşık {dolar(t.apifyUsd)}</li>
          <li>Firecrawl: en çok {sayiYaz(t.firecrawl)} kredi (aday başına en çok 3 sayfa)</li>
          <li>Hunter: en çok {sayiYaz(t.hunterArama)} arama kredisi ve {sayiYaz(t.hunterDogrulama)} doğrulama</li>
          <li>Apollo: yalnız gerekirse, en çok {sayiYaz(t.apollo)} kredi</li>
          <li>Yapay zeka: yaklaşık {dolar(t.yapayZekaUsd)} (aylık bütçeden düşer)</li>
        </ul>
        <label className="mt-3 flex items-center gap-2 text-ink">
          <input type="checkbox" name="kredi_onay" value="1" required />
          Bu harcamayı onaylıyorum
        </label>
      </div>
      <button type="submit" className="btn btn-primary btn-sm w-fit" disabled={pending || Boolean(kapali)}>Aramayı başlat</button>
      {kapali ? <p className="field-hint">{kapali}</p> : null}
      <FormMessage state={state} />
    </form>
  );
}

/** The bulk approval form. Row checkboxes join it with form="toplu-onay". */
export function TopluOnayForm({ secilebilir }: { secilebilir: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(topluOnayla, {});
  return (
    <form id="toplu-onay" action={action} className="flex flex-wrap items-center gap-3">
      <button type="submit" className="btn btn-primary btn-sm" disabled={pending || secilebilir === 0}>Seçilenleri onayla</button>
      <span className="text-sm text-mute">Onaylanan mail hafta içi 09.30-17.00 arasında, günlük sınır içinde gönderilir.</span>
      <FormMessage state={state} />
    </form>
  );
}

export function TaslakForm({ id, konu, metin, engel }: { id: string; konu: string; metin: string; engel: string | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(taslakKaydet, {});
  const [onay, onayla, onayBekliyor] = useActionState<FormState, FormData>(topluOnayla, {});
  const [yeni, yeniden, yeniBekliyor] = useActionState<FormState, FormData>(taslakYenidenYaz, {});
  return (
    <div className="grid gap-3">
      <form action={action} className="grid gap-2">
        <input type="hidden" name="id" value={id} />
        <label className="grid gap-1">
          <span className="field-label">Konu</span>
          <input name="konu" defaultValue={konu} maxLength={200} required className="field-input" />
        </label>
        <label className="grid gap-1">
          <span className="field-label">Metin (imza ve çıkış satırı gönderirken eklenir)</span>
          <textarea name="metin" defaultValue={metin} rows={10} maxLength={5000} required className="field-input" />
        </label>
        <button type="submit" className="btn btn-ghost btn-sm w-fit" disabled={pending}>Kaydet</button>
        <FormMessage state={state} />
      </form>
      {engel ? <p role="alert" className="field-error">Onaylanamaz: {engel}</p> : null}
      <div className="flex flex-wrap items-start gap-3">
        <form action={onayla}>
          <input type="hidden" name="id" value={id} />
          <button type="submit" className="btn btn-primary btn-sm" disabled={onayBekliyor || Boolean(engel)}>Onayla</button>
        </form>
        <form action={yeniden}>
          <input type="hidden" name="id" value={id} />
          <button type="submit" className="btn btn-ghost btn-sm" disabled={yeniBekliyor}>Yapay zekaya yeniden yazdır</button>
        </form>
      </div>
      <FormMessage state={onay} />
      <FormMessage state={yeni} />
    </div>
  );
}

export function IsaretForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(leadIsaretle, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <button type="submit" name="durum" value="cevap_geldi" className="btn btn-ghost btn-sm" disabled={pending}>Cevap geldi</button>
      <button type="submit" name="durum" value="reddetti" className="btn btn-ghost btn-sm" disabled={pending}>İlgilenmiyor</button>
      <button type="submit" name="durum" value="kapali" className="btn btn-ghost btn-sm" disabled={pending}>Kapat</button>
      <FormMessage state={state} />
    </form>
  );
}

export function AyarForm({ gunluk, taslak, beklet }: { gunluk: number; taslak: number; beklet: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(ayarKaydet, {});
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
      <label className="grid gap-1">
        <span className="field-label">Günlük gönderim sınırı</span>
        <input name="gunluk_sinir" type="number" min={1} max={100} defaultValue={gunluk} className="field-input" />
      </label>
      <label className="grid gap-1">
        <span className="field-label">Taslak eşiği (puan)</span>
        <input name="taslak_esigi" type="number" min={1} max={100} defaultValue={taslak} className="field-input" />
      </label>
      <label className="grid gap-1">
        <span className="field-label">Bekletme eşiği (puan)</span>
        <input name="beklet_esigi" type="number" min={0} max={99} defaultValue={beklet} className="field-input" />
      </label>
      <button type="submit" className="btn btn-ghost btn-sm" disabled={pending}>Kaydet</button>
      <div className="sm:col-span-4"><FormMessage state={state} /></div>
    </form>
  );
}
