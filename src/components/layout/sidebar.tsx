"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { MEMBER_HIDDEN_NAV_HREFS } from "@/lib/member-route-access";
import { X, LayoutDashboard, Calendar, FileText, Users, BarChart3, Settings, LifeBuoy, ScrollText, CalendarHeart, Hand } from "lucide-react";

/** Sent after a request is approved or rejected, so the count refreshes. */
export const APPROVALS_CHANGED_EVENT = "coverboard:approvals-changed";

const navigation = [
  { name: "My time off", href: "/my-time-off", icon: CalendarHeart },
  { name: "Cover requests", href: "/cover-requests", icon: Hand },
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Calendar", href: "/calendar", icon: Calendar },
  { name: "Requests", href: "/requests", icon: FileText },
  { name: "Team", href: "/team", icon: Users },
  { name: "Reports", href: "/reports", icon: BarChart3 },
  { name: "Audit", href: "/audit", icon: ScrollText },
  { name: "Settings", href: "/settings", icon: Settings },
  { name: "Help", href: "/help", icon: LifeBuoy },
];

export function Sidebar({
  mobileOpen,
  onMobileClose,
}: {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const role = (session?.user as Record<string, unknown> | undefined)?.role as
    | string
    | undefined;

  const navItems = useMemo(() => {
    if (role === "MEMBER") {
      return navigation.filter(
        (item) => !MEMBER_HIDDEN_NAV_HREFS.includes(item.href)
      );
    }
    return navigation;
  }, [role]);

  // Open cover requests waiting on this person, shown as a count.
  const [pendingCover, setPendingCover] = useState(0);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/cover-offers")
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: Array<{ status: string }>) => {
        if (!cancelled) setPendingCover(rows.filter((o) => o.status === "PENDING").length);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  // Requests waiting for this admin or manager to approve, shown as a count.
  // Refreshed on each page and whenever a request is approved or rejected.
  const [pendingApprovals, setPendingApprovals] = useState(0);
  useEffect(() => {
    if (role !== "ADMIN" && role !== "MANAGER") return;
    let cancelled = false;
    const load = () =>
      fetch("/api/leave-requests/pending-count")
        .then((r) => (r.ok ? r.json() : { count: 0 }))
        .then((d: { count: number }) => {
          if (!cancelled) setPendingApprovals(d.count);
        })
        .catch(() => {});
    load();
    window.addEventListener(APPROVALS_CHANGED_EVENT, load);
    return () => {
      cancelled = true;
      window.removeEventListener(APPROVALS_CHANGED_EVENT, load);
    };
  }, [pathname, role]);

  // Close drawer on route change
  useEffect(() => {
    onMobileClose?.();
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // Prevent body scroll when drawer is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const sidebarContent = (
    <>
      <div className="flex h-16 items-center justify-between border-b border-line px-6">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-brand text-white font-semibold text-sm">
            CB
          </div>
          <span className="text-lg font-semibold text-ink">Coverboard</span>
        </Link>
        {onMobileClose && (
          <button
            onClick={onMobileClose}
            className="rounded-md p-2.5 text-stone hover:bg-mist hover:text-slate md:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center min-h-11 gap-3 rounded-md px-3 text-sm font-medium transition-colors",
                isActive
                  ? "bg-brand-wash text-brand-pressed"
                  : "text-slate hover:bg-mist hover:text-ink"
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.name}
              {item.href === "/cover-requests" && pendingCover > 0 && (
                <span className="ml-auto rounded-full bg-pending-wash px-2 py-0.5 text-caption tabular-nums text-pending">
                  {pendingCover}
                </span>
              )}
              {item.href === "/requests" && pendingApprovals > 0 && (
                <span
                  className="ml-auto rounded-full bg-pending-wash px-2 py-0.5 text-caption tabular-nums text-pending"
                  aria-label={`${pendingApprovals} waiting for approval`}
                >
                  {pendingApprovals}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-line p-4">
        <p className="text-xs text-stone">Coverboard v0.1.0</p>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex h-full w-60 shrink-0 flex-col border-r border-line bg-paper">
        {sidebarContent}
      </aside>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="fixed inset-0 bg-ink/50"
            onClick={onMobileClose}
            aria-hidden="true"
          />
          <aside className="relative z-50 flex h-full w-72 max-w-[85vw] flex-col bg-paper shadow-raised">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
