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
const INTERNAL = ["agents", "agent_tasks", "approvals", "reports", "memories", "activity_log"] as const;
// Typed against the generated schema, so a mistyped table name here fails typecheck, and at runtime
// PostgREST answers PGRST205, which the anonymous test below does not accept.
const ALL_TABLES = [
  ...INTERNAL,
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
  let anon: Client, client: Client, team: Client;
  beforeAll(async () => {
    [anon, client, team] = await Promise.all([as(null), as("client@orkeflow.test"), as("team@orkeflow.test")]);
  });

  it.each(INTERNAL)("hides %s from clients", async (table) => {
    const { data, error } = await client.from(table).select("*");
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it.each(ALL_TABLES)("shows staff at least one row of %s, so hidden means hidden", async (table) => {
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

  it("refuses agent writes from clients", async () => {
    const { error } = await client.from("agents").insert({ name: "X", mascot_key: "x", desk_slot: 15 });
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
    const agents = await team.from("agents").select("id");
    const projects = await team.from("projects").select("org_id");
    expect(agents.data!.length).toBe(8);
    expect(new Set(projects.data!.map((p) => p.org_id)).size).toBe(2);
  });
});
