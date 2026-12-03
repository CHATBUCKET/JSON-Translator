"use client";

import { BatchLanguageTask, LanguageOption } from "../lib/types";
import {
  PlayIcon,
  PauseIcon,
  StopIcon,
  ArrowPathIcon,
  ArchiveBoxArrowDownIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";

type Props = {
  languages: LanguageOption[];
  tasks: BatchLanguageTask[];
  isRunning: boolean;
  isPaused: boolean;
  onAddLanguage: (lang: LanguageOption) => void;
  onRemoveLanguage: (code: string) => void;
  onStartBatch: () => void;
  onTogglePause: () => void;
  onCancelBatch: () => void;
  onRetryFailed: () => void;
  onDownloadZip: () => void;
};

export default function BatchPanel({
  languages,
  tasks,
  isRunning,
  isPaused,
  onAddLanguage,
  onRemoveLanguage,
  onStartBatch,
  onTogglePause,
  onCancelBatch,
  onRetryFailed,
  onDownloadZip,
}: Props) {
  const completedTasks = tasks.filter((t) => t.status === "completed" && t.result);
  const hasFailed = tasks.some((t) => t.status === "failed");

  return (
    <div className="flex flex-col gap-5">
      {/* Queue Controls */}
      <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <select
            defaultValue=""
            onChange={(e) => {
              const found = languages.find((l) => l.code === e.target.value);
              if (found) onAddLanguage(found);
              e.target.value = "";
            }}
            className="rounded-xl bg-zinc-950/70 border border-white/10 px-3 py-2 text-xs text-zinc-100 outline-none"
          >
            <option value="" disabled>
              + Add language to queue...
            </option>
            {languages
              .filter((l) => l.code !== "")
              .map((l) => (
                <option key={l.code} value={l.code} className="bg-zinc-900">
                  {l.name} ({l.code})
                </option>
              ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isRunning ? (
            <button
              type="button"
              onClick={onStartBatch}
              disabled={tasks.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-semibold text-white transition disabled:opacity-40 cursor-pointer"
            >
              <PlayIcon className="w-4 h-4" />
              Start Queue
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onTogglePause}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/15 hover:bg-amber-500/25 px-3.5 py-2 text-xs font-semibold text-amber-300 transition cursor-pointer"
              >
                {isPaused ? <PlayIcon className="w-4 h-4" /> : <PauseIcon className="w-4 h-4" />}
                {isPaused ? "Resume" : "Pause"}
              </button>
              <button
                type="button"
                onClick={onCancelBatch}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/15 hover:bg-rose-500/25 px-3.5 py-2 text-xs font-semibold text-rose-300 transition cursor-pointer"
              >
                <StopIcon className="w-4 h-4" />
                Cancel
              </button>
            </>
          )}

          {hasFailed && !isRunning && (
            <button
              type="button"
              onClick={onRetryFailed}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-3.5 py-2 text-xs font-medium text-zinc-200 transition cursor-pointer"
            >
              <ArrowPathIcon className="w-4 h-4" />
              Retry Failed
            </button>
          )}

          <button
            type="button"
            onClick={onDownloadZip}
            disabled={completedTasks.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/15 hover:bg-emerald-500/25 px-4 py-2 text-xs font-semibold text-emerald-300 transition disabled:opacity-40 cursor-pointer"
          >
            <ArchiveBoxArrowDownIcon className="w-4 h-4" />
            Download ZIP ({completedTasks.length})
          </button>
        </div>
      </div>

      {/* Queue List */}
      {tasks.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-10 text-center">
          <p className="text-sm font-medium text-zinc-300">Batch queue is empty</p>
          <p className="mt-1 text-xs text-zinc-500">
            Add multiple target languages above to translate and export an organized{" "}
            <code className="text-zinc-300">locales/&lt;lang&gt;/common.json</code> ZIP archive.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {tasks.map((task) => (
            <div
              key={task.code}
              className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4 flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-semibold text-zinc-100">{task.name}</span>
                  <span className="ml-2 font-mono text-xs text-indigo-300">({task.code})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium capitalize ${
                      task.status === "completed"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : task.status === "failed" || task.status === "cancelled"
                        ? "bg-rose-500/20 text-rose-300"
                        : task.status === "translating"
                        ? "bg-indigo-500/20 text-indigo-300"
                        : "bg-zinc-500/20 text-zinc-300"
                    }`}
                  >
                    {task.status}
                  </span>
                  {!isRunning && (
                    <button
                      type="button"
                      onClick={() => onRemoveLanguage(task.code)}
                      className="text-zinc-500 hover:text-rose-400 cursor-pointer"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-300"
                  style={{ width: `${task.progress}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>
                  {task.completedCount}/{task.total} strings ({task.progress}%)
                </span>
                {task.failedCount > 0 && (
                  <span className="text-rose-400">{task.failedCount} failed</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
