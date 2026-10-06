import { requireRole } from "@/lib/auth/dal";
import { ROLE_LABEL } from "@/lib/panel/labels";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { InviteForm } from "./invite-form";
import { RoleForm } from "./role-form";

export const metadata = { title: "Ekip" };

export default async function TeamPage() {
  const owner = await requireRole(["owner"], "/panel/ekip");
  const supabase = await createSupabaseServerClient();
  const [{ data: people }, { data: orgs }] = await Promise.all([
    supabase.from("profiles").select("id, email, full_name, role, org_id").order("created_at"),
    supabase.from("organizations").select("id, name").order("name"),
  ]);
  const orgName = new Map((orgs ?? []).map((o) => [o.id, o.name]));

  return (
    <div className="grid gap-12">
      <section aria-labelledby="ekip-baslik">
        <h1 id="ekip-baslik" className="t-h2">Ekip ve müşteriler</h1>
        <ul className="mt-6 grid gap-4">
          {(people ?? []).map((p) => (
            <li key={p.id} className="grid gap-2 border-b border-rule pb-4">
              <p className="text-ink">
                {p.full_name || p.email} <span className="text-mute">· {p.email}{p.org_id ? ` · ${orgName.get(p.org_id)}` : ""}</span>
              </p>
              {p.id === owner.id ? (
                <p className="text-mute">Siz (rolünüz buradan değiştirilemez)</p>
              ) : p.role === "owner" ? (
                // The panel never changes an owner's role; the server action refuses it as well.
                <p className="text-mute">{ROLE_LABEL.owner} (rolü buradan değiştirilemez)</p>
              ) : (
                <RoleForm userId={p.id} role={p.role} orgId={p.org_id} orgs={orgs ?? []} />
              )}
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="davet-baslik">
        <h2 id="davet-baslik" className="t-h3">Davet gönder</h2>
        <div className="mt-6">
          <InviteForm orgs={orgs ?? []} />
        </div>
      </section>
    </div>
  );
}
