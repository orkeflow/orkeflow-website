import Link from "next/link";
import { requireRole } from "@/lib/auth/dal";
import { serviceOptions } from "@/content/services";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PIPELINE_STATUS_LABEL } from "@/lib/panel/labels";
import {
  LEADS_PAGE_SIZE,
  dateTimeFormat,
  dayEnd,
  dayStart,
  filterQuery,
  latestRun,
  parseLeadFilters,
  preview,
  serviceLabel,
} from "@/lib/panel/yonetim";

export const metadata = { title: "Tüm talepler" };

const BASE = "/panel/yonetim/talepler";
const link = "text-ink underline decoration-rule underline-offset-4 hover:text-cyan-ink";

// Every request from the site form, filterable by day range and service, 50 per page.
export default async function AdminLeadsPage({ searchParams }: PageProps<"/panel/yonetim/talepler">) {
  await requireRole(["owner"], BASE);
  const filters = parseLeadFilters(await searchParams);
  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("leads")
    .select("id, name, email, phone, site, service, need, source_page, created_at, pipeline_runs(status, created_at)", { count: "exact" });
  if (filters.from) query = query.gte("created_at", dayStart(filters.from));
  if (filters.to) query = query.lte("created_at", dayEnd(filters.to));
  if (filters.service) query = query.eq("service", filters.service === "genel" ? "" : filters.service);
  const offset = (filters.page - 1) * LEADS_PAGE_SIZE;
  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    .range(offset, offset + LEADS_PAGE_SIZE - 1);

  const leads = data ?? [];
  const pages = Math.max(1, Math.ceil((count ?? 0) / LEADS_PAGE_SIZE));
  const filtered = Boolean(filters.from || filters.to || filters.service);

  return (
    <section aria-labelledby="tum-talepler-baslik" className="grid gap-6">
      <div>
        <p className="text-sm">
          <Link href="/panel/yonetim" className={link}>Yönetim</Link>
        </p>
        <h1 id="tum-talepler-baslik" className="t-h2 mt-2">Tüm talepler</h1>
        <p className="mt-2 text-mute">
          {typeof count === "number" ? `${count.toLocaleString("tr-TR")} talep` : "Talep sayısı okunamadı"}
          {filtered ? " (filtreli)" : ""}
        </p>
      </div>

      <form method="get" action={BASE} className="grid gap-4 sm:grid-cols-[1fr_1fr_1.5fr_auto] sm:items-end">
        <div>
          <label htmlFor="bas" className="field-label">Başlangıç</label>
          <input id="bas" name="bas" type="date" defaultValue={filters.from} className="field-input" />
        </div>
        <div>
          <label htmlFor="bit" className="field-label">Bitiş</label>
          <input id="bit" name="bit" type="date" defaultValue={filters.to} className="field-input" />
        </div>
        <div>
          <label htmlFor="hizmet" className="field-label">Hizmet</label>
          <select id="hizmet" name="hizmet" defaultValue={filters.service} className="field-input">
            <option value="">Tümü</option>
            <option value="genel">Genel form</option>
            {serviceOptions.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <div className="flex gap-3">
          <button type="submit" className="btn btn-primary btn-sm">Filtrele</button>
          {filtered ? <Link href={BASE} className="btn btn-ghost btn-sm">Temizle</Link> : null}
        </div>
      </form>

      {leads.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] text-left text-sm">
            <thead className="text-mute">
              <tr className="border-b border-rule">
                <th scope="col" className="py-2 pr-4 font-normal">Tarih</th>
                <th scope="col" className="py-2 pr-4 font-normal">Ad</th>
                <th scope="col" className="py-2 pr-4 font-normal">E-posta</th>
                <th scope="col" className="py-2 pr-4 font-normal">Telefon</th>
                <th scope="col" className="py-2 pr-4 font-normal">Site</th>
                <th scope="col" className="py-2 pr-4 font-normal">Hizmet</th>
                <th scope="col" className="py-2 pr-4 font-normal">İhtiyaç</th>
                <th scope="col" className="py-2 pr-4 font-normal">Kaynak sayfa</th>
                <th scope="col" className="py-2 font-normal">Durum</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => {
                const run = latestRun(lead.pipeline_runs);
                return (
                  <tr key={lead.id} className="border-b border-rule align-top">
                    <td className="py-2 pr-4 whitespace-nowrap text-mute">{dateTimeFormat.format(new Date(lead.created_at))}</td>
                    <td className="py-2 pr-4">
                      <Link href={`/panel/talepler/${lead.id}`} className={link}>{lead.name}</Link>
                    </td>
                    <td className="py-2 pr-4 text-ink">{lead.email}</td>
                    <td className="py-2 pr-4 whitespace-nowrap text-ink">{lead.phone || <span className="text-mute">Yok</span>}</td>
                    <td className="py-2 pr-4 text-mute">{lead.site || "Yok"}</td>
                    <td className="py-2 pr-4 text-mute">{serviceLabel(lead.service)}</td>
                    <td className="py-2 pr-4 text-mute" title={lead.need}>{preview(lead.need)}</td>
                    <td className="py-2 pr-4 text-mute">{lead.source_page || "Yok"}</td>
                    <td className="py-2 text-mute">{run ? PIPELINE_STATUS_LABEL[run.status] : "Çalışma yok"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-mute">
          {error ? "Talepler okunamadı." : filtered ? "Bu filtreye uyan talep yok." : "Henüz talep yok."}
        </p>
      )}

      {pages > 1 ? (
        <nav aria-label="Sayfalar" className="flex flex-wrap items-center gap-4 text-sm">
          {filters.page > 1 ? (
            <Link href={`${BASE}${filterQuery(filters, filters.page - 1)}`} className={link}>Önceki</Link>
          ) : null}
          <span className="text-mute">Sayfa {filters.page} / {pages}</span>
          {filters.page < pages ? (
            <Link href={`${BASE}${filterQuery(filters, filters.page + 1)}`} className={link}>Sonraki</Link>
          ) : null}
        </nav>
      ) : null}
    </section>
  );
}
