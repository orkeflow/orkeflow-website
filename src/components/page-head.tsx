import Link from "next/link";
import type { ReactNode } from "react";
import { JsonLd } from "./json-ld";
import { breadcrumbJsonLd } from "@/lib/seo";

export type Crumb = { name: string; path: string };

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const all = [{ name: "Ana sayfa", path: "/" }, ...items];
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(all)} />
      <nav aria-label="Sayfa konumu">
        <ol className="crumbs">
          {all.map((crumb, index) => {
            const last = index === all.length - 1;
            return (
              <li key={crumb.path} className="flex items-center gap-x-[0.6rem]">
                {index > 0 ? <span aria-hidden="true" className="crumbs__sep" /> : null}
                {last ? (
                  <span aria-current="page" className="inline-flex min-h-11 items-center text-ink">
                    {crumb.name}
                  </span>
                ) : (
                  <Link href={crumb.path}>{crumb.name}</Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}

export function PageHead({
  crumbs,
  title,
  lead,
  aside,
  children,
}: {
  crumbs: Crumb[];
  title: string;
  lead?: string;
  aside?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="page-head">
      <div className="shell">
        <Breadcrumbs items={crumbs} />
        <div className="mt-6 grid gap-8 lg:mt-10 lg:grid-cols-12 lg:items-end lg:gap-8">
          <div className="lg:col-span-8">
            <h1 className="t-h1 max-w-[20ch]">{title}</h1>
            {lead ? <p className="t-lead measure mt-6">{lead}</p> : null}
            {children}
          </div>
          {aside ? <div className="lg:col-span-4">{aside}</div> : null}
        </div>
      </div>
    </header>
  );
}
