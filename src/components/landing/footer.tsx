import Link from "next/link";
import { CompanyNotice } from "@/components/legal/company-notice";

export function LandingFooter() {
  return (
    <footer className="bg-harbour py-16 text-harbour-muted">
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="flex flex-col md:flex-row justify-between gap-8">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="h-8 w-8 rounded-md bg-brand flex items-center justify-center text-white font-semibold text-sm">
                CB
              </div>
              <span className="font-semibold text-white text-lg">Coverboard</span>
            </div>
            <p className="text-harbour-muted text-sm max-w-xs leading-relaxed">
              Staff cover software for shift-based teams. Know who&apos;s off, where you&apos;re short, and who can help cover.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-12 text-sm sm:grid-cols-3">
            <div>
              <p className="mb-3 font-semibold text-white">Product</p>
              <ul className="space-y-2 text-harbour-muted">
                <li><a href="/#features" className="hover:text-white transition-colors">Features</a></li>
                <li><a href="/#how-it-works" className="hover:text-white transition-colors">How it works</a></li>
                <li><Link href="/pricing" className="hover:text-white transition-colors">Pricing</Link></li>
                <li><Link href="/guides" className="hover:text-white transition-colors">Guides</Link></li>
              </ul>
            </div>
            <div>
              <p className="mb-3 font-semibold text-white">Account</p>
              <ul className="space-y-2 text-harbour-muted">
                <li><Link href="/login" className="hover:text-white transition-colors">Log in</Link></li>
                <li><Link href="/signup" className="hover:text-white transition-colors">Sign up</Link></li>
              </ul>
            </div>
            <div>
              <p className="mb-3 font-semibold text-white">Legal</p>
              <ul className="space-y-2 text-harbour-muted">
                <li><Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
                <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-white/15 text-center text-sm text-harbour-muted space-y-2">
          <p>
            UK-resident data, stored in London on AWS{" "}
            <code className="font-mono text-xs">eu-west-2</code> via Supabase.
            Compliant with the UK GDPR.
          </p>
          <CompanyNotice />
        </div>
      </div>
    </footer>
  );
}
