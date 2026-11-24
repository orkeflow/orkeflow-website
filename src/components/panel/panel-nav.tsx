"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/lib/auth/access";
import { isActivePath } from "@/lib/navigation";

// Receives only the links the server allowed for this role.
export function PanelNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  // Only the most specific match is active: /panel/yonetim/musteri-listesi lights its own link, not Yönetim too.
  const current = items
    .filter((item) => isActivePath(pathname, item.href))
    .reduce<string | null>((best, item) => (!best || item.href.length > best.length ? item.href : best), null);
  return (
    <ul className="grid gap-1">
      {items.map((item) => {
        const active = item.href === current;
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
