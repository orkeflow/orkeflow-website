"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import {
  calculateEstimate,
  ESTIMATE_STORAGE_KEY,
  formatHours,
  type EstimateField,
  type EstimateInput,
  type StoredEstimate,
} from "@/lib/estimate";
import { track } from "@/lib/analytics";
import { Alert, Check } from "./icons";

const EXAMPLE: EstimateInput = { repeats: "120", current: "15", next: "3" };

const FIELDS: { key: EstimateField; label: string; hint: string; unit: string }[] = [
  { key: "repeats", label: "Aylık tekrar sayısı", hint: "Bu iş ayda kaç kez yapılıyor?", unit: "kez" },
  { key: "current", label: "İşlem başına mevcut süre", hint: "Bugün bir kez yapmak kaç dakika sürüyor?", unit: "dk" },
  { key: "next", label: "Otomasyon sonrası tahmini süre", hint: "Kontrol ve onay için kalacak süre.", unit: "dk" },
];

export function TimeEstimator() {
  const id = useId();
  const [values, setValues] = useState<EstimateInput>(EXAMPLE);
  const [touched, setTouched] = useState(false);
  const [saved, setSaved] = useState(false);
  const completedOnce = useRef(false);
  const result = calculateEstimate(values);

  function update(field: EstimateField, value: string) {
    const nextValues = { ...values, [field]: value };
    setValues(nextValues);
    setTouched(true);
    setSaved(false);
    if (!completedOnce.current && calculateEstimate(nextValues).ok) {
      completedOnce.current = true;
      track("estimator_complete", { source: "home" });
    }
  }

  function saveToForm() {
    if (!result.ok) return;
    const payload: StoredEstimate = {
      repeats: result.repeats,
      current: result.current,
      next: result.next,
      hours: Math.round(result.hours * 10) / 10,
    };
    try {
      sessionStorage.setItem(ESTIMATE_STORAGE_KEY, JSON.stringify(payload));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }

  return (
    <div className="estimator">
      <form
        className="grid gap-6"
        noValidate
        onSubmit={(event) => event.preventDefault()}
        aria-describedby={`${id}-note`}
      >
        <p className="t-label">
          {touched ? "Kendi değerleriniz" : "Örnek değerlerle başlıyor; kendi değerlerinizi girin."}
        </p>
        {FIELDS.map((field) => {
          const error = !result.ok ? result.errors[field.key] : undefined;
          const inputId = `${id}-${field.key}`;
          return (
            <div key={field.key} className="grid gap-2">
              <label htmlFor={inputId} className="field-label">
                {field.label}
              </label>
              <p id={`${inputId}-hint`} className="field-hint">
                {field.hint}
              </p>
              <div className="relative">
                <input
                  id={inputId}
                  name={field.key}
                  inputMode="decimal"
                  autoComplete="off"
                  className="field-input pr-14"
                  value={values[field.key]}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={`${inputId}-hint${error ? ` ${inputId}-error` : ""}`}
                  onChange={(event) => update(field.key, event.target.value)}
                />
                <span aria-hidden="true" className="t-label pointer-events-none absolute right-4 top-1/2 -translate-y-1/2">
                  {field.unit}
                </span>
              </div>
              {error ? (
                <p id={`${inputId}-error`} className="field-error">
                  <Alert size={18} className="mt-0.5 shrink-0" />
                  {error}
                </p>
              ) : null}
            </div>
          );
        })}
      </form>

      <div className="estimator__result">
        <p className="sr-only" aria-live="polite">
          {result.ok ? `Aylık tahmini kazanılan zaman ${formatHours(result.hours)} saat.` : ""}
        </p>
        {result.ok ? (
          <>
            <p className="t-label">Aylık tahmini kazanılan zaman</p>
            <p className="mt-2 flex items-baseline gap-3">
              <span className="estimator__value">{formatHours(result.hours)}</span>
              <span className="text-xl text-ink">saat</span>
            </p>
            <p className="mt-3 text-[0.95rem] text-mute [font-variant-numeric:tabular-nums]">
              {result.repeats.toLocaleString("tr-TR")} × ({result.current.toLocaleString("tr-TR")} −{" "}
              {result.next.toLocaleString("tr-TR")}) ÷ 60
            </p>
            {result.slower ? (
              <p className="mt-4 text-[0.98rem] text-ink">
                Otomasyon sonrası süre mevcut süreden uzun girildi. Bu durumda zaman kazanımı oluşmaz; sonuç
                sıfır olarak gösterilir.
              </p>
            ) : result.equal ? (
              <p className="mt-4 text-[0.98rem] text-ink">
                İki süre eşit olduğu için tahmini kazanım sıfırdır.
              </p>
            ) : null}
          </>
        ) : (
          <>
            <p className="t-label">Aylık tahmini kazanılan zaman</p>
            <p className="mt-3 text-ink">Hesaplamak için üç alanı da geçerli sayılarla doldurun.</p>
          </>
        )}

        <p id={`${id}-note`} className="mt-6 border-t border-rule pt-4 text-[0.95rem] text-mute">
          Bu hesap, girdiğiniz varsayımlara dayalıdır; gerçek sonuç süreç analizinde belirlenir.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-ghost btn-sm" onClick={saveToForm} disabled={!result.ok}>
            Bu tahmini proje formuna ekle
          </button>
          {saved ? (
            <p className="flex items-center gap-2 text-[0.95rem] text-ink" role="status">
              <Check size={18} className="text-cyan" />
              Eklendi.{" "}
              <Link href="/iletisim" className="link-quiet">
                Proje formuna git
              </Link>
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
