"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";

export function LandingNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-flax bg-linen">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-md bg-brand flex items-center justify-center text-white font-semibold text-sm">
            CB
          </div>
          <span className="font-semibold text-ink text-lg">Coverboard</span>
        </Link>

        <div className="hidden items-center gap-8 text-sm font-medium text-ink md:flex">
          <a href="/#features" className="transition-colors hover:text-brand-pressed">Features</a>
          <a href="/#how-it-works" className="transition-colors hover:text-brand-pressed">How it works</a>
          <a href="/pricing" className="transition-colors hover:text-brand-pressed">Pricing</a>
          <Link href="/guides" className="transition-colors hover:text-brand-pressed">Guides</Link>
        </div>

        <div className="flex items-center gap-1 sm:gap-3">
          <Link
            href="/login"
            className="hidden px-4 py-3 text-sm font-medium text-ink transition-colors hover:text-brand-pressed md:block"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="inline-flex h-11 items-center rounded-md bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-pressed sm:px-5"
          >
            Get started<span className="hidden sm:inline">&nbsp;free</span>
          </Link>
          <button
            className="-mr-2 p-3 text-ink md:hidden"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="md:hidden border-t border-flax bg-linen px-4 py-2">
          <a href="/#features" onClick={() => setMobileOpen(false)} className="block py-3 text-sm font-medium text-ink">Features</a>
          <a href="/#how-it-works" onClick={() => setMobileOpen(false)} className="block py-3 text-sm font-medium text-ink">How it works</a>
          <a href="/pricing" onClick={() => setMobileOpen(false)} className="block py-3 text-sm font-medium text-ink">Pricing</a>
          <Link href="/guides" onClick={() => setMobileOpen(false)} className="block py-3 text-sm font-medium text-ink">Guides</Link>
          <Link href="/login" className="block py-3 text-sm font-medium text-ink">Log in</Link>
        </div>
      )}
    </header>
  );
}
