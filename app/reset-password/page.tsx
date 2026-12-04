"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { z } from "zod";
import toast from "react-hot-toast";
import Logo from "../components/Logo";
import ThemeToggle from "../ThemeToggle";

const resetUiSchema = z.object({
  token: z.string().min(10, "Missing or invalid reset token."),
  password: z.string().min(6, "Password must be at least 6 characters.").max(100),
});

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = resetUiSchema.safeParse({ token, password });
    if (!check.success) {
      toast.error(check.error.issues[0]?.message || "Invalid input.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Reset failed.");
        return;
      }
      toast.success("Password updated! Please sign in.");
      router.push("/login");
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      <div>
        <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
          New Password (min 6 chars)
        </label>
        <input
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-4 py-2.5 text-sm font-semibold text-white transition disabled:opacity-50 cursor-pointer"
      >
        {loading ? "Updating..." : "Reset Password"}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col">
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
        <div className="mx-auto flex w-full max-w-[1360px] items-center justify-between px-5 sm:px-8 h-16">
          <Link href="/" className="flex items-center">
            <Logo className="h-10 w-auto" />
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 sm:p-8 shadow-sm">
          <h1 className="text-xl font-semibold">Reset Password</h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Enter your new password below.
          </p>

          <Suspense fallback={<p className="mt-4 text-xs text-[var(--text-muted)]">Loading...</p>}>
            <ResetPasswordForm />
          </Suspense>

          <p className="mt-5 text-center text-xs text-[var(--text-secondary)]">
            <Link href="/login" className="text-[var(--accent)] hover:underline font-medium">
              Back to Sign In
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
