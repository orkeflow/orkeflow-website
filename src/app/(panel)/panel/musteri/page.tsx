import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata = { title: "Projelerim" };

export default async function ClientPage() {
  const user = await requireRole(["client"], "/panel/musteri");
  // A client profile without an organisation has nothing to show; do not query with a null filter.
  if (!user.orgId) notFound();
  const supabase = await createSupabaseServerClient();
  // RLS already limits rows to the client's organisation; the filter states the intent in code too.
  const { data: projects } = await supabase
    .from("projects")
    .select("id, name, status")
    .eq("org_id", user.orgId)
    .order("created_at");

  return (
    <section aria-labelledby="projeler-baslik">
      <h1 id="projeler-baslik" className="t-h2">Projelerim</h1>
      <ul className="mt-6 grid gap-2">
        {(projects ?? []).map((project) => (
          <li key={project.id} className="text-ink">{project.name}</li>
        ))}
      </ul>
    </section>
  );
}
