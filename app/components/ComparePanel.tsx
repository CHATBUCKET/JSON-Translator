"use client";

import { useMemo, useState } from "react";
import { analyzeJsonDiagnostics, computeJsonDiff } from "../lib/jsonUtils";

type Props = {
  sourceRaw: string;
  sourceData: unknown;
  translatedData: unknown;
};

export default function ComparePanel({ sourceRaw, sourceData, translatedData }: Props) {
  const [filter, setFilter] = useState<"all" | "modified" | "removed" | "added">("all");

  const diagnostics = useMemo(() => {
    if (!sourceData) return [];
    return analyzeJsonDiagnostics(sourceRaw, sourceData, translatedData ?? undefined);
  }, [sourceRaw, sourceData, translatedData]);

  const diffRows = useMemo(() => {
    if (!sourceData || !translatedData) return [];
    return computeJsonDiff(sourceData, translatedData);
  }, [sourceData, translatedData]);

  const filteredDiff = diffRows.filter((r) => filter === "all" || r.status === filter);

  if (!sourceData) {
    return (
      <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-10 text-center">
        <p className="text-sm font-medium text-zinc-300">No valid JSON loaded</p>
        <p className="mt-1 text-xs text-zinc-500">
          Paste or upload JSON in the JSON Translator tab to run diagnostics and compare diffs.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Diagnostics */}
      <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5">
        <h2 className="text-sm font-semibold text-zinc-100 mb-3">
          JSON Diagnostics ({diagnostics.length})
        </h2>
        {diagnostics.length === 0 ? (
          <p className="text-xs text-emerald-300">
            No duplicate keys, empty strings, null values, or missing translation keys detected.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
            {diagnostics.map((d, i) => (
              <div
                key={`${d.path}-${i}`}
                className="rounded-xl border border-white/10 bg-zinc-950/60 px-3 py-2 text-xs flex items-start gap-2"
              >
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-mono uppercase ${
                    d.type === "duplicate" || d.type === "missing"
                      ? "bg-rose-500/20 text-rose-300"
                      : "bg-amber-500/20 text-amber-300"
                  }`}
                >
                  {d.type}
                </span>
                <div>
                  <div className="font-mono text-zinc-200">{d.path}</div>
                  <div className="text-zinc-400">{d.message}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Diff Viewer */}
      <div className="rounded-2xl border border-white/10 bg-zinc-950/70 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-zinc-900/60 px-4 py-2.5">
          <span className="text-xs font-semibold text-zinc-200">
            JSON Diff Viewer ({filteredDiff.length} keys)
          </span>
          <div className="flex items-center gap-1.5">
            {(["all", "modified", "removed", "added"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded-lg px-2.5 py-1 text-[11px] capitalize transition cursor-pointer ${
                  filter === f
                    ? "bg-indigo-500/30 text-indigo-200"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {!translatedData ? (
          <p className="text-xs text-zinc-500 text-center py-10">
            Run a translation first to compare source and translated values side-by-side.
          </p>
        ) : (
          <div className="max-h-[26rem] overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-zinc-900/95 border-b border-white/10 text-zinc-400">
                <tr>
                  <th className="py-2 px-3 font-medium">Path</th>
                  <th className="py-2 px-3 font-medium">Source</th>
                  <th className="py-2 px-3 font-medium">Target</th>
                  <th className="py-2 px-3 font-medium">Diff</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredDiff.map((row) => (
                  <tr key={row.path}>
                    <td className="py-2 px-3 font-mono text-zinc-400">{row.path}</td>
                    <td className="py-2 px-3 text-zinc-300">{row.sourceValue}</td>
                    <td className="py-2 px-3 text-emerald-300">{row.targetValue}</td>
                    <td className="py-2 px-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] capitalize ${
                          row.status === "modified"
                            ? "bg-indigo-500/20 text-indigo-300"
                            : row.status === "removed"
                            ? "bg-rose-500/20 text-rose-300"
                            : row.status === "added"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-zinc-500/20 text-zinc-400"
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
