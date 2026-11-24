import { beforeEach, describe, expect, it, vi } from "vitest";
import { createElement, isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const state = vi.hoisted(() => ({
  user: { id: "u1", email: "u@x.test", fullName: "Deniz Kaya", role: "owner", orgId: null } as {
    id: string; email: string; fullName: string; role: string; orgId: string | null;
  },
}));

vi.mock("@/lib/auth/dal", () => ({
  requireUser: vi.fn(async () => state.user),
  requireRole: vi.fn(),
}));
vi.mock("@/lib/auth/actions", () => ({ signOut: vi.fn(async () => undefined) }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/panel/talepler",
  redirect: vi.fn((to: string) => { throw new Error(`REDIRECT ${to}`); }),
  notFound: vi.fn(() => { throw new Error("NOT_FOUND"); }),
}));

import PanelLayout from "@/app/(panel)/panel/layout";
import PanelHome from "@/app/(panel)/panel/page";
import PanelNotFound from "@/app/(panel)/panel/not-found";
import { PanelNav } from "@/components/panel/panel-nav";
import { requireRole, requireUser } from "@/lib/auth/dal";
import { signOut } from "@/lib/auth/actions";
import { redirect } from "next/navigation";

type El = { type: unknown; props: Record<string, unknown> };

function findAll(node: ReactNode, match: (el: El) => boolean): El[] {
  if (Array.isArray(node)) return node.flatMap((child) => findAll(child, match));
  if (!isValidElement(node)) return [];
  const el = node as unknown as El;
  return [...(match(el) ? [el] : []), ...findAll(el.props.children as ReactNode, match)];
}

async function shell(role: string, overrides: Partial<typeof state.user> = {}) {
  state.user = { ...state.user, role, ...overrides };
  const tree = await PanelLayout({ children: createElement("p", null, "sayfa içeriği"), params: Promise.resolve({}) });
  return { tree, html: renderToStaticMarkup(tree) };
}

describe("panel layout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.user = { id: "u1", email: "u@x.test", fullName: "Deniz Kaya", role: "owner", orgId: null };
  });

  it("only builds the shell: requireUser, never a role gate that pages would lean on", async () => {
    await shell("team");
    expect(requireUser).toHaveBeenCalledTimes(1);
    expect(requireRole).not.toHaveBeenCalled();
  });

  it("never sends the Talepler or Ekip link, or their paths, to a client", async () => {
    const { html } = await shell("client", { orgId: "o1" });
    expect(html).toContain('href="/panel/musteri"');
    expect(html).toContain("Projelerim");
    expect(html).not.toContain("/panel/talepler");
    expect(html).not.toContain("/panel/ekip");
    expect(html).not.toContain("Talepler");
  });

  it("gives team Talepler but not Ekip", async () => {
    const { html } = await shell("team");
    expect(html).toContain('href="/panel/talepler"');
    expect(html).not.toContain("/panel/ekip");
    expect(html).not.toContain("/panel/musteri");
  });

  it("gives the owner Şifre only", async () => {
    const { html } = await shell("owner");
    expect(html).toContain('href="/panel/sifre"');
    for (const old of ["/panel/yonetim", "/panel/ajanlar", "/panel/onaylar", "/panel/hafiza", "/panel/talepler", "/panel/graphify", "/panel/ekip"])
      expect(html).not.toContain(`href="${old}"`);
  });

  it("never sends the Yönetim link to team or clients", async () => {
    expect((await shell("team")).html).not.toContain("/panel/yonetim");
    expect((await shell("client", { orgId: "o1" })).html).not.toContain("/panel/yonetim");
  });

  it("marks the current page and shows who is signed in, in Turkish", async () => {
    const { html } = await shell("team");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("Deniz Kaya");
    expect(html).toContain("Ekip");
    expect(html).toContain('aria-label="Panel menüsü"');
  });

  it("falls back to the e-mail when the profile has no name", async () => {
    const { html } = await shell("client", { fullName: "", email: "client@orkeflow.test", orgId: "o1" });
    expect(html).toContain("client@orkeflow.test");
    expect(html).toContain("Müşteri");
  });

  it("has one sidebar, one logo, one main landmark and the page content", async () => {
    const { html } = await shell("owner");
    expect(html.match(/<aside/g)).toHaveLength(1);
    // React also emits a <link rel="preload"> for the image, so count <img> tags only.
    expect(html.match(/<img[^>]*orkeflow-emblem-128\.png/g)).toHaveLength(1);
    expect(html.match(/<main/g)).toHaveLength(1);
    expect(html).toContain('id="icerik"');
    expect(html).toContain("sayfa içeriği");
  });

  it("starts with a skip link to the main landmark, before the logo and the menu", async () => {
    const { html } = await shell("team");
    const firstLink = html.match(/<a\s[^>]*>[^<]*<\/a>/)?.[0] ?? "";
    expect(firstLink).toContain('href="#icerik"');
    expect(firstLink).toContain("İçeriğe geç");
    expect(html.indexOf(firstLink)).toBeLessThan(html.indexOf("<aside"));
    expect(html.match(/id="icerik"/g)).toHaveLength(1);
  });

  it("wires the sign-out control to the signOut server action", async () => {
    const { tree, html } = await shell("owner");
    const forms = findAll(tree, (el) => el.type === "form");
    expect(forms).toHaveLength(1);
    expect(forms[0].props.action).toBe(signOut);
    expect(html).toContain("Çıkış yap");
    expect(html).toContain('type="submit"');
  });
});

describe("PanelNav", () => {
  it("renders only the items it is given", () => {
    const html = renderToStaticMarkup(
      createElement(PanelNav, { items: [{ href: "/panel/musteri", label: "Projelerim" }] }),
    );
    expect(html).toContain("Projelerim");
    expect(html.match(/<li/g)).toHaveLength(1);
    expect(html).not.toContain("aria-current");
  });

  it("marks the item matching the current path", () => {
    const html = renderToStaticMarkup(
      createElement(PanelNav, {
        items: [
          { href: "/panel/talepler", label: "Talepler" },
          { href: "/panel/ekip", label: "Ekip" },
        ],
      }),
    );
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toMatch(/aria-current="page"[^>]*>Talepler</);
  });
});

describe("/panel", () => {
  beforeEach(() => vi.clearAllMocks());

  it.each([
    ["owner", "/panel/sifre"],
    ["team", "/panel/talepler"],
    ["client", "/panel/musteri"],
  ])("sends %s to %s", async (role, home) => {
    state.user = { ...state.user, role };
    await expect(PanelHome()).rejects.toThrow(`REDIRECT ${home}`);
    expect(requireUser).toHaveBeenCalledTimes(1);
    expect(redirect).toHaveBeenCalledWith(home);
  });
});

describe("panel not-found", () => {
  it("is Turkish, has no chrome of its own and leads back to the panel", () => {
    const html = renderToStaticMarkup(createElement(PanelNotFound));
    expect(html).toContain("Sayfa bulunamadı.");
    expect(html).toContain("Aradığınız sayfa yok ya da hesabınıza açık değil.");
    expect(html).toContain('href="/panel"');
    expect(html).not.toContain("<header");
    expect(html).not.toContain("<main");
    expect(html).not.toContain("<aside");
  });
});
