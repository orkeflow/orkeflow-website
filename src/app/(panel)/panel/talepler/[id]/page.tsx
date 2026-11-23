import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/dal";
import { INTERNAL_ROLES } from "@/lib/auth/access";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/pipeline/ids";
import { pipelineConfigured } from "@/lib/pipeline/start";
import { PIPELINE_AGENT_LABEL, PIPELINE_STATUS_LABEL, STEP_STATUS_LABEL } from "@/lib/panel/labels";
import { RestartRunForm, RunRefresher } from "@/components/panel/lead-pipeline";

export const metadata = { title: "Talep" };

const seconds = (from: string, to: string | null) => (to ? Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 1000)) : null);

export default async function LeadPage({ params }: PageProps<"/panel/talepler/[id]">) {
  const { id } = await params;
  const user = await requireRole(INTERNAL_ROLES, `/panel/talepler/${encodeURIComponent(id)}`);
  // The owner reaches leads from Yönetim, so the way back leads there.
  const back = user.role === "owner" ? { href: "/panel/yonetim/talepler", label: "Tüm talepler" } : { href: "/panel/talepler", label: "Talepler" };
  if (!isUuid(id)) notFound();

  const supabase = await createSupabaseServerClient();
  const [{ data: lead }, { data: runs }] = await Promise.all([
    supabase.from("leads").select("id, name, email, phone, site, need, service, created_at").eq("id", id).maybeSingle(),
    supabase
      .from("pipeline_runs")
      .select("id, status, error, created_at, started_at, finished_at")
      .eq("lead_id", id)
      .order("created_at", { ascending: false }),
  ]);
  if (!lead) notFound();

  const run = runs?.[0] ?? null;
  const steps = run
    ? ((await supabase.from("pipeline_steps").select("agent, status, output, error, started_at, finished_at").eq("run_id", run.id).order("started_at")).data ?? [])
    : [];
  const pages = run
    ? ((await supabase.from("lead_pages").select("id, url, title").eq("run_id", run.id).order("created_at")).data ?? [])
    : [];
  const restartLabel = !run ? "Başlat" : run.status === "queued" ? "Yeniden başlat" : "Yeniden çalıştır";

  return (
    <div className="grid gap-12">
      <RunRefresher active={run?.status === "running"} />
      <section aria-labelledby="talep-baslik">
        <p>
          <Link href={back.href} className="text-mute underline decoration-rule underline-offset-4 hover:text-cyan-ink">← {back.label}</Link>
        </p>
        <h1 id="talep-baslik" className="t-h2 mt-4">{lead.name}</h1>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-mute">E-posta</dt>
            <dd className="break-all text-ink">{lead.email}</dd>
          </div>
          <div>
            <dt className="text-mute">Telefon</dt>
            <dd className="break-all text-ink">{lead.phone || "Belirtilmedi"}</dd>
          </div>
          <div>
            <dt className="text-mute">Web sitesi</dt>
            <dd className="break-all text-ink">{lead.site || "Belirtilmedi"}</dd>
          </div>
        </dl>
        <h2 className="t-h3 mt-8">Proje</h2>
        <p className="mt-3 whitespace-pre-line">{lead.need}</p>
      </section>

      {/* Without the agent engine and with no earlier run there is nothing to show or start. */}
      {(run || pipelineConfigured()) && (
      <section aria-labelledby="calisma-baslik">
        <h2 id="calisma-baslik" className="t-h3">Ajan çalışması</h2>
        <p className="mt-2 text-mute">
          {run ? [PIPELINE_STATUS_LABEL[run.status], run.error].filter(Boolean).join(" · ") : "Çalışma yok"}
        </p>
        {steps.length > 0 && (
          <ol className="mt-4 grid gap-3">
            {steps.map((step) => {
              const took = seconds(step.started_at, step.finished_at);
              return (
                <li key={step.agent}>
                  <span className="text-ink">{PIPELINE_AGENT_LABEL[step.agent]}</span>
                  <span className="text-mute">
                    {" · "}
                    {[STEP_STATUS_LABEL[step.status], took !== null ? `${took} sn` : null, step.error].filter(Boolean).join(" · ")}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
        <div className="mt-6">
          <RestartRunForm leadId={lead.id} label={restartLabel} />
        </div>
      </section>
      )}

      {pages.length > 0 && (
        <section aria-labelledby="sayfalar-baslik">
          <h2 id="sayfalar-baslik" className="t-h3">Taranan sayfalar</h2>
          <ul className="mt-4 grid gap-2">
            {pages.map((page) => (
              <li key={page.id}>
                <a href={page.url} target="_blank" rel="noreferrer" className="break-all underline decoration-rule underline-offset-4 hover:text-cyan-ink">
                  {page.title || page.url}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
