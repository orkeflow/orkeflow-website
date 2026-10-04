"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActivePath, primaryNav } from "@/lib/navigation";

export function NavLinks() {
  const pathname = usePathname();
  return (
    <ul className="flex items-center gap-1">
      {primaryNav.map((item) => {
        const active = isActivePath(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className="group relative inline-flex min-h-11 items-center px-3.5 text-[0.98rem] text-mute no-underline transition-colors duration-150 hover:text-ink aria-[current=page]:text-ink"
            >
              {item.label}
              <span
                aria-hidden="true"
                className="absolute inset-x-3.5 -bottom-px h-px origin-left scale-x-0 bg-cyan transition-transform duration-200 ease-[var(--ease-out-expo)] group-hover:scale-x-100 group-aria-[current=page]:scale-x-100"
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
