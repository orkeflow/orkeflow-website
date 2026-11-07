"use client";

import { useActionState } from "react";
import { requestPasswordReset, type FormState } from "@/lib/auth/actions";
import { FormMessage } from "@/components/panel/form-message";

export function ResetForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(requestPasswordReset, {});
  return (
    <details className="mt-8 border-t border-rule pt-6">
      <summary className="cursor-pointer text-mute">Şifremi unuttum</summary>
      <form action={action} className="mt-4 grid gap-4">
        <div className="grid gap-2">
          <label htmlFor="reset-email" className="field-label">E-posta</label>
          <input id="reset-email" name="email" type="email" autoComplete="email" required className="field-input" />
        </div>
        <FormMessage state={state} />
        <button type="submit" className="btn btn-ghost btn-sm" disabled={pending}>Sıfırlama bağlantısı gönder</button>
      </form>
    </details>
  );
}
