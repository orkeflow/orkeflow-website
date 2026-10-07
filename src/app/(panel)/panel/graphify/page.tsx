import { requireRole } from "@/lib/auth/dal";
import { INTERNAL_ROLES } from "@/lib/auth/access";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { GRAPH_BUCKET, GRAPH_OBJECT, parseGraphView, type GraphView } from "@/lib/graphify/view";
import { SkillCard } from "@/components/panel/agent-skills";
import { GraphExplorer } from "@/components/panel/graphify/graph-explorer";

export const metadata = { title: "Graphify" };

const REPO_URL = "https://github.com/Graphify-Labs/graphify";
// What graphify is comes from its README (learned in the panel); what it found in this site's
// code is the graph `npm run agent:learn` uploads from a local run.
const REPO_SKILL = "graphify-repo";

/** The uploaded graph, or null when there is none yet or it cannot be read. */
async function loadGraph(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>): Promise<GraphView | null> {
  try {
    // storage-js returns storage errors but rethrows others (a dropped body stream, say).
    const { data, error } = await supabase.storage.from(GRAPH_BUCKET).download(GRAPH_OBJECT);
    if (error || !data) return null;
    return parseGraphView(JSON.parse(await data.text()));
  } catch {
    return null;
  }
}

export default async function GraphifyPage() {
  await requireRole(INTERNAL_ROLES, "/panel/graphify");
  const supabase = await createSupabaseServerClient();
  const [{ data: skills }, { data: agents }, { data: memories }, graph] = await Promise.all([
    supabase
      .from("agent_skills")
      .select("id, agent_id, skill_key, name, description, source_url, status, learned_at, learn_via")
      .in("skill_key", [REPO_SKILL])
      .order("created_at"),
    supabase.from("agents").select("id, name").order("desk_slot"),
    supabase.from("memories").select("agent_id, key, content").like("key", `${REPO_SKILL}:%`).order("key"),
    loadGraph(supabase),
  ]);
  const nameOf = new Map((agents ?? []).map((a) => [a.id, a.name]));
  const repoSkills = skills ?? [];
  const refresh = (
    <>
      <code className="whitespace-nowrap">graphify extract . --code-only</code>, ardından{" "}
      <code className="whitespace-nowrap">npm run agent:learn</code>
    </>
  );

  return (
    <div className="grid gap-12">
      <section aria-labelledby="graphify-baslik">
        <h1 id="graphify-baslik" className="t-h2">Graphify</h1>
        <p className="mt-4 max-w-2xl text-mute">
          Kodu ve dokümanları sorgulanabilir bir bilgi grafiğine çeviren açık kaynak bir araç (Apache-2.0).
          Kaynak:{" "}
          <a href={REPO_URL} className="underline decoration-rule underline-offset-4 hover:text-cyan" rel="noreferrer" target="_blank">
            Graphify-Labs/graphify
          </a>
        </p>
      </section>

      <section aria-labelledby="site-grafigi-baslik">
        <h2 id="site-grafigi-baslik" className="t-h3">Bu sitenin grafiği</h2>
        {graph ? (
          <>
            <p className="mt-2 text-mute">Yenilemek için repo kökünde {refresh}.</p>
            <div className="mt-4">
              <GraphExplorer view={graph} />
            </div>
          </>
        ) : (
          <p className="mt-2 text-mute">Grafik henüz yüklenmedi. Repo kökünde {refresh} çalıştırın.</p>
        )}
      </section>

      <section aria-labelledby="repo-baslik">
        <h2 id="repo-baslik" className="t-h3">Repo hakkında</h2>
        <p className="mt-2 text-mute">Reponun README&apos;sinden öğrenilenler. &quot;Yeniden öğret&quot; README&apos;yi tekrar okur.</p>
        {repoSkills.length > 0 ? (
          <ul className="mt-4 grid gap-4">
            {repoSkills.map((skill) => (
              <li key={skill.id}>
                <SkillCard agentName={nameOf.get(skill.agent_id) ?? "Ajan"} skill={skill} memories={memories ?? []} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-mute">Henüz hiçbir ajana Graphify reposu yeteneği verilmedi.</p>
        )}
      </section>
    </div>
  );
}
