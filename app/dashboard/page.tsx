"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  UserCircleIcon,
  LanguageIcon,
  ClockIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";
import AppShell from "../components/AppShell";
import StatCard from "../components/ui/StatCard";
import { PLANS, PlanId } from "../lib/plans";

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

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [currentPlan, setCurrentPlan] = useState<PlanId>("starter");
  const [monthlyCharsUsed, setMonthlyCharsUsed] = useState(0);
  const [monthlyCharLimit, setMonthlyCharLimit] = useState(20_000);
  const [hasByokKey, setHasByokKey] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/profile").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/projects").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/plan").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([profRes, projRes, planRes]) => {
        if (profRes?.profile) setProfile(profRes.profile);
        if (Array.isArray(projRes?.projects)) setProjects(projRes.projects);
        if (planRes?.plan) setCurrentPlan(planRes.plan);
        if (typeof planRes?.monthlyCharsUsed === "number") setMonthlyCharsUsed(planRes.monthlyCharsUsed);
        if (typeof planRes?.monthlyCharLimit === "number") setMonthlyCharLimit(planRes.monthlyCharLimit);
        if (typeof planRes?.hasByokKey === "boolean") setHasByokKey(planRes.hasByokKey);
      })
      .finally(() => setLoading(false));
  }, []);

  const totalStrings = projects.reduce((sum, p) => sum + (p.totalStrings || 0), 0);
  const avgCompletion =
    projects.length > 0
      ? Math.round(projects.reduce((sum, p) => sum + (p.completionPercent || 0), 0) / projects.length)
      : 0;

  return (
    <AppShell title="Dashboard" currentRoute="dashboard">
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
          <StatCard
            label="Saved Projects"
            value={`${projects.length} / ${PLANS[currentPlan].maxSavedProjects >= 1_000_000 ? "∞" : PLANS[currentPlan].maxSavedProjects}`}
            subtext="Cloud synced"
          />
          <StatCard label="Strings Translated" value={totalStrings} subtext={`${avgCompletion}% avg completion`} />
          <StatCard
            label="Monthly AI Quota"
            value={hasByokKey ? "Unlimited" : `${monthlyCharsUsed.toLocaleString()} / ${monthlyCharLimit.toLocaleString()}`}
            subtext={hasByokKey ? "BYOK Active" : "Characters used"}
          />
          <StatCard
            label="Current Plan"
            value={PLANS[currentPlan].name}
            subtext={`Up to ${PLANS[currentPlan].maxKeys} keys / ${PLANS[currentPlan].maxBatchLanguages} batch langs`}
          />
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
      </div>
    </AppShell>
  );
}
