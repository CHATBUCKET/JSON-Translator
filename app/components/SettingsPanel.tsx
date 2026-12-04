"use client";

import { TranslationSettings } from "../lib/types";
import { ShieldExclamationIcon } from "@heroicons/react/24/outline";

type Props = {
  settings: TranslationSettings;
  onChange: (next: TranslationSettings) => void;
  onReset: () => void;
};

export default function SettingsPanel({ settings, onChange, onReset }: Props) {
  return (
    <div className="flex flex-col gap-5">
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
