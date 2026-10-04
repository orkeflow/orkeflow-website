// Time-saving estimate (prd.md §8.2). Hours only; never money or a promise.
// monthly hours = monthly repeats × max(current − new, 0) / 60

export type EstimateInput = { repeats: string; current: string; next: string };
export type EstimateField = keyof EstimateInput;

export type EstimateResult =
  | { ok: false; errors: Partial<Record<EstimateField, string>> }
  | { ok: true; hours: number; slower: boolean; equal: boolean; repeats: number; current: number; next: number };

const LIMITS: Record<EstimateField, number> = { repeats: 100000, current: 10000, next: 10000 };

function parse(value: string): number | null {
  const normalised = value.trim().replace(",", ".");
  if (normalised === "") return null;
  if (!/^-?\d+(\.\d+)?$/.test(normalised)) return Number.NaN;
  return Number(normalised);
}

export function calculateEstimate(input: EstimateInput): EstimateResult {
  const errors: Partial<Record<EstimateField, string>> = {};
  const values: Partial<Record<EstimateField, number>> = {};

  (Object.keys(input) as EstimateField[]).forEach((field) => {
    const n = parse(input[field]);
    if (n === null) errors[field] = "Bir sayı girin.";
    else if (Number.isNaN(n)) errors[field] = "Yalnızca rakam kullanın (örneğin 12 veya 2,5).";
    else if (n < 0) errors[field] = "Değer negatif olamaz.";
    else if (n > LIMITS[field]) errors[field] = `En fazla ${LIMITS[field].toLocaleString("tr-TR")} girilebilir.`;
    else values[field] = n;
  });

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const repeats = values.repeats!;
  const current = values.current!;
  const next = values.next!;
  const hours = (repeats * Math.max(current - next, 0)) / 60;
  return { ok: true, hours, slower: next > current, equal: next === current, repeats, current, next };
}

export function formatHours(hours: number): string {
  return hours.toLocaleString("tr-TR", { minimumFractionDigits: 0, maximumFractionDigits: 1 });
}

export const ESTIMATE_STORAGE_KEY = "orkeflow:tahmin";

export type StoredEstimate = { repeats: number; current: number; next: number; hours: number };
