"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import toast from "react-hot-toast";
import { CheckCircleIcon, CreditCardIcon } from "@heroicons/react/24/outline";
import AppShell from "../components/AppShell";
import StatCard from "../components/ui/StatCard";
import { PLANS, PlanId } from "../lib/plans";

type BillingItem = {
  id: string;
  plan: string;
  amountInr: number;
  date: string;
  status: string;
};

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Razorpay: any;
  }
}

export default function BillingPage() {
  const [currentPlan, setCurrentPlan] = useState<PlanId>("starter");
  const [balanceInr, setBalanceInr] = useState<number>(1500);
  const [billingHistory, setBillingHistory] = useState<BillingItem[]>([]);
  const [processing, setProcessing] = useState(false);
  const [showTopupModal, setShowTopupModal] = useState(false);
  const [topupAmount, setTopupAmount] = useState("500");
  const [autoDebit, setAutoDebit] = useState(false);

  const loadPlanData = () => {
    fetch("/api/plan")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.plan) setCurrentPlan(d.plan);
        if (typeof d?.balanceInr === "number") setBalanceInr(d.balanceInr);
        if (Array.isArray(d?.billingHistory)) setBillingHistory(d.billingHistory);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadPlanData();
  }, []);

  const handleRazorpayUpgrade = async (plan: "pro" | "team") => {
    setProcessing(true);
    try {
      const orderRes = await fetch("/api/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        toast.error(orderData.error || "Could not initiate Razorpay checkout.");
        setProcessing(false);
        return;
      }

      if (typeof window.Razorpay === "undefined") {
        toast.error("Razorpay SDK failed to load. Please refresh.");
        setProcessing(false);
        return;
      }

      const options = {
        key: orderData.keyId,
        amount: orderData.order.amount,
        currency: "INR",
        name: "JSON Translator Studio",
        description: `Upgrade to ${PLANS[plan].name}`,
        order_id: orderData.order.id,
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ plan, ...response }),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) {
            toast.error(verifyData.error || "Payment verification failed.");
            return;
          }
          toast.success(`Upgraded to ${PLANS[plan].name}!`);
          loadPlanData();
        },
        theme: { color: "#10B981" },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch {
      toast.error("Payment initialization failed.");
    } finally {
      setProcessing(false);
    }
  };

  const handleAddBalance = async (amount: number) => {
    setProcessing(true);
    try {
      const orderRes = await fetch("/api/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountInr: amount }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        toast.error(orderData.error || "Could not initiate payment.");
        setProcessing(false);
        return;
      }

      if (typeof window.Razorpay === "undefined") {
        toast.error("Payment SDK failed to load. Please refresh.");
        setProcessing(false);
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
          toast.success(`Added ₹${amount.toLocaleString("en-IN")} to wallet!`);
          loadPlanData();
        },
        theme: { color: "#10B981" },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch {
      toast.error("Payment initialization failed.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <AppShell title="Billing & Plans" currentRoute="billing">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      <div className="mx-auto w-full max-w-5xl space-y-6">
        <div className="grid sm:grid-cols-3 gap-3">
          <StatCard label="Current Plan" value={PLANS[currentPlan].name} subtext={PLANS[currentPlan].price} />
          <StatCard
            label="Remaining Balance"
            value={`₹${balanceInr.toLocaleString("en-IN")}`}
            subtext="Used for translation keys"
          />
          <StatCard
            label="Key Limit"
            value={`${PLANS[currentPlan].maxKeys} keys`}
            subtext={`₹${PLANS[currentPlan].perKeyInr}/key • ${PLANS[currentPlan].maxBatchLanguages} batch langs`}
          />
        </div>

        {/* Wallet Top-up */}
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Translation Wallet (INR)</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Upgrading a plan does not deduct from your remaining translation balance.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={processing}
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

        {/* Plans */}
        <div className="grid md:grid-cols-3 gap-4">
          {Object.values(PLANS).map((p) => {
            const isActive = currentPlan === p.id;
            return (
              <div
                key={p.id}
                className={`rounded-lg border p-5 flex flex-col justify-between gap-4 ${
                  isActive
                    ? "border-[var(--accent)] bg-[var(--bg-card)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-card)]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold">{p.name}</h3>
                    <span className="text-xs font-mono text-[var(--accent)]">{p.price}</span>
                  </div>
                  <ul className="mt-4 space-y-2 text-xs text-[var(--text-secondary)]">
                    <li className="flex items-center gap-2">
                      <CheckCircleIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
                      Up to {p.maxKeys} keys per file
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircleIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
                      ₹{p.perKeyInr} per translated key
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircleIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
                      Up to {p.maxBatchLanguages} batch languages
                    </li>
                  </ul>
                </div>

                {p.id === "starter" ? (
                  <button
                    type="button"
                    disabled={isActive}
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-50"
                  >
                    {isActive ? "Current Plan" : "Free Tier"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isActive || processing}
                    onClick={() => handleRazorpayUpgrade(p.id as "pro" | "team")}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-3 py-2 text-xs font-semibold text-white transition cursor-pointer disabled:opacity-50"
                  >
                    <CreditCardIcon className="w-4 h-4" />
                    <span>{isActive ? "Current Plan" : `Upgrade (${p.price})`}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Billing History */}
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-semibold">
            Billing &amp; Usage History (INR)
          </div>
          {billingHistory.length === 0 ? (
            <p className="p-6 text-xs text-[var(--text-muted)] text-center">
              No transactions yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <tr>
                    <th className="py-2 px-4 font-medium">Description</th>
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
                disabled={processing}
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
                {processing ? "Adding..." : "Add Funds"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
