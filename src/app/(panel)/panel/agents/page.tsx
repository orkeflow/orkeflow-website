import { requireRole } from "@/lib/auth/dal";
import { INTERNAL_ROLES } from "@/lib/auth/access";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { OfficeFloor } from "@/components/panel/office/office-floor";
import { DESK_COUNT } from "@/components/panel/office/layout";
import { AddSkillForm, NewAgentForm } from "@/components/panel/agent-forms";

export const metadata = { title: "Agents" };

export default async function AgentsPage() {
  await requireRole(INTERNAL_ROLES, "/panel/agents");
  const supabase = await createSupabaseServerClient();
  const { data: agents } = await supabase
    .from("agents")
    .select("id, name, title, mascot_key, desk_slot, status")
    .order("desk_slot");
  const roster = agents ?? [];

  return (
    <section aria-labelledby="agents-baslik">
      <h1 id="agents-baslik" className="t-h2">Agents</h1>
      <OfficeFloor initialAgents={roster} />
      <div className="mt-10 grid gap-10 md:grid-cols-2">
        <section aria-labelledby="yeni-ajan-baslik">
          <h2 id="yeni-ajan-baslik" className="t-h3">Yeni ajan</h2>
          <div className="mt-4">
            <NewAgentForm freeDesks={Math.max(0, DESK_COUNT - roster.length)} />
          </div>
        </section>
        {roster.length > 0 && (
          <section aria-labelledby="yetenek-ver-baslik">
            <h2 id="yetenek-ver-baslik" className="t-h3">Yetenek ver</h2>
            <div className="mt-4">
              <AddSkillForm agents={roster} />
            </div>
          </section>
        )}
      </div>
    </section>
  );
}
