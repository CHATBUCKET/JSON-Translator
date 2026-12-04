"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bars3Icon, ArrowLeftIcon, ArrowRightOnRectangleIcon, UserCircleIcon } from "@heroicons/react/24/outline";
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
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => setIsAuthenticated(r.ok))
      .catch(() => setIsAuthenticated(false));
  }, []);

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
        <ThemeToggle />
        {isAuthenticated ? (
          <>
            <Link
              href="/profile"
              title="User Profile"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
            >
              <UserCircleIcon className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-rose-500 cursor-pointer"
            >
              <ArrowRightOnRectangleIcon className="w-4 h-4" />
            </button>
          </>
        ) : (
          <Link
            href="/login"
            className="inline-flex items-center rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-3 py-1.5 text-xs font-medium text-white transition"
          >
            Sign In
          </Link>
        )}

      </div>
    </header>
  );
}
