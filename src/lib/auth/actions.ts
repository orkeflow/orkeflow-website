"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { safeNext } from "./redirects";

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
  // The email template links to /auth/confirm with type=recovery (see README).
  await supabase.auth.resetPasswordForEmail(email);
  // Same answer either way so the form cannot be used to discover accounts.
  return { notice: "Bu adrese kayıtlı bir hesap varsa sıfırlama bağlantısı gönderildi." };
}
