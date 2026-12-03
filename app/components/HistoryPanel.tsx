"use client";

import { HistoryProject } from "../lib/types";
import { ArrowDownTrayIcon, TrashIcon, ArrowPathIcon } from "@heroicons/react/24/outline";

type Props = {
  items: HistoryProject[];
  onRestore: (item: HistoryProject) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
};

export default function HistoryPanel({ items, onRestore, onDelete, onClearAll }: Props) {
  const exportItem = (item: HistoryProject) => {
    const blob = new Blob([JSON.stringify(item.translatedData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `translated_${item.targetLang}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-4 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">
            Translation History ({items.length}/20)
          </h2>
          <p className="text-xs text-zinc-400">
            Stored persistently in IndexedDB. Restore or export any previous project.
          </p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-1.5 text-xs font-medium text-rose-300 transition cursor-pointer"
          >
            Clear History
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-10 text-center">
          <p className="text-sm font-medium text-zinc-300">No translation history yet</p>
          <p className="mt-1 text-xs text-zinc-500">
            Completed translations will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs font-mono text-indigo-300">
                    {item.sourceLang} → {item.targetLang}
                  </div>
                  <div className="mt-1 text-[11px] text-zinc-400">{item.createdAt}</div>
                </div>
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                  {item.completionPercent}% ({item.totalStrings} keys)
                </span>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => onRestore(item)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 px-3 py-1.5 text-xs font-medium text-indigo-300 transition cursor-pointer"
                >
                  <ArrowPathIcon className="w-3.5 h-3.5" />
                  Restore
                </button>
                <button
                  type="button"
                  onClick={() => exportItem(item)}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-xs text-zinc-200 transition cursor-pointer"
                >
                  <ArrowDownTrayIcon className="w-3.5 h-3.5" />
                  Export
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  className="rounded-lg p-1.5 text-zinc-400 hover:text-rose-400 hover:bg-white/5 cursor-pointer"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
