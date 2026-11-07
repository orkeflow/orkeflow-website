"use client";

import { useFormStatus } from "react-dom";

// Disabled while the action runs: a second click would spend a token the first click already used
// and send the person to the "link invalid" screen instead of the password page.
export function ConfirmButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-primary" disabled={pending}>
      {pending ? "Devam ediliyor…" : "Devam et"}
    </button>
  );
}
