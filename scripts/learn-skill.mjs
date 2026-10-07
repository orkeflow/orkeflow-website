// Teaches an agent what a graphify run found: reads graphify-out/graph.json, stores the most
// connected concepts (graphify's "god nodes") as the agent's memories, uploads the whole graph for
// /panel/graphify and marks the skill learned.
//   graphify .                      # builds graphify-out/ for this repo (see README)
//   npm run agent:learn             # defaults: --agent graf --skill graphify --dir graphify-out
// The skill is then marked learn_via=graphify, so the panel's "Öğret" never overwrites these memories.
// Writes with the service role, so it has the same guards as scripts/seed.mjs.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { createClient } from "@supabase/supabase-js";
import { summarizeGraph } from "./lib/graph-summary.mjs";
import { toGraphView } from "./lib/graph-view.mjs";

const { values: args } = parseArgs({
  options: {
    agent: { type: "string", default: "graf" }, // mascot_key
    skill: { type: "string", default: "graphify" },
    dir: { type: "string", default: "graphify-out" },
    top: { type: "string", default: "8" },
  },
});

const {
  NEXT_PUBLIC_SUPABASE_URL: url,
  SUPABASE_SERVICE_ROLE_KEY: serviceKey,
  SEED_ALLOW_PROJECT_REF: allowedRef,
} = process.env;
const refuse = (message) => { console.error(`Öğrenme çalıştırılmadı: ${message}`); process.exit(1); };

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
const summary = summarizeGraph(graph, { top: Number(args.top) });
if (summary.concepts.length === 0) refuse("graph.json içinde düğüm bulunamadı.");

const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const must = ({ data, error }, what) => { if (error) throw new Error(`${what}: ${error.message}`); return data; };

const agent = must(await db.from("agents").select("id, name").eq("mascot_key", args.agent).maybeSingle(), "agent");
if (!agent) refuse(`mascot_key "${args.agent}" olan ajan yok.`);
const skill = must(
  await db.from("agent_skills").select("id").eq("agent_id", agent.id).eq("skill_key", args.skill).maybeSingle(),
  "skill",
);
if (!skill) refuse(`${agent.name} ajanına "${args.skill}" yeteneği verilmemiş.`);

// A new run replaces what the previous run taught, so stale concepts do not linger.
const prefix = `${args.skill}:`;
must(await db.from("memories").delete().eq("agent_id", agent.id).like("key", `${prefix}%`), "clear memories");
must(await db.from("memories").insert([
  { agent_id: agent.id, key: `${prefix}özet`, content: summary.overview },
  ...summary.concepts.map((c) => ({ agent_id: agent.id, key: `${prefix}${c.label}`.slice(0, 120), content: c.detail })),
]), "memories");
must(await db.from("agent_skills").update({ status: "learned", learned_at: new Date().toISOString(), learn_via: "graphify" }).eq("id", skill.id), "skill");
must(await db.from("activity_log").insert([
  { agent_id: agent.id, action: "skill_learned", payload: { skill: args.skill, concepts: summary.concepts.length } },
]), "activity_log");

// The whole graph, for /panel/graphify (bucket and path: GRAPH_BUCKET / GRAPH_OBJECT in src/lib/graphify/view.ts).
const view = toGraphView(graph);
must(await db.storage.from("graphify").upload("site/graph.json", JSON.stringify(view), {
  upsert: true,
  contentType: "application/json",
}), "graph upload");

console.log(`${agent.name} "${args.skill}" yeteneğini öğrendi: ${summary.overview} Grafik yüklendi (${view.nodes.length} düğüm).`);
