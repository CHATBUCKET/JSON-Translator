"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bars3Icon, ArrowLeftIcon, Cog6ToothIcon, ArrowRightOnRectangleIcon } from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import ThemeToggle from "../ThemeToggle";

type Props = {
  title: string;
  fileName?: string;
  onOpenMobileMenu: () => void;
  onOpenSettings: () => void;
};

export default function AppHeader({
  title,
  fileName,
  onOpenMobileMenu,
  onOpenSettings,
}: Props) {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("Signed out");
    router.push("/login");
    router.refresh();
  };
  return (
    <header className="h-14 shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 sm:px-6 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] cursor-pointer"
        >
          <Bars3Icon className="w-4 h-4" />
        </button>
        <h1 className="text-sm font-semibold text-[var(--text-primary)] truncate">{title}</h1>
        {fileName && (
          <span className="hidden sm:inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-0.5 text-[11px] font-mono text-[var(--text-secondary)]">
            {fileName}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenSettings}
          title="Translation Settings"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <Cog6ToothIcon className="w-4 h-4" />
        </button>
        <ThemeToggle />
        <button
          type="button"
          onClick={handleLogout}
          title="Sign Out"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-rose-500 cursor-pointer"
        >
          <ArrowRightOnRectangleIcon className="w-4 h-4" />
        </button>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
        >
          <ArrowLeftIcon className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Home</span>
        </Link>
      </div>
    </header>
  );
}
