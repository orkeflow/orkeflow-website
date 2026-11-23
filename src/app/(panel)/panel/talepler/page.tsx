import Link from "next/link";
import { requireRole } from "@/lib/auth/dal";
import { INTERNAL_ROLES } from "@/lib/auth/access";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PIPELINE_STATUS_LABEL, type PipelineStatus } from "@/lib/panel/labels";

export const metadata = { title: "Talepler" };

const dateFormat = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });

type RunSummary = { status: PipelineStatus; created_at: string };
const latest = (runs: RunSummary[]) =>
  runs.reduce<RunSummary | null>((best, run) => (!best || run.created_at > best.created_at ? run : best), null);

// Project requests from the site form, newest first, each with the state of its latest agent run.
export default async function LeadsPage() {
  await requireRole(INTERNAL_ROLES, "/panel/talepler");
  const supabase = await createSupabaseServerClient();
  const { data: leads } = await supabase
    .from("leads")
    .select("id, name, site, created_at, pipeline_runs(status, created_at)")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <section aria-labelledby="talepler-baslik" className="grid gap-6">
      <div>
        <h1 id="talepler-baslik" className="t-h2">Talepler</h1>
        <p className="mt-2 text-mute">Sitedeki proje formundan gelen talepler ve her biri için çalışan ajanlar.</p>
      </div>
      {leads && leads.length > 0 ? (
        <ul className="grid gap-4">
          {leads.map((lead) => {
            const run = latest(lead.pipeline_runs ?? []);
            return (
              <li key={lead.id}>
                <Link href={`/panel/talepler/${lead.id}`} className="text-ink underline decoration-rule underline-offset-4 hover:text-cyan-ink">
                  {lead.name}
                </Link>
                <p className="text-mute">
                  {[lead.site || "Site yok", dateFormat.format(new Date(lead.created_at)), run ? PIPELINE_STATUS_LABEL[run.status] : "Çalışma yok"].join(" · ")}
                </p>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-mute">Henüz talep yok. Form <code>LEAD_DELIVERY=pipeline</code> ile çalıştığında talepler burada görünür.</p>
      )}
    </section>
  );
}
