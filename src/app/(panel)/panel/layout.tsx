import { BrandLogo } from "@/components/brand-logo";
import { PanelNav } from "@/components/panel/panel-nav";
import { SkipLink } from "@/components/site-header";
import { requireUser } from "@/lib/auth/dal";
import { panelNavFor } from "@/lib/auth/access";
import { signOut } from "@/lib/auth/actions";

const ROLE_LABEL = { owner: "Ajans sahibi", team: "Ekip", client: "Müşteri" } as const;

// Builds the shell only. Every page repeats its own role check: layouts do not re-run on navigation.
export default async function PanelLayout({ children }: LayoutProps<"/panel">) {
  const user = await requireUser();
  return (
    <>
      <SkipLink />
      <div className="flex min-h-dvh flex-col lg:flex-row">
        <aside className="border-b border-rule bg-deep p-5 lg:w-64 lg:border-b-0 lg:border-r">
          <BrandLogo variant="dark" height={28} />
          <nav aria-label="Panel menüsü" className="mt-8">
            <PanelNav items={panelNavFor(user.role)} />
          </nav>
          <div className="mt-8 border-t border-rule pt-5 text-sm">
            <p className="truncate text-ink">{user.fullName || user.email}</p>
            <p className="text-mute">{ROLE_LABEL[user.role]}</p>
            <form action={signOut} className="mt-3">
              <button type="submit" className="btn btn-ghost btn-sm">Çıkış yap</button>
            </form>
          </div>
        </aside>
        <main id="icerik" tabIndex={-1} className="flex-1 p-5 outline-none lg:p-10">
          {children}
        </main>
      </div>
    </>
  );
}
