import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/brand-logo";
import { getCurrentUser } from "@/lib/auth/dal";
import { panelHomeFor, safeNext } from "@/lib/auth/redirects";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { LoginForm } from "./login-form";
import { ResetForm } from "./reset-form";

export const metadata = { title: "Giriş" };

export default async function LoginPage({ searchParams }: PageProps<"/giris">) {
  const user = await getCurrentUser();
  if (user) redirect(panelHomeFor(user.role));
  const { next, error } = await searchParams;

  return (
    <main id="icerik" className="grid flex-1 place-items-center px-4 py-16">
      <div className="w-full max-w-sm">
        <BrandLogo variant="dark" height={32} />
        <h1 className="t-h2 mt-10">Panele giriş</h1>
        {error === "link" && (
          <p role="alert" className="field-error mt-4">Bağlantı geçersiz ya da süresi dolmuş. Yeni bir bağlantı isteyin.</p>
        )}
        <div className="mt-8">
          {isSupabaseConfigured() ? (
            <>
              <LoginForm next={safeNext(next)} />
              <ResetForm />
            </>
          ) : (
            <p role="status" className="field-hint">Panel henüz yapılandırılmadı.</p>
          )}
        </div>
      </div>
    </main>
  );
}
