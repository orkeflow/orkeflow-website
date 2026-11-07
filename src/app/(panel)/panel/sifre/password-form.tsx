"use client";

import { useActionState } from "react";
import { setPassword, type FormState } from "@/lib/auth/actions";
import { FormMessage } from "@/components/panel/form-message";

// `needsCurrent` is only a convenience for the form: setPassword decides again on the server.
export function PasswordForm({ needsCurrent }: { needsCurrent: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(setPassword, {});
  return (
    <form action={action} className="grid max-w-sm gap-4">
      {needsCurrent && (
        <div className="grid gap-2">
          <label htmlFor="pw0" className="field-label">Mevcut şifre</label>
          <input id="pw0" name="currentPassword" type="password" autoComplete="current-password" required aria-describedby="pw0-hint" className="field-input" />
          <p id="pw0-hint" className="field-hint">
            Şifreniz yoksa (ör. davet bağlantınızın süresi dolduysa) çıkış yapıp giriş sayfasındaki &apos;Şifremi unuttum&apos; bağlantısını kullanın.
          </p>
        </div>
      )}
      <div className="grid gap-2">
        <label htmlFor="pw" className="field-label">Yeni şifre</label>
        <input id="pw" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required className="field-input" />
        <p className="field-hint">En az 12 karakter.</p>
      </div>
      <div className="grid gap-2">
        <label htmlFor="pw2" className="field-label">Yeni şifre (tekrar)</label>
        <input id="pw2" name="confirm" type="password" autoComplete="new-password" minLength={12} maxLength={72} required className="field-input" />
      </div>
      <FormMessage state={state} />
      <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>Şifreyi kaydet</button>
    </form>
  );
}
