// Uploads what a graphify run found for /panel/graphify: reads graphify-out/graph.json, trims it to
// the view the panel draws and stores it in the private `graphify` bucket.
//   graphify extract . --code-only  # builds graphify-out/ for this repo (see README)
//   npm run graph:upload            # defaults: --dir graphify-out
// Writes with the service role, so it has the same guards as scripts/seed.mjs.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { createClient } from "@supabase/supabase-js";
import { toGraphView } from "./lib/graph-view.mjs";

const { values: args } = parseArgs({
  options: {
    dir: { type: "string", default: "graphify-out" },
  },
});

const {
  NEXT_PUBLIC_SUPABASE_URL: url,
  SUPABASE_SERVICE_ROLE_KEY: serviceKey,
  SEED_ALLOW_PROJECT_REF: allowedRef,
} = process.env;
const refuse = (message) => { console.error(`Grafik yüklenmedi: ${message}`); process.exit(1); };

if (process.env.NEXT_PUBLIC_SITE_ENV === "production") refuse("üretimde çalıştırılmaz.");
if (!url || !serviceKey) refuse("NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY gerekli.");
let projectRef = null;
try { projectRef = new URL(url).hostname.match(/^([a-z0-9]+)\.supabase\.co$/)?.[1] ?? null; } catch { /* not a URL */ }
if (!projectRef || allowedRef !== projectRef) refuse(`SEED_ALLOW_PROJECT_REF hedef projeyle ("${projectRef}") eşleşmiyor.`);

let graph;
try {
  graph = JSON.parse(readFileSync(join(args.dir, "graph.json"), "utf8"));
} catch (error) {
  refuse(`${join(args.dir, "graph.json")} okunamadı (${error.code ?? error.message}). Önce graphify'ı çalıştırın.`);
}
const view = toGraphView(graph);
if (view.nodes.length === 0) refuse("graph.json içinde düğüm bulunamadı.");

const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

// Bucket and path: GRAPH_BUCKET / GRAPH_OBJECT in src/lib/graphify/view.ts.
const { error } = await db.storage.from("graphify").upload("site/graph.json", JSON.stringify(view), {
  upsert: true,
  contentType: "application/json",
});
if (error) throw new Error(`graph upload: ${error.message}`);

console.log(`Grafik yüklendi (${view.nodes.length} düğüm).`);
