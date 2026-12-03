"use client";

import Link from "next/link";
import {
  LanguageIcon,
  ClipboardDocumentCheckIcon,
  CircleStackIcon,
  BookOpenIcon,
  ArrowsRightLeftIcon,
  QueueListIcon,
  ClockIcon,
  Cog6ToothIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";

export type StudioTab =
  | "translator"
  | "review"
  | "memory"
  | "glossary"
  | "compare"
  | "batch"
  | "history"
  | "settings";

type NavGroup = {
  title: string;
  items: Array<{ id: StudioTab; label: string; icon: React.ComponentType<{ className?: string }> }>;
};

const NAV_GROUPS: NavGroup[] = [
  {
    title: "WORKSPACE",
    items: [
      { id: "translator", label: "JSON Translator", icon: LanguageIcon },
      { id: "review", label: "Translation Review", icon: ClipboardDocumentCheckIcon },
      { id: "memory", label: "Translation Memory", icon: CircleStackIcon },
      { id: "glossary", label: "Glossary", icon: BookOpenIcon },
    ],
  },
  {
    title: "DEVELOPER TOOLS",
    items: [
      { id: "compare", label: "JSON Compare", icon: ArrowsRightLeftIcon },
      { id: "batch", label: "Batch Localization", icon: QueueListIcon },
      { id: "history", label: "Translation History", icon: ClockIcon },
    ],
  },
  {
    title: "PREFERENCES",
    items: [{ id: "settings", label: "Settings", icon: Cog6ToothIcon }],
  },
];

type Props = {
  activeTab: StudioTab;
  onSelectTab: (tab: StudioTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
};

export default function AppSidebar({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: Props) {
  const content = (
    <div className="flex h-full flex-col bg-[var(--bg-secondary)] border-r border-[var(--border-subtle)]">
      <div className="flex h-14 items-center justify-between px-3 border-b border-[var(--border-subtle)]">
        <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
          <img src="/logo.svg" alt="Logo" className="h-7 w-7 shrink-0 rounded-md" />
          {!collapsed && (
            <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)] truncate">
              JSON Studio
            </span>
          )}
        </Link>
        <button
          type="button"
          onClick={onToggleCollapse}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
        >
          {collapsed ? (
            <ChevronDoubleRightIcon className="w-4 h-4" />
          ) : (
            <ChevronDoubleLeftIcon className="w-4 h-4" />
          )}
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden h-7 w-7 inline-flex items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <XMarkIcon className="w-4 h-4" />
        </button>
      </div>

      <nav aria-label="Studio Navigation" className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            {!collapsed && (
              <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {group.title}
              </div>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      title={collapsed ? item.label : undefined}
                      onClick={() => {
                        onSelectTab(item.id);
                        onCloseMobile();
                      }}
                      className={`w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition cursor-pointer ${
                        active
                          ? "bg-[var(--accent)] text-white"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? "w-14" : "w-56"
        }`}
      >
        {content}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full">{content}</aside>
        </div>
      )}
    </>
  );
}
