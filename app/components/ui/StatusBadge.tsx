"use client";

type StatusType =
  | "pending"
  | "translated"
  | "reviewed"
  | "failed"
  | "memory"
  | "queued"
  | "translating"
  | "paused"
  | "completed"
  | "cancelled";

const STYLES: Record<StatusType, string> = {
  translated: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  completed: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  reviewed: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
  memory: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  translating: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
  paused: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  failed: "bg-rose-500/10 text-rose-500 border-rose-500/20",
  cancelled: "bg-rose-500/10 text-rose-500 border-rose-500/20",
  pending: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
  queued: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
};

export default function StatusBadge({
  status,
  label,
}: {
  status: StatusType;
  label?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${
        STYLES[status] || STYLES.pending
      }`}
    >
      {label ?? (status === "memory" ? "From Memory" : status)}
    </span>
  );
}
