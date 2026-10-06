"use server";

import { revalidatePath } from "next/cache";
import { userWithRole } from "@/lib/auth/dal";
import type { FormState } from "@/lib/auth/actions";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { absoluteUrl } from "@/lib/site-config";
import { parseInvite, parseRoleChange } from "./validation";

const DENIED: FormState = { error: "Bu işlem için yetkiniz yok." };

export async function inviteMember(_prev: FormState, formData: FormData): Promise<FormState> {
  // Checked before anything else: the service-role client below bypasses RLS.
  if (!(await userWithRole(["owner"]))) return DENIED;
  const parsed = parseInvite(formData);
  if (!parsed.ok) return { error: parsed.error };
  const { email, fullName, role, newOrgName } = parsed.value;
  let { orgId } = parsed.value;

  const admin = createSupabaseAdminClient();
  if (newOrgName) {
    const { data, error } = await admin.from("organizations").insert({ name: newOrgName }).select("id").single();
    if (error || !data) return { error: "Organizasyon oluşturulamadı." };
    orgId = data.id;
  }

  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: absoluteUrl("/auth/confirm") });
  if (error || !data.user) {
    return { error: /already been registered/i.test(error?.message ?? "") ? "Bu e-posta zaten kayıtlı." : "Davet gönderilemedi." };
  }

  const { error: profileError } = await admin
    .from("profiles")
    .insert({ id: data.user.id, email, full_name: fullName, role, org_id: orgId });
  if (profileError) {
    // Never leave an auth account without a profile behind.
    await admin.auth.admin.deleteUser(data.user.id);
    return { error: "Davet tamamlanamadı, tekrar deneyin." };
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
  const { data, error } = await supabase.from("profiles").update({ role, org_id: orgId }).eq("id", userId).select("id");
  if (error || !data?.length) return { error: "Rol güncellenemedi." };

  revalidatePath("/panel/ekip");
  return { notice: "Rol güncellendi." };
}
