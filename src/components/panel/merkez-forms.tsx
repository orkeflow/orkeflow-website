"use client";

import { useActionState } from "react";
import type { FormState } from "@/lib/auth/actions";
import { ajanCalistir, ajanDurumu, hafizaDuzelt, hafizaSil, onayKarar } from "@/lib/merkez/actions";
import { FormMessage } from "@/components/panel/form-message";

export function AjanDurumForm({ ajan, aktif }: { ajan: string; aktif: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(ajanDurumu, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="ajan" value={ajan} />
      <input type="hidden" name="aktif" value={aktif ? "0" : "1"} />
      <button type="submit" className="btn btn-ghost btn-sm" disabled={pending}>{aktif ? "Kapat" : "Aç"}</button>
      <FormMessage state={state} />
    </form>
  );
}

export function AjanCalistirForm({ ajan }: { ajan: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(ajanCalistir, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="ajan" value={ajan} />
      <button type="submit" className="btn btn-ghost btn-sm" disabled={pending}>Şimdi çalıştır</button>
      <FormMessage state={state} />
    </form>
  );
}

export function OnayForm({ id, metin, ders }: { id: string; metin: string; ders: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(onayKarar, {});
  return (
    <div className="grid gap-3">
      <form action={action} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="id" value={id} />
        <button type="submit" name="karar" value="onaylandi" className="btn btn-primary btn-sm" disabled={pending}>Onayla</button>
        <label className="grid gap-1 text-sm text-mute">
          Not (isteğe bağlı)
          <input name="not" className="field-input" maxLength={500} />
        </label>
        <button type="submit" name="karar" value="reddedildi" className="btn btn-ghost btn-sm" disabled={pending}>Reddet</button>
      </form>
      <details>
        <summary className="cursor-pointer text-sm text-ink">Düzelt ve onayla</summary>
        <form action={action} className="mt-2 grid gap-2">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="karar" value="duzeltildi" />
          <label className="sr-only" htmlFor={`metin-${id}`}>Düzeltilmiş metin</label>
          <textarea id={`metin-${id}`} name="metin" defaultValue={metin} rows={5} maxLength={4000} className="field-input" />
          <label className="grid gap-1 text-sm text-mute">
            {ders ? "Neden düzelttin? (ajan bundan ders çıkarır)" : "Not (isteğe bağlı)"}
            <input name="not" className="field-input" maxLength={500} />
          </label>
          <button type="submit" className="btn btn-primary btn-sm w-fit" disabled={pending}>Kaydet ve onayla</button>
        </form>
      </details>
      <FormMessage state={state} />
    </div>
  );
}

export function HafizaForm({ id, konu, icerik }: { id: string; konu: string; icerik: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(hafizaDuzelt, {});
  return (
    <details>
      <summary className="cursor-pointer text-sm text-ink">Düzelt</summary>
      <form action={action} className="mt-2 grid gap-2">
        <input type="hidden" name="id" value={id} />
        <label className="grid gap-1 text-sm text-mute">Konu<input name="konu" defaultValue={konu} maxLength={200} className="field-input" /></label>
        <label className="grid gap-1 text-sm text-mute">İçerik<textarea name="icerik" defaultValue={icerik} rows={4} maxLength={4000} className="field-input" /></label>
        <button type="submit" className="btn btn-primary btn-sm w-fit" disabled={pending}>Kaydet</button>
        <FormMessage state={state} />
      </form>
    </details>
  );
}

export function HafizaSilForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(hafizaSil, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="btn btn-ghost btn-sm" disabled={pending}>Sil</button>
      <FormMessage state={state} />
    </form>
  );
}
