import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The frame every Settings page shares: the title, the way back and a centred
 * column. `menu` sits beside the column on wide screens; `narrow` is for a
 * single form (card details), with the title kept in line with it.
 */
export function SettingsPage({
  title,
  description,
  back = { href: "/settings", label: "Back to settings" },
  menu,
  narrow,
  children,
}: {
  title: string;
  description: ReactNode;
  /** null on Settings itself. */
  back?: { href: string; label: string } | null;
  menu?: ReactNode;
  narrow?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "mx-auto",
        narrow ? "max-w-lg" : menu ? "max-w-[1272px]" : "max-w-[1040px]",
        menu && "xl:grid xl:grid-cols-[minmax(0,1fr)_184px] xl:gap-x-12"
      )}
    >
      <div className="mb-8">
        {back && (
          <Link
            href={back.href}
            className="mb-1 inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm font-medium text-stone hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {back.label}
          </Link>
        )}
        <h1 className="text-headline text-ink">{title}</h1>
        <p className="mt-1 max-w-[70ch] text-[15px] text-stone">{description}</p>
      </div>
      {menu}
      <div className={cn("min-w-0", menu && "xl:col-start-1")}>{children}</div>
    </div>
  );
}
