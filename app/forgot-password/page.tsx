"use client";

import { useState } from "react";
import Link from "next/link";
import { z } from "zod";
import toast from "react-hot-toast";
import Logo from "../components/Logo";
import ThemeToggle from "../ThemeToggle";

const forgotUiSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetUrl, setResetUrl] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = forgotUiSchema.safeParse({ email });
    if (!check.success) {
      toast.error(check.error.issues[0]?.message || "Invalid email.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Request failed.");
        return;
      }
      toast.success(data.message || "Reset link generated.");
      if (data.resetUrl) setResetUrl(data.resetUrl);
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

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
          <h1 className="text-xl font-semibold">Forgot Password</h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Enter your account email to generate a password reset link.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-4 py-2.5 text-sm font-semibold text-white transition disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Sending..." : "Generate Reset Link"}
            </button>
          </form>

          {resetUrl && (
            <div className="mt-5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3 text-xs">
              <div className="font-medium text-[var(--text-primary)] mb-1">Reset Link Ready:</div>
              <Link href={resetUrl} className="text-[var(--accent)] hover:underline break-all">
                Click here to reset your password
              </Link>
            </div>
          )}

          <p className="mt-5 text-center text-xs text-[var(--text-secondary)]">
            Remembered your password?{" "}
            <Link href="/login" className="text-[var(--accent)] hover:underline font-medium">
              Back to Sign In
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
