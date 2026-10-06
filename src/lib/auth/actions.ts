"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { absoluteUrl } from "@/lib/site-config";
import { createSupabaseStatelessClient } from "@/lib/supabase/stateless";
import { getCurrentUser } from "./dal";
import { needsCurrentPassword } from "./password";
import { panelHomeFor, safeNext } from "./redirects";

export type FormState = { error?: string; notice?: string };

const field = (fd: FormData, name: string) => String(fd.get(name) ?? "").trim();

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return { error: "Panel henüz yapılandırılmadı." };
  const email = field(formData, "email");
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "E-posta ve şifre gerekli." };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "E-posta veya şifre hatalı." };

  // An auth account without a profile has no role; do not leave it signed in.
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  if (!profile) {
    await supabase.auth.signOut();
    return { error: "Bu hesap panele tanımlı değil." };
  }

  redirect(safeNext(formData.get("next")));
}

export async function signOut(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect("/giris");
}

export async function requestPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return { error: "Panel henüz yapılandırılmadı." };
  const email = field(formData, "email");
  if (!email) return { error: "E-posta gerekli." };
  const supabase = await createSupabaseServerClient();
  // The link in the mail must reach /auth/confirm. That depends on the Supabase "Reset Password"
  // email template: {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/panel/sifre
  // (the "Invite user" template is the same with type=invite). redirectTo only takes effect where
  // a template uses {{ .RedirectTo }} or the default {{ .ConfirmationURL }}, and it must be on
  // Supabase's redirect allow-list.
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: absoluteUrl("/auth/confirm?next=/panel/sifre") });
  // Same answer either way so the form cannot be used to discover accounts.
  return { notice: "Bu adrese kayıtlı bir hesap varsa sıfırlama bağlantısı gönderildi." };
}

export async function setPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  // Checked first: updateUser acts on whoever the cookies say is signed in.
  const user = await getCurrentUser();
  if (!user) return { error: "Oturum bulunamadı. Bağlantıyı yeniden açın." };
  // Passwords are never trimmed: leading and trailing spaces are part of what the user chose.
  const password = String(formData.get("password") ?? "");
  if (password.length < 12) return { error: "Şifre en az 12 karakter olmalı." };
  // bcrypt, which Supabase uses, only reads the first 72 bytes. Count bytes: "ş" is two.
  if (new TextEncoder().encode(password).length > 72) return { error: "Şifre en fazla 72 bayt olabilir." };
  if (password !== String(formData.get("confirm") ?? "")) return { error: "Şifreler eşleşmiyor." };

  const supabase = await createSupabaseServerClient();

  // Outside a fresh invite/recovery session, the account's current password must be proven too.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (needsCurrentPassword(claims)) {
    const current = String(formData.get("currentPassword") ?? "");
    if (!current) return { error: "Mevcut şifre gerekli. Sayfayı yenileyip tekrar deneyin." };
    // The email comes from the verified token, which is what the account signs in with.
    const email = typeof claims?.email === "string" ? claims.email : null;
    if (!email) return { error: "Mevcut şifre hatalı." };
    // Stateless client: this sign-in must never replace the cookies of the session being protected.
    const { error: wrong } = await createSupabaseStatelessClient().auth.signInWithPassword({ email, password: current });
    if (wrong) return { error: "Mevcut şifre hatalı." };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "Şifre kaydedilemedi, tekrar deneyin." };
  redirect(panelHomeFor(user.role));
}
