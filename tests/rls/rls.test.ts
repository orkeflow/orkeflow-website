// Runs against the linked Supabase project with the anon key, exactly as a browser would.
// Skipped unless NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and SEED_PASSWORD are set.
// Expects the demo data from `npm run db:seed`: every table holds at least one row, which is what
// keeps the "hidden" assertions below from passing on an empty table.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/lib/supabase/database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const password = process.env.SEED_PASSWORD;
const configured = Boolean(url && anonKey && password);
const ORG_A = "00000000-0000-4000-8000-00000000000a";
const INTERNAL = ["leads", "pipeline_runs", "pipeline_steps", "lead_pages"] as const;
// The agent center: the owner only. Team, clients and visitors see none of it.
const OWNER_ONLY = [
  "ajanlar", "ajan_isleri", "onaylar", "hafiza", "harcama", "merkez_nabiz",
  // Müşteri Bulma.
  "outbound_searches", "outbound_leads", "outbound_mails", "outbound_suppressions", "outbound_scanned_domains", "outbound_settings",
  // Müşteri Listesi.
  "musteri_projeleri",
] as const;
const OWNER_ONLY_SET: ReadonlySet<string> = new Set(OWNER_ONLY);
// Typed against the generated schema, so a mistyped table name here fails typecheck, and at runtime
// PostgREST answers PGRST205, which the anonymous test below does not accept.
const ALL_TABLES = [
  ...INTERNAL,
  ...OWNER_ONLY,
  "organizations",
  "profiles",
  "projects",
  "deliverables",
  "client_approval_requests",
] as const satisfies readonly (keyof Database["public"]["Tables"])[];
// Fails typecheck once the generated schema gains a table that ALL_TABLES does not list.
const everyTableListed: [Exclude<keyof Database["public"]["Tables"], (typeof ALL_TABLES)[number]>] extends [never] ? true : never = true;
void everyTableListed;
type Client = SupabaseClient<Database>;

async function as(email: string | null): Promise<Client> {
  const client = createClient<Database>(url!, anonKey!, { auth: { persistSession: false } });
  if (email) {
    const { error } = await client.auth.signInWithPassword({ email, password: password! });
    if (error) throw new Error(`${email}: ${error.message}`);
  }
  return client;
}

describe.skipIf(!configured)("row level security", () => {
  let anon: Client, client: Client, team: Client, owner: Client;
  beforeAll(async () => {
    [anon, client, team, owner] = await Promise.all([
      as(null),
      as("client@orkeflow.test"),
      as("team@orkeflow.test"),
      as("owner@orkeflow.test"),
    ]);
  });

  it.each(INTERNAL)("hides %s from clients", async (table) => {
    const { data, error } = await client.from(table).select("*");
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it.each(ALL_TABLES.filter((t) => !OWNER_ONLY_SET.has(t)))("shows staff at least one row of %s, so hidden means hidden", async (table) => {
    const { data, error } = await team.from(table).select("*").limit(1);
    expect(error).toBeNull();
    expect(data!.length).toBe(1);
  });

  it.each(ALL_TABLES)("hides %s from anonymous visitors", async (table) => {
    const { data, error } = await anon.from(table).select("*");
    // Either RLS filters every row (no error, empty list) or the role has no privilege (42501).
    // A broken query, such as a mistyped table (PGRST205), is neither and fails here.
    expect(error?.code ?? null).toBeOneOf([null, "42501"]);
    expect(data ?? []).toEqual([]);
  });

  // The migration seeds ajanlar and merkez_nabiz, so these two prove "hidden" on real rows.
  it.each(["ajanlar", "merkez_nabiz"] as const)("shows the owner %s", async (table) => {
    const { data, error } = await owner.from(table).select("*").limit(1);
    expect(error).toBeNull();
    expect(data!.length).toBe(1);
  });

  it.each(OWNER_ONLY)("hides %s from team and clients", async (table) => {
    for (const who of [team, client]) {
      const { data, error } = await who.from(table).select("*");
      expect(error).toBeNull();
      expect(data).toEqual([]);
    }
  });

  it.each([["anonymous visitors", () => anon], ["staff", () => team], ["the owner's browser session", () => owner]])(
    "does not let %s take agent jobs or record spend",
    async (_, who) => {
      const take = await who().rpc("ajan_is_al");
      const spend = await who().rpc("harcama_ekle", { p_ajan: "ozet", p_kalem: "yapay_zeka", p_tutar: 1 });
      expect(take.error).not.toBeNull();
      expect(spend.error).not.toBeNull();
    },
  );

  // `npm run db:seed` uploads rls/probe.json, so "hidden" below is not an empty bucket.
  it("lets staff read the graphify bucket", async () => {
    const { data, error } = await team.storage.from("graphify").download("rls/probe.json");
    expect(error).toBeNull();
    expect(JSON.parse(await data!.text())).toEqual({ probe: true });
  });

  it.each([["clients", () => client], ["anonymous visitors", () => anon]])("hides the graphify bucket from %s", async (_, who) => {
    const { data, error } = await who().storage.from("graphify").download("rls/probe.json");
    expect(data).toBeNull();
    expect(error).not.toBeNull();
  });

  // Only the site's service role may create leads; a browser session must not, staff included.
  it.each([["anonymous visitors", () => anon], ["staff", () => team]])("does not let %s call create_lead_run", async (_, who) => {
    const { data, error } = await who().rpc("create_lead_run", {
      p_request_id: "OF-RLS", p_submission_id: "rls-probe", p_name: "x", p_email: "x@orkeflow.test",
      p_site: "", p_need: "RLS probe, must never be stored.", p_service: "",
    });
    expect(data).toBeNull();
    expect(error).not.toBeNull();
  });

  it("refuses graphify uploads from staff sessions", async () => {
    const { error } = await owner.storage.from("graphify").upload("site/graph.json", "{}", { upsert: true, contentType: "application/json" });
    expect(error).not.toBeNull();
  });

  it("refuses lead writes from clients", async () => {
    const { error } = await client.from("leads").insert({
      request_id: "OF-RLS-0001", submission_id: "rls-client", name: "X", email: "x@orkeflow.test", need: "RLS denemesi",
    });
    expect(error).not.toBeNull();
  });

  it("shows clients only their own organisation's projects", async () => {
    const { data } = await client.from("projects").select("org_id, name");
    expect(data!.length).toBeGreaterThan(0);
    expect(data!.every((p) => p.org_id === ORG_A)).toBe(true);
  });

  it("shows clients only their own deliverables and approval requests", async () => {
    const deliverables = await client.from("deliverables").select("title");
    const requests = await client.from("client_approval_requests").select("title");
    expect(deliverables.data!.map((d) => d.title)).toEqual(["Akış haritası v1"]);
    expect(requests.data!.map((r) => r.title)).toEqual(["Yanıt şablonlarını onaylayın"]);
  });

  it("shows clients only their own profile", async () => {
    const { data } = await client.from("profiles").select("email");
    expect(data!.map((p) => p.email)).toEqual(["client@orkeflow.test"]);
  });

  it("does not let a client promote itself", async () => {
    const { data: me } = await client.auth.getUser();
    const { data } = await client.from("profiles").update({ role: "owner", org_id: null }).eq("id", me.user!.id).select();
    expect(data ?? []).toEqual([]);
    const { data: after } = await client.from("profiles").select("role").eq("id", me.user!.id).single();
    expect(after!.role).toBe("client");
  });

  it("does not let team change roles", async () => {
    const { data } = await team.from("profiles").update({ role: "owner" }).eq("email", "client@orkeflow.test").select();
    expect(data ?? []).toEqual([]);
    const { data: after } = await team.from("profiles").select("role").eq("email", "client@orkeflow.test").single();
    expect(after!.role).toBe("client");
  });

  it("gives team the whole workspace", async () => {
    const leads = await team.from("leads").select("id");
    const projects = await team.from("projects").select("org_id");
    expect(leads.data!.length).toBeGreaterThanOrEqual(1);
    expect(new Set(projects.data!.map((p) => p.org_id)).size).toBe(2);
  });

  // Owner edits: only role, org and name are writable. Every case restores what it touched.
  it("lets the owner change another user's role", async () => {
    const { data: before } = await owner.from("profiles").select("id, role, org_id").eq("email", "team@orkeflow.test").single();
    try {
      const { data, error } = await owner.from("profiles").update({ role: "owner" }).eq("id", before!.id).select("role");
      expect(error).toBeNull();
      expect(data).toEqual([{ role: "owner" }]);
    } finally {
      await owner.from("profiles").update({ role: before!.role, org_id: before!.org_id }).eq("id", before!.id);
    }
    const { data: after } = await owner.from("profiles").select("role, org_id").eq("id", before!.id).single();
    expect(after).toEqual({ role: before!.role, org_id: before!.org_id });
  });

  it.each([
    ["email", { email: "hijacked@orkeflow.test" }],
    ["id", { id: "22222222-2222-4222-8222-222222222222" }],
    ["created_at", { created_at: "2001-01-01T00:00:00Z" }],
  ])("refuses an owner change to %s with a permission error", async (_column, patch) => {
    const { data: before } = await owner.from("profiles").select("id, email, created_at").eq("email", "team@orkeflow.test").single();
    const { error } = await owner.from("profiles").update(patch).eq("id", before!.id);
    // Only reachable if the column grant is missing: put the row back before failing the assertion.
    if (!error) await owner.from("profiles").update({ email: before!.email, created_at: before!.created_at }).eq("id", before!.id);
    expect(error?.code).toBe("42501");
    const { data: after } = await owner.from("profiles").select("id, email, created_at").eq("id", before!.id).single();
    expect(after).toEqual(before);
  });
});
