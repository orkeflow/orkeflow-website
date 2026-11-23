"use client";

import { useActionState } from "react";
import { cikisFormu, type CikisState } from "@/lib/musteri/cikis-action";

export function CikisForm({ jeton }: { jeton: string }) {
  const [state, action, pending] = useActionState<CikisState, FormData>(cikisFormu, {});
  if (state.sonuc === "tamam") {
    return <p role="status" className="text-ink">Tamam. Size bir daha bu tür bir e-posta göndermeyeceğiz.</p>;
  }
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="jeton" value={jeton} />
      <button type="submit" className="btn btn-primary w-fit" disabled={pending}>Bir daha e-posta göndermeyin</button>
      {state.sonuc === "yok" ? <p role="alert" className="field-error">Bu bağlantı geçerli değil. info@orkeflow.com adresine yazmanız yeterli.</p> : null}
      {state.sonuc === "hata" ? <p role="alert" className="field-error">Şu an kaydedilemedi. Biraz sonra tekrar deneyin ya da info@orkeflow.com adresine yazın.</p> : null}
    </form>
  );
}
