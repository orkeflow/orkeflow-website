"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

export function LandingNavbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // If scrolled past 120px, switch to light glass styling
      setScrolled(window.scrollY > 120);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <>
      <nav
        aria-label="Ana Gezinme"
        className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[95%] max-w-4xl rounded-full transition-all duration-300 ${
          scrolled
            ? "border border-[#111111]/10 bg-[#F5F3EE]/90 text-[#111111] shadow-lg backdrop-blur-md"
            : "border border-white/15 bg-black/60 text-white shadow-2xl backdrop-blur-md"
        }`}
      >
        <div className="flex items-center justify-between px-4 md:px-6 py-2.5">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5">
            <div className="relative h-8 w-8 shrink-0">
              <Image
                src="/brand/orkeflow-emblem.png"
                alt="Orkeflow Logo"
                fill
                sizes="32px"
                className="object-contain"
                priority
              />
            </div>
            <span
              className={`font-semibold text-lg tracking-tight ${
                scrolled ? "text-[#111111]" : "text-white"
              }`}
            >
              Orkeflow
            </span>
          </Link>

          {/* Nav links (desktop) */}
          <div className="hidden md:flex items-center gap-8">
            <Link
              href="/#hizmetler"
              className={`text-sm font-medium transition-colors hover:text-[#E6531D] ${
                scrolled ? "text-[#111111]/75" : "text-white/80 hover:text-white"
              }`}
            >
              Hizmetler
            </Link>
            <Link
              href="/#nasil-calisir"
              className={`text-sm font-medium transition-colors hover:text-[#E6531D] ${
                scrolled ? "text-[#111111]/75" : "text-white/80 hover:text-white"
              }`}
            >
              Nasıl Çalışır
            </Link>
            <Link
              href="/#hakkimizda"
              className={`text-sm font-medium transition-colors hover:text-[#E6531D] ${
                scrolled ? "text-[#111111]/75" : "text-white/80 hover:text-white"
              }`}
            >
              Hakkımızda
            </Link>
            <Link
              href="/blog"
              className={`text-sm font-medium transition-colors hover:text-[#E6531D] ${
                scrolled ? "text-[#111111]/75" : "text-white/80 hover:text-white"
              }`}
            >
              Blog
            </Link>
          </div>

          {/* CTA + Mobile toggle */}
          <div className="flex items-center gap-2.5">
            <Link
              href="/#iletisim"
              className="inline-flex items-center rounded-full bg-[#E6531D] px-5 py-2.5 text-xs md:text-sm font-semibold text-white shadow-md shadow-[#E6531D]/30 transition-transform hover:scale-105"
            >
              Ücretsiz Danışmanlık Al
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Menüyü Aç"
              className={`md:hidden flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                scrolled ? "text-[#111111]" : "text-white"
              }`}
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-[#0E0E12]/98 px-6 text-white backdrop-blur-2xl">
          <button
            type="button"
            onClick={closeMenu}
            aria-label="Menüyü Kapat"
            className="absolute top-6 right-6 flex h-10 w-10 items-center justify-center rounded-full text-white/70 hover:text-white"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <Link
            href="/#hizmetler"
            onClick={closeMenu}
            className="text-2xl font-semibold tracking-tight hover:text-[#E6531D] transition-colors"
          >
            Hizmetler
          </Link>
          <Link
            href="/#nasil-calisir"
            onClick={closeMenu}
            className="text-2xl font-semibold tracking-tight hover:text-[#E6531D] transition-colors"
          >
            Nasıl Çalışır
          </Link>
          <Link
            href="/#hakkimizda"
            onClick={closeMenu}
            className="text-2xl font-semibold tracking-tight hover:text-[#E6531D] transition-colors"
          >
            Hakkımızda
          </Link>
          <Link
            href="/blog"
            onClick={closeMenu}
            className="text-2xl font-semibold tracking-tight hover:text-[#E6531D] transition-colors"
          >
            Blog
          </Link>
          <Link
            href="/#iletisim"
            onClick={closeMenu}
            className="mt-4 rounded-full bg-[#E6531D] px-8 py-4 text-base font-semibold text-white shadow-xl"
          >
            Ücretsiz Danışmanlık Al
          </Link>
        </div>
      )}
    </>
  );
}

