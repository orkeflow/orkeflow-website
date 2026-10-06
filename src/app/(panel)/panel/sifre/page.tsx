import { requireUser } from "@/lib/auth/dal";
import { needsCurrentPassword } from "@/lib/auth/password";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PasswordForm } from "./password-form";

export const metadata = { title: "Şifre" };

export default async function PasswordPage() {
  await requireUser("/panel/sifre");
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  return (
    <section aria-labelledby="sifre-baslik">
      <h1 id="sifre-baslik" className="t-h2">Şifre belirle</h1>
      <div className="mt-6">
        <PasswordForm needsCurrent={needsCurrentPassword(data?.claims)} />
      </div>
    </section>
  );
}
