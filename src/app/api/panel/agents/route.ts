import { NextResponse } from "next/server";
import { userWithRole } from "@/lib/auth/dal";
import { INTERNAL_ROLES } from "@/lib/auth/access";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const noStore = { "Cache-Control": "no-store" };

export async function GET() {
  // 404, not 403: callers without staff access should not learn this endpoint exists.
  const user = await userWithRole(INTERNAL_ROLES);
  if (!user) return NextResponse.json({ error: "not_found" }, { status: 404, headers: noStore });

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("agents")
    .select("id, name, title, mascot_key, desk_slot, status")
    .order("desk_slot");
  if (error) {
    // The client only learns "unavailable"; the cause stays in the server log.
    console.error("[api/panel/agents]", error.message);
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers: noStore });
  }

  return NextResponse.json({ agents: data }, { headers: noStore });
}
