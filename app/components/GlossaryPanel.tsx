"use client";

import { useState } from "react";
import { GlossaryEntry } from "../lib/types";
import { glossaryEntrySchema } from "../lib/schemas";
import { TrashIcon, PlusIcon } from "@heroicons/react/24/outline";
import toast from "react-hot-toast";

type Props = {
  entries: GlossaryEntry[];
  onAdd: (entry: GlossaryEntry) => void;
  onDelete: (id: string) => void;
};

export default function GlossaryPanel({ entries, onAdd, onDelete }: Props) {
  const [sourceTerm, setSourceTerm] = useState("");
  const [targetTerm, setTargetTerm] = useState("");
  const [targetLang, setTargetLang] = useState("*");
  const [doNotTranslate, setDoNotTranslate] = useState(false);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = glossaryEntrySchema.safeParse({
      sourceTerm,
      targetTerm,
      targetLang: targetLang.trim() || "*",
      doNotTranslate,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || "Invalid glossary entry.");
      return;
    }
    onAdd({
      id: Date.now().toString(),
      sourceTerm: parsed.data.sourceTerm,
      targetTerm: parsed.data.doNotTranslate ? parsed.data.sourceTerm : parsed.data.targetTerm,
      targetLang: parsed.data.targetLang,
      doNotTranslate: parsed.data.doNotTranslate,
    });
    setSourceTerm("");
    setTargetTerm("");
    setDoNotTranslate(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5 grid sm:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="block text-[11px] uppercase tracking-wider text-zinc-400 mb-1.5">
            Source Term
          </label>
          <input
            type="text"
            placeholder="e.g., Antigravity"
            value={sourceTerm}
            onChange={(e) => setSourceTerm(e.target.value)}
            className="w-full rounded-xl bg-zinc-950/70 border border-white/10 px-3 py-2 text-xs text-zinc-100 outline-none focus:border-indigo-500/60"
          />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-wider text-zinc-400 mb-1.5">
            Preferred Translation
          </label>
          <input
            type="text"
            placeholder="e.g., Antigravity"
            value={targetTerm}
            disabled={doNotTranslate}
            onChange={(e) => setTargetTerm(e.target.value)}
            className="w-full rounded-xl bg-zinc-950/70 border border-white/10 px-3 py-2 text-xs text-zinc-100 outline-none focus:border-indigo-500/60 disabled:opacity-40"
          />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-wider text-zinc-400 mb-1.5">
            Target Lang (* = All)
          </label>
          <input
            type="text"
            placeholder="* or es, fr"
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value)}
            className="w-full rounded-xl bg-zinc-950/70 border border-white/10 px-3 py-2 text-xs text-zinc-100 outline-none focus:border-indigo-500/60"
          />
        </div>
        <label className="flex items-center gap-2 text-xs text-zinc-300 pb-2 cursor-pointer">
          <input
            type="checkbox"
            checked={doNotTranslate}
            onChange={(e) => setDoNotTranslate(e.target.checked)}
            className="rounded border-white/20 bg-zinc-950"
          />
          Do not translate
        </label>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-semibold text-white transition cursor-pointer"
        >
          <PlusIcon className="w-4 h-4" />
          Add Term
        </button>
      </form>

      {entries.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-10 text-center">
          <p className="text-sm font-medium text-zinc-300">No glossary rules yet</p>
          <p className="mt-1 text-xs text-zinc-500">
            Add brand names, product terms, or preferred translations to enforce consistency.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-zinc-950/70 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-900/95 border-b border-white/10 text-zinc-400">
              <tr>
                <th className="py-2.5 px-3 font-medium">Source Term</th>
                <th className="py-2.5 px-3 font-medium">Target Term</th>
                <th className="py-2.5 px-3 font-medium">Language</th>
                <th className="py-2.5 px-3 font-medium">Rule</th>
                <th className="py-2.5 px-3 font-medium text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td className="py-2.5 px-3 font-medium text-zinc-200">{entry.sourceTerm}</td>
                  <td className="py-2.5 px-3 text-emerald-300">{entry.targetTerm || entry.sourceTerm}</td>
                  <td className="py-2.5 px-3 font-mono text-indigo-300">{entry.targetLang}</td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] ${
                        entry.doNotTranslate
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-indigo-500/20 text-indigo-300"
                      }`}
                    >
                      {entry.doNotTranslate ? "Protected" : "Preferred"}
                    </span>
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
      )}
    </div>
  );
}
