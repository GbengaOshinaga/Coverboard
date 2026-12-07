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
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {banner}
          <Topbar onMenuClick={() => setMobileOpen(true)} />
          <main className="flex-1 overflow-y-auto bg-paper p-4 md:p-6 lg:p-8">
            {children}
          </main>
        </div>
        <AssistantPanel />
      </div>
    </AssistantProvider>
  );
}
