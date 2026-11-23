import { requireRole } from "@/lib/auth/dal";
import { INTERNAL_ROLES } from "@/lib/auth/access";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { GRAPH_BUCKET, GRAPH_OBJECT, parseGraphView, type GraphView } from "@/lib/graphify/view";
import { GraphExplorer } from "@/components/panel/graphify/graph-explorer";

export const metadata = { title: "Graphify" };

const REPO_URL = "https://github.com/Graphify-Labs/graphify";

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
  const graph = await loadGraph(supabase);
  const refresh = (
    <>
      <code className="whitespace-nowrap">graphify extract . --code-only</code>, ardından{" "}
      <code className="whitespace-nowrap">npm run graph:upload</code>
    </>
  );

  return (
    <div className="grid gap-12">
      <section aria-labelledby="graphify-baslik">
        <h1 id="graphify-baslik" className="t-h2">Graphify</h1>
        <p className="mt-4 max-w-2xl text-mute">
          Kodu ve dokümanları sorgulanabilir bir bilgi grafiğine çeviren açık kaynak bir araç (Apache-2.0).
          Kaynak:{" "}
          <a href={REPO_URL} className="underline decoration-rule underline-offset-4 hover:text-cyan-ink" rel="noreferrer" target="_blank">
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
    </div>
  );
}
