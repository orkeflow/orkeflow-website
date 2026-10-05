// Demo data for development: two client organisations, one user per role, eight agents.
// Idempotent: safe to run repeatedly. Refuses to run against production.
//   npm run db:seed
import { createClient } from "@supabase/supabase-js";

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: serviceKey, SEED_PASSWORD: password } = process.env;
if (process.env.NEXT_PUBLIC_SITE_ENV === "production") throw new Error("Seed üretimde çalıştırılmaz.");
if (!url || !serviceKey) throw new Error("NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY gerekli.");
if (!password || password.length < 12) throw new Error("SEED_PASSWORD en az 12 karakter olmalı.");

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

const agents = [
  ["Atlas", "Operasyon koordinatörü", "atlas", "working"],
  ["Lina", "Müşteri destek ajanı", "lina", "idle"],
  ["Kuzey", "Satış ve CRM ajanı", "kuzey", "waiting_approval"],
  ["Mira", "İçerik ajanı", "mira", "working"],
  ["Deniz", "Raporlama ajanı", "deniz", "idle"],
  ["Ece", "E-ticaret ajanı", "ece", "blocked"],
  ["Rüzgar", "Entegrasyon ajanı", "ruzgar", "offline"],
  ["Nova", "Kalite kontrol ajanı", "nova", "working"],
].map(([name, title, mascot_key, status], desk_slot) => ({ name, title, mascot_key, status, desk_slot }));
const agentRows = must(await db.from("agents").upsert(agents, { onConflict: "desk_slot" }).select("id, desk_slot"), "agents");
const agentId = (slot) => agentRows.find((a) => a.desk_slot === slot).id;

// Child rows are replaced wholesale so reruns do not duplicate them.
for (const table of ["memories", "reports", "agent_tasks", "deliverables", "client_approval_requests", "projects"]) {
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

const [task] = must(await db.from("agent_tasks").insert([
  { agent_id: agentId(2), project_id: projectOf(ORG_A), title: "Teklif e-postası taslağı", status: "waiting_approval" },
]).select("id"), "agent_tasks");
must(await db.from("approvals").insert([{ task_id: task.id, note: "İç not: fiyatı kontrol et" }]), "approvals");
must(await db.from("reports").insert([{ agent_id: agentId(4), title: "Haftalık rapor", body_md: "İç rapor" }]), "reports");
must(await db.from("memories").insert([{ agent_id: agentId(1), key: "ton", content: "Samimi ama kısa" }]), "memories");

console.log("Seed tamam: 2 org, 4 kullanıcı, 8 ajan.");
