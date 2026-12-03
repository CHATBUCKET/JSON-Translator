"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Logo from "./Logo";
import {
  LanguageIcon,
  ClipboardDocumentCheckIcon,
  CircleStackIcon,
  QueueListIcon,
  ClockIcon,
  Cog6ToothIcon,
  HomeIcon,
  UserCircleIcon,
  CreditCardIcon,
  ArrowRightOnRectangleIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";

export type StudioTab =
  | "translator"
  | "review"
  | "memory"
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
    ],
  },
  {
    title: "DEVELOPER TOOLS",
    items: [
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
  activeTab?: StudioTab;
  onSelectTab?: (tab: StudioTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  currentRoute?: "dashboard" | "profile" | "translate" | "billing";
};

export default function AppSidebar({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  currentRoute = "translate",
}: Props) {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("Signed out");
    router.push("/login");
    router.refresh();
  };

  const content = (
    <div className="flex h-full flex-col bg-[var(--bg-secondary)] border-r border-[var(--border-subtle)]">
      <div className="flex h-14 items-center justify-between px-3 border-b border-[var(--border-subtle)]">
        <Link href="/" className="flex items-center overflow-hidden">
          <Logo className="h-10 w-auto shrink-0" />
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
        <div>
          {!collapsed && (
            <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              NAVIGATION
            </div>
          )}
          <ul className="space-y-0.5">
            <li>
              <Link
                href="/dashboard"
                onClick={onCloseMobile}
                className={`w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition ${
                  currentRoute === "dashboard"
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                }`}
              >
                <HomeIcon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">Dashboard</span>}
              </Link>
            </li>
            <li>
              <Link
                href="/translate"
                onClick={onCloseMobile}
                className={`w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition ${
                  currentRoute === "translate" && activeTab === "translator"
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                }`}
              >
                <LanguageIcon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">Translate</span>}
              </Link>
            </li>
            <li>
              <Link
                href="/profile"
                onClick={onCloseMobile}
                className={`w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition ${
                  currentRoute === "profile"
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                }`}
              >
                <UserCircleIcon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">Profile</span>}
              </Link>
            </li>
            <li>
              <Link
                href="/billing"
                onClick={onCloseMobile}
                className={`w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition ${
                  currentRoute === "billing"
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                }`}
              >
                <CreditCardIcon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">Billing</span>}
              </Link>
            </li>
          </ul>
        </div>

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
                const active = currentRoute === "translate" && activeTab === item.id;
                if (onSelectTab) {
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
                }
                return (
                  <li key={item.id}>
                    <Link
                      href={`/translate?tab=${item.id}`}
                      title={collapsed ? item.label : undefined}
                      onClick={onCloseMobile}
                      className="w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition"
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="p-2.5 border-t border-[var(--border-subtle)]">
        <button
          type="button"
          title={collapsed ? "Sign Out" : undefined}
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
        >
          <ArrowRightOnRectangleIcon className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="truncate">Sign Out</span>}
        </button>
      </div>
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
