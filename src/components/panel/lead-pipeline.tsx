"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { FormState } from "@/lib/auth/actions";
import { restartRun } from "@/lib/pipeline/actions";
import { FormMessage } from "./form-message";

/** Re-reads the page every 5 s while a run is in progress, so step states appear without a reload. */
export function RunRefresher({ active }: { active: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(timer);
  }, [active, router]);
  return null;
}

export function RestartRunForm({ leadId, label }: { leadId: string; label: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(restartRun, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="leadId" value={leadId} />
      <button type="submit" className="btn btn-ghost btn-sm" disabled={pending}>{label}</button>
      <FormMessage state={state} />
    </form>
  );
}
