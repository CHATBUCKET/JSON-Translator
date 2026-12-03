"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDownTrayIcon,
  GlobeAltIcon,
  DocumentArrowUpIcon,
  ChevronDownIcon,
  CheckIcon,
  ArrowLeftIcon,
  PhotoIcon,
  ArrowsPointingOutIcon,
  ArrowsPointingInIcon,
  ArrowUturnLeftIcon,
  ArrowUturnRightIcon,
  StopIcon,
} from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import ThemeToggle from "../ThemeToggle";
import {
  BatchLanguageTask,
  GlossaryEntry,
  HistoryProject,
  LanguageOption,
  ReviewEntry,
  TranslationMemoryEntry,
  TranslationSettings,
  TranslationStatus,
} from "../lib/types";
import { dbClear, dbDelete, dbGetAll, dbPut } from "../lib/db";
import {
  createZipBlob,
  flattenJson,
  setNestedValue,
  sortJsonKeys,
  validateJsonWithPosition,
} from "../lib/jsonUtils";
import { DEFAULT_SETTINGS, translateJsonObject } from "../lib/translator";
import {
  fileUploadSchema,
  jsonUrlSchema,
  languageCodeSchema,
  manualJsonSchema,
  translationSettingsSchema,
} from "../lib/schemas";
import ReviewPanel from "../components/ReviewPanel";
import MemoryPanel from "../components/MemoryPanel";
import GlossaryPanel from "../components/GlossaryPanel";
import ComparePanel from "../components/ComparePanel";
import BatchPanel from "../components/BatchPanel";
import HistoryPanel from "../components/HistoryPanel";
import SettingsPanel from "../components/SettingsPanel";
import JsonTreeView from "../components/JsonTreeView";

type StudioTab =
  | "translator"
  | "review"
  | "memory"
  | "glossary"
  | "compare"
  | "batch"
  | "history"
  | "settings";

const TABS: Array<{ id: StudioTab; label: string }> = [
  { id: "translator", label: "JSON Translator" },
  { id: "review", label: "Translation Review" },
  { id: "memory", label: "Translation Memory" },
  { id: "glossary", label: "Glossary" },
  { id: "compare", label: "JSON Compare" },
  { id: "batch", label: "Batch Localization" },
  { id: "history", label: "Translation History" },
  { id: "settings", label: "Settings" },
];

export default function TranslateStudioPage() {
  const [activeTab, setActiveTab] = useState<StudioTab>("translator");
  const [languages, setLanguages] = useState<LanguageOption[]>([]);
  const [languageCode, setLanguageCode] = useState("en");
  const [customLangCode, setCustomLangCode] = useState("");
  const [progress, setProgress] = useState("");
  const [isTranslating, setIsTranslating] = useState(false);
  const [isExtractingImage, setIsExtractingImage] = useState(false);
  const [translatedData, setTranslatedData] = useState<unknown>(null);
  const [reviewEntries, setReviewEntries] = useState<ReviewEntry[]>([]);
  const [manualJson, setManualJson] = useState("");
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [jsonUrl, setJsonUrl] = useState("");
  const [isFetchingUrl, setIsFetchingUrl] = useState(false);
  const [outputView, setOutputView] = useState<"json" | "tree" | "table">("json");

  const [memoryEntries, setMemoryEntries] = useState<TranslationMemoryEntry[]>([]);
  const [glossaryEntries, setGlossaryEntries] = useState<GlossaryEntry[]>([]);
  const [historyItems, setHistoryItems] = useState<HistoryProject[]>([]);
  const [settings, setSettings] = useState<TranslationSettings>(DEFAULT_SETTINGS);

  const [batchTasks, setBatchTasks] = useState<BatchLanguageTask[]>([]);
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [isBatchPaused, setIsBatchPaused] = useState(false);

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [langSearch, setLangSearch] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const batchAbortRef = useRef<AbortController | null>(null);
  const batchPausedRef = useRef(false);

  const activeLangCode = customLangCode.trim() || languageCode;
  const matchedLang = languages.find(
    (lang) => lang.code === activeLangCode && lang.code !== ""
  );
  const selectedLangName = matchedLang ? matchedLang.name : "Others";

  const jsonValidation = useMemo(() => {
    if (!manualJson.trim()) return { valid: true, data: null };
    return validateJsonWithPosition(manualJson);
  }, [manualJson]);

  // Load persisted data (IndexedDB + localStorage draft/settings)
  useEffect(() => {
    dbGetAll<TranslationMemoryEntry>("memory").then(setMemoryEntries);
    dbGetAll<GlossaryEntry>("glossary").then(setGlossaryEntries);
    dbGetAll<HistoryProject>("history").then((items) =>
      setHistoryItems(items.sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 20))
    );
    try {
      const draft = localStorage.getItem("jts_autosave_draft");
      if (draft) setManualJson(draft);
      const savedSettings = localStorage.getItem("jts_settings");
      if (savedSettings) setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(savedSettings) });
    } catch {
      // ignore storage errors
    }
  }, []);

  // Autosave draft
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem("jts_autosave_draft", manualJson);
      } catch {
        // ignore
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [manualJson]);

  // Fetch dynamic languages
  useEffect(() => {
    let isMounted = true;
    fetch("https://libretranslate.com/languages")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!isMounted || !Array.isArray(data) || data.length === 0) return;
        const apiLanguages = data
          .filter((item) => item?.code && item?.name)
          .map((item) => ({ name: String(item.name), code: String(item.code) }));
        if (apiLanguages.length > 0) {
          setLanguages([...apiLanguages, { name: "Others", code: "" }]);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  // Outside click for language dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const updateJsonWithUndo = (nextValue: string) => {
    setUndoStack((prev) => [...prev.slice(-29), manualJson]);
    setRedoStack([]);
    setManualJson(nextValue);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, manualJson]);
    setUndoStack((u) => u.slice(0, -1));
    setManualJson(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, manualJson]);
    setRedoStack((r) => r.slice(0, -1));
    setManualJson(next);
  };

  const filteredLanguages = languages.filter(
    (lang) =>
      lang.name.toLowerCase().includes(langSearch.toLowerCase()) ||
      lang.code.toLowerCase().includes(langSearch.toLowerCase())
  );

  const handleFilesUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      const fileCheck = fileUploadSchema.safeParse({
        name: file.name,
        size: file.size,
        type: file.type,
      });
      if (!fileCheck.success) {
        toast.error(fileCheck.error.issues[0]?.message || `${file.name} is invalid.`);
        return;
      }
      if (file.type.startsWith("image/")) {
        handleImageUpload(file);
        return;
      }
      if (file.name.toLowerCase().endsWith(".csv")) {
        handleCsvUpload(file);
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const text = event.target?.result as string;
          JSON.parse(text);
          updateJsonWithUndo(text);
          setTranslatedData(null);
          toast.success(`${file.name} loaded!`);
        } catch {
          toast.error(`${file.name} is not valid JSON.`);
        }
      };
      reader.readAsText(file);
    });
  };

  const handleImageUpload = async (file: File) => {
    setIsExtractingImage(true);
    const toastId = toast.loading("Extracting text from image...");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("apikey", "helloworld");
      formData.append("OCREngine", "2");

      const res = await fetch("https://api.ocr.space/parse/image", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const data = await res.json();
      const parsedText: string = data?.ParsedResults?.[0]?.ParsedText || "";
      const lines = parsedText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);

      if (lines.length === 0) {
        toast.error("No text found in the image.", { id: toastId });
        return;
      }

      const jsonObj: Record<string, string> = {};
      lines.forEach((line, idx) => {
        const match = line.match(/^([^:=]+)\s*[:=]\s*(.+)$/);
        if (match) {
          const key = match[1].trim().toLowerCase().replace(/\s+/g, "_");
          jsonObj[key || `line_${idx + 1}`] = match[2].trim();
        } else {
          jsonObj[`line_${idx + 1}`] = line;
        }
      });

      updateJsonWithUndo(JSON.stringify(jsonObj, null, 2));
      setTranslatedData(null);
      toast.success(`Extracted ${lines.length} lines to JSON!`, { id: toastId });
    } catch {
      toast.error("Failed to extract text from image.", { id: toastId });
    } finally {
      setIsExtractingImage(false);
    }
  };

  const handleCsvUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = (event.target?.result as string) || "";
        const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        if (lines.length === 0) {
          toast.error("CSV file is empty.");
          return;
        }
        const result: Record<string, string> = {};
        lines.forEach((line, idx) => {
          if (idx === 0 && line.toLowerCase().startsWith("key,")) return;
          const commaIdx = line.indexOf(",");
          if (commaIdx > 0) {
            const k = line.slice(0, commaIdx).replace(/^"|"$/g, "").trim();
            const v = line.slice(commaIdx + 1).replace(/^"|"$/g, "").trim();
            if (k) result[k] = v;
          }
        });
        updateJsonWithUndo(JSON.stringify(result, null, 2));
        setTranslatedData(null);
        toast.success("CSV converted to JSON!");
      } catch {
        toast.error("Failed to parse CSV file.");
      }
    };
    reader.readAsText(file);
  };

  const handleUrlImport = async () => {
    const urlCheck = jsonUrlSchema.safeParse(jsonUrl);
    if (!urlCheck.success) {
      toast.error(urlCheck.error.issues[0]?.message || "Invalid URL.");
      return;
    }
    setIsFetchingUrl(true);
    const toastId = toast.loading("Fetching JSON from URL...");
    try {
      const res = await fetch(jsonUrl.trim());
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      updateJsonWithUndo(JSON.stringify(data, null, 2));
      setTranslatedData(null);
      toast.success("JSON loaded from URL!", { id: toastId });
    } catch {
      toast.error("Failed to fetch valid JSON from URL.", { id: toastId });
    } finally {
      setIsFetchingUrl(false);
    }
  };

  const handleManualTranslate = async () => {
    const jsonCheck = manualJsonSchema.safeParse(manualJson);
    if (!jsonCheck.success) {
      toast.error(jsonCheck.error.issues[0]?.message || "Invalid JSON.");
      return;
    }
    const langCheck = languageCodeSchema.safeParse(activeLangCode);
    if (!langCheck.success) {
      toast.error(langCheck.error.issues[0]?.message || "Invalid target language code.");
      return;
    }
    if (!jsonValidation.valid || !jsonValidation.data) {
      toast.error(jsonValidation.error || "Invalid JSON syntax.");
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsTranslating(true);
    setProgress(`Translating to ${activeLangCode}...`);

    try {
      const { translatedData: result, reviewEntries: entries, memoryHits, failedCount } =
        await translateJsonObject({
          sourceData: jsonValidation.data,
          targetLang: activeLangCode,
          settings,
          glossary: glossaryEntries,
          memoryEntries,
          signal: controller.signal,
          onProgress: (done, total) => {
            const pct = total > 0 ? Math.round((done / total) * 100) : 100;
            setProgress(`Translating: ${pct}% (${done}/${total})`);
          },
          onMemorySave: (entry) => {
            dbPut("memory", entry);
            setMemoryEntries((prev) => {
              const filtered = prev.filter((m) => m.id !== entry.id);
              return [entry, ...filtered];
            });
          },
        });

      setTranslatedData(result);
      setReviewEntries(entries);
      const total = entries.length;
      const pct = total > 0 ? Math.round(((total - failedCount) / total) * 100) : 100;
      setProgress(
        `✅ Translated ${total} strings (${memoryHits} from memory${
          failedCount ? `, ${failedCount} failed` : ""
        }).`
      );

      const historyItem: HistoryProject = {
        id: Date.now().toString(),
        sourceLang: "auto",
        targetLang: activeLangCode,
        createdAt: new Date().toLocaleString(),
        completionPercent: pct,
        totalStrings: total,
        sourceData: jsonValidation.data,
        translatedData: result,
      };
      await dbPut("history", historyItem);
      setHistoryItems((prev) => [historyItem, ...prev].slice(0, 20));
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setProgress("⏹ Translation cancelled.");
        toast("Translation cancelled.");
      } else {
        setProgress("❌ Translation failed.");
        toast.error("Translation failed. Please try again.");
      }
    } finally {
      setIsTranslating(false);
      abortControllerRef.current = null;
    }
  };

  const handleStartBatch = async (onlyFailed = false) => {
    if (!jsonValidation.valid || !jsonValidation.data) {
      toast.error("Please load valid JSON in the JSON Translator tab first.");
      return;
    }
    const controller = new AbortController();
    batchAbortRef.current = controller;
    batchPausedRef.current = false;
    setIsBatchRunning(true);
    setIsBatchPaused(false);

    const targets = batchTasks.filter((t) => !onlyFailed || t.status === "failed");
    for (const target of targets) {
      if (controller.signal.aborted) break;
      setBatchTasks((prev) =>
        prev.map((t) =>
          t.code === target.code ? { ...t, status: "translating", progress: 0 } : t
        )
      );
      try {
        const { translatedData: result, reviewEntries: entries, failedCount } =
          await translateJsonObject({
            sourceData: jsonValidation.data,
            targetLang: target.code,
            settings,
            glossary: glossaryEntries,
            memoryEntries,
            signal: controller.signal,
            isPaused: () => batchPausedRef.current,
            onProgress: (done, total) => {
              const pct = total > 0 ? Math.round((done / total) * 100) : 100;
              setBatchTasks((prev) =>
                prev.map((t) =>
                  t.code === target.code
                    ? { ...t, progress: pct, completedCount: done, total }
                    : t
                )
              );
            },
          });

        setBatchTasks((prev) =>
          prev.map((t) =>
            t.code === target.code
              ? {
                  ...t,
                  status: failedCount > 0 && failedCount === entries.length ? "failed" : "completed",
                  progress: 100,
                  total: entries.length,
                  completedCount: entries.length,
                  failedCount,
                  result,
                }
              : t
          )
        );
      } catch (err) {
        const cancelled = err instanceof DOMException && err.name === "AbortError";
        setBatchTasks((prev) =>
          prev.map((t) =>
            t.code === target.code
              ? { ...t, status: cancelled ? "cancelled" : "failed" }
              : t
          )
        );
        if (cancelled) break;
      }
    }

    setIsBatchRunning(false);
    setIsBatchPaused(false);
  };

  const handleDownloadZip = () => {
    const completed = batchTasks.filter((t) => t.status === "completed" && t.result);
    if (completed.length === 0) return;
    const files = completed.map((t) => ({
      path: `locales/${t.code}/common.json`,
      content: JSON.stringify(t.result, null, 2),
    }));
    const blob = createZipBlob(files);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "locales_bundle.zip";
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${completed.length} locales in ZIP!`);
  };

  const handleDownload = () => {
    if (!translatedData) return;
    const blob = new Blob([JSON.stringify(translatedData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `translated_${activeLangCode}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    if (!translatedData) return;
    const rows = flattenJson(translatedData);
    const csvContent = [
      "Key,Value",
      ...rows.map(
        (r) =>
          `"${r.path.replace(/"/g, '""')}","${String(r.value ?? "").replace(/"/g, '""')}"`
      ),
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `translated_${activeLangCode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = async (data: unknown) => {
    if (!data) {
      toast.error("No translated data to copy!");
      return;
    }
    try {
      await navigator.clipboard.writeText(JSON.stringify(data, null, 2));
      toast.success("JSON copied to clipboard");
    } catch {
      toast.error("Failed to copy to clipboard.");
    }
  };

  return (
    <div className="relative min-h-screen bg-[#09090b] text-zinc-100 font-sans overflow-hidden flex flex-col">
      <div className="pointer-events-none fixed -top-40 left-1/2 -translate-x-1/2 h-96 w-[42rem] rounded-full bg-indigo-600/20 blur-[120px]" />
      <div className="pointer-events-none fixed -bottom-40 right-1/4 h-80 w-96 rounded-full bg-violet-600/15 blur-[120px]" />

      {/* Navbar */}
      <header className="relative z-10 border-b border-white/10 bg-zinc-950/60 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 py-3.5">
          <Link href="/" className="flex items-center gap-2.5">
            <img
              src="/logo.svg"
              alt="JSON Translator Logo"
              className="h-8 w-8 rounded-lg shadow-md shadow-indigo-500/20"
            />
            <span className="text-base font-bold tracking-tight text-white">
              JSON Translator Studio
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-3.5 py-2 text-xs sm:text-sm font-medium text-zinc-200 transition"
            >
              <ArrowLeftIcon className="w-3.5 h-3.5" />
              <span>Home</span>
            </Link>
          </div>
        </div>

        {/* Studio Navigation Tabs */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6 pb-2 flex items-center gap-1.5 overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                activeTab === tab.id
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-white/5"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <main
        className={`relative z-10 flex-1 px-4 py-8 flex flex-col items-center ${
          isFullscreen ? "max-w-none w-full" : ""
        }`}
      >
        <div
          className={`w-full ${
            isFullscreen ? "max-w-none" : "max-w-7xl"
          } rounded-3xl border border-white/10 bg-zinc-900/70 p-5 sm:p-8 shadow-[0_20px_70px_rgba(0,0,0,0.65)] backdrop-blur-xl`}
        >
          {activeTab === "translator" && (
            <div className="grid lg:grid-cols-2 gap-6 items-start">
              {/* Left Section: Controls & Source Input */}
              <div className="flex flex-col gap-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="relative" ref={dropdownRef}>
                    <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400 mb-2">
                      Target Language
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsDropdownOpen((prev) => !prev)}
                      className="w-full flex items-center justify-between rounded-xl bg-zinc-950/70 text-zinc-100 border border-white/10 px-3.5 py-2.5 text-sm outline-none hover:border-white/20 focus:border-indigo-500/60 transition cursor-pointer"
                    >
                      <span>
                        {matchedLang ? `${matchedLang.name} (${matchedLang.code})` : "Others"}
                      </span>
                      <ChevronDownIcon
                        className={`w-4 h-4 text-zinc-400 transition-transform duration-200 ${
                          isDropdownOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {isDropdownOpen && (
                      <div className="absolute z-50 mt-2 w-full rounded-xl border border-white/10 bg-zinc-900/95 backdrop-blur-xl shadow-2xl overflow-hidden">
                        <div className="p-2 border-b border-white/10">
                          <input
                            type="text"
                            placeholder="Search language..."
                            value={langSearch}
                            onChange={(e) => setLangSearch(e.target.value)}
                            autoFocus
                            className="w-full rounded-lg bg-zinc-950/80 text-zinc-100 placeholder-zinc-500 border border-white/10 px-3 py-1.5 text-xs outline-none"
                          />
                        </div>
                        <ul className="max-h-56 overflow-y-auto py-1">
                          {filteredLanguages.map((lang) => {
                            const isSelected = matchedLang?.code === lang.code && lang.code !== "";
                            return (
                              <li key={lang.code || "others"}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setLanguageCode(lang.code);
                                    setCustomLangCode("");
                                    setIsDropdownOpen(false);
                                    setLangSearch("");
                                  }}
                                  className={`w-full flex items-center justify-between px-3.5 py-2 text-left text-sm transition cursor-pointer ${
                                    isSelected
                                      ? "bg-indigo-500/20 text-indigo-300 font-medium"
                                      : "text-zinc-200 hover:bg-white/5"
                                  }`}
                                >
                                  <span>
                                    {lang.name}{" "}
                                    <span className="text-xs text-zinc-400">
                                      {lang.code ? `(${lang.code})` : ""}
                                    </span>
                                  </span>
                                  {isSelected && <CheckIcon className="w-4 h-4 text-indigo-400" />}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400 mb-2">
                      Custom Language Code
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., haw, ps, lo"
                      value={customLangCode}
                      onChange={(e) => setCustomLangCode(e.target.value)}
                      className="w-full rounded-xl bg-zinc-950/70 text-zinc-100 placeholder-zinc-500 border border-white/10 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500/60 transition"
                    />
                  </div>
                </div>

                {/* Drag-and-drop & File Upload */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    handleFilesUpload(e.dataTransfer.files);
                  }}
                  className={`grid sm:grid-cols-2 gap-3 rounded-2xl p-2 transition ${
                    isDragging ? "ring-2 ring-indigo-500 bg-indigo-500/10" : ""
                  }`}
                >
                  <label className="flex items-center gap-3 rounded-xl border border-dashed border-white/15 bg-zinc-950/50 px-3.5 py-2.5 cursor-pointer hover:border-indigo-400/50 transition">
                    <DocumentArrowUpIcon className="w-5 h-5 text-indigo-300 shrink-0" />
                    <span className="text-xs text-zinc-300 truncate">Upload JSON / CSV</span>
                    <input
                      type="file"
                      accept=".json,.csv"
                      multiple
                      ref={fileInputRef}
                      onChange={(e) => handleFilesUpload(e.target.files)}
                      className="hidden"
                    />
                  </label>

                  <label className="flex items-center gap-3 rounded-xl border border-dashed border-white/15 bg-zinc-950/50 px-3.5 py-2.5 cursor-pointer hover:border-violet-400/50 transition">
                    <PhotoIcon className="w-5 h-5 text-violet-300 shrink-0" />
                    <span className="text-xs text-zinc-300 truncate">
                      {isExtractingImage ? "Extracting..." : "Upload Image (OCR)"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isExtractingImage}
                      onChange={(e) => {
                        handleFilesUpload(e.target.files);
                        e.target.value = "";
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* URL Import */}
                <div className="flex gap-2">
                  <input
                    type="url"
                    placeholder="Paste public JSON URL (e.g., GitHub raw link)..."
                    value={jsonUrl}
                    onChange={(e) => setJsonUrl(e.target.value)}
                    className="flex-1 rounded-xl bg-zinc-950/70 text-zinc-100 placeholder-zinc-500 border border-white/10 px-3.5 py-2 text-xs outline-none focus:border-indigo-500/60"
                  />
                  <button
                    type="button"
                    onClick={handleUrlImport}
                    disabled={isFetchingUrl}
                    className="rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-3.5 py-2 text-xs font-medium text-zinc-200 transition cursor-pointer"
                  >
                    {isFetchingUrl ? "Fetching..." : "Fetch URL"}
                  </button>
                </div>

                {/* Source JSON Editor */}
                <div className="flex flex-col rounded-2xl border border-white/10 bg-zinc-950/70 overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-zinc-900/60 px-3.5 py-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-zinc-300">Source JSON</span>
                      <button
                        type="button"
                        onClick={handleUndo}
                        disabled={undoStack.length === 0}
                        title="Undo"
                        className="p-1 rounded hover:bg-white/10 text-zinc-400 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUturnLeftIcon className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleRedo}
                        disabled={redoStack.length === 0}
                        title="Redo"
                        className="p-1 rounded hover:bg-white/10 text-zinc-400 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUturnRightIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (!jsonValidation.valid) return toast.error("Invalid JSON");
                          updateJsonWithUndo(JSON.stringify(jsonValidation.data, null, 2));
                        }}
                        className="rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 px-2 py-1 text-[11px] text-zinc-300 cursor-pointer"
                      >
                        Format
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!jsonValidation.valid) return toast.error("Invalid JSON");
                          updateJsonWithUndo(JSON.stringify(jsonValidation.data));
                        }}
                        className="rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 px-2 py-1 text-[11px] text-zinc-300 cursor-pointer"
                      >
                        Minify
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!jsonValidation.valid) return toast.error("Invalid JSON");
                          updateJsonWithUndo(JSON.stringify(sortJsonKeys(jsonValidation.data), null, 2));
                          toast.success("Keys sorted alphabetically");
                        }}
                        className="rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 px-2 py-1 text-[11px] text-zinc-300 cursor-pointer"
                      >
                        Sort Keys
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateJsonWithUndo(
                            JSON.stringify(
                              {
                                nav: { home: "Home", about: "About Us", contact: "Contact" },
                                hero: {
                                  title: "Welcome {{name}} to our app",
                                  subtitle: "Translate your JSON files effortlessly.",
                                },
                              },
                              null,
                              2
                            )
                          );
                        }}
                        className="rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 px-2 py-1 text-[11px] text-indigo-300 cursor-pointer"
                      >
                        Sample
                      </button>
                    </div>
                  </div>
                  <textarea
                    value={manualJson}
                    onChange={(e) => updateJsonWithUndo(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                        e.preventDefault();
                        handleManualTranslate();
                      }
                    }}
                    placeholder='{\n  "greeting": "Hello {{name}}"\n}'
                    rows={13}
                    className="w-full bg-transparent text-zinc-100 placeholder-zinc-600 p-4 font-mono text-xs leading-relaxed outline-none resize-y"
                  />
                  {!jsonValidation.valid && (
                    <div className="border-t border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-[11px] text-rose-300 font-mono">
                      Syntax Error{jsonValidation.line ? ` (Line ${jsonValidation.line}, Col ${jsonValidation.column})` : ""}: {jsonValidation.error}
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleManualTranslate}
                    disabled={isTranslating}
                    className="flex-1 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition disabled:opacity-50 cursor-pointer"
                  >
                    {isTranslating ? "Translating..." : `Translate to ${selectedLangName} (${activeLangCode || "none"})`}
                  </button>
                  {isTranslating && (
                    <button
                      type="button"
                      onClick={() => abortControllerRef.current?.abort()}
                      className="rounded-xl border border-rose-500/30 bg-rose-500/15 hover:bg-rose-500/25 px-4 py-3 text-xs font-semibold text-rose-300 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <StopIcon className="w-4 h-4" />
                      Cancel
                    </button>
                  )}
                </div>

                {progress && (
                  <div className={`text-xs text-center text-zinc-400 ${isTranslating ? "animate-pulse text-indigo-300" : ""}`}>
                    {progress}
                  </div>
                )}
              </div>

              {/* Right Section: Output */}
              <div className="flex flex-col gap-4 h-full">
                <div className="flex-1 flex flex-col rounded-2xl border border-white/10 bg-zinc-950/70 overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-zinc-900/60 px-4 py-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-zinc-300">Output</span>
                      <div className="inline-flex rounded-lg border border-white/10 bg-zinc-950/60 p-0.5">
                        {(["json", "tree", "table"] as const).map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => setOutputView(v)}
                            className={`px-2 py-0.5 text-[11px] capitalize rounded-md transition cursor-pointer ${
                              outputView === v
                                ? "bg-indigo-500/30 text-indigo-200"
                                : "text-zinc-400 hover:text-zinc-200"
                            }`}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setIsFullscreen((p) => !p)}
                        title="Toggle Fullscreen"
                        className="p-1 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-zinc-300 cursor-pointer"
                      >
                        {isFullscreen ? (
                          <ArrowsPointingInIcon className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowsPointingOutIcon className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        onClick={() => copyToClipboard(translatedData)}
                        className="rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 px-2.5 py-1 text-xs font-medium text-zinc-200 transition cursor-pointer"
                      >
                        Copy JSON
                      </button>
                    </div>
                  </div>

                  {outputView === "json" && (
                    <textarea
                      value={translatedData ? JSON.stringify(translatedData, null, 2) : ""}
                      placeholder="Translated JSON will appear here..."
                      readOnly
                      rows={22}
                      className="w-full flex-1 bg-transparent text-emerald-300/90 placeholder-zinc-600 p-4 font-mono text-xs leading-relaxed outline-none resize-y"
                    />
                  )}

                  {outputView === "tree" && (
                    <div className="flex-1 max-h-[32rem] overflow-y-auto p-4">
                      {translatedData ? (
                        <JsonTreeView data={translatedData} />
                      ) : (
                        <p className="text-xs text-zinc-500 text-center py-12">
                          Translate JSON to explore the interactive tree view.
                        </p>
                      )}
                    </div>
                  )}

                  {outputView === "table" && (
                    <div className="flex-1 max-h-[32rem] overflow-y-auto p-3">
                      {translatedData ? (
                        <table className="w-full text-left text-xs">
                          <thead className="text-zinc-400 border-b border-white/10">
                            <tr>
                              <th className="py-2 px-2 font-medium">Key</th>
                              <th className="py-2 px-2 font-medium">Translated Value</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {flattenJson(translatedData).map((row) => (
                              <tr key={row.path}>
                                <td className="py-2 px-2 font-mono text-zinc-400 align-top">
                                  {row.path}
                                </td>
                                <td className="py-1.5 px-2">
                                  <input
                                    type="text"
                                    value={String(row.value ?? "")}
                                    onChange={(e) =>
                                      setTranslatedData((prev: unknown) =>
                                        setNestedValue(prev, row.path, e.target.value)
                                      )
                                    }
                                    className="w-full rounded bg-zinc-900/80 border border-white/10 px-2 py-1 text-emerald-300 outline-none focus:border-indigo-500/60"
                                  />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      ) : (
                        <p className="text-xs text-zinc-500 text-center py-12">
                          Translate JSON first to edit in table view.
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={handleDownload}
                    disabled={!translatedData}
                    className="w-full rounded-xl border border-emerald-500/30 bg-emerald-500/15 hover:bg-emerald-500/25 px-4 py-3 text-sm font-semibold text-emerald-300 flex items-center justify-center gap-2 transition disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowDownTrayIcon className="w-4 h-4" />
                    Download JSON
                  </button>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    disabled={!translatedData}
                    className="w-full rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-4 py-3 text-sm font-semibold text-zinc-200 flex items-center justify-center gap-2 transition disabled:opacity-40 cursor-pointer"
                  >
                    Export CSV
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "review" && (
            <ReviewPanel
              entries={reviewEntries}
              onUpdateEntry={(path, newValue, status: TranslationStatus) => {
                setReviewEntries((prev) =>
                  prev.map((e) => (e.path === path ? { ...e, translated: newValue, status } : e))
                );
                setTranslatedData((prev: unknown) => setNestedValue(prev, path, newValue));
              }}
              onRevertEntry={(path) => {
                const found = reviewEntries.find((e) => e.path === path);
                if (!found) return;
                setReviewEntries((prev) =>
                  prev.map((e) =>
                    e.path === path ? { ...e, translated: e.source, status: "pending" } : e
                  )
                );
                setTranslatedData((prev: unknown) => setNestedValue(prev, path, found.source));
              }}
            />
          )}

          {activeTab === "memory" && (
            <MemoryPanel
              entries={memoryEntries}
              onUpdate={(entry) => {
                dbPut("memory", entry);
                setMemoryEntries((prev) => prev.map((m) => (m.id === entry.id ? entry : m)));
              }}
              onDelete={(id) => {
                dbDelete("memory", id);
                setMemoryEntries((prev) => prev.filter((m) => m.id !== id));
              }}
              onClearAll={() => {
                dbClear("memory");
                setMemoryEntries([]);
                toast.success("Translation memory cleared");
              }}
            />
          )}

          {activeTab === "glossary" && (
            <GlossaryPanel
              entries={glossaryEntries}
              onAdd={(entry) => {
                dbPut("glossary", entry);
                setGlossaryEntries((prev) => [entry, ...prev]);
                toast.success("Glossary term added");
              }}
              onDelete={(id) => {
                dbDelete("glossary", id);
                setGlossaryEntries((prev) => prev.filter((g) => g.id !== id));
              }}
            />
          )}

          {activeTab === "compare" && (
            <ComparePanel
              sourceRaw={manualJson}
              sourceData={jsonValidation.valid ? jsonValidation.data : null}
              translatedData={translatedData}
            />
          )}

          {activeTab === "batch" && (
            <BatchPanel
              languages={languages}
              tasks={batchTasks}
              isRunning={isBatchRunning}
              isPaused={isBatchPaused}
              onAddLanguage={(lang) => {
                if (batchTasks.some((t) => t.code === lang.code)) return;
                setBatchTasks((prev) => [
                  ...prev,
                  {
                    code: lang.code,
                    name: lang.name,
                    status: "queued",
                    progress: 0,
                    total: 0,
                    completedCount: 0,
                    failedCount: 0,
                    result: null,
                  },
                ]);
              }}
              onRemoveLanguage={(code) =>
                setBatchTasks((prev) => prev.filter((t) => t.code !== code))
              }
              onStartBatch={() => handleStartBatch(false)}
              onTogglePause={() => {
                batchPausedRef.current = !batchPausedRef.current;
                setIsBatchPaused(batchPausedRef.current);
              }}
              onCancelBatch={() => batchAbortRef.current?.abort()}
              onRetryFailed={() => handleStartBatch(true)}
              onDownloadZip={handleDownloadZip}
            />
          )}

          {activeTab === "history" && (
            <HistoryPanel
              items={historyItems}
              onRestore={(item) => {
                setManualJson(JSON.stringify(item.sourceData, null, 2));
                setTranslatedData(item.translatedData);
                setLanguageCode(item.targetLang);
                setActiveTab("translator");
                toast.success("Project restored!");
              }}
              onDelete={(id) => {
                dbDelete("history", id);
                setHistoryItems((prev) => prev.filter((h) => h.id !== id));
              }}
              onClearAll={() => {
                dbClear("history");
                setHistoryItems([]);
                toast.success("History cleared");
              }}
            />
          )}

          {activeTab === "settings" && (
            <SettingsPanel
              settings={settings}
              onChange={(next) => {
                const parsed = translationSettingsSchema.safeParse(next);
                if (!parsed.success) {
                  toast.error(parsed.error.issues[0]?.message || "Invalid settings value.");
                  return;
                }
                setSettings(parsed.data);
                try {
                  localStorage.setItem("jts_settings", JSON.stringify(parsed.data));
                } catch {
                  // ignore
                }
              }}
              onReset={() => {
                setSettings(DEFAULT_SETTINGS);
                localStorage.removeItem("jts_settings");
                toast.success("Settings reset to defaults");
              }}
            />
          )}
        </div>
      </main>
    </div>
  );
}
