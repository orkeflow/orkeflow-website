import { serviceOptions } from "@/content/services";
import type { PipelineStatus } from "./labels";

// Shared by the owner-only pages under /panel/yonetim.

export const LEADS_PAGE_SIZE = 50;
export const RECENT_LEADS = 10;
export const NEED_PREVIEW = 120;

const zone = "Europe/Istanbul";
export const dateTimeFormat = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: zone });
export const dateFormat = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeZone: zone });

/** The instant `days` × 24 hours before now, as an ISO timestamp. */
export const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

/** "YYYY-MM-DD" (a blog date or a filter day) shown as a Turkish date. */
export const formatDay = (day: string) => dateFormat.format(new Date(`${day}T12:00:00+03:00`));

export function serviceLabel(value: string): string {
  if (!value) return "Genel form";
  return serviceOptions.find((o) => o.value === value)?.label ?? value;
}

export function preview(text: string, max = NEED_PREVIEW): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max - 1).trimEnd()}…` : flat;
}

type RunSummary = { status: PipelineStatus; created_at: string };
export const latestRun = (runs: RunSummary[] | null | undefined) =>
  (runs ?? []).reduce<RunSummary | null>((best, run) => (!best || run.created_at > best.created_at ? run : best), null);

export type LeadFilters = { from: string; to: string; service: string; page: number };
type SearchParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

function validDay(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? value : "";
}

/** Reads ?bas=&bit=&hizmet=&sayfa= and drops anything malformed instead of failing. */
export function parseLeadFilters(params: SearchParams): LeadFilters {
  const service = first(params.hizmet);
  const page = Number.parseInt(first(params.sayfa), 10);
  return {
    from: validDay(first(params.bas)),
    to: validDay(first(params.bit)),
    service: service === "genel" || serviceOptions.some((o) => o.value === service) ? service : "",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

// Turkey has stayed on UTC+3 all year since 2016, so a fixed offset gives Istanbul days.
export const dayStart = (day: string) => `${day}T00:00:00+03:00`;
export const dayEnd = (day: string) => `${day}T23:59:59.999+03:00`;

/** The query string for a filter state; empty values are left out. */
export function filterQuery(filters: LeadFilters, page = filters.page): string {
  const params = new URLSearchParams();
  if (filters.from) params.set("bas", filters.from);
  if (filters.to) params.set("bit", filters.to);
  if (filters.service) params.set("hizmet", filters.service);
  if (page > 1) params.set("sayfa", String(page));
  const query = params.toString();
  return query ? `?${query}` : "";
}
