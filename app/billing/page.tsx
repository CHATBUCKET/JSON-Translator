"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import toast from "react-hot-toast";
import { CheckCircleIcon, CreditCardIcon, KeyIcon } from "@heroicons/react/24/outline";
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
  const [monthlyCharsUsed, setMonthlyCharsUsed] = useState(0);
  const [monthlyCharLimit, setMonthlyCharLimit] = useState(20_000);
  const [usageResetDate, setUsageResetDate] = useState<string>("");
  const [hasByokKey, setHasByokKey] = useState(false);
  const [billingHistory, setBillingHistory] = useState<BillingItem[]>([]);
  const [processing, setProcessing] = useState(false);

  const loadPlanData = () => {
    fetch("/api/plan")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.plan) setCurrentPlan(d.plan);
        if (typeof d?.monthlyCharsUsed === "number") setMonthlyCharsUsed(d.monthlyCharsUsed);
        if (typeof d?.monthlyCharLimit === "number") setMonthlyCharLimit(d.monthlyCharLimit);
        if (d?.usageResetDate) setUsageResetDate(new Date(d.usageResetDate).toLocaleDateString());
        if (typeof d?.hasByokKey === "boolean") setHasByokKey(d.hasByokKey);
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
        toast.error(orderData.error || "Could not initiate checkout.");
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

  const quotaPct =
    monthlyCharLimit > 0 ? Math.min(100, Math.round((monthlyCharsUsed / monthlyCharLimit) * 100)) : 0;

  return (
    <AppShell title="Billing & Plans" currentRoute="billing">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      <div className="mx-auto w-full max-w-5xl space-y-6">
        <div className="grid sm:grid-cols-3 gap-3">
          <StatCard label="Current Plan" value={PLANS[currentPlan].name} subtext={PLANS[currentPlan].price} />
          <StatCard
            label="Monthly AI Quota"
            value={hasByokKey ? "Unlimited" : `${monthlyCharsUsed.toLocaleString()} / ${monthlyCharLimit.toLocaleString()}`}
            subtext={hasByokKey ? "BYOK Active" : `Resets ${usageResetDate || "next month"}`}
          />
          <StatCard
            label="File & Batch Limits"
            value={`${PLANS[currentPlan].maxKeys} keys`}
            subtext={`${PLANS[currentPlan].maxBatchLanguages} batch langs • ${PLANS[currentPlan].ocrAndUrlEnabled ? "OCR & URL enabled" : "OCR locked"}`}
          />
        </div>

        {/* Monthly Quota Progress & BYOK Banner */}
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">Monthly Built-in AI Quota</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {hasByokKey
                  ? "Your own API key (BYOK) is active — translations are unlimited."
                  : `${monthlyCharsUsed.toLocaleString()} of ${monthlyCharLimit.toLocaleString()} characters used (${quotaPct}%).`}
              </p>
            </div>
            <Link
              href="/translate?tab=settings"
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition"
            >
              <KeyIcon className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{hasByokKey ? "Manage BYOK Key" : "Add Free BYOK Key"}</span>
            </Link>
          </div>
          {!hasByokKey && (
            <div className="h-2 w-full rounded-full bg-[var(--bg-secondary)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent)] transition-all duration-300"
                style={{ width: `${quotaPct}%` }}
              />
            </div>
          )}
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
                      {p.monthlyCharLimit.toLocaleString()} AI chars / month
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircleIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
                      Unlimited with BYOK
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircleIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
                      Up to {p.maxKeys} keys/file • {p.maxBatchLanguages} batch langs
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircleIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
                      {p.ocrAndUrlEnabled ? "OCR-to-JSON & URL Import" : "JSON & CSV Upload"}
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
            Subscription Billing History (INR)
          </div>
          {billingHistory.length === 0 ? (
            <p className="p-6 text-xs text-[var(--text-muted)] text-center">
              No subscription payments yet.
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
    </AppShell>
  );
}
