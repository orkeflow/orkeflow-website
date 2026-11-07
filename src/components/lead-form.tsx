"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  FIELD_ORDER,
  LIMITS,
  validateLead,
  type LeadErrors,
  type LeadField,
  type LeadInput,
} from "@/lib/lead/schema";
import { track } from "@/lib/analytics";
import { Alert, Check } from "./icons";

type Phase = "editing" | "submitting" | "success";

type ServerFailure = { code: string; message: string };

export type DeliveryNotice = { configured: boolean };

const EMPTY: LeadInput = { name: "", email: "", site: "", need: "" };

const LABELS: Record<LeadField, string> = {
  name: "Ad soyad",
  email: "E-posta",
  site: "Web siteniz",
  need: "Projenizi anlatın",
};

function Field({
  id,
  field,
  hint,
  error,
  children,
  aside,
}: {
  id: string;
  field: LeadField;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="field-label">
          {LABELS[field]}
        </label>
        {aside}
      </div>
      {hint ? (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      ) : null}
      {children}
      {error ? (
        <p id={`${id}-error`} className="field-error">
          <Alert size={18} className="mt-0.5 shrink-0" />
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function LeadForm({
  initialService,
  delivery,
}: {
  initialService?: string;
  delivery: DeliveryNotice;
}) {
  const uid = useId();
  const id = (field: LeadField) => `${uid}-${field}`;
  const [values, setValues] = useState<LeadInput>({ ...EMPTY });
  const [errors, setErrors] = useState<LeadErrors>({});
  const [touched, setTouched] = useState<Partial<Record<LeadField, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [phase, setPhase] = useState<Phase>("editing");
  const [failure, setFailure] = useState<ServerFailure | null>(null);
  const [requestId, setRequestId] = useState<string | null>(null);
  const [summaryCount, setSummaryCount] = useState(0);

  const summaryRef = useRef<HTMLDivElement>(null);
  const failureRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLHeadingElement>(null);
  const submissionId = useRef<string | null>(null);
  const startedAt = useRef<number>(0);
  const started = useRef(false);
  const honeypot = useRef<HTMLInputElement>(null);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  useEffect(() => {
    if (phase === "success") successRef.current?.focus();
  }, [phase]);

  function update(field: LeadField, value: string) {
    if (!started.current) {
      started.current = true;
      track("lead_form_start", { service: initialService });
    }
    const next = { ...values, [field]: value };
    setValues(next);
    if (submitted || touched[field]) {
      const nextErrors = validateLead(next);
      setErrors((current) => ({ ...current, [field]: nextErrors[field] }));
    }
  }

  function blur(field: LeadField) {
    setTouched((t) => ({ ...t, [field]: true }));
    const value = values[field];
    if (value.trim() !== "" || submitted) {
      setErrors((current) => ({ ...current, [field]: validateLead(values)[field] }));
    }
  }

  function showErrors(nextErrors: LeadErrors) {
    setErrors(nextErrors);
    setSummaryCount(Object.values(nextErrors).filter(Boolean).length);
    requestAnimationFrame(() => summaryRef.current?.focus());
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (phase === "submitting") return;
    setSubmitted(true);
    setFailure(null);

    const nextErrors = validateLead(values);
    if (Object.keys(nextErrors).length > 0) {
      showErrors(nextErrors);
      track("lead_form_submit_error", { error: "client_validation" });
      return;
    }
    setSummaryCount(0);

    submissionId.current ??= crypto.randomUUID();
    let source: string | undefined;
    try {
      const ref = document.referrer ? new URL(document.referrer) : null;
      if (ref && ref.origin === window.location.origin) source = ref.pathname;
    } catch {
      source = undefined;
    }

    setPhase("submitting");
    try {
      const response = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          submissionId: submissionId.current,
          startedAt: startedAt.current,
          website: honeypot.current?.value ?? "",
          source: source ?? "/iletisim",
          service: initialService ?? "",
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | { ok: true; requestId: string; status?: string }
        | { ok: false; code: string; message: string; errors?: LeadErrors }
        | null;

      if (response.ok && data && data.ok) {
        setRequestId(data.requestId);
        setPhase("success");
        track("lead_form_submit_success", { service: initialService });
        return;
      }

      setPhase("editing");
      if (data && !data.ok && data.code === "validation" && data.errors) {
        showErrors(data.errors);
      } else {
        setFailure({
          code: data && !data.ok ? data.code : `http_${response.status}`,
          message:
            data && !data.ok && data.message
              ? data.message
              : "Talebiniz gönderilemedi. Girdiğiniz bilgiler bu sayfada duruyor; birkaç dakika sonra tekrar deneyin.",
        });
        requestAnimationFrame(() => failureRef.current?.focus());
      }
      track("lead_form_submit_error", { error: data && !data.ok ? data.code : `http_${response.status}` });
    } catch {
      setPhase("editing");
      setFailure({
        code: "network",
        message:
          "Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin; girdiğiniz bilgiler bu sayfada duruyor.",
      });
      requestAnimationFrame(() => failureRef.current?.focus());
      track("lead_form_submit_error", { error: "network" });
    }
  }

  function startOver() {
    setValues({ ...EMPTY });
    setErrors({});
    setTouched({});
    setSubmitted(false);
    setFailure(null);
    setRequestId(null);
    submissionId.current = null;
    startedAt.current = Date.now();
    started.current = false;
    setPhase("editing");
  }

  if (phase === "success" && requestId) {
    return (
      <div className="lead-success" aria-live="polite">
        <span aria-hidden="true" className="connector max-w-[16rem]">
          <span className="ring ring-filled stage-in" />
          <span className="connector__seg connector__seg--in" />
          <span className="ring ring-filled stage-process" />
          <span className="connector__seg connector__seg--out" />
          <span className="ring ring-filled stage-agent" />
        </span>
        <h2 ref={successRef} tabIndex={-1} className="t-h2 mt-8 outline-none">
          Talebiniz alındı.
        </h2>
        <p className="t-lead measure mt-4">
          Talep numaranız <strong className="font-medium text-cyan">{requestId}</strong>. Bizimle yazışırken bu
          numarayı kullanabilirsiniz.
        </p>
        <p className="measure mt-4 text-mute">
          Talebinizi okuduktan sonra verdiğiniz e-posta adresinden size ulaşacağız.
        </p>
        <button type="button" className="btn btn-ghost mt-8" onClick={startOver}>
          Yeni bir talep oluştur
        </button>
      </div>
    );
  }

  const submitting = phase === "submitting";
  const describedBy = (field: LeadField, hasHint: boolean) =>
    [hasHint ? `${id(field)}-hint` : null, errors[field] ? `${id(field)}-error` : null].filter(Boolean).join(" ") ||
    undefined;
  const errorFields = FIELD_ORDER.filter((f) => errors[f]);

  return (
    <form noValidate onSubmit={onSubmit} aria-busy={submitting} className="grid gap-7">
      {!delivery.configured ? (
        <div className="note flex gap-3 text-[0.98rem] text-[#c4d0e0]" role="note">
          <Alert size={20} className="mt-0.5 shrink-0 text-danger" />
          <p>
            Bu form henüz bir teslimat kanalına bağlanmadı. Gönderim denemeleri kaydedilmez ve hata mesajıyla
            sonuçlanır.
          </p>
        </div>
      ) : null}

      {summaryCount > 0 && errorFields.length > 0 ? (
        <div ref={summaryRef} tabIndex={-1} className="error-summary" role="alert" aria-labelledby={`${uid}-summary`}>
          <p id={`${uid}-summary`} className="font-medium text-ink">
            Formda düzeltilmesi gereken {errorFields.length} alan var.
          </p>
          <ul className="mt-2 grid gap-1">
            {errorFields.map((field) => (
              <li key={field}>
                <a href={`#${id(field)}`} className="text-danger underline underline-offset-4">
                  {LABELS[field]}: {errors[field]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="grid gap-7 md:grid-cols-2 md:gap-x-6">
        <Field id={id("name")} field="name" error={errors.name}>
          <input
            id={id("name")}
            name="name"
            autoComplete="name"
            className="field-input"
            value={values.name}
            maxLength={LIMITS.name}
            aria-required="true"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={describedBy("name", false)}
            onChange={(e) => update("name", e.target.value)}
            onBlur={() => blur("name")}
          />
        </Field>
        <Field id={id("email")} field="email" error={errors.email}>
          <input
            id={id("email")}
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            className="field-input"
            value={values.email}
            maxLength={LIMITS.email}
            aria-required="true"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={describedBy("email", false)}
            onChange={(e) => update("email", e.target.value)}
            onBlur={() => blur("email")}
          />
        </Field>
      </div>

      <Field
        id={id("site")}
        field="site"
        error={errors.site}
        hint="Varsa şirketinizin ya da projenizin adresi, örneğin ornek.com"
        aside={<span className="t-label">İsteğe bağlı</span>}
      >
        <input
          id={id("site")}
          name="site"
          type="url"
          autoComplete="url"
          inputMode="url"
          className="field-input"
          value={values.site}
          maxLength={LIMITS.site}
          aria-invalid={errors.site ? true : undefined}
          aria-describedby={describedBy("site", true)}
          onChange={(e) => update("site", e.target.value)}
          onBlur={() => blur("site")}
        />
      </Field>

      <Field
        id={id("need")}
        field="need"
        error={errors.need}
        hint="Hangi işi, ne sıklıkla, hangi adımlarla yapıyorsunuz? Örneğin: “Web formundan gelen talepleri her gün elle CRM'e giriyoruz.”"
        aside={
          <span className="t-label [font-variant-numeric:tabular-nums]" aria-live="off">
            {values.need.length} / {LIMITS.need}
          </span>
        }
      >
        <textarea
          id={id("need")}
          name="need"
          className="field-input"
          rows={7}
          value={values.need}
          maxLength={LIMITS.need}
          aria-required="true"
          aria-invalid={errors.need ? true : undefined}
          aria-describedby={describedBy("need", true)}
          onChange={(e) => update("need", e.target.value)}
          onBlur={() => blur("need")}
        />
      </Field>

      {/* Honeypot: hidden from people and assistive technology. */}
      <div aria-hidden="true" className="honeypot">
        <label htmlFor={`${uid}-website`}>Web sitesi</label>
        <input ref={honeypot} id={`${uid}-website`} name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      {failure ? (
        <div ref={failureRef} tabIndex={-1} role="alert" className="error-summary">
          <p className="flex gap-2 font-medium text-ink">
            <Alert size={20} className="mt-0.5 shrink-0 text-danger" />
            {failure.message}
          </p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-4 border-t border-rule pt-6">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Gönderiliyor" : failure ? "Tekrar gönder" : "Gönder"}
          {submitting ? (
            <span aria-hidden="true" className="sending">
              <span className="ring ring-filled" />
              <span className="ring ring-filled" />
              <span className="ring ring-filled" />
            </span>
          ) : (
            <Check size={18} />
          )}
        </button>
        <p className="text-[0.95rem] text-mute" role="status" aria-live="polite">
          {submitting ? "Talebiniz gönderiliyor, lütfen bekleyin." : "Web sitesi dışındaki tüm alanlar zorunludur."}
        </p>
      </div>
    </form>
  );
}
