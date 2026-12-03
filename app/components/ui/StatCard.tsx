"use client";

export default function StatCard({
  label,
  value,
  subtext,
}: {
  label: string;
  value: string | number;
  subtext?: string;
}) {
  return (
    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-3">
      <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
        {label}
      </div>
      <div className="mt-1 text-xl font-semibold tracking-tight text-[var(--text-primary)]">
        {value}
      </div>
      {subtext && (
        <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{subtext}</div>
      )}
    </div>
  );
}
