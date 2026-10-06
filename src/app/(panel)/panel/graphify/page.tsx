import { requireRole } from "@/lib/auth/dal";
import { INTERNAL_ROLES } from "@/lib/auth/access";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SkillCard } from "@/components/panel/agent-skills";

export const metadata = { title: "Graphify" };

const REPO_URL = "https://github.com/Graphify-Labs/graphify";
// Two skills, two kinds of knowledge: what graphify is (its README, learned in the panel) and
// what graphify found in this site's code (a local run, `npm run agent:learn`).
const REPO_SKILL = "graphify-repo";
const SITE_SKILL = "graphify";

export default async function GraphifyPage() {
  await requireRole(INTERNAL_ROLES, "/panel/graphify");
  const supabase = await createSupabaseServerClient();
  const [{ data: skills }, { data: agents }, { data: memories }] = await Promise.all([
    supabase
      .from("agent_skills")
      .select("id, agent_id, skill_key, name, description, source_url, status, learned_at, learn_via")
      .in("skill_key", [REPO_SKILL, SITE_SKILL])
      .order("created_at"),
    supabase.from("agents").select("id, name").order("desk_slot"),
    // Both prefixes ("graphify:" and "graphify-repo:") start with "graphify".
    supabase.from("memories").select("agent_id, key, content").like("key", "graphify%").order("key"),
  ]);
  const nameOf = new Map((agents ?? []).map((a) => [a.id, a.name]));
  const repoSkills = (skills ?? []).filter((s) => s.skill_key === REPO_SKILL);
  const siteSkills = (skills ?? []).filter((s) => s.skill_key === SITE_SKILL);
  const card = (skill: (typeof repoSkills)[number]) => (
    <li key={skill.id}>
      <SkillCard agentName={nameOf.get(skill.agent_id) ?? "Ajan"} skill={skill} memories={memories ?? []} />
    </li>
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

      <section aria-labelledby="repo-baslik">
        <h2 id="repo-baslik" className="t-h3">Repo hakkında</h2>
        <p className="mt-2 text-mute">Reponun README&apos;sinden öğrenilenler. &quot;Yeniden öğret&quot; README&apos;yi tekrar okur.</p>
        {repoSkills.length > 0 ? (
          <ul className="mt-4 grid gap-4">{repoSkills.map(card)}</ul>
        ) : (
          <p className="mt-4 text-mute">Henüz hiçbir ajana Graphify reposu yeteneği verilmedi.</p>
        )}
      </section>

      <section aria-labelledby="site-grafigi-baslik">
        <h2 id="site-grafigi-baslik" className="t-h3">Bu sitenin grafiği</h2>
        <p className="mt-2 text-mute">
          graphify bu sitenin kodunda çalıştırıldı; en çok bağlantılı kavramlar aşağıda. Yenilemek için repo kökünde{" "}
          <code className="whitespace-nowrap">graphify extract . --code-only</code>, ardından <code className="whitespace-nowrap">npm run agent:learn</code>.
        </p>
        {siteSkills.length > 0 ? (
          <ul className="mt-4 grid gap-4">{siteSkills.map(card)}</ul>
        ) : (
          <p className="mt-4 text-mute">Henüz hiçbir ajana graphify yeteneği verilmedi.</p>
        )}
      </section>
    </div>
  );
}
