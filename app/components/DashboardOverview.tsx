"use client";

import StatCard from "./ui/StatCard";
import { BatchLanguageTask, ReviewEntry } from "../lib/types";

type Props = {
  totalSourceKeys: number;
  targetLangCode: string;
  targetLangName: string;
  reviewEntries: ReviewEntry[];
  batchTasks: BatchLanguageTask[];
};

export default function DashboardOverview({
  totalSourceKeys,
  targetLangCode,
  targetLangName,
  reviewEntries,
  batchTasks,
}: Props) {
  const translatedCount = reviewEntries.filter(
    (e) => e.status === "translated" || e.status === "reviewed" || e.status === "memory"
  ).length;
  const reviewedCount = reviewEntries.filter((e) => e.status === "reviewed").length;
  const failedCount = reviewEntries.filter((e) => e.status === "failed").length;
  const pendingCount = Math.max(0, totalSourceKeys - translatedCount);
  const completionPct =
    totalSourceKeys > 0 ? Math.round((translatedCount / totalSourceKeys) * 100) : 0;

  const targetCount = Math.max(1, batchTasks.length);

  return (
    <section className="mb-6 space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard label="Source Keys" value={totalSourceKeys} />
        <StatCard label="Target Languages" value={targetCount} />
        <StatCard label="Completion" value={`${completionPct}%`} />
        <StatCard label="Missing / Pending" value={pendingCount} />
        <StatCard label="Reviewed" value={reviewedCount} />
        <StatCard label="Failed" value={failedCount} />
      </div>

      {totalSourceKeys > 0 && (
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
          <div className="px-4 py-2 border-b border-[var(--border-subtle)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Active Language Progress
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <tr>
                  <th className="py-2 px-4 font-medium">Language</th>
                  <th className="py-2 px-4 font-medium">Translated</th>
                  <th className="py-2 px-4 font-medium">Missing</th>
                  <th className="py-2 px-4 font-medium">Reviewed</th>
                  <th className="py-2 px-4 font-medium">Completion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                <tr>
                  <td className="py-2 px-4 font-medium text-[var(--text-primary)]">
                    {targetLangName}{" "}
                    <span className="font-mono text-[var(--text-muted)]">({targetLangCode})</span>
                  </td>
                  <td className="py-2 px-4 text-[var(--text-secondary)]">{translatedCount}</td>
                  <td className="py-2 px-4 text-[var(--text-secondary)]">{pendingCount}</td>
                  <td className="py-2 px-4 text-[var(--text-secondary)]">{reviewedCount}</td>
                  <td className="py-2 px-4 font-mono text-[var(--accent)]">{completionPct}%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
