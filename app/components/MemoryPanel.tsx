"use client";

import { useState } from "react";
import { TranslationMemoryEntry } from "../lib/types";
import { TrashIcon } from "@heroicons/react/24/outline";

type Props = {
  entries: TranslationMemoryEntry[];
  onUpdate: (entry: TranslationMemoryEntry) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
};

export default function MemoryPanel({ entries, onUpdate, onDelete, onClearAll }: Props) {
  const [search, setSearch] = useState("");

  const filtered = entries.filter(
    (e) =>
      e.sourceText.toLowerCase().includes(search.toLowerCase()) ||
      e.translatedText.toLowerCase().includes(search.toLowerCase()) ||
      e.targetLang.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">
            Translation Memory ({entries.length})
          </h2>
          <p className="text-xs text-zinc-400">
            Cached phrases are reused automatically to save API calls and keep translations consistent.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Search memory..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-xl bg-zinc-950/70 border border-white/10 px-3 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 outline-none focus:border-indigo-500/60"
          />
          {entries.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-1.5 text-xs font-medium text-rose-300 transition cursor-pointer"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-10 text-center">
          <p className="text-sm font-medium text-zinc-300">No translation memory entries</p>
          <p className="mt-1 text-xs text-zinc-500">
            Translated phrases are stored in IndexedDB automatically after each translation.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-zinc-950/70 overflow-hidden">
          <div className="max-h-[30rem] overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-zinc-900/95 border-b border-white/10 text-zinc-400">
                <tr>
                  <th className="py-2.5 px-3 font-medium">Target</th>
                  <th className="py-2.5 px-3 font-medium">Source Phrase</th>
                  <th className="py-2.5 px-3 font-medium">Saved Translation</th>
                  <th className="py-2.5 px-3 font-medium text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-2.5 px-3 font-mono text-indigo-300">{entry.targetLang}</td>
                    <td className="py-2.5 px-3 text-zinc-300 max-w-[240px]">{entry.sourceText}</td>
                    <td className="py-2 px-3 min-w-[240px]">
                      <input
                        type="text"
                        value={entry.translatedText}
                        onChange={(e) =>
                          onUpdate({ ...entry, translatedText: e.target.value, updatedAt: Date.now() })
                        }
                        className="w-full rounded-lg bg-zinc-900/80 border border-white/10 px-2.5 py-1.5 text-emerald-300 outline-none focus:border-indigo-500/60"
                      />
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDelete(entry.id)}
                        className="rounded-lg p-1 text-zinc-400 hover:text-rose-400 hover:bg-white/5 cursor-pointer"
                      >
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
