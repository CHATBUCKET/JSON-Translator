"use client";

import { ReactNode, useState } from "react";
import AppSidebar from "./AppSidebar";
import AppHeader from "./AppHeader";

export default function AppShell({
  title,
  currentRoute,
  children,
}: {
  title: string;
  currentRoute: "dashboard" | "profile" | "billing";
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] font-sans">
      <div className="mx-auto flex min-h-screen w-full max-w-[1440px] border-x border-[var(--border-subtle)]">
        <AppSidebar
          currentRoute={currentRoute}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((c) => !c)}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />
        <div className="flex-1 flex flex-col min-w-0">
          <AppHeader
            title={title}
            onOpenMobileMenu={() => setMobileOpen(true)}
            onOpenSettings={() => {
              window.location.href = "/translate";
            }}
          />
          <main className="flex-1 p-4 sm:p-6 overflow-y-auto">{children}</main>
        </div>
      </div>
    </div>
  );
}
