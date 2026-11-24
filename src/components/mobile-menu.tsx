"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { isActivePath, mobileNav } from "@/lib/navigation";
import { BrandLogo } from "./brand-logo";
import { ArrowRight, Close, Menu } from "./icons";
import { track } from "@/lib/analytics";

// Native modal <dialog>: traps focus, makes the page inert, closes on Escape.
// Focus returns to the menu button on close (prd.md §6.1).
export function MobileMenu() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    // Navigating from inside the menu closes it.
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
  }, [pathname]);

  function openMenu() {
    dialogRef.current?.showModal();
    setOpen(true);
  }

  function closeMenu() {
    dialogRef.current?.close();
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="inline-flex size-11 items-center justify-center rounded-[4px] border border-field text-ink transition-colors hover:border-cyan lg:hidden"
        aria-label="Menüyü aç"
        aria-expanded={open}
        aria-controls="site-menu"
        onClick={openMenu}
      >
        <Menu size={22} />
      </button>

      <dialog
        ref={dialogRef}
        id="site-menu"
        aria-label="Site menüsü"
        className="site-menu"
        onClose={() => {
          setOpen(false);
          buttonRef.current?.focus();
        }}
        onClick={(event) => {
          // A click on the dialog's own box (outside the panel) closes it.
          if (event.target === dialogRef.current) closeMenu();
        }}
      >
        <div className="site-menu__panel">
          <div className="shell flex h-[var(--header-h)] items-center justify-between border-b border-rule">
            <BrandLogo variant="dark" height={32} />
            <button
              type="button"
              className="inline-flex size-11 items-center justify-center rounded-[4px] border border-field text-ink hover:border-cyan"
              aria-label="Menüyü kapat"
              onClick={closeMenu}
            >
              <Close size={22} />
            </button>
          </div>

          <div className="shell pb-10 pt-6">
            <nav aria-label="Mobil menü">
              <ul className="divide-y divide-rule border-b border-rule">
                {mobileNav.map((item) => {
                  const active = isActivePath(pathname, item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className="flex min-h-16 items-center justify-between gap-4 text-[1.6rem] font-medium tracking-[-0.01em] text-ink no-underline aria-[current=page]:text-cyan"
                        onClick={closeMenu}
                      >
                        {item.label}
                        <span aria-hidden="true" className={active ? "ring ring-filled text-cyan" : "ring text-field"} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <Link
              href="/#iletisim"
              className="btn btn-primary mt-10 w-full sm:w-auto"
              onClick={() => {
                track("cta_project_click", { source: "mobile-menu" });
                closeMenu();
              }}
            >
              Ücretsiz danışmanlık alın
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </dialog>
    </>
  );
}
