// End-to-end check of the lead pipeline: sends one real project request, then follows its run in
// Supabase until the agents finish. Proves form → signed start → Modal `start` → run_pipeline → Supabase.
//   npm run smoke:pipeline                                       (local: npm run dev + modal serve)
//   npm run smoke:pipeline -- --url https://<alan-adı> --prod    (live; .env must point at the live Supabase)
// The test lead is deleted at the end unless --keep is given. Exit code 0 only when the run succeeded.
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const option = (name, fallback) => {
  const index = argv.indexOf(`--${name}`);
  return index >= 0 && argv[index + 1] && !argv[index + 1].startsWith("--") ? argv[index + 1] : fallback;
};
const refuse = (message) => { console.error(`Smoke testi çalıştırılmadı: ${message}`); process.exit(1); };

const base = option("url", "http://localhost:3000").replace(/\/$/, "");
const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: serviceKey } = process.env;
if (!url || !serviceKey) refuse("NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY gerekli.");
const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base);
if (!local && !flag("prod")) refuse(`${base} adresine gerçek bir talep gönderir. Eminseniz --prod ekleyin.`);

const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const submissionId = randomUUID();

const response = await fetch(`${base}/api/lead`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    name: "Smoke Test",
    email: "smoke@orkeflow.test",
    site: option("site", "example.com"),
    need: "Teklif maillerini elle giriyorum (otomatik smoke testi).",
    submissionId,
    startedAt: Date.now() - 5000,
    website: "",
    source: "/smoke",
  }),
});
const body = await response.json().catch(() => ({}));
console.log(`form: HTTP ${response.status} ${body.ok ? `talep ${body.requestId}` : (body.code ?? "")}`);
if (!body.ok) process.exit(1);

const { data: lead } = await db.from("leads").select("id").eq("submission_id", submissionId).maybeSingle();
if (!lead) refuse("talep Supabase'de yok. Sunucuda LEAD_DELIVERY=pipeline ayarlı mı, aynı Supabase projesine mi bakıyoruz?");

let status = "queued";
const printed = new Map();
const deadline = Date.now() + 10 * 60_000;
while (Date.now() < deadline) {
  const { data: run } = await db
    .from("pipeline_runs")
    .select("id, status, error")
    .eq("lead_id", lead.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (run) {
    const { data: steps } = await db.from("pipeline_steps").select("agent, status, error").eq("run_id", run.id).order("started_at");
    for (const step of steps ?? []) {
      const line = `${step.agent} ${step.status}${step.error ? ` (${step.error})` : ""}`;
      if (printed.get(step.agent) !== line) { console.log(`  adım: ${line}`); printed.set(step.agent, line); }
    }
    if (run.status !== status || !printed.has("run")) {
      console.log(`çalışma: ${run.status}${run.error ? ` (${run.error})` : ""}`);
      printed.set("run", run.status);
      status = run.status;
    }
    if (status === "succeeded" || status === "failed") break;
  }
  await sleep(5000);
}

if (status === "queued") console.error("Motor çalışmayı hiç almadı: PIPELINE_START_URL ve modal serve/deploy'u kontrol edin.");
if (status === "running") console.error("10 dakikada bitmedi.");
if (!flag("keep")) await db.from("leads").delete().eq("id", lead.id);
process.exit(status === "succeeded" ? 0 : 1);
