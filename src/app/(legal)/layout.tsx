import Link from "next/link";
import type { ReactNode } from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { CompanyNotice } from "@/components/legal/company-notice";

export default async function LegalLayout({ children }: { children: ReactNode }) {
  const session = await getServerSession(authOptions);
  return (
    <div className="min-h-screen bg-linen">
      <header className="sticky top-0 z-40 border-b border-flax bg-linen">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-ink hover:text-slate"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-brand text-sm font-semibold text-white">
              CB
            </div>
            <span className="font-semibold">Coverboard</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm text-slate">
            <Link href="/terms" className="hover:text-ink">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-ink">
              Privacy
            </Link>
            {session ? (
              <Link
                href="/dashboard"
                className="rounded-md px-3 py-1.5 font-medium text-brand-pressed hover:bg-brand-wash"
              >
                Dashboard
              </Link>
            ) : (
              <Link
                href="/login"
                className="rounded-md px-3 py-1.5 font-medium text-brand-pressed hover:bg-brand-wash"
              >
                Log in
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">{children}</main>
      <footer className="bg-harbour">
        <CompanyNotice className="mx-auto max-w-3xl px-6 py-12 text-center text-xs text-harbour-muted" />
      </footer>
    </div>
  );
}
