"use client";

import { useMemo, useState } from "react";
import { ReviewEntry, TranslationStatus } from "../lib/types";
import { runTranslationQa } from "../lib/qa";
import { translateTextWithRetry } from "../lib/translator";
import {
  CheckCircleIcon,
  ArrowUturnLeftIcon,
  ClipboardIcon,
  ExclamationTriangleIcon,
  LanguageIcon,
} from "@heroicons/react/24/outline";
import toast from "react-hot-toast";

type Props = {
  entries: ReviewEntry[];
  onUpdateEntry: (path: string, newValue: string, status: TranslationStatus) => void;
  onRevertEntry: (path: string) => void;
};

export default function ReviewPanel({ entries, onUpdateEntry, onRevertEntry }: Props) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const qaMap = useMemo(() => runTranslationQa(entries), [entries]);
  const qaCount = qaMap.size;

  const filtered = entries.filter((e) => {
    const matchesSearch =
      e.path.toLowerCase().includes(search.toLowerCase()) ||
      e.source.toLowerCase().includes(search.toLowerCase()) ||
      e.translated.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "qa" ? qaMap.has(e.path) : e.status === statusFilter);
    return matchesSearch && matchesStatus;
  });

  const total = entries.length;
  const completed = entries.filter((e) => e.status === "translated" || e.status === "reviewed" || e.status === "memory").length;
  const reviewedCount = entries.filter((e) => e.status === "reviewed").length;
  const failedCount = entries.filter((e) => e.status === "failed").length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-10 text-center">
        <p className="text-sm font-medium text-zinc-300">No translations to review yet</p>
        <p className="mt-1 text-xs text-zinc-500">
          Run a translation in the JSON Translator tab to inspect, edit, and approve strings here.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Stats & Filters */}
      <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div>
            <span className="text-zinc-400">Completion: </span>
            <strong className="text-emerald-300">{percent}%</strong> ({completed}/{total})
          </div>
          <div>
            <span className="text-zinc-400">Reviewed: </span>
            <strong className="text-indigo-300">{reviewedCount}</strong>
          </div>
          {failedCount > 0 && (
            <div>
              <span className="text-zinc-400">Failed: </span>
              <strong className="text-rose-400">{failedCount}</strong>
            </div>
          )}
          {qaCount > 0 && (
            <div>
              <span className="text-zinc-400">QA Warnings: </span>
              <strong className="text-amber-400">{qaCount}</strong>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            placeholder="Search key, source, or target..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-xl bg-zinc-950/70 border border-white/10 px-3 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 outline-none focus:border-indigo-500/60"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl bg-zinc-950/70 border border-white/10 px-3 py-1.5 text-xs text-zinc-200 outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="qa">QA Warnings ({qaCount})</option>
            <option value="translated">Translated</option>
            <option value="memory">From Memory</option>
            <option value="reviewed">Reviewed</option>
            <option value="failed">Failed</option>
            <option value="pending">Pending</option>
          </select>
        </div>
      </div>

      {/* Review Table */}
      <div className="rounded-2xl border border-white/10 bg-zinc-950/70 overflow-hidden">
        <div className="max-h-[32rem] overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-zinc-900/95 border-b border-white/10 text-zinc-400">
              <tr>
                <th className="py-2.5 px-3 font-medium">Key Path</th>
                <th className="py-2.5 px-3 font-medium">Source</th>
                <th className="py-2.5 px-3 font-medium">Translation</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((entry) => (
                <tr key={entry.path} className="hover:bg-white/[0.02]">
                  <td className="py-2.5 px-3 font-mono text-zinc-400 align-top max-w-[160px] break-all">
                    {entry.path}
                  </td>
                  <td className="py-2.5 px-3 text-zinc-300 align-top max-w-[220px]">
                    {entry.source}
                  </td>
                  <td className="py-2 px-3 align-top min-w-[240px]">
                    <input
                      type="text"
                      value={entry.translated}
                      onChange={(e) => onUpdateEntry(entry.path, e.target.value, "reviewed")}
                      className="w-full rounded-lg bg-zinc-900/80 border border-white/10 px-2.5 py-1.5 text-emerald-300 outline-none focus:border-indigo-500/60"
                    />
                    {qaMap.get(entry.path)?.map((issue, idx) => (
                      <div
                        key={idx}
                        className="mt-1 flex items-center gap-1 text-[10px] text-amber-400"
                      >
                        <ExclamationTriangleIcon className="w-3 h-3 shrink-0" />
                        <span>{issue.message}</span>
                      </div>
                    ))}
                  </td>
                  <td className="py-2.5 px-3 align-top">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        entry.status === "reviewed"
                          ? "bg-indigo-500/20 text-indigo-300"
                          : entry.status === "memory"
                          ? "bg-amber-500/20 text-amber-300"
                          : entry.status === "failed"
                          ? "bg-rose-500/20 text-rose-300"
                          : "bg-emerald-500/20 text-emerald-300"
                      }`}
                    >
                      {entry.status === "memory" ? "Memory" : entry.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 align-top text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        title="Mark as Reviewed"
                        onClick={() => onUpdateEntry(entry.path, entry.translated, "reviewed")}
                        className="rounded-lg p-1 text-zinc-400 hover:text-indigo-300 hover:bg-white/5 cursor-pointer"
                      >
                        <CheckCircleIcon className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        title="Revert to Source"
                        onClick={() => onRevertEntry(entry.path)}
                        className="rounded-lg p-1 text-zinc-400 hover:text-amber-300 hover:bg-white/5 cursor-pointer"
                      >
                        <ArrowUturnLeftIcon className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        title="Back-Translate to English"
                        onClick={async () => {
                          const tid = toast.loading("Back-translating...");
                          try {
                            const back = await translateTextWithRetry(entry.translated, "en");
                            toast.success(`Back-translation: "${back}"`, { id: tid, duration: 5000 });
                          } catch {
                            toast.error("Back-translation failed", { id: tid });
                          }
                        }}
                        className="rounded-lg p-1 text-zinc-400 hover:text-emerald-300 hover:bg-white/5 cursor-pointer"
                      >
                        <LanguageIcon className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        title="Copy Value"
                        onClick={() => {
                          navigator.clipboard.writeText(entry.translated);
                          toast.success("Value copied");
                        }}
                        className="rounded-lg p-1 text-zinc-400 hover:text-zinc-200 hover:bg-white/5 cursor-pointer"
                      >
                        <ClipboardIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
