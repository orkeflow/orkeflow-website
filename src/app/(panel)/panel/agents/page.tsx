import { requireRole } from "@/lib/auth/dal";
import { INTERNAL_ROLES } from "@/lib/auth/access";
import { AGENT_STATUS_LABEL } from "@/lib/panel/labels";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata = { title: "Agents" };

export default async function AgentsPage() {
  await requireRole(INTERNAL_ROLES, "/panel/agents");
  const supabase = await createSupabaseServerClient();
  const { data: agents } = await supabase.from("agents").select("id, name, title, status").order("desk_slot");

  return (
    <section aria-labelledby="agents-baslik">
      <h1 id="agents-baslik" className="t-h2">Agents</h1>
      <ul className="mt-6 grid gap-2">
        {(agents ?? []).map((agent) => (
          <li key={agent.id} className="text-ink">
            {agent.name} <span className="text-mute">· {agent.title} · {AGENT_STATUS_LABEL[agent.status]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
