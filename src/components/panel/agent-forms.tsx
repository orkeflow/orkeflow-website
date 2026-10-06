"use client";

import { useActionState } from "react";
import type { FormState } from "@/lib/auth/actions";
import { addSkill, createAgent, learnSkill } from "@/lib/agents/actions";
import { FormMessage } from "@/components/panel/form-message";

export function NewAgentForm({ freeDesks }: { freeDesks: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createAgent, {});
  const full = freeDesks === 0;
  return (
    <form action={action} className="grid gap-4">
      <div className="grid gap-2">
        <label htmlFor="agent-name" className="field-label">Ad</label>
        <input id="agent-name" name="name" required maxLength={60} className="field-input" disabled={full} />
      </div>
      <div className="grid gap-2">
        <label htmlFor="agent-title" className="field-label">Görev</label>
        <input id="agent-title" name="title" maxLength={80} placeholder="Örn. İçerik ajanı" className="field-input" disabled={full} />
      </div>
      <p className="field-hint">{full ? "Ofiste boş masa kalmadı." : `Boş masa: ${freeDesks}. Ajan ilk boş masaya oturur.`}</p>
      <FormMessage state={state} />
      <button type="submit" className="btn btn-primary btn-sm" disabled={pending || full}>Ajan ekle</button>
    </form>
  );
}

export function AddSkillForm({ agents }: { agents: ReadonlyArray<{ id: string; name: string }> }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addSkill, {});
  return (
    <form action={action} className="grid gap-4">
      <div className="grid gap-2">
        <label htmlFor="skill-agent" className="field-label">Ajan</label>
        <select id="skill-agent" name="agentId" required className="field-input">
          {agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </div>
      <div className="grid gap-2">
        <label htmlFor="skill-name" className="field-label">Yetenek</label>
        <input id="skill-name" name="name" required maxLength={80} placeholder="Örn. Playwright" className="field-input" />
      </div>
      <div className="grid gap-2">
        <label htmlFor="skill-source" className="field-label">Kaynak (GitHub)</label>
        <input
          id="skill-source"
          name="sourceUrl"
          type="url"
          required
          placeholder="https://github.com/sahip/repo"
          aria-describedby="skill-source-hint"
          className="field-input"
        />
        <p id="skill-source-hint" className="field-hint">Repo adresi README&apos;den, .md dosyası adresi o dosyadan öğrenilir.</p>
      </div>
      <div className="grid gap-2">
        <label htmlFor="skill-description" className="field-label">Açıklama</label>
        <textarea id="skill-description" name="description" maxLength={500} rows={2} className="field-input" />
      </div>
      <FormMessage state={state} />
      <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
        {pending ? "Öğreniyor…" : "Yetenek ver ve öğret"}
      </button>
    </form>
  );
}

export function LearnButton({ skillId, learned }: { skillId: string; learned: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(learnSkill, {});
  return (
    <form action={action} className="mt-3 flex flex-wrap items-center gap-3">
      <input type="hidden" name="skillId" value={skillId} />
      <button type="submit" className="btn btn-ghost btn-sm" disabled={pending}>
        {pending ? "Öğreniyor…" : learned ? "Yeniden öğret" : "Öğret"}
      </button>
      <FormMessage state={state} />
    </form>
  );
}
