# Panel Temel Katmanı (Alt Proje 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Orkeflow sitesine Supabase tabanlı giriş, `owner`/`team`/`client` rolleri, sayfa + API + RLS seviyesinde erişim kontrolü, rol bazlı panel kabuğu ve owner için ekip yönetimi eklemek.

**Architecture:** Mevcut pazarlama sayfaları `(site)` route grubuna taşınır. `(panel)` grubu `/giris` ve `/panel/*` rotalarını taşır. `src/proxy.ts` Supabase oturumunu tazeler ve oturumsuz `/panel` isteğini `/giris`'e yönlendirir. Asıl yetki kararları ise `src/lib/auth/dal.ts` (sayfa, handler ve action) ile Postgres RLS'te (veri) verilir. Rol, `profiles.role` sütunundan okunur.

**Tech Stack:** Next.js 16.3.8 (App Router, `proxy.ts`), React 19.2, TypeScript, Tailwind v4, `@supabase/ssr` 0.12.x, `@supabase/supabase-js` 2.117.x, Supabase CLI 2.119.x (devDependency), Vitest 5.

**Spec:** `docs/superpowers/specs/2026-10-04-orkeflow-internal-panel-design.md`

## Global Constraints

- Roller tam olarak şunlardır: `owner`, `team`, `client`. İç ekip `owner` + `team` demektir.
- Yetkisiz erişim (rol uymuyor) **404** döner: sayfada `notFound()`, API'de `{ "error": "not_found" }` ile 404. Oturumu olmayan kullanıcı sayfada `/giris?next=<yol>` adresine yönlendirilir, API'de ise yine 404 alır.
- Rol yalnızca `public.profiles.role` sütunundan okunur. `user_metadata` ve JWT içindeki diğer alanlar yetki için asla kullanılmaz.
- SQL yardımcı fonksiyonlarının adları `app_role()`, `app_org()` ve `is_internal()` olur. `current_role` ayrılmış sözcük olduğu için kullanılmaz.
- `SUPABASE_SERVICE_ROLE_KEY` yalnızca `import "server-only"` içeren `src/lib/supabase/admin.ts` üzerinden okunur ve yalnızca davet işleminde kullanılır.
- Her korumalı `page.tsx` kendi `requireRole`/`requireUser` çağrısını yapar. Layout'taki kontrole güvenilmez (Next 16 dokümanı: layout'lar sayfa geçişinde yeniden render edilmez).
- `redirect()` ve `notFound()` çağrıları `try/catch` içine konmaz, çünkü Next bu fonksiyonları fırlatılan özel hatalarla uygular.
- Mevcut site URL'leri ve davranışı değişmez; mevcut `npm run qa:flows` kontrolleri geçmeye devam eder.
- Kullanıcıya görünen metinler Türkçedir.
- Supabase ortam değişkenleri yoksa pazarlama sitesi derlenmeye ve çalışmaya devam eder. `/giris` bu durumda form yerine "Panel henüz yapılandırılmadı." uyarısını gösterir.
- Kodu yazmadan önce ilgili Next dokümanı okunur (AGENTS.md): `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md`, `.../01-app/02-guides/authentication.md`, `.../01-app/02-guides/data-security.md`.

## Ön koşul (kullanıcı tarafından, Task 4'ten önce)

Docker kurulu değil, bu yüzden yerel Supabase çalıştırılamaz. Uzak bir Supabase projesi kullanılır:
1. supabase.com'da bir proje oluştur.
2. `.env.local` dosyasına `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` ve `SEED_PASSWORD` (en az 12 karakter) değerlerini gir.
3. Terminalde `! npx supabase login` ve `! npx supabase link --project-ref <ref>` komutlarını çalıştır.
4. Dashboard ayarları:
   - Authentication → Sign In / Providers → Email: **"Allow new users to sign up" kapalı** olmalı.
   - Authentication → URL Configuration → Site URL: `http://localhost:3000` (üretimde gerçek alan adı).
   - Authentication → Email Templates:
     - **Invite user** bağlantısı: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/panel/sifre`
     - **Reset password** bağlantısı: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/panel/sifre`

Task 1–3 bu ön koşul olmadan yapılabilir.

## Review Focus

1. **`next` parametresiyle açık yönlendirme (open redirect):** `/giris?next=//evil.com`, `/\evil.com`, `https://evil.com`, `/panel/../x` gibi değerler `/panel`'e düşmeli. Testi Task 1 (`safeNext`) ve Task 8'de.
2. **Site içindeki `notFound()` sonrası çift header:** `/hizmetler/olmayan` ve `/olmayan-sayfa` adreslerinde tam olarak bir `<header>` render edilmeli. Testi Task 2'de.
3. **Profili olmayan Supabase kullanıcısı** (silinmiş profil ya da kapatılması unutulmuş public signup): giriş yapamamalı ve oturumu kapatılıp "Bu hesap panele tanımlı değil." mesajını görmeli. Testi Task 8'de.
4. **Client'ın PostgREST'e doğrudan istekle kendi rolünü `owner` yapmaya çalışması:** güncelleme hiçbir satırı etkilememeli, rol `client` kalmalı. Testi Task 4'te.
5. **Supabase env değişkenleri olmadan çalıştırma:** site derlenmeli, `getCurrentUser()` null dönmeli ve `/panel` `/giris`'e yönlendirip uyarıyı göstermeli. Testi Task 6 ve Task 8'de.

---

## File Structure

```
src/
  proxy.ts                                  # oturum tazeleme + /panel ön filtresi
  lib/
    auth/
      access.ts                             # Role tipi, authorize(), panelNavFor()  (saf)
      redirects.ts                          # safeNext(), panelHomeFor()              (saf)
      dal.ts                                # getCurrentUser, requireUser, requireRole, userWithRole (server-only)
      actions.ts                            # signIn, signOut, requestPasswordReset, setPassword ("use server")
    supabase/
      env.ts                                # supabaseEnv(), isSupabaseConfigured()
      server.ts                             # createSupabaseServerClient() (server-only)
      admin.ts                              # createSupabaseAdminClient() (server-only, service role)
      proxy.ts                              # updateSession(request)
      database.types.ts                     # `supabase gen types` çıktısı
    team/
      validation.ts                         # parseInvite(), parseRoleChange()  (saf)
      actions.ts                            # inviteMember, changeMemberRole ("use server")
  app/
    layout.tsx                              # yalnızca <html>/<body>, fontlar, metadata
    not-found.tsx                           # eşleşmeyen URL: header + NotFoundContent + footer
    (site)/layout.tsx                       # SkipLink, SiteHeader, main, SiteFooter, ConsentBanner
    (site)/not-found.tsx                    # site içi notFound(): yalnızca NotFoundContent
    (site)/{page.tsx, hizmetler, cozumler, yaklasimimiz, hakkimizda, kaynaklar, iletisim, gizlilik, cerezler}  # taşındı
    (panel)/layout.tsx                      # noindex metadata
    (panel)/giris/page.tsx, login-form.tsx, reset-form.tsx
    (panel)/panel/layout.tsx                # requireUser + sidebar kabuğu
    (panel)/panel/page.tsx                  # role göre yönlendirme
    (panel)/panel/not-found.tsx
    (panel)/panel/agents/page.tsx           # owner|team (Alt proje 2 sahneyi koyacak)
    (panel)/panel/musteri/page.tsx          # client (Alt proje 3 dolduracak)
    (panel)/panel/ekip/page.tsx, invite-form.tsx, role-form.tsx   # owner
    (panel)/panel/sifre/page.tsx, password-form.tsx
    auth/confirm/route.ts                   # davet ve şifre sıfırlama token doğrulama
    api/panel/agents/route.ts               # owner|team JSON
  components/
    not-found-content.tsx                   # mevcut 404 gövdesi (taşındı)
    panel/panel-nav.tsx                     # client: aktif link vurgusu
    panel/form-message.tsx                  # action sonuç mesajı
supabase/
  config.toml                               # `supabase init`
  migrations/20261004000100_panel_foundation.sql
scripts/seed.mjs                            # demo org/kullanıcı/ajan/proje verisi
tests/
  stubs/server-only.ts
  auth/access.test.ts, auth/redirects.test.ts, auth/dal.test.ts, auth/actions.test.ts, auth/confirm.test.ts
  api/panel-agents.test.ts
  team/validation.test.ts, team/actions.test.ts
  rls/rls.test.ts                           # uzak DB'ye karşı; env yoksa atlanır
vitest.config.mts
```

---

### Task 1: Vitest kurulumu ve saf rol/yönlendirme mantığı

**Files:**
- Create: `vitest.config.mts`, `tests/stubs/server-only.ts`, `src/lib/auth/access.ts`, `src/lib/auth/redirects.ts`
- Test: `tests/auth/access.test.ts`, `tests/auth/redirects.test.ts`
- Modify: `package.json` (scripts + devDependencies)

**Interfaces:**
- Produces:
  - `type Role = "owner" | "team" | "client"`, `ROLES`, `INTERNAL_ROLES: readonly Role[]`, `isRole(v: unknown): v is Role`
  - `type SessionUser = { id: string; email: string; fullName: string; role: Role; orgId: string | null }`
  - `type Access = "ok" | "login" | "not_found"`; `authorize(user: SessionUser | null, allowed: readonly Role[]): Access`
  - `type NavItem = { href: string; label: string }`; `panelNavFor(role: Role): NavItem[]`
  - `panelHomeFor(role: Role): string`; `safeNext(next: unknown, fallback?: string): string`

- [ ] **Step 1: Bağımlılıkları kur ve script'leri ekle**

Run: `npm install -D vitest@^5 server-only@0.0.1`

`package.json` → `scripts` bölümüne ekle:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 2: Vitest yapılandırmasını oluştur**

`vitest.config.mts`:
```ts
import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // server-only throws outside a React Server environment; tests import server modules directly.
      "server-only": fileURLToPath(new URL("./tests/stubs/server-only.ts", import.meta.url)),
    },
  },
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
});
```

`tests/stubs/server-only.ts`:
```ts
export {};
```

- [ ] **Step 3: Başarısız testleri yaz**

`tests/auth/access.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { authorize, INTERNAL_ROLES, isRole, panelNavFor, type SessionUser } from "@/lib/auth/access";

const user = (role: SessionUser["role"]): SessionUser => ({
  id: "u1", email: "u@x.test", fullName: "U", role, orgId: role === "client" ? "o1" : null,
});

describe("authorize", () => {
  it("asks anonymous visitors to log in", () => {
    expect(authorize(null, INTERNAL_ROLES)).toBe("login");
  });
  it("hides internal areas from clients", () => {
    expect(authorize(user("client"), INTERNAL_ROLES)).toBe("not_found");
  });
  it("lets owner and team into internal areas", () => {
    expect(authorize(user("owner"), INTERNAL_ROLES)).toBe("ok");
    expect(authorize(user("team"), INTERNAL_ROLES)).toBe("ok");
  });
  it("hides owner-only areas from team", () => {
    expect(authorize(user("team"), ["owner"])).toBe("not_found");
  });
  it("hides the client panel from internal users", () => {
    expect(authorize(user("owner"), ["client"])).toBe("not_found");
  });
});

describe("isRole", () => {
  it("accepts only known roles", () => {
    expect(isRole("owner")).toBe(true);
    expect(isRole("admin")).toBe(false);
    expect(isRole(undefined)).toBe(false);
  });
});

describe("panelNavFor", () => {
  const hrefs = (role: SessionUser["role"]) => panelNavFor(role).map((i) => i.href);
  it("never gives clients the Agents link", () => {
    expect(hrefs("client")).toEqual(["/panel/musteri"]);
  });
  it("gives team Agents but not team management", () => {
    expect(hrefs("team")).toEqual(["/panel/agents"]);
  });
  it("gives owner Agents and team management", () => {
    expect(hrefs("owner")).toEqual(["/panel/agents", "/panel/ekip"]);
  });
});
```

`tests/auth/redirects.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { panelHomeFor, safeNext } from "@/lib/auth/redirects";

describe("safeNext", () => {
  it.each(["/panel", "/panel/agents", "/panel/sifre", "/panel/ekip"])("keeps %s", (p) => {
    expect(safeNext(p)).toBe(p);
  });
  it.each([
    "//evil.com", "/\\evil.com", "https://evil.com", "/panel/../giris", "/panelx", "/giris",
    "/panel//evil.com", "/panel?x=1", "", undefined, null, ["/panel"], "/panel/%2e%2e",
  ])("rejects %j", (p) => {
    expect(safeNext(p)).toBe("/panel");
  });
  it("uses the given fallback", () => {
    expect(safeNext("//x", "/panel/musteri")).toBe("/panel/musteri");
  });
});

describe("panelHomeFor", () => {
  it("routes by role", () => {
    expect(panelHomeFor("owner")).toBe("/panel/agents");
    expect(panelHomeFor("team")).toBe("/panel/agents");
    expect(panelHomeFor("client")).toBe("/panel/musteri");
  });
});
```

- [ ] **Step 4: Testlerin başarısız olduğunu doğrula**

Run: `npm test`
Expected: FAIL with "Failed to resolve import "@/lib/auth/access""

- [ ] **Step 5: Uygulamayı yaz**

`src/lib/auth/access.ts`:
```ts
export const ROLES = ["owner", "team", "client"] as const;
export type Role = (typeof ROLES)[number];

/** Agency staff: owner and team. Clients are never internal. */
export const INTERNAL_ROLES: readonly Role[] = ["owner", "team"];

export type SessionUser = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  orgId: string | null;
};

export type Access = "ok" | "login" | "not_found";

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function authorize(user: SessionUser | null, allowed: readonly Role[]): Access {
  if (!user) return "login";
  return allowed.includes(user.role) ? "ok" : "not_found";
}

export type NavItem = { href: string; label: string };

// Built on the server per role; links a role may not open are never sent to the browser.
const NAV: Record<Role, NavItem[]> = {
  owner: [
    { href: "/panel/agents", label: "Agents" },
    { href: "/panel/ekip", label: "Ekip" },
  ],
  team: [{ href: "/panel/agents", label: "Agents" }],
  client: [{ href: "/panel/musteri", label: "Projelerim" }],
};

export function panelNavFor(role: Role): NavItem[] {
  return NAV[role];
}
```

`src/lib/auth/redirects.ts`:
```ts
import type { Role } from "./access";

const PANEL_PATH = /^\/panel(?:\/[a-z0-9-]+)*$/;

/** Only same-site panel paths survive; anything else falls back. Prevents open redirects. */
export function safeNext(next: unknown, fallback = "/panel"): string {
  return typeof next === "string" && PANEL_PATH.test(next) ? next : fallback;
}

export function panelHomeFor(role: Role): string {
  return role === "client" ? "/panel/musteri" : "/panel/agents";
}
```

- [ ] **Step 6: Testlerin geçtiğini doğrula**

Run: `npm test`
Expected: PASS (`access.test.ts` ve `redirects.test.ts` içindeki tüm testler)

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json vitest.config.mts tests/stubs tests/auth src/lib/auth/access.ts src/lib/auth/redirects.ts
git commit -m "feat(auth): add role access rules, panel nav and safe redirects"
```

---

### Task 2: Route gruplarına geçiş (`(site)` ve 404 ayrımı)

**Files:**
- Move: `src/app/{page.tsx,cerezler,cozumler,gizlilik,hakkimizda,hizmetler,iletisim,kaynaklar,yaklasimimiz}` → `src/app/(site)/`
- Create: `src/app/(site)/layout.tsx`, `src/app/(site)/not-found.tsx`, `src/components/not-found-content.tsx`
- Modify: `src/app/layout.tsx`, `src/app/not-found.tsx`, `scripts/qa-flows.mjs`
- Stay at root: `layout.tsx`, `not-found.tsx`, `opengraph-image.tsx`, `robots.ts`, `sitemap.ts`, `api/`, `globals.css`, `components.css`

**Interfaces:**
- Produces: `NotFoundContent()` (`src/components/not-found-content.tsx`); site-only chrome in `(site)/layout.tsx`. The root layout now renders only `<html>`/`<body>`, and later panel routes rely on that.

- [ ] **Step 1: Çift header'ı yakalayacak QA kontrolünü yaz**

`scripts/qa-flows.mjs` dosyasında `await check("menu", ...)` bloğundan sonra ekle:
```js
await check("404", async (page) => {
  for (const path of ["/olmayan-sayfa", "/hizmetler/olmayan-hizmet"]) {
    const response = await page.goto(url(path), { waitUntil: "domcontentloaded" });
    result(`404: ${path} returns 404`, response.status() === 404, String(response.status()));
    const headers = await page.locator("header.sticky").count();
    result(`404: ${path} renders exactly one site header`, headers === 1, String(headers));
    result(`404: ${path} shows the message`, (await page.getByRole("heading", { name: "Bu sayfa bulunamadı." }).count()) === 1);
  }
});
```

- [ ] **Step 2: Mevcut durumda kontrolü çalıştır (temel çizgi)**

Run (bir terminalde `npm run dev`, diğerinde): `node scripts/qa-flows.mjs --only 404`
Expected: PASS. Bu, taşıma öncesi doğru davranışın kaydıdır.

- [ ] **Step 3: Sayfaları taşı**

```bash
mkdir -p "src/app/(site)"
for p in page.tsx cerezler cozumler gizlilik hakkimizda hizmetler iletisim kaynaklar yaklasimimiz; do git mv "src/app/$p" "src/app/(site)/$p"; done
```

- [ ] **Step 4: 404 gövdesini bileşene çıkar**

Bu adım yeni kod yazmaz, var olan kodu taşır:
1. `git mv src/app/not-found.tsx src/components/not-found-content.tsx`
2. Taşınan dosyada `import type { Metadata } from "next";` satırını ve `export const metadata = {...}` bloğunu sil.
3. `export default function NotFound()` satırını `export function NotFoundContent()` olarak değiştir.

Fonksiyonun gövdesi (`<section aria-labelledby="bulunamadi">…</section>`) ile `Link`, `ArrowRight` ve `services` importlarına dokunulmaz. Sonuç şöyle başlar:
```tsx
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { services } from "@/content/services";

export function NotFoundContent() {
  return (
    <section aria-labelledby="bulunamadi" className="section">
```
`src/app/not-found.tsx` dosyası aşağıda yeniden oluşturulur.

`src/app/(site)/not-found.tsx`:
```tsx
import type { Metadata } from "next";
import { NotFoundContent } from "@/components/not-found-content";

export const metadata: Metadata = {
  title: "Sayfa bulunamadı",
  robots: { index: false, follow: true },
};

// notFound() inside a site page: the (site) layout already renders header and footer.
export default function SiteNotFound() {
  return <NotFoundContent />;
}
```

`src/app/not-found.tsx` dosyasını yeniden oluştur:
```tsx
import type { Metadata } from "next";
import { SiteHeader, SkipLink } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { NotFoundContent } from "@/components/not-found-content";

export const metadata: Metadata = {
  title: "Sayfa bulunamadı",
  robots: { index: false, follow: true },
};

// Unmatched URLs render under the root layout only, so this page brings its own site chrome.
export default function NotFound() {
  return (
    <>
      <SkipLink />
      <SiteHeader />
      <main id="icerik" tabIndex={-1} className="flex-1 outline-none">
        <NotFoundContent />
      </main>
      <SiteFooter />
    </>
  );
}
```

- [ ] **Step 5: Layout'ları ayır**

`src/app/(site)/layout.tsx`:
```tsx
import { SiteHeader, SkipLink } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ConsentBanner } from "@/components/consent-banner";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SkipLink />
      <SiteHeader />
      <main id="icerik" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <SiteFooter />
      <ConsentBanner />
    </>
  );
}
```

`src/app/layout.tsx` → `RootLayout` gövdesini değiştir ve artık kullanılmayan `SiteHeader`, `SkipLink`, `SiteFooter`, `ConsentBanner` importlarını sil:
```tsx
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${barlow.variable} ${barlowCond.variable}`}>
      <body className="flex min-h-dvh flex-col bg-night text-ink">{children}</body>
    </html>
  );
}
```

- [ ] **Step 6: Doğrula**

Run: `npm run typecheck && npm run lint && npm run build`
Expected: üçü de hatasız. Build çıktısındaki rota listesi taşıma öncesiyle aynıdır (`/`, `/hizmetler`, `/hizmetler/[slug]`, … `/api/lead`).

Run (`npm run dev` açıkken): `npm run qa:flows`
Expected: tüm satırlar PASS, `404:` satırları dahil.

- [ ] **Step 7: Commit**

```bash
git add -A src/app src/components/not-found-content.tsx scripts/qa-flows.mjs
git commit -m "refactor(app): move marketing pages into (site) route group"
```

---

### Task 3: Supabase CLI ve şema migration'ı (RLS dahil)

**Files:**
- Create: `supabase/config.toml` (CLI üretir), `supabase/migrations/20261004000100_panel_foundation.sql`
- Modify: `package.json`

**Interfaces:**
- Produces (DB): enum'lar `user_role`, `agent_status`, `task_status`, `approval_decision`, `project_status`, `client_approval_status`; tablolar `organizations`, `profiles`, `agents`, `agent_tasks`, `approvals`, `reports`, `memories`, `activity_log`, `projects`, `deliverables`, `client_approval_requests`; fonksiyonlar `public.app_role()`, `public.app_org()`, `public.is_internal()`.

- [ ] **Step 1: CLI'yı kur ve projeyi başlat**

```bash
npm install -D supabase@^2.119
npx supabase init
```
Expected: `supabase/config.toml` oluşur. VS Code/Deno ayarı sorulursa "N" cevabı verilir.

`package.json` scripts bölümüne ekle:
```json
"db:push": "supabase db push",
"db:types": "supabase gen types typescript --linked --schema public > src/lib/supabase/database.types.ts",
"db:seed": "node --env-file=.env.local scripts/seed.mjs"
```

- [ ] **Step 2: Migration'ı yaz**

`supabase/migrations/20261004000100_panel_foundation.sql`:
```sql
-- Panel foundation: roles, client organisations, internal agent workspace, client deliverables.
-- Authorisation lives here (RLS); application checks are an extra layer, not the only one.

create type public.user_role as enum ('owner', 'team', 'client');
create type public.agent_status as enum ('idle', 'working', 'waiting_approval', 'blocked', 'offline');
create type public.task_status as enum ('todo', 'in_progress', 'waiting_approval', 'done', 'cancelled');
create type public.approval_decision as enum ('pending', 'approved', 'rejected');
create type public.project_status as enum ('active', 'paused', 'completed');
create type public.client_approval_status as enum ('pending', 'approved', 'changes_requested');

-- Organisations (client companies) ------------------------------------------
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  created_at timestamptz not null default now()
);

-- Profiles: one per auth user; the single source of truth for role ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '' check (char_length(full_name) <= 120),
  role public.user_role not null,
  org_id uuid references public.organizations (id) on delete restrict,
  created_at timestamptz not null default now(),
  -- Clients always belong to exactly one organisation; staff never do.
  constraint profiles_client_has_org check ((role = 'client') = (org_id is not null))
);
create index profiles_org_id_idx on public.profiles (org_id);

-- Role helpers. SECURITY DEFINER so policies can read profiles without recursing into its RLS.
create function public.app_role() returns public.user_role
language sql stable security definer set search_path = ''
as $$ select role from public.profiles where id = auth.uid() $$;

create function public.app_org() returns uuid
language sql stable security definer set search_path = ''
as $$ select org_id from public.profiles where id = auth.uid() $$;

create function public.is_internal() returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce((select role in ('owner', 'team') from public.profiles where id = auth.uid()), false) $$;

revoke execute on function public.app_role(), public.app_org(), public.is_internal() from public, anon;
grant execute on function public.app_role(), public.app_org(), public.is_internal() to authenticated;

-- Internal workspace ---------------------------------------------------------
create table public.agents (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  title text not null default '',
  mascot_key text not null,
  desk_slot smallint not null unique check (desk_slot between 0 and 15),
  status public.agent_status not null default 'idle',
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  status public.project_status not null default 'active',
  created_at timestamptz not null default now()
);
create index projects_org_id_idx on public.projects (org_id);

create table public.agent_tasks (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  detail text not null default '',
  status public.task_status not null default 'todo',
  due_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index agent_tasks_agent_id_idx on public.agent_tasks (agent_id);

create table public.approvals (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.agent_tasks (id) on delete cascade,
  requested_by uuid references public.profiles (id) on delete set null,
  decision public.approval_decision not null default 'pending',
  decided_by uuid references public.profiles (id) on delete set null,
  note text not null default '',
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index approvals_task_id_idx on public.approvals (task_id);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents (id) on delete cascade,
  task_id uuid references public.agent_tasks (id) on delete set null,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  body_md text not null default '',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index reports_agent_id_idx on public.reports (agent_id);

create table public.memories (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents (id) on delete cascade,
  key text not null check (char_length(btrim(key)) between 1 and 120),
  content text not null default '',
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (agent_id, key)
);

create table public.activity_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  agent_id uuid references public.agents (id) on delete set null,
  action text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Client-facing records (separate from internal approvals by design) -------
create table public.deliverables (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  url text check (url is null or url ~ '^https://'),
  delivered_at timestamptz not null default now()
);
create index deliverables_project_id_idx on public.deliverables (project_id);

create table public.client_approval_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  body text not null default '',
  status public.client_approval_status not null default 'pending',
  response_note text not null default '',
  responded_by uuid references public.profiles (id) on delete set null,
  responded_at timestamptz,
  created_at timestamptz not null default now()
);
create index client_approval_requests_project_id_idx on public.client_approval_requests (project_id);

-- Row level security ---------------------------------------------------------
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.agents enable row level security;
alter table public.agent_tasks enable row level security;
alter table public.approvals enable row level security;
alter table public.reports enable row level security;
alter table public.memories enable row level security;
alter table public.activity_log enable row level security;
alter table public.projects enable row level security;
alter table public.deliverables enable row level security;
alter table public.client_approval_requests enable row level security;

-- Internal tables: staff only, for every operation. Clients and anon match no policy.
create policy agents_internal on public.agents for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));
create policy agent_tasks_internal on public.agent_tasks for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));
create policy approvals_internal on public.approvals for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));
create policy reports_internal on public.reports for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));
create policy memories_internal on public.memories for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));
create policy activity_log_internal on public.activity_log for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));

-- Organisations: staff see all, a client sees its own; only the owner changes them.
create policy organizations_read on public.organizations for select to authenticated
  using ((select public.is_internal()) or id = (select public.app_org()));
create policy organizations_owner_write on public.organizations for all to authenticated
  using ((select public.app_role()) = 'owner') with check ((select public.app_role()) = 'owner');

-- Profiles: everyone reads their own row, staff read all. Only the owner edits,
-- and never their own row (no self-demotion, no lockout). Inserts go through the service role.
create policy profiles_read on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_internal()));
create policy profiles_owner_update on public.profiles for update to authenticated
  using ((select public.app_role()) = 'owner' and id <> (select auth.uid()))
  with check ((select public.app_role()) = 'owner' and id <> (select auth.uid()));

-- Client records: staff manage all; a client only reads rows of its own organisation.
create policy projects_read on public.projects for select to authenticated
  using ((select public.is_internal()) or org_id = (select public.app_org()));
create policy projects_internal_write on public.projects for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));

create policy deliverables_read on public.deliverables for select to authenticated
  using ((select public.is_internal()) or exists (
    select 1 from public.projects p where p.id = project_id and p.org_id = (select public.app_org())));
create policy deliverables_internal_write on public.deliverables for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));

create policy client_approval_requests_read on public.client_approval_requests for select to authenticated
  using ((select public.is_internal()) or exists (
    select 1 from public.projects p where p.id = project_id and p.org_id = (select public.app_org())));
create policy client_approval_requests_internal_write on public.client_approval_requests for all to authenticated
  using ((select public.is_internal())) with check ((select public.is_internal()));
```

Not: client'ın onay talebine yanıt vermesi Alt proje 3'te, org kontrolü yapan bir `security definer` RPC ile eklenecek. Bu migration client'a hiçbir tabloda yazma yetkisi vermez.

- [ ] **Step 3: SQL'i statik olarak kontrol et**

Run: `grep -c "enable row level security" supabase/migrations/20261004000100_panel_foundation.sql`
Expected: `11` (11 tablonun hepsi). `grep -n "current_role" supabase/migrations/*.sql` çıktısı boş olmalı.

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json supabase/
git commit -m "feat(db): add panel schema with role helpers and row level security"
```

---

### Task 4: Migration'ı uygula, tipleri üret, seed verisi ve RLS testleri

> Ön koşul bölümündeki adımlar tamamlanmış olmalı. Değilse kullanıcıdan istenir ve beklenir; bu görev atlanmaz.

**Files:**
- Create: `src/lib/supabase/database.types.ts` (üretilir), `scripts/seed.mjs`, `tests/rls/rls.test.ts`
- Modify: `.env.example`

**Interfaces:**
- Consumes: Task 3 şeması.
- Produces: `Database` tipi (`src/lib/supabase/database.types.ts`). Demo hesaplar: `owner@orkeflow.test`, `team@orkeflow.test`, `client@orkeflow.test` (org A), `client2@orkeflow.test` (org B); hepsinin şifresi `SEED_PASSWORD`. Sabit org kimlikleri: `ORG_A = "00000000-0000-4000-8000-00000000000a"`, `ORG_B = "00000000-0000-4000-8000-00000000000b"`.

- [ ] **Step 1: `.env.example`'a Supabase bölümünü ekle**

Dosyanın sonuna ekle:
```
# --- Panel (Supabase) -----------------------------------------------------------
# Boşken pazarlama sitesi çalışır; /giris "Panel henüz yapılandırılmadı" gösterir.
NEXT_PUBLIC_SUPABASE_URL=
# Supabase "anon" ya da "publishable" anahtarı. Tarayıcıya gider; yetki RLS ile korunur.
NEXT_PUBLIC_SUPABASE_ANON_KEY=
# Yalnızca sunucuda: ekip daveti ve seed. ASLA NEXT_PUBLIC_ önekiyle tanımlamayın.
SUPABASE_SERVICE_ROLE_KEY=
# Yalnızca geliştirme: demo hesapların şifresi (en az 12 karakter). npm run db:seed kullanır.
SEED_PASSWORD=
```

- [ ] **Step 2: Migration'ı uzak projeye uygula ve tipleri üret**

Run: `npm run db:push`
Expected: `Applying migration 20261004000100_panel_foundation.sql...` → `Finished supabase db push.`

Run: `npm run db:types`
Expected: `src/lib/supabase/database.types.ts` oluşur ve içinde `profiles`, `agents`, `client_approval_requests` geçer (`grep -c "client_approval_requests" src/lib/supabase/database.types.ts` ≥ 1).

- [ ] **Step 3: Seed script'ini yaz**

`scripts/seed.mjs`:
```js
// Demo data for development: two client organisations, one user per role, eight agents.
// Idempotent: safe to run repeatedly. Refuses to run against production.
//   npm run db:seed
import { createClient } from "@supabase/supabase-js";

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: serviceKey, SEED_PASSWORD: password } = process.env;
if (process.env.NEXT_PUBLIC_SITE_ENV === "production") throw new Error("Seed üretimde çalıştırılmaz.");
if (!url || !serviceKey) throw new Error("NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY gerekli.");
if (!password || password.length < 12) throw new Error("SEED_PASSWORD en az 12 karakter olmalı.");

const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const must = ({ data, error }, what) => { if (error) throw new Error(`${what}: ${error.message}`); return data; };

const ORG_A = "00000000-0000-4000-8000-00000000000a";
const ORG_B = "00000000-0000-4000-8000-00000000000b";
must(await db.from("organizations").upsert([
  { id: ORG_A, name: "Demo Müşteri A.Ş." },
  { id: ORG_B, name: "Diğer Müşteri Ltd." },
]), "organizations");

const people = [
  { email: "owner@orkeflow.test", full_name: "Ajans Sahibi", role: "owner", org_id: null },
  { email: "team@orkeflow.test", full_name: "Ekip Üyesi", role: "team", org_id: null },
  { email: "client@orkeflow.test", full_name: "Demo Müşteri", role: "client", org_id: ORG_A },
  { email: "client2@orkeflow.test", full_name: "Diğer Müşteri", role: "client", org_id: ORG_B },
];
const existing = must(await db.auth.admin.listUsers({ perPage: 1000 }), "listUsers").users;
for (const person of people) {
  let user = existing.find((u) => u.email === person.email);
  if (!user) {
    user = must(await db.auth.admin.createUser({ email: person.email, password, email_confirm: true }), `createUser ${person.email}`).user;
  } else {
    must(await db.auth.admin.updateUserById(user.id, { password }), `updateUser ${person.email}`);
  }
  must(await db.from("profiles").upsert({ id: user.id, ...person }), `profile ${person.email}`);
}

const agents = [
  ["Atlas", "Operasyon koordinatörü", "atlas", "working"],
  ["Lina", "Müşteri destek ajanı", "lina", "idle"],
  ["Kuzey", "Satış ve CRM ajanı", "kuzey", "waiting_approval"],
  ["Mira", "İçerik ajanı", "mira", "working"],
  ["Deniz", "Raporlama ajanı", "deniz", "idle"],
  ["Ece", "E-ticaret ajanı", "ece", "blocked"],
  ["Rüzgar", "Entegrasyon ajanı", "ruzgar", "offline"],
  ["Nova", "Kalite kontrol ajanı", "nova", "working"],
].map(([name, title, mascot_key, status], desk_slot) => ({ name, title, mascot_key, status, desk_slot }));
const agentRows = must(await db.from("agents").upsert(agents, { onConflict: "desk_slot" }).select("id, desk_slot"), "agents");
const agentId = (slot) => agentRows.find((a) => a.desk_slot === slot).id;

// Child rows are replaced wholesale so reruns do not duplicate them.
for (const table of ["memories", "reports", "agent_tasks", "deliverables", "client_approval_requests", "projects"]) {
  must(await db.from(table).delete().not("id", "is", null), `clear ${table}`);
}
const projects = must(await db.from("projects").insert([
  { org_id: ORG_A, name: "Destek otomasyonu", status: "active" },
  { org_id: ORG_B, name: "B firması gizli projesi", status: "active" },
]).select("id, org_id"), "projects");
const projectOf = (org) => projects.find((p) => p.org_id === org).id;

must(await db.from("deliverables").insert([
  { project_id: projectOf(ORG_A), title: "Akış haritası v1", url: "https://example.com/akis-v1" },
  { project_id: projectOf(ORG_B), title: "B firması teslimi", url: "https://example.com/b" },
]), "deliverables");
must(await db.from("client_approval_requests").insert([
  { project_id: projectOf(ORG_A), title: "Yanıt şablonlarını onaylayın", body: "Üç şablon hazır." },
  { project_id: projectOf(ORG_B), title: "B firması onay talebi" },
]), "client_approval_requests");

const [task] = must(await db.from("agent_tasks").insert([
  { agent_id: agentId(2), project_id: projectOf(ORG_A), title: "Teklif e-postası taslağı", status: "waiting_approval" },
]).select("id"), "agent_tasks");
must(await db.from("approvals").insert([{ task_id: task.id, note: "İç not: fiyatı kontrol et" }]), "approvals");
must(await db.from("reports").insert([{ agent_id: agentId(4), title: "Haftalık rapor", body_md: "İç rapor" }]), "reports");
must(await db.from("memories").insert([{ agent_id: agentId(1), key: "ton", content: "Samimi ama kısa" }]), "memories");

console.log("Seed tamam: 2 org, 4 kullanıcı, 8 ajan.");
```

- [ ] **Step 4: Seed'i çalıştır**

Run: `npm run db:seed`
Expected: `Seed tamam: 2 org, 4 kullanıcı, 8 ajan.` İkinci kez çalıştırıldığında da aynı çıktı alınır, hata olmaz.

- [ ] **Step 5: RLS testlerini yaz**

`tests/rls/rls.test.ts`:
```ts
// Runs against the linked Supabase project with the anon key, exactly as a browser would.
// Skipped unless NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and SEED_PASSWORD are set.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const password = process.env.SEED_PASSWORD;
const configured = Boolean(url && anonKey && password);
const ORG_A = "00000000-0000-4000-8000-00000000000a";
const INTERNAL = ["agents", "agent_tasks", "approvals", "reports", "memories", "activity_log"] as const;

async function as(email: string | null): Promise<SupabaseClient> {
  const client = createClient(url!, anonKey!, { auth: { persistSession: false } });
  if (email) {
    const { error } = await client.auth.signInWithPassword({ email, password: password! });
    if (error) throw new Error(`${email}: ${error.message}`);
  }
  return client;
}

describe.skipIf(!configured)("row level security", () => {
  let anon: SupabaseClient, client: SupabaseClient, team: SupabaseClient;
  beforeAll(async () => {
    [anon, client, team] = await Promise.all([as(null), as("client@orkeflow.test"), as("team@orkeflow.test")]);
  });

  it.each(INTERNAL)("hides %s from clients", async (table) => {
    const { data, error } = await client.from(table).select("*");
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it.each(INTERNAL)("hides %s from anonymous visitors", async (table) => {
    const { data } = await anon.from(table).select("*");
    expect(data ?? []).toEqual([]);
  });

  it("refuses agent writes from clients", async () => {
    const { error } = await client.from("agents").insert({ name: "X", mascot_key: "x", desk_slot: 15 });
    expect(error).not.toBeNull();
  });

  it("shows clients only their own organisation's projects", async () => {
    const { data } = await client.from("projects").select("org_id, name");
    expect(data!.length).toBeGreaterThan(0);
    expect(data!.every((p) => p.org_id === ORG_A)).toBe(true);
  });

  it("shows clients only their own deliverables and approval requests", async () => {
    const deliverables = await client.from("deliverables").select("title");
    const requests = await client.from("client_approval_requests").select("title");
    expect(deliverables.data!.map((d) => d.title)).toEqual(["Akış haritası v1"]);
    expect(requests.data!.map((r) => r.title)).toEqual(["Yanıt şablonlarını onaylayın"]);
  });

  it("shows clients only their own profile", async () => {
    const { data } = await client.from("profiles").select("email");
    expect(data!.map((p) => p.email)).toEqual(["client@orkeflow.test"]);
  });

  it("does not let a client promote itself", async () => {
    const { data: me } = await client.auth.getUser();
    const { data } = await client.from("profiles").update({ role: "owner", org_id: null }).eq("id", me.user!.id).select();
    expect(data ?? []).toEqual([]);
    const { data: after } = await client.from("profiles").select("role").eq("id", me.user!.id).single();
    expect(after!.role).toBe("client");
  });

  it("does not let team change roles", async () => {
    const { data } = await team.from("profiles").update({ role: "owner" }).eq("email", "client@orkeflow.test").select();
    expect(data ?? []).toEqual([]);
  });

  it("gives team the whole workspace", async () => {
    const agents = await team.from("agents").select("id");
    const projects = await team.from("projects").select("org_id");
    expect(agents.data!.length).toBe(8);
    expect(new Set(projects.data!.map((p) => p.org_id)).size).toBe(2);
  });
});
```

`package.json` scripts bölümüne ekle: `"test:rls": "node --env-file=.env.local node_modules/vitest/vitest.mjs run tests/rls"`

- [ ] **Step 6: RLS testlerini çalıştır**

Run: `npm run test:rls`
Expected: PASS (tüm testler; hiçbiri atlanmaz). `npm test` (env olmadan) çalıştırıldığında RLS testleri "skipped" olarak görünür.

- [ ] **Step 7: Commit**

```bash
git add .env.example package.json scripts/seed.mjs tests/rls src/lib/supabase/database.types.ts
git commit -m "feat(db): seed demo data and verify row level security against Supabase"
```

---

### Task 5: Supabase istemcileri ve proxy

**Files:**
- Create: `src/lib/supabase/env.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/admin.ts`, `src/lib/supabase/proxy.ts`, `src/proxy.ts`
- Test: `tests/auth/proxy.test.ts`

**Interfaces:**
- Consumes: `Database` (Task 4).
- Produces:
  - `supabaseEnv(): { url: string; anonKey: string }` (env yoksa hata fırlatır); `isSupabaseConfigured(): boolean`
  - `createSupabaseServerClient(): Promise<SupabaseClient<Database>>`
  - `createSupabaseAdminClient(): SupabaseClient<Database>`
  - `updateSession(request: NextRequest): Promise<{ response: NextResponse; userId: string | null }>`
  - `proxy(request: NextRequest): Promise<NextResponse>`

- [ ] **Step 1: Bağımlılıkları kur**

Run: `npm install @supabase/ssr@^0.12 @supabase/supabase-js@^2.117`

- [ ] **Step 2: Başarısız proxy testini yaz**

`tests/auth/proxy.test.ts`:
```ts
import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ userId: null as string | null }));
vi.mock("@/lib/supabase/proxy", () => ({
  updateSession: vi.fn(async () => {
    const response = NextResponse.next();
    response.cookies.set("sb-test", "refreshed");
    return { response, userId: session.userId };
  }),
}));

import { proxy } from "@/proxy";

const request = (path: string) => new NextRequest(new URL(path, "http://localhost:3000"));

describe("proxy", () => {
  beforeEach(() => { session.userId = null; });

  it("sends visitors without a session from /panel to the login page", async () => {
    const res = await proxy(request("/panel/agents"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/giris?next=%2Fpanel%2Fagents");
    expect(res.cookies.get("sb-test")?.value).toBe("refreshed");
  });

  it("lets signed-in users through (roles are checked by the page)", async () => {
    session.userId = "u1";
    const res = await proxy(request("/panel/agents"));
    expect(res.headers.get("location")).toBeNull();
  });

  it("never redirects API requests; handlers answer 404 themselves", async () => {
    const res = await proxy(request("/api/panel/agents"));
    expect(res.headers.get("location")).toBeNull();
  });
});
```

- [ ] **Step 3: Testin başarısız olduğunu doğrula**

Run: `npx vitest run tests/auth/proxy.test.ts`
Expected: FAIL with "Failed to resolve import "@/proxy""

- [ ] **Step 4: İstemcileri ve proxy'yi yaz**

`src/lib/supabase/env.ts`:
```ts
// NEXT_PUBLIC_ values are inlined at build time, so read them by their literal names.
export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function supabaseEnv(): { url: string; anonKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Supabase ortam değişkenleri eksik: NEXT_PUBLIC_SUPABASE_URL ve NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }
  return { url, anonKey };
}
```

`src/lib/supabase/server.ts`:
```ts
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { supabaseEnv } from "./env";

/** Per-request client acting as the signed-in user; every query is subject to RLS. */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  const { url, anonKey } = supabaseEnv();
  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(list) {
        try {
          for (const { name, value, options } of list) cookieStore.set(name, value, options);
        } catch {
          // Server Components cannot set cookies; proxy.ts refreshes the session instead.
        }
      },
    },
  });
}
```

`src/lib/supabase/admin.ts`:
```ts
import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { supabaseEnv } from "./env";

/** Service-role client: bypasses RLS. Only for owner-initiated invites, after an explicit owner check. */
export function createSupabaseAdminClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) throw new Error("SUPABASE_SERVICE_ROLE_KEY tanımlı değil.");
  return createClient<Database>(supabaseEnv().url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
```

`src/lib/supabase/proxy.ts`:
```ts
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, supabaseEnv } from "./env";

/** Refreshes the auth cookies and reports who is signed in (from the verified JWT). */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!isSupabaseConfigured()) return { response, userId: null };

  const { url, anonKey } = supabaseEnv();
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list) {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });
  const { data } = await supabase.auth.getClaims();
  return { response, userId: data?.claims?.sub ?? null };
}
```

`src/proxy.ts`:
```ts
import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

// Optimistic gate only: it refreshes the session and turns away visitors with none.
// Role decisions happen in the pages, handlers and actions (src/lib/auth/dal.ts) and in RLS.
export async function proxy(request: NextRequest) {
  const { response, userId } = await updateSession(request);
  const { pathname } = request.nextUrl;

  if (!userId && (pathname === "/panel" || pathname.startsWith("/panel/"))) {
    const login = new URL("/giris", request.url);
    login.searchParams.set("next", pathname);
    const redirect = NextResponse.redirect(login);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }
  return response;
}

export const config = {
  matcher: ["/panel/:path*", "/giris", "/auth/:path*", "/api/panel/:path*"],
};
```

- [ ] **Step 5: Testlerin geçtiğini doğrula**

Run: `npm test && npm run typecheck`
Expected: PASS; typecheck hatasız.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json src/lib/supabase src/proxy.ts tests/auth/proxy.test.ts
git commit -m "feat(auth): add Supabase clients and session-refreshing proxy"
```

---

### Task 6: Data Access Layer (`dal.ts`)

**Files:**
- Create: `src/lib/auth/dal.ts`
- Test: `tests/auth/dal.test.ts`

**Interfaces:**
- Consumes: `createSupabaseServerClient`, `isSupabaseConfigured` (Task 5); `authorize`, `isRole`, `SessionUser`, `Role` (Task 1).
- Produces:
  - `getCurrentUser(): Promise<SessionUser | null>` (React `cache` ile istek başına bir kez çalışır)
  - `requireUser(next?: string): Promise<SessionUser>`: oturum yoksa `/giris?next=…` adresine yönlendirir
  - `requireRole(allowed: readonly Role[], next?: string): Promise<SessionUser>`: oturum yoksa `/giris`'e yönlendirir, rol uymuyorsa `notFound()` çağırır
  - `userWithRole(allowed: readonly Role[]): Promise<SessionUser | null>`: route handler ve action'lar için

- [ ] **Step 1: Başarısız testleri yaz**

`tests/auth/dal.test.ts`:
```ts
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  configured: true,
  authUser: null as { id: string } | null,
  profile: null as Record<string, unknown> | null,
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((to: string) => { throw new Error(`REDIRECT ${to}`); }),
  notFound: vi.fn(() => { throw new Error("NOT_FOUND"); }),
}));
vi.mock("@/lib/supabase/env", () => ({ isSupabaseConfigured: () => state.configured }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { getUser: async () => ({ data: { user: state.authUser } }) },
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: state.profile }) }) }),
    }),
  }),
}));

import { getCurrentUser, requireRole, userWithRole } from "@/lib/auth/dal";
import { INTERNAL_ROLES } from "@/lib/auth/access";

const profile = (role: string) => ({ email: "u@x.test", full_name: "U", role, org_id: role === "client" ? "o1" : null });

describe("dal", () => {
  beforeEach(() => {
    state.configured = true;
    state.authUser = { id: "u1" };
    state.profile = profile("team");
  });

  it("maps the profile row to a session user", async () => {
    expect(await getCurrentUser()).toEqual({ id: "u1", email: "u@x.test", fullName: "U", role: "team", orgId: null });
  });

  it("returns null without Supabase configuration", async () => {
    state.configured = false;
    expect(await getCurrentUser()).toBeNull();
  });

  it("returns null when the auth user has no profile", async () => {
    state.profile = null;
    expect(await getCurrentUser()).toBeNull();
  });

  it("returns null for an unknown role value", async () => {
    state.profile = profile("admin");
    expect(await getCurrentUser()).toBeNull();
  });

  it("sends anonymous visitors to the login page with next", async () => {
    state.authUser = null;
    await expect(requireRole(INTERNAL_ROLES, "/panel/agents")).rejects.toThrow("REDIRECT /giris?next=%2Fpanel%2Fagents");
  });

  it("answers 404 when a client opens an internal page", async () => {
    state.profile = profile("client");
    await expect(requireRole(INTERNAL_ROLES)).rejects.toThrow("NOT_FOUND");
  });

  it("returns the user when the role is allowed", async () => {
    await expect(requireRole(INTERNAL_ROLES)).resolves.toMatchObject({ role: "team" });
  });

  it("userWithRole returns null instead of throwing", async () => {
    state.profile = profile("client");
    expect(await userWithRole(INTERNAL_ROLES)).toBeNull();
  });
});
```

- [ ] **Step 2: Testlerin başarısız olduğunu doğrula**

Run: `npx vitest run tests/auth/dal.test.ts`
Expected: FAIL with "Failed to resolve import "@/lib/auth/dal""

- [ ] **Step 3: DAL'ı yaz**

`src/lib/auth/dal.ts`:
```ts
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

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, full_name, role, org_id")
    .eq("id", user.id)
    .maybeSingle();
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
```

- [ ] **Step 4: Testlerin geçtiğini doğrula**

Run: `npm test && npm run typecheck`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/auth/dal.ts tests/auth/dal.test.ts
git commit -m "feat(auth): add data access layer with role checks"
```

---

### Task 7: Rol korumalı API: `GET /api/panel/agents`

**Files:**
- Create: `src/app/api/panel/agents/route.ts`
- Test: `tests/api/panel-agents.test.ts`

**Interfaces:**
- Consumes: `userWithRole`, `INTERNAL_ROLES`, `createSupabaseServerClient`.
- Produces: `GET /api/panel/agents` → 200 `{ agents: { id, name, title, mascot_key, desk_slot, status }[] }`; yetkisiz isteğe 404 `{ error: "not_found" }`; DB hatasında 503 `{ error: "unavailable" }`. Alt proje 2 bu yanıt biçimini kullanır.

- [ ] **Step 1: Başarısız testi yaz**

`tests/api/panel-agents.test.ts`:
```ts
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ user: null as null | { role: string }, rows: [] as unknown[], error: null as unknown }));
vi.mock("@/lib/auth/dal", () => ({ userWithRole: vi.fn(async () => state.user) }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    from: () => ({ select: () => ({ order: async () => ({ data: state.rows, error: state.error }) }) }),
  }),
}));

import { GET } from "@/app/api/panel/agents/route";
import { userWithRole } from "@/lib/auth/dal";

describe("GET /api/panel/agents", () => {
  beforeEach(() => { state.user = null; state.rows = [{ id: "a1", name: "Atlas" }]; state.error = null; });

  it("answers 404 to anonymous and client callers", async () => {
    const res = await GET();
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "not_found" });
    expect(userWithRole).toHaveBeenCalledWith(["owner", "team"]);
  });

  it("returns agents to staff without caching", async () => {
    state.user = { role: "team" };
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ agents: [{ id: "a1", name: "Atlas" }] });
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("answers 503 when the database fails", async () => {
    state.user = { role: "owner" };
    state.error = { message: "down" };
    expect((await GET()).status).toBe(503);
  });
});
```

- [ ] **Step 2: Testin başarısız olduğunu doğrula**

Run: `npx vitest run tests/api/panel-agents.test.ts`
Expected: FAIL with "Failed to resolve import "@/app/api/panel/agents/route""

- [ ] **Step 3: Handler'ı yaz**

`src/app/api/panel/agents/route.ts`:
```ts
import { NextResponse } from "next/server";
import { userWithRole } from "@/lib/auth/dal";
import { INTERNAL_ROLES } from "@/lib/auth/access";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const noStore = { "Cache-Control": "no-store" };

export async function GET() {
  // 404, not 403: callers without staff access should not learn this endpoint exists.
  const user = await userWithRole(INTERNAL_ROLES);
  if (!user) return NextResponse.json({ error: "not_found" }, { status: 404, headers: noStore });

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("agents")
    .select("id, name, title, mascot_key, desk_slot, status")
    .order("desk_slot");
  if (error) return NextResponse.json({ error: "unavailable" }, { status: 503, headers: noStore });

  return NextResponse.json({ agents: data }, { headers: noStore });
}
```

- [ ] **Step 4: Testlerin geçtiğini doğrula**

Run: `npm test && npm run typecheck`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/app/api/panel tests/api
git commit -m "feat(api): add staff-only agents endpoint"
```

---

### Task 8: Giriş, çıkış ve şifre sıfırlama isteği

**Files:**
- Create: `src/lib/auth/actions.ts`, `src/app/(panel)/layout.tsx`, `src/app/(panel)/giris/page.tsx`, `src/app/(panel)/giris/login-form.tsx`, `src/app/(panel)/giris/reset-form.tsx`, `src/components/panel/form-message.tsx`
- Test: `tests/auth/actions.test.ts`

**Interfaces:**
- Consumes: `createSupabaseServerClient`, `isSupabaseConfigured`, `getCurrentUser`, `safeNext`, `panelHomeFor`, `absoluteUrl` (`src/lib/site-config.ts`).
- Produces:
  - `type FormState = { error?: string; notice?: string }`
  - `signIn(prev: FormState, formData: FormData): Promise<FormState>` (form alanları `email`, `password`, `next`)
  - `signOut(): Promise<void>`
  - `requestPasswordReset(prev: FormState, formData: FormData): Promise<FormState>` (form alanı `email`)
  - `FormMessage({ state }: { state: FormState })`

- [ ] **Step 1: Başarısız testleri yaz**

`tests/auth/actions.test.ts`:
```ts
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  signInError: null as null | { message: string },
  profile: null as null | { role: string },
  signOut: vi.fn(async () => ({ error: null })),
  reset: vi.fn(async () => ({ error: null })),
}));
vi.mock("next/navigation", () => ({ redirect: vi.fn((to: string) => { throw new Error(`REDIRECT ${to}`); }) }));
vi.mock("@/lib/supabase/env", () => ({ isSupabaseConfigured: () => true }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: {
      signInWithPassword: async () => ({ data: { user: state.signInError ? null : { id: "u1" } }, error: state.signInError }),
      signOut: state.signOut,
      resetPasswordForEmail: state.reset,
    },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: state.profile }) }) }) }),
  }),
}));

import { requestPasswordReset, signIn } from "@/lib/auth/actions";

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
};

describe("signIn", () => {
  beforeEach(() => {
    state.signInError = null;
    state.profile = { role: "team" };
    state.signOut.mockClear();
  });

  it("asks for both fields", async () => {
    expect(await signIn({}, form({ email: "", password: "" }))).toEqual({ error: "E-posta ve şifre gerekli." });
  });

  it("gives one generic message for wrong credentials", async () => {
    state.signInError = { message: "Invalid login credentials" };
    expect(await signIn({}, form({ email: "a@b.test", password: "x" }))).toEqual({ error: "E-posta veya şifre hatalı." });
  });

  it("signs out accounts that have no panel profile", async () => {
    state.profile = null;
    expect(await signIn({}, form({ email: "a@b.test", password: "x" }))).toEqual({ error: "Bu hesap panele tanımlı değil." });
    expect(state.signOut).toHaveBeenCalled();
  });

  it("redirects to a safe next path", async () => {
    await expect(signIn({}, form({ email: "a@b.test", password: "x", next: "/panel/agents" }))).rejects.toThrow("REDIRECT /panel/agents");
  });

  it("ignores an off-site next path", async () => {
    await expect(signIn({}, form({ email: "a@b.test", password: "x", next: "//evil.com" }))).rejects.toThrow("REDIRECT /panel");
  });
});

describe("requestPasswordReset", () => {
  it("answers the same way whether or not the account exists", async () => {
    state.reset.mockResolvedValueOnce({ error: { message: "User not found" } } as never);
    const a = await requestPasswordReset({}, form({ email: "nobody@b.test" }));
    const b = await requestPasswordReset({}, form({ email: "team@orkeflow.test" }));
    expect(a).toEqual(b);
    expect(a.notice).toBe("Bu adrese kayıtlı bir hesap varsa sıfırlama bağlantısı gönderildi.");
  });
});
```

- [ ] **Step 2: Testlerin başarısız olduğunu doğrula**

Run: `npx vitest run tests/auth/actions.test.ts`
Expected: FAIL with "Failed to resolve import "@/lib/auth/actions""

- [ ] **Step 3: Action'ları yaz**

`src/lib/auth/actions.ts`:
```ts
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
```

- [ ] **Step 4: Testlerin geçtiğini doğrula**

Run: `npx vitest run tests/auth/actions.test.ts`
Expected: PASS (6 test)

- [ ] **Step 5: Panel grubu layout'u, mesaj bileşeni ve giriş sayfası**

`src/app/(panel)/layout.tsx`:
```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Panel",
  robots: { index: false, follow: false },
};

export default function PanelGroupLayout({ children }: LayoutProps<"/giris">) {
  return children;
}
```
Not: `LayoutProps<"/giris">` için `next typegen` bu route grubunun layout yolunu tanımalı. Typecheck hata verirse tipi `{ children: React.ReactNode }` olarak yaz.

`src/components/panel/form-message.tsx`:
```tsx
import type { FormState } from "@/lib/auth/actions";

export function FormMessage({ state }: { state: FormState }) {
  if (state.error) return <p role="alert" className="field-error">{state.error}</p>;
  if (state.notice) return <p role="status" className="field-hint">{state.notice}</p>;
  return null;
}
```

`src/app/(panel)/giris/login-form.tsx`:
```tsx
"use client";

import { useActionState } from "react";
import { signIn, type FormState } from "@/lib/auth/actions";
import { FormMessage } from "@/components/panel/form-message";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(signIn, {});
  return (
    <form action={action} className="grid gap-5">
      <input type="hidden" name="next" value={next} />
      <div className="grid gap-2">
        <label htmlFor="email" className="field-label">E-posta</label>
        <input id="email" name="email" type="email" autoComplete="username" required className="field-input" />
      </div>
      <div className="grid gap-2">
        <label htmlFor="password" className="field-label">Şifre</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="field-input" />
      </div>
      <FormMessage state={state} />
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Giriş yapılıyor…" : "Giriş yap"}
      </button>
    </form>
  );
}
```

`src/app/(panel)/giris/reset-form.tsx`:
```tsx
"use client";

import { useActionState } from "react";
import { requestPasswordReset, type FormState } from "@/lib/auth/actions";
import { FormMessage } from "@/components/panel/form-message";

export function ResetForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(requestPasswordReset, {});
  return (
    <details className="mt-8 border-t border-rule pt-6">
      <summary className="cursor-pointer text-mute">Şifremi unuttum</summary>
      <form action={action} className="mt-4 grid gap-4">
        <div className="grid gap-2">
          <label htmlFor="reset-email" className="field-label">E-posta</label>
          <input id="reset-email" name="email" type="email" autoComplete="email" required className="field-input" />
        </div>
        <FormMessage state={state} />
        <button type="submit" className="btn btn-ghost btn-sm" disabled={pending}>Sıfırlama bağlantısı gönder</button>
      </form>
    </details>
  );
}
```

`src/app/(panel)/giris/page.tsx`:
```tsx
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
```
`BrandLogo` bir link render ediyorsa (`src/components/brand-logo.tsx` içinde kontrol et) ve ana sayfaya gidiyorsa olduğu gibi kalsın.

- [ ] **Step 6: Elle doğrula**

Run: `npm run typecheck && npm run lint`
Expected: hatasız.

`npm run dev` açıkken:
- `http://localhost:3000/giris` adresinde form görünür. `client@orkeflow.test` ile yanlış şifre girilince "E-posta veya şifre hatalı." mesajı çıkar.
- `.env.local` geçici olarak `NEXT_PUBLIC_SUPABASE_URL` olmadan çalıştırılırsa `/giris` "Panel henüz yapılandırılmadı." gösterir ve `/` normal açılır.

- [ ] **Step 7: Commit**

```bash
git add src/lib/auth/actions.ts "src/app/(panel)" src/components/panel/form-message.tsx tests/auth/actions.test.ts
git commit -m "feat(auth): add login, logout and password reset request"
```

---

### Task 9: Panel kabuğu, rol yönlendirmesi ve korumalı sayfalar

**Files:**
- Create: `src/app/(panel)/panel/layout.tsx`, `src/app/(panel)/panel/page.tsx`, `src/app/(panel)/panel/not-found.tsx`, `src/app/(panel)/panel/agents/page.tsx`, `src/app/(panel)/panel/musteri/page.tsx`, `src/components/panel/panel-nav.tsx`

**Interfaces:**
- Consumes: `requireUser`, `requireRole`, `panelNavFor`, `panelHomeFor`, `INTERNAL_ROLES`, `signOut`, `isActivePath` (`src/lib/navigation.ts`), `BrandLogo`.
- Produces: `PanelNav({ items }: { items: NavItem[] })`. Alt proje 2 `agents/page.tsx`'in, Alt proje 3 `musteri/page.tsx`'in içeriğini değiştirir; ikisi de ilk satırdaki `requireRole` çağrısını korur.

- [ ] **Step 1: Kabuk ve navigasyon**

`src/components/panel/panel-nav.tsx`:
```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/lib/auth/access";
import { isActivePath } from "@/lib/navigation";

// Receives only the links the server allowed for this role.
export function PanelNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <ul className="grid gap-1">
      {items.map((item) => {
        const active = isActivePath(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`block rounded-[4px] px-3 py-2 ${active ? "bg-surface text-ink" : "text-mute hover:text-ink"}`}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
```

`src/app/(panel)/panel/layout.tsx`:
```tsx
import { BrandLogo } from "@/components/brand-logo";
import { PanelNav } from "@/components/panel/panel-nav";
import { requireUser } from "@/lib/auth/dal";
import { panelNavFor } from "@/lib/auth/access";
import { signOut } from "@/lib/auth/actions";

const ROLE_LABEL = { owner: "Ajans sahibi", team: "Ekip", client: "Müşteri" } as const;

// Builds the shell only. Every page repeats its own role check: layouts do not re-run on navigation.
export default async function PanelLayout({ children }: LayoutProps<"/panel">) {
  const user = await requireUser();
  return (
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
  );
}
```

`src/app/(panel)/panel/page.tsx`:
```tsx
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/dal";
import { panelHomeFor } from "@/lib/auth/redirects";

export default async function PanelHome() {
  const user = await requireUser();
  redirect(panelHomeFor(user.role));
}
```

`src/app/(panel)/panel/not-found.tsx`:
```tsx
import Link from "next/link";

export default function PanelNotFound() {
  return (
    <section aria-labelledby="panel-bulunamadi">
      <h1 id="panel-bulunamadi" className="t-h2">Sayfa bulunamadı.</h1>
      <p className="t-lead mt-4 text-mute">Aradığınız sayfa yok ya da hesabınıza açık değil.</p>
      <Link href="/panel" className="btn btn-ghost btn-sm mt-6">Panele dön</Link>
    </section>
  );
}
```

- [ ] **Step 2: Rol korumalı sayfalar (Alt proje 2 ve 3 bunların içeriğini değiştirecek)**

`src/app/(panel)/panel/agents/page.tsx`:
```tsx
import { requireRole } from "@/lib/auth/dal";
import { INTERNAL_ROLES } from "@/lib/auth/access";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata = { title: "Agents" };

export default async function AgentsPage() {
  await requireRole(INTERNAL_ROLES, "/panel/agents");
  const supabase = await createSupabaseServerClient();
  const { data: agents } = await supabase.from("agents").select("id, name, title, status").order("desk_slot");

  return (
    <section aria-labelledby="agents-baslik">
      <h1 id="agents-baslik" className="t-h2">Agents</h1>
      <ul className="mt-6 grid gap-2">
        {(agents ?? []).map((agent) => (
          <li key={agent.id} className="text-ink">
            {agent.name} <span className="text-mute">· {agent.title} · {agent.status}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
```

`src/app/(panel)/panel/musteri/page.tsx`:
```tsx
import { requireRole } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata = { title: "Projelerim" };

export default async function ClientPage() {
  const user = await requireRole(["client"], "/panel/musteri");
  const supabase = await createSupabaseServerClient();
  // RLS already limits rows to the client's organisation; the filter states the intent in code too.
  const { data: projects } = await supabase
    .from("projects")
    .select("id, name, status")
    .eq("org_id", user.orgId!)
    .order("created_at");

  return (
    <section aria-labelledby="projeler-baslik">
      <h1 id="projeler-baslik" className="t-h2">Projelerim</h1>
      <ul className="mt-6 grid gap-2">
        {(projects ?? []).map((project) => (
          <li key={project.id} className="text-ink">{project.name}</li>
        ))}
      </ul>
    </section>
  );
}
```

- [ ] **Step 3: Elle doğrula**

Run: `npm run typecheck && npm run lint && npm run build`
Expected: hatasız. Build çıktısında `/panel`, `/panel/agents`, `/panel/musteri`, `/giris` ve `ƒ Proxy (Middleware)` satırı görünür.

`npm run dev` ile:
- `client@orkeflow.test` girişi → `/panel/musteri`. Menüde yalnızca "Projelerim" var. Liste "Destek otomasyonu"; "B firması gizli projesi" görünmez.
- Aynı oturumla `/panel/agents` → panel 404 sayfası.
- `team@orkeflow.test` → `/panel/agents` ve 8 ajan. `/panel/musteri` → 404.

- [ ] **Step 4: Commit**

```bash
git add "src/app/(panel)/panel" src/components/panel/panel-nav.tsx
git commit -m "feat(panel): add role-based panel shell and guarded pages"
```

---

### Task 10: Ekip yönetimi (yalnızca owner): davet ve rol değiştirme

**Files:**
- Create: `src/lib/team/validation.ts`, `src/lib/team/actions.ts`, `src/app/(panel)/panel/ekip/page.tsx`, `src/app/(panel)/panel/ekip/invite-form.tsx`, `src/app/(panel)/panel/ekip/role-form.tsx`
- Test: `tests/team/validation.test.ts`, `tests/team/actions.test.ts`

**Interfaces:**
- Consumes: `userWithRole`, `requireRole`, `createSupabaseAdminClient`, `createSupabaseServerClient`, `isRole`, `Role`, `FormState`, `FormMessage`, `absoluteUrl`.
- Produces:
  - `type InviteInput = { email: string; fullName: string; role: Role; orgId: string | null; newOrgName: string | null }`
  - `type RoleChangeInput = { userId: string; role: Role; orgId: string | null }`
  - `type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }`
  - `parseInvite(fd: FormData): Parsed<InviteInput>`; `parseRoleChange(fd: FormData): Parsed<RoleChangeInput>`
  - `inviteMember(prev: FormState, fd: FormData): Promise<FormState>`; `changeMemberRole(prev: FormState, fd: FormData): Promise<FormState>`

- [ ] **Step 1: Doğrulama için başarısız testleri yaz**

`tests/team/validation.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { parseInvite, parseRoleChange } from "@/lib/team/validation";

const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
const ORG = "00000000-0000-4000-8000-00000000000a";
const USER = "11111111-1111-4111-8111-111111111111";

describe("parseInvite", () => {
  it("accepts a team member without an organisation", () => {
    expect(parseInvite(fd({ email: " Ali@Firma.com ", fullName: "Ali", role: "team" }))).toEqual({
      ok: true, value: { email: "ali@firma.com", fullName: "Ali", role: "team", orgId: null, newOrgName: null },
    });
  });
  it("accepts a client with an existing organisation", () => {
    const r = parseInvite(fd({ email: "a@b.co", fullName: "A", role: "client", orgId: ORG }));
    expect(r).toMatchObject({ ok: true, value: { orgId: ORG, newOrgName: null } });
  });
  it("accepts a client with a new organisation name", () => {
    const r = parseInvite(fd({ email: "a@b.co", fullName: "A", role: "client", orgId: "new", newOrgName: "Yeni Ltd" }));
    expect(r).toMatchObject({ ok: true, value: { orgId: null, newOrgName: "Yeni Ltd" } });
  });
  it.each([
    [{ email: "bad", fullName: "A", role: "team" }, "Geçerli bir e-posta girin."],
    [{ email: "a@b.co", fullName: "", role: "team" }, "Ad soyad gerekli (en fazla 120 karakter)."],
    [{ email: "a@b.co", fullName: "A", role: "admin" }, "Geçersiz rol."],
    [{ email: "a@b.co", fullName: "A", role: "client" }, "Müşteri için bir organizasyon seçin."],
    [{ email: "a@b.co", fullName: "A", role: "client", orgId: "new", newOrgName: " " }, "Yeni organizasyon adı gerekli."],
    [{ email: "a@b.co", fullName: "A", role: "client", orgId: "not-a-uuid" }, "Müşteri için bir organizasyon seçin."],
  ])("rejects %j", (input, error) => {
    expect(parseInvite(fd(input))).toEqual({ ok: false, error });
  });
  it("drops the organisation for staff roles", () => {
    expect(parseInvite(fd({ email: "a@b.co", fullName: "A", role: "owner", orgId: ORG }))).toMatchObject({ ok: true, value: { orgId: null } });
  });
});

describe("parseRoleChange", () => {
  it("accepts a staff role", () => {
    expect(parseRoleChange(fd({ userId: USER, role: "team" }))).toEqual({ ok: true, value: { userId: USER, role: "team", orgId: null } });
  });
  it("requires an organisation for clients", () => {
    expect(parseRoleChange(fd({ userId: USER, role: "client" }))).toEqual({ ok: false, error: "Müşteri için bir organizasyon seçin." });
  });
  it("rejects a malformed user id", () => {
    expect(parseRoleChange(fd({ userId: "x", role: "team" }))).toEqual({ ok: false, error: "Geçersiz kullanıcı." });
  });
});
```

- [ ] **Step 2: Testlerin başarısız olduğunu doğrula**

Run: `npx vitest run tests/team/validation.test.ts`
Expected: FAIL with "Failed to resolve import "@/lib/team/validation""

- [ ] **Step 3: Doğrulamayı yaz**

`src/lib/team/validation.ts`:
```ts
import { isRole, type Role } from "@/lib/auth/access";

export type InviteInput = { email: string; fullName: string; role: Role; orgId: string | null; newOrgName: string | null };
export type RoleChangeInput = { userId: string; role: Role; orgId: string | null };
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const text = (fd: FormData, name: string) => String(fd.get(name) ?? "").trim();

type OrgChoice = Parsed<{ orgId: string | null; newOrgName: string | null }>;

// Clients need exactly one organisation (existing id or "new" + name); staff never get one.
function parseOrg(fd: FormData, role: Role, allowNew: boolean): OrgChoice {
  if (role !== "client") return { ok: true, value: { orgId: null, newOrgName: null } };
  const orgId = text(fd, "orgId");
  if (allowNew && orgId === "new") {
    const name = text(fd, "newOrgName");
    if (!name || name.length > 120) return { ok: false, error: "Yeni organizasyon adı gerekli." };
    return { ok: true, value: { orgId: null, newOrgName: name } };
  }
  if (!UUID.test(orgId)) return { ok: false, error: "Müşteri için bir organizasyon seçin." };
  return { ok: true, value: { orgId, newOrgName: null } };
}

export function parseInvite(fd: FormData): Parsed<InviteInput> {
  const email = text(fd, "email").toLowerCase();
  const fullName = text(fd, "fullName");
  const role = text(fd, "role");
  if (!EMAIL.test(email) || email.length > 254) return { ok: false, error: "Geçerli bir e-posta girin." };
  if (!fullName || fullName.length > 120) return { ok: false, error: "Ad soyad gerekli (en fazla 120 karakter)." };
  if (!isRole(role)) return { ok: false, error: "Geçersiz rol." };
  const org = parseOrg(fd, role, true);
  if (!org.ok) return org;
  return { ok: true, value: { email, fullName, role, ...org.value } };
}

export function parseRoleChange(fd: FormData): Parsed<RoleChangeInput> {
  const userId = text(fd, "userId");
  const role = text(fd, "role");
  if (!UUID.test(userId)) return { ok: false, error: "Geçersiz kullanıcı." };
  if (!isRole(role)) return { ok: false, error: "Geçersiz rol." };
  const org = parseOrg(fd, role, false);
  if (!org.ok) return org;
  return { ok: true, value: { userId, role, orgId: org.value.orgId } };
}
```

- [ ] **Step 4: Doğrulama testlerinin geçtiğini doğrula**

Run: `npx vitest run tests/team/validation.test.ts`
Expected: PASS

- [ ] **Step 5: Action'lar için başarısız testleri yaz**

`tests/team/actions.test.ts`:
```ts
import { beforeEach, describe, expect, it, vi } from "vitest";

const s = vi.hoisted(() => ({
  user: null as null | { id: string; role: string },
  invite: vi.fn(),
  deleteUser: vi.fn(async () => ({ error: null })),
  profileInsert: vi.fn(),
  orgInsert: vi.fn(),
  roleUpdate: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/dal", () => ({ userWithRole: vi.fn(async () => s.user) }));
vi.mock("@/lib/site-config", () => ({ absoluteUrl: (p: string) => `http://localhost:3000${p}` }));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    auth: { admin: { inviteUserByEmail: s.invite, deleteUser: s.deleteUser } },
    from: (table: string) => table === "organizations"
      ? { insert: () => ({ select: () => ({ single: s.orgInsert }) }) }
      : { insert: s.profileInsert },
  }),
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    from: () => ({ update: () => ({ eq: () => ({ select: s.roleUpdate }) }) }),
  }),
}));

import { changeMemberRole, inviteMember } from "@/lib/team/actions";

const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
const OWNER = { id: "00000000-0000-4000-8000-000000000001", role: "owner" };
const OTHER = "11111111-1111-4111-8111-111111111111";

describe("inviteMember", () => {
  beforeEach(() => {
    s.user = OWNER;
    s.invite.mockReset().mockResolvedValue({ data: { user: { id: OTHER } }, error: null });
    s.profileInsert.mockReset().mockResolvedValue({ error: null });
    s.orgInsert.mockReset().mockResolvedValue({ data: { id: "00000000-0000-4000-8000-00000000000c" }, error: null });
    s.deleteUser.mockClear();
  });

  it("refuses non-owners without touching Supabase", async () => {
    s.user = null;
    expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }))).toEqual({ error: "Bu işlem için yetkiniz yok." });
    expect(s.invite).not.toHaveBeenCalled();
  });

  it("returns validation errors", async () => {
    expect(await inviteMember({}, fd({ email: "x", fullName: "A", role: "team" }))).toEqual({ error: "Geçerli bir e-posta girin." });
  });

  it("invites and creates the profile", async () => {
    expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }))).toEqual({ notice: "Davet gönderildi: a@b.co" });
    expect(s.invite).toHaveBeenCalledWith("a@b.co", { redirectTo: "http://localhost:3000/auth/confirm" });
    expect(s.profileInsert).toHaveBeenCalledWith({ id: OTHER, email: "a@b.co", full_name: "A", role: "team", org_id: null });
  });

  it("creates a new organisation for a client when asked", async () => {
    await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "client", orgId: "new", newOrgName: "Yeni Ltd" }));
    expect(s.profileInsert).toHaveBeenCalledWith(expect.objectContaining({ org_id: "00000000-0000-4000-8000-00000000000c" }));
  });

  it("reports an already registered email", async () => {
    s.invite.mockResolvedValue({ data: { user: null }, error: { message: "A user with this email address has already been registered" } });
    expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }))).toEqual({ error: "Bu e-posta zaten kayıtlı." });
  });

  it("removes the auth user when the profile cannot be created", async () => {
    s.profileInsert.mockResolvedValue({ error: { message: "violates check constraint" } });
    expect(await inviteMember({}, fd({ email: "a@b.co", fullName: "A", role: "team" }))).toEqual({ error: "Davet tamamlanamadı, tekrar deneyin." });
    expect(s.deleteUser).toHaveBeenCalledWith(OTHER);
  });
});

describe("changeMemberRole", () => {
  beforeEach(() => {
    s.user = OWNER;
    s.roleUpdate.mockReset().mockResolvedValue({ data: [{ id: OTHER }], error: null });
  });

  it("refuses non-owners", async () => {
    s.user = null;
    expect(await changeMemberRole({}, fd({ userId: OTHER, role: "team" }))).toEqual({ error: "Bu işlem için yetkiniz yok." });
    expect(s.roleUpdate).not.toHaveBeenCalled();
  });

  it("refuses to change the owner's own role", async () => {
    expect(await changeMemberRole({}, fd({ userId: OWNER.id, role: "team" }))).toEqual({ error: "Kendi rolünüzü değiştiremezsiniz." });
  });

  it("updates another member", async () => {
    expect(await changeMemberRole({}, fd({ userId: OTHER, role: "team" }))).toEqual({ notice: "Rol güncellendi." });
  });

  it("reports when nothing was updated", async () => {
    s.roleUpdate.mockResolvedValue({ data: [], error: null });
    expect(await changeMemberRole({}, fd({ userId: OTHER, role: "team" }))).toEqual({ error: "Rol güncellenemedi." });
  });
});
```

- [ ] **Step 6: Testlerin başarısız olduğunu doğrula**

Run: `npx vitest run tests/team/actions.test.ts`
Expected: FAIL with "Failed to resolve import "@/lib/team/actions""

- [ ] **Step 7: Action'ları yaz**

`src/lib/team/actions.ts`:
```ts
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

  // Runs as the owner, so the profiles_owner_update policy is enforced as well.
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("profiles").update({ role, org_id: orgId }).eq("id", userId).select("id");
  if (error || !data?.length) return { error: "Rol güncellenemedi." };

  revalidatePath("/panel/ekip");
  return { notice: "Rol güncellendi." };
}
```

- [ ] **Step 8: Testlerin geçtiğini doğrula**

Run: `npm test`
Expected: PASS

- [ ] **Step 9: Ekip sayfası ve formlar**

`src/app/(panel)/panel/ekip/invite-form.tsx`:
```tsx
"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/lib/auth/actions";
import { inviteMember } from "@/lib/team/actions";
import { FormMessage } from "@/components/panel/form-message";

type Org = { id: string; name: string };

export function InviteForm({ orgs }: { orgs: Org[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(inviteMember, {});
  const [role, setRole] = useState("team");
  const [orgId, setOrgId] = useState(orgs[0]?.id ?? "new");
  return (
    <form action={action} className="grid max-w-md gap-4">
      <div className="grid gap-2">
        <label htmlFor="inv-email" className="field-label">E-posta</label>
        <input id="inv-email" name="email" type="email" required className="field-input" />
      </div>
      <div className="grid gap-2">
        <label htmlFor="inv-name" className="field-label">Ad soyad</label>
        <input id="inv-name" name="fullName" required maxLength={120} className="field-input" />
      </div>
      <div className="grid gap-2">
        <label htmlFor="inv-role" className="field-label">Rol</label>
        <select id="inv-role" name="role" value={role} onChange={(e) => setRole(e.target.value)} className="field-input">
          <option value="team">Ekip</option>
          <option value="owner">Ajans sahibi</option>
          <option value="client">Müşteri</option>
        </select>
      </div>
      {role === "client" && (
        <>
          <div className="grid gap-2">
            <label htmlFor="inv-org" className="field-label">Organizasyon</label>
            <select id="inv-org" name="orgId" value={orgId} onChange={(e) => setOrgId(e.target.value)} className="field-input">
              {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              <option value="new">+ Yeni organizasyon</option>
            </select>
          </div>
          {orgId === "new" && (
            <div className="grid gap-2">
              <label htmlFor="inv-neworg" className="field-label">Yeni organizasyon adı</label>
              <input id="inv-neworg" name="newOrgName" required maxLength={120} className="field-input" />
            </div>
          )}
        </>
      )}
      <FormMessage state={state} />
      <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>Davet gönder</button>
    </form>
  );
}
```

`src/app/(panel)/panel/ekip/role-form.tsx`:
```tsx
"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/lib/auth/actions";
import { changeMemberRole } from "@/lib/team/actions";
import { FormMessage } from "@/components/panel/form-message";

type Org = { id: string; name: string };

export function RoleForm({ userId, role, orgId, orgs }: { userId: string; role: string; orgId: string | null; orgs: Org[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(changeMemberRole, {});
  const [nextRole, setNextRole] = useState(role);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="userId" value={userId} />
      <label className="sr-only" htmlFor={`role-${userId}`}>Rol</label>
      <select id={`role-${userId}`} name="role" value={nextRole} onChange={(e) => setNextRole(e.target.value)} className="field-input w-auto">
        <option value="owner">Ajans sahibi</option>
        <option value="team">Ekip</option>
        <option value="client">Müşteri</option>
      </select>
      {nextRole === "client" && (
        <>
          <label className="sr-only" htmlFor={`org-${userId}`}>Organizasyon</label>
          <select id={`org-${userId}`} name="orgId" defaultValue={orgId ?? orgs[0]?.id} className="field-input w-auto">
            {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </>
      )}
      <button type="submit" className="btn btn-ghost btn-sm" disabled={pending}>Kaydet</button>
      <FormMessage state={state} />
    </form>
  );
}
```

`src/app/(panel)/panel/ekip/page.tsx`:
```tsx
import { requireRole } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { InviteForm } from "./invite-form";
import { RoleForm } from "./role-form";

export const metadata = { title: "Ekip" };

export default async function TeamPage() {
  const owner = await requireRole(["owner"], "/panel/ekip");
  const supabase = await createSupabaseServerClient();
  const [{ data: people }, { data: orgs }] = await Promise.all([
    supabase.from("profiles").select("id, email, full_name, role, org_id").order("created_at"),
    supabase.from("organizations").select("id, name").order("name"),
  ]);
  const orgName = new Map((orgs ?? []).map((o) => [o.id, o.name]));

  return (
    <div className="grid gap-12">
      <section aria-labelledby="ekip-baslik">
        <h1 id="ekip-baslik" className="t-h2">Ekip ve müşteriler</h1>
        <ul className="mt-6 grid gap-4">
          {(people ?? []).map((p) => (
            <li key={p.id} className="grid gap-2 border-b border-rule pb-4">
              <p className="text-ink">
                {p.full_name || p.email} <span className="text-mute">· {p.email}{p.org_id ? ` · ${orgName.get(p.org_id)}` : ""}</span>
              </p>
              {p.id === owner.id ? (
                <p className="text-mute">Siz (rolünüz buradan değiştirilemez)</p>
              ) : (
                <RoleForm userId={p.id} role={p.role} orgId={p.org_id} orgs={orgs ?? []} />
              )}
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="davet-baslik">
        <h2 id="davet-baslik" className="t-h3">Davet gönder</h2>
        <div className="mt-6">
          <InviteForm orgs={orgs ?? []} />
        </div>
      </section>
    </div>
  );
}
```

- [ ] **Step 10: Doğrula**

Run: `npm run typecheck && npm run lint && npm test`
Expected: hatasız, PASS.

`npm run dev` ile: `owner@orkeflow.test` → menüde "Ekip" görünür, `/panel/ekip` 4 kişiyi listeler. `team@orkeflow.test` → menüde "Ekip" yok, `/panel/ekip` 404.

- [ ] **Step 11: Commit**

```bash
git add src/lib/team "src/app/(panel)/panel/ekip" tests/team
git commit -m "feat(panel): let the owner invite members and change roles"
```

---

### Task 11: Davet/sıfırlama bağlantısı ve şifre belirleme

**Files:**
- Create: `src/app/auth/confirm/route.ts`, `src/app/(panel)/panel/sifre/page.tsx`, `src/app/(panel)/panel/sifre/password-form.tsx`
- Modify: `src/lib/auth/actions.ts` (`setPassword` eklenir)
- Test: `tests/auth/confirm.test.ts`, `tests/auth/actions.test.ts` (ek testler)

**Interfaces:**
- Consumes: `createSupabaseServerClient`, `safeNext`, `getCurrentUser`, `panelHomeFor`, `requireUser`.
- Produces: `GET /auth/confirm?token_hash&type&next`; `setPassword(prev: FormState, fd: FormData): Promise<FormState>` (alanlar `password`, `confirm`).

- [ ] **Step 1: Başarısız testleri yaz**

`tests/auth/confirm.test.ts`:
```ts
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const s = vi.hoisted(() => ({ verifyOtp: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { verifyOtp: s.verifyOtp } }),
}));

import { GET } from "@/app/auth/confirm/route";

const req = (qs: string) => new NextRequest(new URL(`/auth/confirm?${qs}`, "http://localhost:3000"));

describe("GET /auth/confirm", () => {
  beforeEach(() => s.verifyOtp.mockReset().mockResolvedValue({ error: null }));

  it("verifies an invite and continues to the password page", async () => {
    const res = await GET(req("token_hash=abc&type=invite&next=/panel/sifre"));
    expect(s.verifyOtp).toHaveBeenCalledWith({ type: "invite", token_hash: "abc" });
    expect(res.headers.get("location")).toBe("http://localhost:3000/panel/sifre");
  });

  it("never follows an off-site next", async () => {
    const res = await GET(req("token_hash=abc&type=recovery&next=//evil.com"));
    expect(res.headers.get("location")).toBe("http://localhost:3000/panel");
  });

  it.each(["token_hash=abc&type=signup", "type=invite", "token_hash=abc&type=magiclink"])("rejects %s", async (qs) => {
    const res = await GET(req(qs));
    expect(res.headers.get("location")).toBe("http://localhost:3000/giris?error=link");
    expect(s.verifyOtp).not.toHaveBeenCalled();
  });

  it("sends expired links back to the login page", async () => {
    s.verifyOtp.mockResolvedValue({ error: { message: "expired" } });
    const res = await GET(req("token_hash=abc&type=invite"));
    expect(res.headers.get("location")).toBe("http://localhost:3000/giris?error=link");
  });
});
```

`tests/auth/actions.test.ts` dosyasına ekle. `actions.ts` artık `dal.ts`'i de import ettiği için `next/navigation` mock'una `notFound: vi.fn(() => { throw new Error("NOT_FOUND"); })` eklenir. Mevcut `createSupabaseServerClient` mock'unun `auth` nesnesine `updateUser: state.updateUser` ve `getUser: async () => ({ data: { user: { id: "u1" } } })` eklenir; `state` nesnesine `updateUser: vi.fn(async () => ({ error: null }))` eklenir. Dosyanın sonuna:
```ts
import { setPassword } from "@/lib/auth/actions";

describe("setPassword", () => {
  beforeEach(() => { state.profile = { role: "client" }; state.updateUser.mockClear(); });

  it("requires at least 12 characters", async () => {
    expect(await setPassword({}, form({ password: "kisa", confirm: "kisa" }))).toEqual({ error: "Şifre en az 12 karakter olmalı." });
  });

  it("requires both entries to match", async () => {
    expect(await setPassword({}, form({ password: "uzun-bir-sifre-1", confirm: "uzun-bir-sifre-2" }))).toEqual({ error: "Şifreler eşleşmiyor." });
  });

  it("updates the password and opens the user's panel home", async () => {
    await expect(setPassword({}, form({ password: "uzun-bir-sifre-1", confirm: "uzun-bir-sifre-1" }))).rejects.toThrow("REDIRECT /panel/musteri");
    expect(state.updateUser).toHaveBeenCalledWith({ password: "uzun-bir-sifre-1" });
  });
});
```

- [ ] **Step 2: Testlerin başarısız olduğunu doğrula**

Run: `npx vitest run tests/auth/confirm.test.ts tests/auth/actions.test.ts`
Expected: FAIL ("Failed to resolve import "@/app/auth/confirm/route"" ve "setPassword is not a function")

- [ ] **Step 3: Route ve action'ı yaz**

`src/app/auth/confirm/route.ts`:
```ts
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth/redirects";

// Only the flows this panel sends emails for. Public signup is disabled in Supabase.
const TYPES = new Set(["invite", "recovery"] as const);
type LinkType = "invite" | "recovery";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash");
  const type = params.get("type");
  const failed = NextResponse.redirect(new URL("/giris?error=link", request.url));
  if (!tokenHash || !TYPES.has(type as LinkType)) return failed;

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.verifyOtp({ type: type as LinkType, token_hash: tokenHash });
  if (error) return failed;

  return NextResponse.redirect(new URL(safeNext(params.get("next")), request.url));
}
```

`src/lib/auth/actions.ts` dosyasının sonuna ekle (importlara `panelHomeFor` ve `getCurrentUser` eklenir: `import { panelHomeFor, safeNext } from "./redirects";` ve `import { getCurrentUser } from "./dal";`):
```ts
export async function setPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Oturum bulunamadı. Bağlantıyı yeniden açın." };
  const password = String(formData.get("password") ?? "");
  if (password.length < 12) return { error: "Şifre en az 12 karakter olmalı." };
  if (password !== String(formData.get("confirm") ?? "")) return { error: "Şifreler eşleşmiyor." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "Şifre kaydedilemedi, tekrar deneyin." };
  redirect(panelHomeFor(user.role));
}
```
`tests/auth/actions.test.ts` içinde `getCurrentUser` gerçek DAL'dan gelir. DAL, mock'lanmış `createSupabaseServerClient`'ı ve `from().select().eq().maybeSingle()` zincirini kullanır. Bu yüzden `state.profile` değerine `{ email: "u@x.test", full_name: "U", role: "client", org_id: "o1" }` gibi tam bir satır verilir (`setPassword` testinin `beforeEach` bloğunda).

- [ ] **Step 4: Şifre sayfası**

`src/app/(panel)/panel/sifre/password-form.tsx`:
```tsx
"use client";

import { useActionState } from "react";
import { setPassword, type FormState } from "@/lib/auth/actions";
import { FormMessage } from "@/components/panel/form-message";

export function PasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(setPassword, {});
  return (
    <form action={action} className="grid max-w-sm gap-4">
      <div className="grid gap-2">
        <label htmlFor="pw" className="field-label">Yeni şifre</label>
        <input id="pw" name="password" type="password" autoComplete="new-password" minLength={12} required className="field-input" />
        <p className="field-hint">En az 12 karakter.</p>
      </div>
      <div className="grid gap-2">
        <label htmlFor="pw2" className="field-label">Yeni şifre (tekrar)</label>
        <input id="pw2" name="confirm" type="password" autoComplete="new-password" minLength={12} required className="field-input" />
      </div>
      <FormMessage state={state} />
      <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>Şifreyi kaydet</button>
    </form>
  );
}
```

`src/app/(panel)/panel/sifre/page.tsx`:
```tsx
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
```

`src/lib/auth/access.ts` içindeki `NAV` haritasında her rolün listesinin sonuna `{ href: "/panel/sifre", label: "Şifre" }` eklenir. `tests/auth/access.test.ts` içindeki beklentiler buna göre güncellenir: client `["/panel/musteri", "/panel/sifre"]`, team `["/panel/agents", "/panel/sifre"]`, owner `["/panel/agents", "/panel/ekip", "/panel/sifre"]`.

- [ ] **Step 5: Testlerin geçtiğini doğrula**

Run: `npm test && npm run typecheck && npm run lint`
Expected: PASS, hatasız.

Elle (ön koşuldaki e-posta şablonları ayarlıysa): owner olarak gerçek bir e-posta adresine davet gönder → bağlantı `/panel/sifre`'yi açar → şifre kaydedilir → rolün ana sayfası açılır.

- [ ] **Step 6: Commit**

```bash
git add src/app/auth "src/app/(panel)/panel/sifre" src/lib/auth tests/auth
git commit -m "feat(auth): verify invite and recovery links and let users set a password"
```

---

### Task 12: robots, uçtan uca erişim QA'sı ve dokümantasyon

**Files:**
- Modify: `src/app/robots.ts`, `scripts/qa-flows.mjs`, `README.md`

**Interfaces:**
- Consumes: tüm rotalar; seed hesapları (Task 4).

- [ ] **Step 1: robots**

`src/app/robots.ts` içinde production dalındaki `disallow` değerini değiştir:
```ts
rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/panel", "/giris", "/auth/"] },
```

- [ ] **Step 2: Erişim QA kontrollerini yaz**

`scripts/qa-flows.mjs` dosyasında `const url = ...` satırından sonra ekle:
```js
const seedPassword = process.env.SEED_PASSWORD;
async function login(page, email) {
  await page.goto(url("/giris"), { waitUntil: "networkidle" });
  await page.getByLabel("E-posta", { exact: true }).fill(email);
  await page.getByLabel("Şifre", { exact: true }).fill(seedPassword);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.waitForURL("**/panel/**");
}
```

`404` kontrolünden sonra ekle:
```js
await check("access", async (page) => {
  const anon = await page.goto(url("/panel/agents"), { waitUntil: "domcontentloaded" });
  result("access: anonymous /panel/agents goes to login", page.url().includes("/giris?next=%2Fpanel%2Fagents"), page.url());
  result("access: login page is served", anon.ok());
  const api = await page.request.get(url("/api/panel/agents"));
  result("access: anonymous API call is 404", api.status() === 404, String(api.status()));
  if (!seedPassword) {
    result("access: role checks (set SEED_PASSWORD to run)", true, "skipped");
    return;
  }

  await login(page, "client@orkeflow.test");
  result("access: client lands on /panel/musteri", page.url().endsWith("/panel/musteri"), page.url());
  const html = await page.content();
  result("access: client HTML has no Agents link", !html.includes("/panel/agents"));
  result("access: client sees own project", html.includes("Destek otomasyonu"));
  result("access: client does not see other organisation", !html.includes("B firması"));
  for (const path of ["/panel/agents", "/panel/ekip"]) {
    const res = await page.goto(url(path), { waitUntil: "domcontentloaded" });
    result(`access: client ${path} is 404`, res.status() === 404, String(res.status()));
  }
  const clientApi = await page.request.get(url("/api/panel/agents"));
  result("access: client API call is 404", clientApi.status() === 404, String(clientApi.status()));
});

await check("access-team", async (page) => {
  if (!seedPassword) return;
  await login(page, "team@orkeflow.test");
  result("access: team lands on /panel/agents", page.url().endsWith("/panel/agents"), page.url());
  const nav = page.getByRole("navigation", { name: "Panel menüsü" });
  result("access: team menu has Agents", (await nav.getByRole("link", { name: "Agents" }).count()) === 1);
  result("access: team menu has no Ekip", (await nav.getByRole("link", { name: "Ekip" }).count()) === 0);
  const ekip = await page.goto(url("/panel/ekip"), { waitUntil: "domcontentloaded" });
  result("access: team /panel/ekip is 404", ekip.status() === 404, String(ekip.status()));
  const api = await page.request.get(url("/api/panel/agents"));
  result("access: team API returns 8 agents", api.status() === 200 && (await api.json()).agents.length === 8);
});

await check("access-owner", async (page) => {
  if (!seedPassword) return;
  await login(page, "owner@orkeflow.test");
  const nav = page.getByRole("navigation", { name: "Panel menüsü" });
  result("access: owner menu has Ekip", (await nav.getByRole("link", { name: "Ekip" }).count()) === 1);
  const ekip = await page.goto(url("/panel/ekip"), { waitUntil: "networkidle" });
  result("access: owner /panel/ekip opens", ekip.status() === 200, String(ekip.status()));
});
```

`package.json` içindeki `"qa:flows"` script'ini `"node --env-file-if-exists=.env.local scripts/qa-flows.mjs"` olarak değiştir.

- [ ] **Step 3: Uçtan uca çalıştır**

Run: `npm run build && npm run start` (ayrı terminal), ardından `npm run qa:flows`
Expected: tüm satırlar PASS. `access:` satırlarının hiçbiri "skipped" olmamalı.

- [ ] **Step 4: README**

`README.md` dosyasına "Panel (Supabase)" bölümü ekle. İçeriği, bu plandaki **Ön koşul** bölümünün 1–4. adımları ile şu komutlardır:
```
npm run db:push     # migration'ları bağlı projeye uygular
npm run db:types    # src/lib/supabase/database.types.ts dosyasını yeniden üretir
npm run db:seed     # demo hesaplar: owner@ / team@ / client@ / client2@orkeflow.test (şifre: SEED_PASSWORD)
npm test            # birim testleri
npm run test:rls    # RLS testleri (bağlı projeye karşı)
npm run qa:flows    # tarayıcı akışları; SEED_PASSWORD varsa rol erişimi de test edilir
```
Ayrıca şu not eklenir: "Yetki üç katmanda uygulanır: sayfa/handler'larda `src/lib/auth/dal.ts`, veride RLS (`supabase/migrations`), menüde `panelNavFor`. Menüyü gizlemek tek başına koruma değildir; yeni bir korumalı sayfa ya da handler ilk satırında `requireRole` veya `userWithRole` çağırmalıdır."

- [ ] **Step 5: Son doğrulama**

Run: `npm run typecheck && npm run lint && npm test && npm run test:rls && npm run build`
Expected: hepsi hatasız ve PASS.

- [ ] **Step 6: Commit**

```bash
git add src/app/robots.ts scripts/qa-flows.mjs package.json README.md
git commit -m "test(panel): verify role access end to end and document panel setup"
```
