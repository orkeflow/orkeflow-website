import type { FormState } from "@/lib/auth/actions";

export function FormMessage({ state }: { state: FormState }) {
  if (state.error) return <p role="alert" className="field-error">{state.error}</p>;
  if (state.notice) return <p role="status" className="field-hint">{state.notice}</p>;
  return null;
}
