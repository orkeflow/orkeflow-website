// Demo data for development: two client organisations, one user per role, their projects and one
// demo lead. Idempotent: safe to run repeatedly. It wipes child tables and resets the demo passwords, so it
// only runs against the one project named in SEED_ALLOW_PROJECT_REF (the <ref> of
// https://<ref>.supabase.co) and never when NEXT_PUBLIC_SITE_ENV=production.
//   SEED_ALLOW_PROJECT_REF=<ref> npm run db:seed
import { createClient } from "@supabase/supabase-js";

const {
  NEXT_PUBLIC_SUPABASE_URL: url,
  SUPABASE_SERVICE_ROLE_KEY: serviceKey,
  SEED_PASSWORD: password,
  SEED_ALLOW_PROJECT_REF: allowedRef,
} = process.env;
// Every guard runs before the first network call, so a refusal touches nothing.
const refuse = (message) => { console.error(`Seed çalıştırılmadı: ${message}`); process.exit(1); };

if (process.env.NEXT_PUBLIC_SITE_ENV === "production") refuse("üretimde çalıştırılmaz.");
if (!url || !serviceKey) refuse("NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY gerekli.");
let projectRef = null;
try { projectRef = new URL(url).hostname.match(/^([a-z0-9]+)\.supabase\.co$/)?.[1] ?? null; } catch { /* not a URL */ }
if (!projectRef) refuse("NEXT_PUBLIC_SUPABASE_URL https://<proje-kimliği>.supabase.co biçiminde olmalı.");
if (!allowedRef) refuse(`seed tabloları silip demo şifrelerini sıfırlar, bu yüzden açık izin gerekir. Hedef proje: "${projectRef}". Bunun bir geliştirme projesi olduğundan eminseniz SEED_ALLOW_PROJECT_REF değişkenini bu kimliğe ayarlayın. Hiçbir şey değiştirilmedi.`);
if (allowedRef !== projectRef) refuse(`SEED_ALLOW_PROJECT_REF ("${allowedRef}") hedef projeyle ("${projectRef}") eşleşmiyor. Hiçbir şey değiştirilmedi.`);
if (!password || password.length < 12) refuse("SEED_PASSWORD en az 12 karakter olmalı.");

const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const must = ({ data, error }, what) => { if (error) throw new Error(`${what}: ${error.message}`); return data; };

const ORG_A = "00000000-0000-4000-8000-00000000000a";
const ORG_B = "00000000-0000-4000-8000-00000000000b";
must(await db.from("organizations").upsert([
  { id: ORG_A, name: "Demo Müşteri A.Ş." },
  { id: ORG_B, name: "Diğer Müşteri Ltd." },
]), "organizations");

const people = [
  { email: "owner@orkeflow.test", full_name: "Ajans Sahibi", role: "owner", org_id: null },
  { email: "team@orkeflow.test", full_name: "Ekip Üyesi", role: "team", org_id: null },
  { email: "client@orkeflow.test", full_name: "Demo Müşteri", role: "client", org_id: ORG_A },
  { email: "client2@orkeflow.test", full_name: "Diğer Müşteri", role: "client", org_id: ORG_B },
];
const existing = must(await db.auth.admin.listUsers({ perPage: 1000 }), "listUsers").users;
for (const person of people) {
  let user = existing.find((u) => u.email === person.email);
  if (!user) {
    user = must(await db.auth.admin.createUser({ email: person.email, password, email_confirm: true }), `createUser ${person.email}`).user;
  } else {
    must(await db.auth.admin.updateUserById(user.id, { password }), `updateUser ${person.email}`);
  }
  must(await db.from("profiles").upsert({ id: user.id, ...person }), `profile ${person.email}`);
}

// Child rows are replaced wholesale so reruns do not duplicate them.
for (const table of ["deliverables", "client_approval_requests", "projects"]) {
  must(await db.from(table).delete().not("id", "is", null), `clear ${table}`);
}
const projects = must(await db.from("projects").insert([
  { org_id: ORG_A, name: "Destek otomasyonu", status: "active" },
  { org_id: ORG_B, name: "B firması gizli projesi", status: "active" },
]).select("id, org_id"), "projects");
const projectOf = (org) => projects.find((p) => p.org_id === org).id;

must(await db.from("deliverables").insert([
  { project_id: projectOf(ORG_A), title: "Akış haritası v1", url: "https://example.com/akis-v1" },
  { project_id: projectOf(ORG_B), title: "B firması teslimi", url: "https://example.com/b" },
]), "deliverables");
must(await db.from("client_approval_requests").insert([
  { project_id: projectOf(ORG_A), title: "Yanıt şablonlarını onaylayın", body: "Üç şablon hazır." },
  // body is explicit: a bulk insert with mixed keys sends NULL (not the column default) for the missing one.
  { project_id: projectOf(ORG_B), title: "B firması onay talebi", body: "" },
]), "client_approval_requests");

// A probe object for tests/rls: the real graph comes from `npm run graph:upload`.
must(await db.storage.from("graphify").upload("rls/probe.json", JSON.stringify({ probe: true }), {
  upsert: true,
  contentType: "application/json",
}), "graphify probe");

// One demo lead with a finished run, so the Talepler pages and the RLS tests have pipeline rows.
// Deleting the lead cascades to its runs, steps and pages, so reruns do not duplicate them.
must(await db.from("leads").delete().eq("submission_id", "seed-lead"), "clear seed lead");
const [seedLead] = must(await db.from("leads").insert([{
  request_id: "OF-SEED-0001", submission_id: "seed-lead", name: "Demo Müşteri", email: "demo-lead@orkeflow.test",
  site: "https://example.com/", need: "Teklif toplama ve takip e-postaları elle yürüyor; bunları otomatikleştirmek istiyoruz.",
}]).select("id"), "leads");
const seedNow = new Date().toISOString();
const [seedRun] = must(await db.from("pipeline_runs").insert([{
  lead_id: seedLead.id, status: "succeeded", started_at: seedNow, finished_at: seedNow,
}]).select("id"), "pipeline_runs");
must(await db.from("pipeline_steps").insert([
  { run_id: seedRun.id, agent: "intake", status: "succeeded", output: { has_site: true }, finished_at: seedNow },
  { run_id: seedRun.id, agent: "scout", status: "succeeded", output: { source: "site", pages: 1 }, finished_at: seedNow },
]), "pipeline_steps");
must(await db.from("lead_pages").insert([
  { run_id: seedRun.id, url: "https://example.com/", title: "Example Domain", markdown: "# Example Domain" },
]), "lead_pages");

console.log(`Seed tamam: 2 org, 4 kullanıcı, 1 demo talep.`);
