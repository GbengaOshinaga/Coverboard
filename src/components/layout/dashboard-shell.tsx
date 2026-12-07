"use client";

import { useState } from "react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { AssistantProvider } from "@/components/assistant/assistant-provider";
import { AssistantPanel } from "@/components/assistant/assistant-panel";
import type { AssistantClientConfig } from "@/lib/assistant/access";

export function DashboardShell({
  children,
  banner,
  assistant,
}: {
  children: React.ReactNode;
  banner?: React.ReactNode;
  assistant: AssistantClientConfig;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <AssistantProvider config={assistant}>
      <div className="flex h-dvh overflow-hidden">
        <Sidebar
          mobileOpen={mobileOpen}
          onMobileClose={() => setMobileOpen(false)}
        />
        {/* Banners scroll away with the page, so on a phone they never hold
            the screen; the top bar stays. Scroll padding is its height. */}
        <div className="flex min-w-0 flex-1 scroll-pt-14 flex-col overflow-y-auto bg-paper md:scroll-pt-16">
          {banner}
          <div className="sticky top-0 z-20">
            <Topbar onMenuClick={() => setMobileOpen(true)} />
          </div>
          <main className="flex-1 p-4 md:p-6 lg:p-8">{children}</main>
        </div>
        <AssistantPanel />
      </div>
    </AssistantProvider>
  );
}
