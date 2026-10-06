"use server";

import { revalidatePath } from "next/cache";
import { INTERNAL_ROLES } from "@/lib/auth/access";
import type { FormState } from "@/lib/auth/actions";
import { userWithRole } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DESK_COUNT } from "@/components/panel/office/layout";
import { fetchRepoAbout, fetchSkillSource, resolveSkillSource, summarizeMarkdown } from "./skill-source";
import { parseNewAgent, parseNewSkill, parseSkillId, slugify } from "./validation";

// Every action runs as the signed-in user, so the agents/agent_skills/memories RLS policies
// (staff only) apply on top of the role check below. No service role here.
const DENIED: FormState = { error: "Bu işlem için yetkiniz yok." };
const OVERVIEW_KEY = "özet";
// Skills are shown on the agents page and, for graphify, on its own tab.
const revalidateSkills = () => {
  revalidatePath("/panel/agents");
  revalidatePath("/panel/graphify");
};

const fail = (what: string, error?: { code?: string; message?: string } | null) =>
  console.error(`[agents] ${what}`, error?.code ?? error?.message ?? "no data");

type ServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;
type SkillToTeach = { id: string; agent_id: string; skill_key: string; source_url: string | null; learn_via: string };
type Taught = { ok: true; topics: number } | { ok: false; error: string };

export async function createAgent(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await userWithRole(INTERNAL_ROLES);
  if (!user) return DENIED;
  const parsed = parseNewAgent(formData);
  if (!parsed.ok) return { error: parsed.error };
  const { name, title } = parsed.value;

  const supabase = await createSupabaseServerClient();
  const { data: existing, error: listError } = await supabase.from("agents").select("desk_slot, mascot_key");
  if (listError || !existing) {
    fail("agent list failed", listError);
    return { error: "Ajan eklenemedi." };
  }
  const takenDesks = new Set(existing.map((a) => a.desk_slot));
  const desk = Array.from({ length: DESK_COUNT }, (_, i) => i).find((i) => !takenDesks.has(i));
  if (desk === undefined) return { error: "Ofiste boş masa kalmadı." };

  // The mascot (and `npm run agent:learn --agent`) is keyed by this, so it must be unique.
  const takenKeys = new Set(existing.map((a) => a.mascot_key));
  const base = slugify(name);
  let mascotKey = base;
  for (let n = 2; takenKeys.has(mascotKey); n++) mascotKey = `${base.slice(0, 36)}-${n}`;

  const { data: agent, error } = await supabase
    .from("agents")
    .insert({ name, title, mascot_key: mascotKey, desk_slot: desk, status: "idle" })
    .select("id")
    .single();
  if (error || !agent) {
    fail("agent insert failed", error);
    // Someone else took the desk or the key between our read and this insert.
    return { error: error?.code === "23505" ? "Masa az önce doldu, tekrar deneyin." : "Ajan eklenemedi." };
  }
  const { error: logError } = await supabase
    .from("activity_log")
    .insert({ actor_id: user.id, agent_id: agent.id, action: "agent_created", payload: { desk_slot: desk } });
  if (logError) fail("activity log failed", logError);

  revalidatePath("/panel/agents");
  return { notice: `${name} ${desk + 1}. masaya oturdu.` };
}

// Reads the skill's GitHub source and replaces what the agent learned from it before.
async function teach(supabase: ServerClient, actorId: string, skill: SkillToTeach): Promise<Taught> {
  // graphify is learned from a local graph run; the panel must not overwrite those memories.
  if (skill.learn_via === "graphify") return { ok: false, error: "Bu yetenek yerelde öğrenilir: npm run agent:learn" };
  const source = resolveSkillSource(skill.source_url ?? "");
  if (!source) return { ok: false, error: "Bu yeteneğin geçerli bir GitHub kaynağı yok." };
  const [fetched, about] = await Promise.all([fetchSkillSource(source), fetchRepoAbout(source)]);
  if (!fetched.ok) return { ok: false, error: fetched.reason };

  const summary = summarizeMarkdown(fetched.text);
  // A repo's own description beats whatever its README happens to open with (badges, language links).
  if (about) summary.overview = about;
  const topics = summary.topics.filter((t) => t.title.toLocaleLowerCase("tr-TR") !== OVERVIEW_KEY);
  if (!summary.overview && topics.length === 0) return { ok: false, error: "Kaynakta öğrenilecek bir şey bulunamadı." };

  const prefix = `${skill.skill_key}:`;
  const rows = [
    ...(summary.overview ? [{ key: `${prefix}${OVERVIEW_KEY}`, content: summary.overview }] : []),
    ...topics.map((t) => ({ key: `${prefix}${t.title}`.slice(0, 120), content: t.detail })),
  ].map((m) => ({ ...m, agent_id: skill.agent_id, updated_by: actorId }));

  // skill_key is [a-z0-9-] only, so it carries no LIKE wildcards.
  const { error: clearError } = await supabase.from("memories").delete().eq("agent_id", skill.agent_id).like("key", `${prefix}%`);
  if (clearError) {
    fail("memory clear failed", clearError);
    return { ok: false, error: "Öğrenilenler kaydedilemedi." };
  }
  const { error: insertError } = await supabase.from("memories").insert(rows);
  if (insertError) {
    fail("memory insert failed", insertError);
    return { ok: false, error: "Öğrenilenler kaydedilemedi." };
  }
  const { error: skillError } = await supabase
    .from("agent_skills")
    .update({ status: "learned", learned_at: new Date().toISOString() })
    .eq("id", skill.id);
  if (skillError) {
    fail("skill update failed", skillError);
    return { ok: false, error: "Yetenek durumu güncellenemedi." };
  }
  const { error: logError } = await supabase.from("activity_log").insert({
    actor_id: actorId,
    agent_id: skill.agent_id,
    action: "skill_learned",
    payload: { skill: skill.skill_key, topics: topics.length },
  });
  if (logError) fail("activity log failed", logError);
  return { ok: true, topics: topics.length };
}

export async function addSkill(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await userWithRole(INTERNAL_ROLES);
  if (!user) return DENIED;
  const parsed = parseNewSkill(formData);
  if (!parsed.ok) return { error: parsed.error };
  const { agentId, name, description, sourceUrl } = parsed.value;

  const supabase = await createSupabaseServerClient();
  const { data: skill, error } = await supabase
    .from("agent_skills")
    .insert({
      agent_id: agentId,
      skill_key: slugify(name),
      name,
      description,
      source_url: sourceUrl,
      status: "learning",
      learn_via: "source",
    })
    .select("id, agent_id, skill_key, source_url, learn_via")
    .single();
  if (error || !skill) {
    fail("skill insert failed", error);
    if (error?.code === "23505") return { error: "Bu ajanın bu adda bir yeteneği zaten var." };
    if (error?.code === "23503") return { error: "Ajan bulunamadı." };
    return { error: "Yetenek eklenemedi." };
  }

  const taught = await teach(supabase, user.id, skill);
  revalidateSkills();
  if (!taught.ok) return { error: `Yetenek eklendi ama öğrenilemedi: ${taught.error} "Öğret" ile tekrar deneyebilirsiniz.` };
  return { notice: `"${name}" öğrenildi: ${taught.topics} konu.` };
}

export async function learnSkill(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await userWithRole(INTERNAL_ROLES);
  if (!user) return DENIED;
  const skillId = parseSkillId(formData);
  if (!skillId) return { error: "Geçersiz yetenek." };

  const supabase = await createSupabaseServerClient();
  const { data: skill, error } = await supabase
    .from("agent_skills")
    .select("id, agent_id, skill_key, source_url, learn_via")
    .eq("id", skillId)
    .maybeSingle();
  if (error) {
    fail("skill lookup failed", error);
    return { error: "Yetenek okunamadı." };
  }
  if (!skill) return { error: "Yetenek bulunamadı." };

  const taught = await teach(supabase, user.id, skill);
  revalidateSkills();
  if (!taught.ok) return { error: taught.error };
  return { notice: `Öğrenildi: ${taught.topics} konu.` };
}
