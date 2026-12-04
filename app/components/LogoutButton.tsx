"use client";

import { useRouter } from "next/navigation";
import { ArrowRightOnRectangleIcon } from "@heroicons/react/24/outline";
import toast from "react-hot-toast";

export default function LogoutButton() {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("Signed out");
    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      title="Sign Out"
      className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-rose-500 transition cursor-pointer"
    >
      <ArrowRightOnRectangleIcon className="w-3.5 h-3.5" />
      <span>Sign Out</span>
    </button>
  );
}
