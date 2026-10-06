import { requireUser } from "@/lib/auth/dal";
import { PasswordForm } from "./password-form";

export const metadata = { title: "Şifre" };

export default async function PasswordPage() {
  await requireUser("/panel/sifre");
  return (
    <section aria-labelledby="sifre-baslik">
      <h1 id="sifre-baslik" className="t-h2">Şifre belirle</h1>
      <div className="mt-6">
        <PasswordForm />
      </div>
    </section>
  );
}
