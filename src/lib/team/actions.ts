"use server";

import { revalidatePath } from "next/cache";
import { userWithRole } from "@/lib/auth/dal";
import type { FormState } from "@/lib/auth/actions";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { absoluteUrl } from "@/lib/site-config";
import { parseInvite, parseRoleChange } from "./validation";

const DENIED: FormState = { error: "Bu işlem için yetkiniz yok." };
const ALREADY_REGISTERED: FormState = { error: "Bu e-posta zaten kayıtlı." };
const INVITE_FAILED: FormState = { error: "Davet gönderilemedi." };
const INVITE_RESENT: FormState = { notice: "Davet yeniden gönderildi." };

// An auth user younger than this was created by the invite call that just returned it.
// Generous on purpose: Supabase's clock and ours may differ by a few seconds.
const CREATED_BY_THIS_CALL_MS = 60_000;

// Operators get the reason in the server log; the browser only ever sees the Turkish answers above.
const fail = (what: string, error?: { code?: string; message?: string } | null, fallback = "no data") =>
  console.error(`[team] ${what}`, error?.code ?? error?.message ?? fallback);

type AdminClient = ReturnType<typeof createSupabaseAdminClient>;

// A profile already exists for this address. If its owner never opened the invite (the link expired,
// say), send the invite again; GoTrue re-sends to unconfirmed users and returns the very same account.
// Nothing is created, changed or deleted here: no organisation, no profile, never deleteUser.
async function resendPendingInvite(admin: AdminClient, userId: string, email: string): Promise<FormState> {
  const { data, error } = await admin.auth.admin.getUserById(userId);
  if (error || !data.user) {
    fail("auth user lookup failed", error);
    return INVITE_FAILED;
  }
  // Both timestamps must be empty. Anyone who confirmed, or ever signed in, is a registered user
  // and must not be mailed an invite: it would be a sign-in link for an account that is in use.
  if (data.user.email_confirmed_at || data.user.last_sign_in_at) return ALREADY_REGISTERED;

  const { error: resendError } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: absoluteUrl("/auth/confirm") });
  if (resendError) {
    fail("invite resend failed", resendError);
    return INVITE_FAILED;
  }
  return INVITE_RESENT;
}

export async function inviteMember(_prev: FormState, formData: FormData): Promise<FormState> {
  // Checked before anything else: the service-role client below bypasses RLS.
  if (!(await userWithRole(["owner"]))) return DENIED;
  const parsed = parseInvite(formData);
  if (!parsed.ok) return { error: parsed.error };
  const { email, fullName, role, newOrgName } = parsed.value;
  let { orgId } = parsed.value;

  // Built only now, after the owner check and validation. A deployment without the service-role key
  // gets the generic answer, and the operator gets the reason in the log, instead of a raw crash.
  let admin: AdminClient;
  try {
    admin = createSupabaseAdminClient();
  } catch {
    console.error("[team] admin client unavailable");
    return INVITE_FAILED;
  }

  // Anyone who already has a profile is not new. Stop here, before an organisation is created or a
  // profile is inserted: inviting a pending (unconfirmed) user re-sends the mail and returns that
  // very user, so everything after this point must never treat them as newly created.
  const { data: existing, error: lookupError } = await admin.from("profiles").select("id").eq("email", email).limit(1);
  if (lookupError) {
    fail("profile lookup failed", lookupError);
    return INVITE_FAILED;
  }
  if (existing?.length) return resendPendingInvite(admin, existing[0].id, email);

  let createdOrgId: string | null = null;
  if (newOrgName) {
    const { data, error } = await admin.from("organizations").insert({ name: newOrgName }).select("id").single();
    if (error || !data) {
      fail("organization insert failed", error);
      return { error: "Organizasyon oluşturulamadı." };
    }
    orgId = createdOrgId = data.id;
  } else if (orgId) {
    // A well-formed id is not an existing organisation; do not invite someone into thin air.
    const { data, error } = await admin.from("organizations").select("id").eq("id", orgId).maybeSingle();
    if (error) {
      fail("organization lookup failed", error);
      return INVITE_FAILED;
    }
    if (!data) return { error: "Müşteri için bir organizasyon seçin." };
  }

  // Only an organisation this call created may be undone by it.
  const dropCreatedOrg = async () => {
    if (!createdOrgId) return;
    const { error } = await admin.from("organizations").delete().eq("id", createdOrgId);
    if (error) fail("organization rollback failed", error);
  };

  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: absoluteUrl("/auth/confirm") });
  if (error || !data.user) {
    fail("invite failed", error);
    await dropCreatedOrg();
    return error?.code === "email_exists" ? ALREADY_REGISTERED : INVITE_FAILED;
  }

  const { error: profileError } = await admin
    .from("profiles")
    .insert({ id: data.user.id, email, full_name: fullName, role, org_id: orgId });
  if (profileError) {
    fail("profile insert failed", profileError);
    // A duplicate key means this user already has a profile (a concurrent invite, say): they are
    // registered and must be left alone. Otherwise delete the auth account only if this call
    // created it. A pending invitee returned by a re-invite is an older account, and an unreadable
    // creation time counts as "not ours". Never leave a fresh account without a profile behind,
    // and never delete someone else's.
    const alreadyHasProfile = profileError.code === "23505";
    const createdAt = Date.parse(data.user.created_at);
    if (!alreadyHasProfile && Date.now() - createdAt < CREATED_BY_THIS_CALL_MS) {
      const { error: deleteError } = await admin.auth.admin.deleteUser(data.user.id);
      if (deleteError) fail("auth user rollback failed", deleteError);
    }
    await dropCreatedOrg();
    return alreadyHasProfile ? ALREADY_REGISTERED : { error: "Davet tamamlanamadı, tekrar deneyin." };
  }

  revalidatePath("/panel/ekip");
  return { notice: `Davet gönderildi: ${email}` };
}

export async function changeMemberRole(_prev: FormState, formData: FormData): Promise<FormState> {
  const owner = await userWithRole(["owner"]);
  if (!owner) return DENIED;
  const parsed = parseRoleChange(formData);
  if (!parsed.ok) return { error: parsed.error };
  const { userId, role, orgId } = parsed.value;
  if (userId === owner.id) return { error: "Kendi rolünüzü değiştiremezsiniz." };

  // Runs as the owner, so the profiles_owner_update policy and the column grant
  // (role, org_id, full_name) are enforced as well. Only role and org_id are written here.
  const supabase = await createSupabaseServerClient();

  // Another owner's role is not the panel's to change, whatever a crafted request asks for.
  const { data: target, error: targetError } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
  if (targetError) {
    fail("target role lookup failed", targetError);
    return { error: "Rol güncellenemedi." };
  }
  if (target?.role === "owner") return { error: "Ajans sahibinin rolü panelden değiştirilemez." };

  const { data, error } = await supabase.from("profiles").update({ role, org_id: orgId }).eq("id", userId).select("id");
  if (error || !data?.length) {
    fail("role update failed", error, "no row updated");
    return { error: "Rol güncellenemedi." };
  }

  revalidatePath("/panel/ekip");
  return { notice: "Rol güncellendi." };
}
