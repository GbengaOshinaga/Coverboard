import type { Metadata } from "next";
import Link from "next/link";
import { TOOLS } from "@/lib/tools";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Free UK HR & Leave Tools",
  description:
    "Free calculators for UK leave and holiday, including the 12.07% irregular-hours and zero-hours holiday calculator. No sign-up required.",
  alternates: { canonical: "/tools" },
};

export default function ToolsIndexPage() {
  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <h1 className="text-ink text-display-md">Free UK HR &amp; leave tools</h1>
        <p className="text-base leading-relaxed text-slate">
          Free, no-sign-up calculators for the UK leave and holiday questions that
          are easy to get wrong, built on the same rules Coverboard uses in the
          product.
        </p>
      </header>

      <ul className="space-y-4">
        {TOOLS.map((tool) => (
          <li key={tool.slug}>
            <Link
              href={`/tools/${tool.slug}`}
              className="block rounded-lg border border-flax bg-paper p-5 transition hover:border-brand/25 hover:"
            >
              <h2 className="text-lg font-semibold text-ink">{tool.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate">
                {tool.description}
              </p>
              <span className="mt-3 inline-block text-sm font-medium text-brand-pressed">
                Open tool &rarr;
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
