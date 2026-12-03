"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import {
  ArrowRightIcon,
  UserCircleIcon,
  LanguageIcon,
  CircleStackIcon,
  ClockIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";
import AppShell from "../components/AppShell";
import StatCard from "../components/ui/StatCard";
import { PLANS, PlanId } from "../lib/plans";
import toast from "react-hot-toast";

type ProfileData = {
  name: string;
  email: string;
  role: string;
  avatarUrl: string;
  loginHistory: Array<{ timestamp: string; ip: string; userAgent: string }>;
};

type ProjectItem = {
  id: string;
  sourceLang: string;
  targetLang: string;
  createdAt: string;
  completionPercent: number;
  totalStrings: number;
};

type BillingItem = {
  id: string;
  plan: string;
  amountInr: number;
  date: string;
  status: string;
};

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [memoryCount, setMemoryCount] = useState(0);
  const [currentPlan, setCurrentPlan] = useState<PlanId>("starter");
  const [balanceInr, setBalanceInr] = useState<number>(1500);
  const [billingHistory, setBillingHistory] = useState<BillingItem[]>([]);
  const [upgradingPlan, setUpgradingPlan] = useState(false);
  const [showTopupModal, setShowTopupModal] = useState(false);
  const [topupAmount, setTopupAmount] = useState("500");
  const [autoDebit, setAutoDebit] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/profile").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/projects").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/memory").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/plan").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([profRes, projRes, memRes, planRes]) => {
        if (profRes?.profile) setProfile(profRes.profile);
        if (Array.isArray(projRes?.projects)) setProjects(projRes.projects);
        if (Array.isArray(memRes?.entries)) setMemoryCount(memRes.entries.length);
        if (planRes?.plan) setCurrentPlan(planRes.plan);
        if (typeof planRes?.balanceInr === "number") setBalanceInr(planRes.balanceInr);
        if (Array.isArray(planRes?.billingHistory)) setBillingHistory(planRes.billingHistory);
      })
      .finally(() => setLoading(false));
  }, []);

  const handlePlanChange = async (plan: PlanId) => {
    setUpgradingPlan(true);
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update plan.");
        return;
      }
      setCurrentPlan(data.plan);
      if (typeof data.balanceInr === "number") setBalanceInr(data.balanceInr);
      if (Array.isArray(data.billingHistory)) setBillingHistory(data.billingHistory);
      toast.success(`Switched to ${PLANS[plan].name} plan!`);
    } catch {
      toast.error("Network error.");
    } finally {
      setUpgradingPlan(false);
    }
  };

  const handleAddBalance = async (amount: number) => {
    setUpgradingPlan(true);
    try {
      const orderRes = await fetch("/api/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountInr: amount }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        toast.error(orderData.error || "Could not initiate payment.");
        setUpgradingPlan(false);
        return;
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const Rzp = (window as any).Razorpay;
      if (typeof Rzp === "undefined") {
        toast.error("Payment SDK failed to load. Please refresh.");
        setUpgradingPlan(false);
        return;
      }

      const options = {
        key: orderData.keyId,
        amount: orderData.order.amount,
        currency: "INR",
        name: "JSON Translator Studio",
        description: `Wallet Top-Up (₹${amount})`,
        order_id: orderData.order.id,
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ amountInr: amount, ...response }),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) {
            toast.error(verifyData.error || "Payment verification failed.");
            return;
          }
          setBalanceInr(verifyData.balanceInr);
          toast.success(`Added ₹${amount.toLocaleString("en-IN")} to balance!`);
        },
        theme: { color: "#10B981" },
      };

      const rzp = new Rzp(options);
      rzp.open();
    } catch {
      toast.error("Payment initialization failed.");
    } finally {
      setUpgradingPlan(false);
    }
  };

  const totalStrings = projects.reduce((sum, p) => sum + (p.totalStrings || 0), 0);
  const avgCompletion =
    projects.length > 0
      ? Math.round(projects.reduce((sum, p) => sum + (p.completionPercent || 0), 0) / projects.length)
      : 0;

  return (
    <AppShell title="Dashboard" currentRoute="dashboard">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <div className="mx-auto w-full max-w-6xl space-y-6">
        {/* Welcome Banner */}
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {profile?.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt="Avatar"
                className="h-12 w-12 rounded-lg object-cover border border-[var(--border-subtle)]"
              />
            ) : (
              <div className="h-12 w-12 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--text-muted)]">
                <UserCircleIcon className="w-7 h-7" />
              </div>
            )}
            <div>
              <h1 className="text-lg font-semibold">
                {loading ? "Loading..." : `Welcome back, ${profile?.name || "Developer"}`}
              </h1>
              <p className="text-xs text-[var(--text-secondary)]">
                {profile?.email}{" "}
                {profile?.role && (
                  <span className="ml-1.5 rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-mono uppercase">
                    {profile.role}
                  </span>
                )}
              </p>
            </div>
          </div>

          <Link
            href="/translate"
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-4 py-2 text-xs font-semibold text-white transition"
          >
            <LanguageIcon className="w-4 h-4" />
            <span>New Translation</span>
          </Link>
        </div>

        {/* Live Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard label="Saved Projects" value={projects.length} subtext="Last 20 synced" />
          <StatCard label="Strings Translated" value={totalStrings} subtext={`${avgCompletion}% avg completion`} />
          <StatCard
            label="Remaining Balance"
            value={`₹${balanceInr.toLocaleString("en-IN")}`}
            subtext="INR Wallet"
          />
          <StatCard
            label="Current Plan"
            value={PLANS[currentPlan].name}
            subtext={`Up to ${PLANS[currentPlan].maxKeys} keys / ${PLANS[currentPlan].maxBatchLanguages} batch langs`}
          />
        </div>

        {/* Wallet Top-Up */}
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[var(--text-secondary)]">
            Need more translation credits? Top up your INR wallet:
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={upgradingPlan}
              onClick={() => setShowTopupModal(true)}
              className="rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              + Add Balance
            </button>
            <button
              type="button"
              onClick={() => {
                setAutoDebit((prev) => {
                  const next = !prev;
                  toast.success(next ? "Auto-Debit enabled" : "Auto-Debit disabled");
                  return next;
                });
              }}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer transition ${
                autoDebit
                  ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
              }`}
            >
              Auto-Debit: {autoDebit ? "ON" : "OFF"}
            </button>
          </div>
        </div>

        {/* Recent Projects & Login History */}
        <div className="grid lg:grid-cols-2 gap-5">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center justify-between">
              <span className="text-xs font-semibold flex items-center gap-2">
                <ClockIcon className="w-4 h-4 text-[var(--accent)]" />
                Recent Translation Projects
              </span>
              <Link href="/translate" className="text-[11px] text-[var(--accent)] hover:underline">
                View in Studio
              </Link>
            </div>
            {projects.length === 0 ? (
              <p className="p-6 text-xs text-[var(--text-muted)] text-center">
                No projects yet. Run a translation in the Studio to see it here.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                    <tr>
                      <th className="py-2 px-4 font-medium">Languages</th>
                      <th className="py-2 px-4 font-medium">Strings</th>
                      <th className="py-2 px-4 font-medium">Completion</th>
                      <th className="py-2 px-4 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {projects.slice(0, 6).map((p) => (
                      <tr key={p.id}>
                        <td className="py-2 px-4 font-mono text-[var(--accent)]">
                          {p.sourceLang} → {p.targetLang}
                        </td>
                        <td className="py-2 px-4 text-[var(--text-secondary)]">{p.totalStrings}</td>
                        <td className="py-2 px-4 text-emerald-500 font-medium">
                          {p.completionPercent}%
                        </td>
                        <td className="py-2 px-4 text-[var(--text-muted)] whitespace-nowrap">
                          {p.createdAt}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center justify-between">
              <span className="text-xs font-semibold flex items-center gap-2">
                <ShieldCheckIcon className="w-4 h-4 text-[var(--accent)]" />
                Recent Login Activity
              </span>
              <Link href="/profile" className="text-[11px] text-[var(--accent)] hover:underline">
                Manage Security
              </Link>
            </div>
            {!profile?.loginHistory?.length ? (
              <p className="p-6 text-xs text-[var(--text-muted)] text-center">
                No login activity recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                    <tr>
                      <th className="py-2 px-4 font-medium">Date</th>
                      <th className="py-2 px-4 font-medium">IP</th>
                      <th className="py-2 px-4 font-medium">Device</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {profile.loginHistory.slice(0, 6).map((item, idx) => (
                      <tr key={idx}>
                        <td className="py-2 px-4 text-[var(--text-primary)] whitespace-nowrap">
                          {new Date(item.timestamp).toLocaleString()}
                        </td>
                        <td className="py-2 px-4 font-mono text-[var(--text-secondary)]">
                          {item.ip}
                        </td>
                        <td className="py-2 px-4 text-[var(--text-muted)] max-w-[180px] truncate">
                          {item.userAgent}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Billing History (INR) */}
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-semibold">
            Billing History (INR)
          </div>
          {billingHistory.length === 0 ? (
            <p className="p-6 text-xs text-[var(--text-muted)] text-center">
              No billing transactions yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <tr>
                    <th className="py-2 px-4 font-medium">Plan</th>
                    <th className="py-2 px-4 font-medium">Amount</th>
                    <th className="py-2 px-4 font-medium">Status</th>
                    <th className="py-2 px-4 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {billingHistory.map((b) => (
                    <tr key={b.id}>
                      <td className="py-2 px-4 font-medium text-[var(--text-primary)]">{b.plan}</td>
                      <td className="py-2 px-4 font-mono text-[var(--text-primary)]">
                        ₹{b.amountInr.toLocaleString("en-IN")}
                      </td>
                      <td className="py-2 px-4 text-emerald-500 capitalize">{b.status}</td>
                      <td className="py-2 px-4 text-[var(--text-muted)] whitespace-nowrap">
                        {new Date(b.date).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Top-Up Modal */}
      {showTopupModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] p-5 shadow-xl">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Add INR Balance
            </h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Enter an amount between ₹100 and ₹50,000.
            </p>
            <input
              type="number"
              min={100}
              max={50000}
              value={topupAmount}
              onChange={(e) => setTopupAmount(e.target.value)}
              className="mt-4 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowTopupModal(false)}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={upgradingPlan}
                onClick={async () => {
                  const amt = Number(topupAmount);
                  if (!Number.isFinite(amt) || amt < 100 || amt > 50000) {
                    toast.error("Enter a valid amount (₹100 - ₹50,000).");
                    return;
                  }
                  await handleAddBalance(amt);
                  setShowTopupModal(false);
                }}
                className="rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-4 py-1.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
              >
                {upgradingPlan ? "Adding..." : "Add Funds"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
