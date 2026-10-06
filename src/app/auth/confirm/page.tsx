import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/brand-logo";
import { confirmLink } from "@/lib/auth/actions";
import { parseConfirmLink } from "@/lib/auth/confirm-link";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { ConfirmButton } from "./confirm-button";

export const metadata: Metadata = {
  title: "Bağlantıyı onaylayın",
  robots: { index: false, follow: false },
  // The address carries a single-use token; keep it out of any Referer header.
  referrer: "no-referrer",
};

// GET only renders. Verifying here would let a mail scanner or link preview spend the single-use token
// before the person clicks; the token is verified by `confirmLink`, when this form is submitted.
export default async function ConfirmPage({ searchParams }: PageProps<"/auth/confirm">) {
  if (!isSupabaseConfigured()) redirect("/giris");
  const link = parseConfirmLink(await searchParams);
  // A link that cannot work gets no form at all.
  if (!link) redirect("/giris?error=link");

  return (
    <main id="icerik" className="grid flex-1 place-items-center px-4 py-16">
      <div className="w-full max-w-sm">
        <BrandLogo variant="dark" height={32} />
        <h1 className="t-h2 mt-10">Bağlantıyı onaylayın</h1>
        <p className="field-hint mt-4">Devam etmek için aşağıdaki düğmeye basın. Bağlantı yalnızca bir kez kullanılabilir.</p>
        <form action={confirmLink} className="mt-8 grid gap-5">
          <input type="hidden" name="token_hash" value={link.tokenHash} />
          <input type="hidden" name="type" value={link.type} />
          <input type="hidden" name="next" value={link.next} />
          <ConfirmButton />
        </form>
      </div>
    </main>
  );
}
