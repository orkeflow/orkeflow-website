"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { serviceOptions } from "@/content/services";
import {
  FIELD_ORDER,
  LIMITS,
  validateLead,
  type LeadErrors,
  type LeadEstimate,
  type LeadField,
  type LeadInput,
} from "@/lib/lead/schema";
import { ESTIMATE_STORAGE_KEY, formatHours } from "@/lib/estimate";
import { track } from "@/lib/analytics";
import { Alert, Check, Close } from "./icons";

type Phase = "editing" | "submitting" | "success";

type ServerFailure = { code: string; message: string };

export type DeliveryNotice = { configured: boolean; localFile: boolean; development: boolean };

const EMPTY: LeadInput = {
  name: "",
  email: "",
  company: "",
  service: "",
  tools: "",
  need: "",
  phone: "",
  budget: "",
};

const LABELS: Record<LeadField, string> = {
  name: "Ad soyad",
  email: "İş e-postası",
  company: "Şirket / organizasyon",
  service: "İlgilendiğiniz hizmet",
  tools: "Şu an kullandığınız araçlar",
  need: "İhtiyacınız",
  phone: "Telefon",
  budget: "Bütçe / zamanlama",
};

const REQUIRED: LeadField[] = ["name", "email", "company", "service", "need"];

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
  const required = REQUIRED.includes(field);
  return (
    <div className="grid gap-2">
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="field-label">
          {LABELS[field]}
          <span className="ml-2 text-[0.9rem] font-normal text-mute">{required ? "(zorunlu)" : "(isteğe bağlı)"}</span>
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
  const [values, setValues] = useState<LeadInput>({ ...EMPTY, service: initialService ?? "" });
  const [errors, setErrors] = useState<LeadErrors>({});
  const [touched, setTouched] = useState<Partial<Record<LeadField, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [phase, setPhase] = useState<Phase>("editing");
  const [failure, setFailure] = useState<ServerFailure | null>(null);
  const [requestId, setRequestId] = useState<string | null>(null);
  const [storedLocally, setStoredLocally] = useState(false);
  const [estimate, setEstimate] = useState<LeadEstimate | null>(null);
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
    try {
      const raw = sessionStorage.getItem(ESTIMATE_STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reads browser-only storage after mount
      if (raw) setEstimate(JSON.parse(raw) as LeadEstimate);
    } catch {
      // Storage unavailable: the form works without the estimate.
    }
  }, []);

  useEffect(() => {
    if (phase === "success") successRef.current?.focus();
  }, [phase]);

  function update(field: LeadField, value: string) {
    if (!started.current) {
      started.current = true;
      track("lead_form_start", { service: values.service || undefined });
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

  function removeEstimate() {
    setEstimate(null);
    try {
      sessionStorage.removeItem(ESTIMATE_STORAGE_KEY);
    } catch {
      // ignore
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
          estimate,
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | { ok: true; requestId: string; status?: string }
        | { ok: false; code: string; message: string; errors?: LeadErrors }
        | null;

      if (response.ok && data && data.ok) {
        setRequestId(data.requestId);
        setStoredLocally(data.status === "stored");
        setPhase("success");
        removeEstimate();
        track("lead_form_submit_success", { service: values.service });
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
        {storedLocally && delivery.development ? (
          <p className="note mt-6 text-[0.95rem] text-[#c4d0e0]">
            Geliştirme modu: talep yerel olarak <code>.data/leads.jsonl</code> dosyasına kaydedildi. E-posta
            veya CRM teslimatı yapılandırılmadı.
          </p>
        ) : null}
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
      ) : delivery.localFile && delivery.development ? (
        <div className="note text-[0.95rem] text-[#c4d0e0]" role="note">
          Geliştirme modu: talepler yerel <code>.data/leads.jsonl</code> dosyasına yazılır; e-posta veya CRM
          teslimatı yapılandırılmadı.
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

      <div className="grid gap-7 md:grid-cols-2 md:gap-x-6">
        <Field id={id("company")} field="company" error={errors.company}>
          <input
            id={id("company")}
            name="company"
            autoComplete="organization"
            className="field-input"
            value={values.company}
            maxLength={LIMITS.company}
            aria-required="true"
            aria-invalid={errors.company ? true : undefined}
            aria-describedby={describedBy("company", false)}
            onChange={(e) => update("company", e.target.value)}
            onBlur={() => blur("company")}
          />
        </Field>
        <Field id={id("service")} field="service" error={errors.service}>
          <select
            id={id("service")}
            name="service"
            className="field-input"
            value={values.service}
            aria-required="true"
            aria-invalid={errors.service ? true : undefined}
            aria-describedby={describedBy("service", false)}
            onChange={(e) => update("service", e.target.value)}
            onBlur={() => blur("service")}
          >
            <option value="">Bir hizmet seçin</option>
            {serviceOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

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

      <Field
        id={id("tools")}
        field="tools"
        error={errors.tools}
        hint="Örneğin: e-posta, Excel, bir CRM veya e-ticaret paneli. Parola ya da erişim anahtarı yazmayın."
      >
        <input
          id={id("tools")}
          name="tools"
          className="field-input"
          value={values.tools}
          maxLength={LIMITS.tools}
          aria-invalid={errors.tools ? true : undefined}
          aria-describedby={describedBy("tools", true)}
          onChange={(e) => update("tools", e.target.value)}
          onBlur={() => blur("tools")}
        />
      </Field>

      <div className="grid gap-7 md:grid-cols-2 md:gap-x-6">
        <Field id={id("phone")} field="phone" error={errors.phone} hint="Ülke koduyla yazabilirsiniz, örneğin +90.">
          <input
            id={id("phone")}
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            className="field-input"
            value={values.phone}
            maxLength={LIMITS.phone}
            aria-invalid={errors.phone ? true : undefined}
            aria-describedby={describedBy("phone", true)}
            onChange={(e) => update("phone", e.target.value)}
            onBlur={() => blur("phone")}
          />
        </Field>
        <Field
          id={id("budget")}
          field="budget"
          error={errors.budget}
          hint={
            <>
              Serbestçe yazın ya da{" "}
              <button
                type="button"
                className="link-quiet text-ink"
                onClick={() => update("budget", "Belirlenmedi")}
              >
                “Belirlenmedi”
              </button>{" "}
              seçin.
            </>
          }
        >
          <input
            id={id("budget")}
            name="budget"
            className="field-input"
            value={values.budget}
            maxLength={LIMITS.budget}
            aria-invalid={errors.budget ? true : undefined}
            aria-describedby={describedBy("budget", true)}
            onChange={(e) => update("budget", e.target.value)}
            onBlur={() => blur("budget")}
          />
        </Field>
      </div>

      {estimate ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-rule bg-deep px-4 py-3">
          <p className="text-[0.98rem] text-[#c4d0e0]">
            <span className="font-medium text-ink">Eklenen tahmin:</span> ayda yaklaşık {formatHours(estimate.hours)} saat
            ({estimate.repeats} tekrar, {estimate.current} dk → {estimate.next} dk). Varsayımlara dayalıdır.
          </p>
          <button type="button" className="btn btn-ghost btn-sm" onClick={removeEstimate}>
            <Close size={16} />
            Tahmini kaldır
          </button>
        </div>
      ) : null}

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
          {submitting ? "Gönderiliyor" : failure ? "Tekrar gönder" : "Talebi gönder"}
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
          {submitting ? "Talebiniz gönderiliyor, lütfen bekleyin." : "Zorunlu alanlar işaretlidir."}
        </p>
      </div>
    </form>
  );
}
