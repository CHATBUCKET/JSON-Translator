"use client";

import { useState } from "react";
import { TranslationSettings } from "../lib/types";
import { ShieldExclamationIcon, KeyIcon } from "@heroicons/react/24/outline";
import toast from "react-hot-toast";

type Props = {
  settings: TranslationSettings;
  onChange: (next: TranslationSettings) => void;
  onReset: () => void;
  byokProvider?: "gemini" | "openai" | "deepl" | null;
  hasByokKey?: boolean;
  byokKeyLast4?: string;
  onByokUpdated?: (info: {
    byokProvider: "gemini" | "openai" | "deepl" | null;
    hasByokKey: boolean;
    byokKeyLast4: string;
  }) => void;
};

export default function SettingsPanel({
  settings,
  onChange,
  onReset,
  byokProvider = "gemini",
  hasByokKey = false,
  byokKeyLast4 = "",
  onByokUpdated,
}: Props) {
  const [provider, setProvider] = useState<"gemini" | "openai" | "deepl">(byokProvider || "gemini");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [savingByok, setSavingByok] = useState(false);

  const handleSaveByok = async () => {
    if (!apiKeyInput.trim()) {
      toast.error("Enter an API key to save.");
      return;
    }
    setSavingByok(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ byokProvider: provider, byokApiKey: apiKeyInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save BYOK key.");
        return;
      }
      setApiKeyInput("");
      onByokUpdated?.({
        byokProvider: data.byokProvider,
        hasByokKey: data.hasByokKey,
        byokKeyLast4: data.byokKeyLast4,
      });
      toast.success("BYOK API key saved! Unlimited translations unlocked.");
    } catch {
      toast.error("Network error.");
    } finally {
      setSavingByok(false);
    }
  };

  const handleRemoveByok = async () => {
    setSavingByok(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ byokProvider: null, byokApiKey: null }),
      });
      if (res.ok) {
        onByokUpdated?.({ byokProvider: null, hasByokKey: false, byokKeyLast4: "" });
        toast.success("BYOK key removed.");
      }
    } finally {
      setSavingByok(false);
    }
  };
  return (
    <div className="flex flex-col gap-5">
      {/* Bring Your Own API Key (BYOK) */}
      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyIcon className="w-4 h-4 text-[var(--accent)]" />
            <h3 className="text-sm font-semibold">Bring Your Own API Key (BYOK)</h3>
          </div>
          {hasByokKey && (
            <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-mono text-emerald-500">
              Active ({byokProvider} ••••{byokKeyLast4})
            </span>
          )}
        </div>
        <p className="text-xs text-[var(--text-secondary)]">
          Use your own Gemini, OpenAI, or DeepL API key to unlock unlimited translations on any plan. Keys are encrypted server-side.
        </p>
        <div className="grid sm:grid-cols-3 gap-3">
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value as "gemini" | "openai" | "deepl")}
            className="rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none"
          >
            <option value="gemini">Google Gemini (gemini-2.0-flash)</option>
            <option value="openai">OpenAI (gpt-4o-mini)</option>
            <option value="deepl">DeepL API</option>
          </select>
          <input
            type="password"
            placeholder={hasByokKey ? `Saved (••••${byokKeyLast4}) — enter new to replace` : "Paste your API key..."}
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            className="sm:col-span-2 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={savingByok}
            onClick={handleSaveByok}
            className="rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-4 py-1.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
          >
            {savingByok ? "Saving..." : "Save BYOK Key"}
          </button>
          {hasByokKey && (
            <button
              type="button"
              disabled={savingByok}
              onClick={handleRemoveByok}
              className="rounded-md border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-1.5 text-xs font-medium text-rose-500 cursor-pointer disabled:opacity-50"
            >
              Remove Key
            </button>
          )}
        </div>
      </div>

      {/* Third-Party Data Disclosure */}
      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3">
        <ShieldExclamationIcon className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
          <strong className="font-semibold text-[var(--text-primary)]">
            External Service Disclosure:
          </strong>{" "}
          String values sent for translation are transmitted to Google Translate&apos;s public endpoint
          (<code className="font-mono text-[var(--text-primary)]">translate.googleapis.com</code>), language lists are fetched from{" "}
          <code className="font-mono text-[var(--text-primary)]">libretranslate.com</code>, and uploaded images for OCR are sent to{" "}
          <code className="font-mono text-[var(--text-primary)]">api.ocr.space</code>. Translation Memory, Glossary, and History are stored locally in your browser&apos;s IndexedDB.
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6 grid sm:grid-cols-2 gap-5">
        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400 mb-2">
            Translation Tone
          </label>
          <select
            value={settings.tone}
            onChange={(e) =>
              onChange({ ...settings, tone: e.target.value as TranslationSettings["tone"] })
            }
            className="w-full rounded-xl bg-zinc-950/70 border border-white/10 px-3.5 py-2.5 text-xs text-zinc-100 outline-none"
          >
            <option value="neutral">Neutral (Standard)</option>
            <option value="formal">Formal (Professional)</option>
            <option value="informal">Informal (Casual)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400 mb-2">
            Request Concurrency (1–10)
          </label>
          <input
            type="number"
            min={1}
            max={10}
            value={settings.concurrency}
            onChange={(e) =>
              onChange({ ...settings, concurrency: Math.max(1, Math.min(10, Number(e.target.value) || 4)) })
            }
            className="w-full rounded-xl bg-zinc-950/70 border border-white/10 px-3.5 py-2.5 text-xs text-zinc-100 outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400 mb-2">
            Context-Aware Instructions (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g., SaaS dashboard UI labels, keep concise"
            value={settings.contextInstruction}
            onChange={(e) => onChange({ ...settings, contextInstruction: e.target.value })}
            className="w-full rounded-xl bg-zinc-950/70 border border-white/10 px-3.5 py-2.5 text-xs text-zinc-100 outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400 mb-2">
            Custom Protected Words / Patterns (comma-separated)
          </label>
          <input
            type="text"
            placeholder="e.g., Next.js, Vercel, API"
            value={settings.protectedPatterns}
            onChange={(e) => onChange({ ...settings, protectedPatterns: e.target.value })}
            className="w-full rounded-xl bg-zinc-950/70 border border-white/10 px-3.5 py-2.5 text-xs text-zinc-100 outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400 mb-2">
            Ignored JSON Paths (comma-separated)
          </label>
          <input
            type="text"
            placeholder="e.g., meta.version, config.id"
            value={settings.ignoredPaths}
            onChange={(e) => onChange({ ...settings, ignoredPaths: e.target.value })}
            className="w-full rounded-xl bg-zinc-950/70 border border-white/10 px-3.5 py-2.5 text-xs text-zinc-100 outline-none"
          />
        </div>

        <div className="sm:col-span-2 grid sm:grid-cols-3 gap-3 pt-2">
          <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.preservePlaceholders}
              onChange={(e) => onChange({ ...settings, preservePlaceholders: e.target.checked })}
            />
            Preserve Placeholders (&#123;&#123;name&#125;&#125;, %s)
          </label>
          <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.preserveHtml}
              onChange={(e) => onChange({ ...settings, preserveHtml: e.target.checked })}
            />
            Preserve HTML Tags
          </label>
          <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.preserveUrlsAndEmails}
              onChange={(e) => onChange({ ...settings, preserveUrlsAndEmails: e.target.checked })}
            />
            Preserve URLs &amp; Emails
          </label>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onReset}
          className="rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-4 py-2 text-xs font-medium text-zinc-300 transition cursor-pointer"
        >
          Reset to Defaults
        </button>
      </div>
    </div>
  );
}
