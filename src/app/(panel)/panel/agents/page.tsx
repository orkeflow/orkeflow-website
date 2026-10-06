import { requireRole } from "@/lib/auth/dal";
import { INTERNAL_ROLES } from "@/lib/auth/access";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { OfficeFloor } from "@/components/panel/office/office-floor";

export const metadata = { title: "Agents" };

export default async function AgentsPage() {
  await requireRole(INTERNAL_ROLES, "/panel/agents");
  const supabase = await createSupabaseServerClient();
  const { data: agents } = await supabase
    .from("agents")
    .select("id, name, title, mascot_key, desk_slot, status")
    .order("desk_slot");

  return (
    <section aria-labelledby="agents-baslik">
      <h1 id="agents-baslik" className="t-h2">Agents</h1>
      <OfficeFloor initialAgents={agents ?? []} />
    </section>
  );
}
