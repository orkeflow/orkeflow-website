import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { authorize, isRole, type Role, type SessionUser } from "./access";

/** The signed-in user with the role stored in public.profiles. Null if anonymous or unprovisioned. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSupabaseServerClient();
  // getUser() validates the token with Supabase Auth; never trust an unverified cookie here.
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("email, full_name, role, org_id")
    .eq("id", user.id)
    .maybeSingle();
  if (error) {
    // Fail closed, but leave a trace: a broken lookup must not look like "no panel user".
    console.error("[dal] profile lookup failed", error.message);
    return null;
  }
  if (!profile || !isRole(profile.role)) return null;

  return { id: user.id, email: profile.email, fullName: profile.full_name, role: profile.role, orgId: profile.org_id };
});

const loginPath = (next: string) => `/giris?next=${encodeURIComponent(next)}`;

export async function requireUser(next = "/panel"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(loginPath(next));
  return user;
}

/** For pages: anonymous → login, wrong role → 404 so the page's existence is not revealed. */
export async function requireRole(allowed: readonly Role[], next = "/panel"): Promise<SessionUser> {
  const user = await getCurrentUser();
  const access = authorize(user, allowed);
  if (access === "login") redirect(loginPath(next));
  if (access === "not_found") notFound();
  return user as SessionUser;
}

/** For route handlers and server actions, which answer with their own error shape. */
export async function userWithRole(allowed: readonly Role[]): Promise<SessionUser | null> {
  const user = await getCurrentUser();
  return authorize(user, allowed) === "ok" ? user : null;
}
