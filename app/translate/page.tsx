"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownTrayIcon,
  DocumentArrowUpIcon,
  ChevronDownIcon,
  CheckIcon,
  PhotoIcon,
  ArrowsPointingOutIcon,
  ArrowsPointingInIcon,
  ArrowUturnLeftIcon,
  ArrowUturnRightIcon,
  StopIcon,
} from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import {
  BatchLanguageTask,
  HistoryProject,
  LanguageOption,
  ReviewEntry,
  TranslationMemoryEntry,
  TranslationSettings,
  TranslationStatus,
} from "../lib/types";
import {
  createZipBlob,
  flattenJson,
  setNestedValue,
  sortJsonKeys,
  validateJsonWithPosition,
} from "../lib/jsonUtils";
import { DEFAULT_SETTINGS, translateJsonObject, translateTextWithRetry } from "../lib/translator";
import { getPlanConfig, PlanConfig } from "../lib/plans";
import {
  fileUploadSchema,
  jsonUrlSchema,
  languageCodeSchema,
  manualJsonSchema,
  translationSettingsSchema,
} from "../lib/schemas";
import AppSidebar, { StudioTab } from "../components/AppSidebar";
import AppHeader from "../components/AppHeader";
import ReviewPanel from "../components/ReviewPanel";
import MemoryPanel from "../components/MemoryPanel";
import BatchPanel from "../components/BatchPanel";
import HistoryPanel from "../components/HistoryPanel";
import SettingsPanel from "../components/SettingsPanel";
import JsonTreeView from "../components/JsonTreeView";

const TAB_TITLES: Record<StudioTab, string> = {
  translator: "JSON Translator",
  review: "Translation Review",
  memory: "Translation Memory",
  batch: "Batch Localization",
  history: "Translation History",
  settings: "Advanced Settings",
};

export default function TranslateStudioPage() {
  const [activeTab, setActiveTab] = useState<StudioTab>("translator");
  const [inputMode, setInputMode] = useState<"json" | "text">("json");
  const [translatedText, setTranslatedText] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentFileName, setCurrentFileName] = useState("untitled.json");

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
  const [historyItems, setHistoryItems] = useState<HistoryProject[]>([]);
  const [settings, setSettings] = useState<TranslationSettings>(DEFAULT_SETTINGS);
  const [planLimits, setPlanLimits] = useState<PlanConfig>(() => getPlanConfig("starter"));
  const [byokProvider, setByokProvider] = useState<"gemini" | "openai" | "deepl" | null>(null);
  const [hasByokKey, setHasByokKey] = useState(false);
  const [byokKeyLast4, setByokKeyLast4] = useState("");
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState("");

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

  const totalSourceKeys = useMemo(() => {
    if (!jsonValidation.valid || !jsonValidation.data) return 0;
    return flattenJson(jsonValidation.data).filter((i) => typeof i.value === "string").length;
  }, [jsonValidation]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab") as StudioTab | null;
    if (tab && tab in TAB_TITLES) {
      setActiveTab(tab);
    }

    fetch("/api/memory")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.entries)) setMemoryEntries(d.entries);
      })
      .catch(() => {});

    fetch("/api/projects")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.projects)) setHistoryItems(d.projects);
      })
      .catch(() => {});

    fetch("/api/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.settings) setSettings({ ...DEFAULT_SETTINGS, ...d.settings });
        if (d?.byokProvider) setByokProvider(d.byokProvider);
        if (typeof d?.hasByokKey === "boolean") setHasByokKey(d.hasByokKey);
        if (d?.byokKeyLast4) setByokKeyLast4(d.byokKeyLast4);
      })
      .catch(() => {});

    fetch("/api/plan")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.limits) setPlanLimits(d.limits);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        // draft autosave disabled
      } catch {
        // ignore
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [manualJson]);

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
      .catch(() => { });
    return () => {
      isMounted = false;
    };
  }, []);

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
          setCurrentFileName(file.name);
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
      setCurrentFileName(`${file.name}.json`);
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
        setCurrentFileName(file.name.replace(/\.csv$/i, ".json"));
        setTranslatedData(null);
        toast.success("CSV converted to JSON!");
      } catch {
        toast.error("Failed to parse CSV file.");
      }
    };
    reader.readAsText(file);
  };

  const handleUrlImport = async () => {
    if (!planLimits.ocrAndUrlEnabled) {
      setUpgradeReason("URL Import is available on Pro Studio and Team plans.");
      setShowUpgradeModal(true);
      return;
    }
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
      setCurrentFileName("remote.json");
      setTranslatedData(null);
      toast.success("JSON loaded from URL!", { id: toastId });
    } catch {
      toast.error("Failed to fetch valid JSON from URL.", { id: toastId });
    } finally {
      setIsFetchingUrl(false);
    }
  };

  const handleManualTranslate = async () => {
    if (inputMode === "text") {
      if (!manualJson.trim()) {
        toast.error("Please enter some text to translate.");
        return;
      }
      const langCheck = languageCodeSchema.safeParse(activeLangCode);
      if (!langCheck.success) {
        toast.error(langCheck.error.issues[0]?.message || "Invalid target language code.");
        return;
      }
      setIsTranslating(true);
      setProgress(`Translating text to ${activeLangCode}...`);
      try {
        const result = await translateTextWithRetry(manualJson, activeLangCode);
        setTranslatedText(result);
        setProgress("Text translated successfully.");
      } catch {
        setProgress("Translation failed.");
        toast.error("Translation failed. Please try again.");
      } finally {
        setIsTranslating(false);
      }
      return;
    }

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
    if (totalSourceKeys > planLimits.maxKeys) {
      setUpgradeReason(
        `Your ${planLimits.name} plan supports up to ${planLimits.maxKeys} keys per file.`
      );
      setShowUpgradeModal(true);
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
          glossary: [],
          memoryEntries,
          signal: controller.signal,
          onProgress: (done, total) => {
            const pct = total > 0 ? Math.round((done / total) * 100) : 100;
            setProgress(`Translating: ${pct}% (${done}/${total})`);
          },
          onMemorySave: (entry) => {
            fetch("/api/memory", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(entry),
            }).catch(() => {});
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
        `Translated ${total} strings (${memoryHits} from memory${failedCount ? `, ${failedCount} failed` : ""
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
      fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...historyItem, fileName: currentFileName }),
      }).catch(() => {});
      setHistoryItems((prev) => [historyItem, ...prev].slice(0, 20));
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setProgress("Translation cancelled.");
        toast("Translation cancelled.");
      } else {
        setProgress("Translation failed.");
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
            glossary: [],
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
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] font-sans">
      <div className="mx-auto flex min-h-screen w-full max-w-[1440px] border-x border-[var(--border-subtle)]">
        <AppSidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <AppHeader
            title={TAB_TITLES[activeTab]}
            fileName={currentFileName}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onOpenSettings={() => setActiveTab("settings")}
          />

          <main className="flex-1 p-4 sm:p-6 overflow-y-auto">
            <div className={isFullscreen ? "w-full" : "mx-auto max-w-7xl"}>
              {activeTab === "translator" && (
                <div className="flex flex-col gap-4">
                  {/* Top Controls Bar */}
                  <div className="flex flex-col gap-3">
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div className="relative" ref={dropdownRef}>
                        <label className="block text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                          Target Language
                        </label>
                        <button
                          type="button"
                          onClick={() => setIsDropdownOpen((prev) => !prev)}
                          className="w-full flex items-center justify-between rounded-md bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] px-3 py-2 text-xs outline-none hover:border-[var(--border-strong)] transition cursor-pointer"
                        >
                          <span>
                            {matchedLang ? `${matchedLang.name} (${matchedLang.code})` : "Others"}
                          </span>
                          <ChevronDownIcon
                            className={`w-4 h-4 text-[var(--text-muted)] transition-transform ${isDropdownOpen ? "rotate-180" : ""
                              }`}
                          />
                        </button>

                        {isDropdownOpen && (
                          <div className="absolute z-50 mt-1.5 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-xl overflow-hidden">
                            <div className="p-2 border-b border-[var(--border-subtle)]">
                              <input
                                type="text"
                                placeholder="Search language..."
                                value={langSearch}
                                onChange={(e) => setLangSearch(e.target.value)}
                                autoFocus
                                className="w-full rounded-md bg-[var(--bg-elevated)] text-[var(--text-primary)] placeholder-[var(--text-muted)] border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs outline-none"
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
                                      className={`w-full flex items-center justify-between px-3 py-1.5 text-left text-xs transition cursor-pointer ${isSelected
                                          ? "bg-[var(--accent)]/15 text-[var(--accent)] font-medium"
                                          : "text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                                        }`}
                                    >
                                      <span>
                                        {lang.name}{" "}
                                        <span className="text-[11px] text-[var(--text-muted)]">
                                          {lang.code ? `(${lang.code})` : ""}
                                        </span>
                                      </span>
                                      {isSelected && <CheckIcon className="w-3.5 h-3.5" />}
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                          Custom Language Code
                        </label>
                        <input
                          type="text"
                          placeholder="e.g., haw, ps, lo"
                          value={customLangCode}
                          onChange={(e) => setCustomLangCode(e.target.value)}
                          className="w-full rounded-md bg-[var(--bg-card)] text-[var(--text-primary)] placeholder-[var(--text-muted)] border border-[var(--border-subtle)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)] transition"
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
                      className={`grid sm:grid-cols-2 gap-2.5 rounded-lg transition ${isDragging ? "ring-2 ring-[var(--accent)] p-1" : ""
                        }`}
                    >
                      <label className="flex items-center gap-2.5 rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--bg-card)] px-3 py-2 cursor-pointer hover:border-[var(--accent)] transition">
                        <DocumentArrowUpIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
                        <span className="text-xs text-[var(--text-secondary)] truncate">
                          Upload JSON / CSV
                        </span>
                        <input
                          type="file"
                          accept=".json,.csv"
                          multiple
                          ref={fileInputRef}
                          onChange={(e) => handleFilesUpload(e.target.files)}
                          className="hidden"
                        />
                      </label>

                      <label className="flex items-center gap-2.5 rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--bg-card)] px-3 py-2 cursor-pointer hover:border-[var(--accent)] transition">
                        <PhotoIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
                        <span className="text-xs text-[var(--text-secondary)] truncate">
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
                        className="flex-1 rounded-md bg-[var(--bg-card)] text-[var(--text-primary)] placeholder-[var(--text-muted)] border border-[var(--border-subtle)] px-3 py-1.5 text-xs outline-none focus:border-[var(--accent)]"
                      />
                      <button
                        type="button"
                        onClick={handleUrlImport}
                        disabled={isFetchingUrl}
                        className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition cursor-pointer"
                      >
                        {isFetchingUrl ? "Fetching..." : "Fetch URL"}
                      </button>
                    </div>
                  </div>

                  {/* Mode Toggle: JSON vs Plain Text */}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[var(--text-muted)]">Mode:</span>
                  <div className="inline-flex rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-0.5">
                    {(["json", "text"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setInputMode(m)}
                        className={`px-3 py-1 text-xs font-medium rounded transition cursor-pointer ${
                          inputMode === m
                            ? "bg-[var(--accent)] text-white"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {m === "json" ? "JSON" : "Plain Text"}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid lg:grid-cols-2 gap-4 items-start">
                    {/* Left Section: Source Input */}
                    <div className="flex flex-col gap-3">

                      {/* Source JSON Editor */}
                      <div className="flex flex-col rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-medium text-[var(--text-secondary)]">
                              Source JSON
                            </span>
                            <button
                              type="button"
                              onClick={handleUndo}
                              disabled={undoStack.length === 0}
                              title="Undo"
                              className="p-1 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUturnLeftIcon className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={handleRedo}
                              disabled={redoStack.length === 0}
                              title="Redo"
                              className="p-1 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUturnRightIcon className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                if (!jsonValidation.valid) return toast.error("Invalid JSON");
                                updateJsonWithUndo(JSON.stringify(jsonValidation.data, null, 2));
                              }}
                              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              Format
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!jsonValidation.valid) return toast.error("Invalid JSON");
                                updateJsonWithUndo(JSON.stringify(jsonValidation.data));
                              }}
                              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              Minify
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!jsonValidation.valid) return toast.error("Invalid JSON");
                                updateJsonWithUndo(
                                  JSON.stringify(sortJsonKeys(jsonValidation.data), null, 2)
                                );
                                toast.success("Keys sorted alphabetically");
                              }}
                              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              Sort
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
                              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] text-[var(--accent)] cursor-pointer"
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
                          className="w-full h-[380px] bg-transparent text-[var(--text-primary)] placeholder-[var(--text-muted)] p-3.5 font-mono text-xs leading-relaxed outline-none resize-none"
                        />
                        {inputMode === "json" && !jsonValidation.valid && (
                          <div className="border-t border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-[11px] text-rose-500 font-mono">
                            Syntax Error
                            {jsonValidation.line
                              ? ` (Line ${jsonValidation.line}, Col ${jsonValidation.column})`
                              : ""}
                            : {jsonValidation.error}
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={handleManualTranslate}
                          disabled={isTranslating}
                          className="flex-1 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-4 py-2.5 text-xs font-semibold text-white transition disabled:opacity-50 cursor-pointer"
                        >
                          {isTranslating
                            ? "Translating..."
                            : `Translate to ${selectedLangName} (${activeLangCode || "none"})`}
                        </button>
                        {isTranslating && (
                          <button
                            type="button"
                            onClick={() => abortControllerRef.current?.abort()}
                            className="rounded-md border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-2.5 text-xs font-semibold text-rose-500 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <StopIcon className="w-4 h-4" />
                            Cancel
                          </button>
                        )}
                      </div>

                      {progress && (
                        <div className="text-xs text-[var(--text-secondary)]">{progress}</div>
                      )}
                    </div>

                    {/* Right Section: Output */}
                    <div className="flex flex-col gap-3 h-full">
                      <div className="flex-1 flex flex-col rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-[var(--text-secondary)]">
                              Output
                            </span>
                            <div className="inline-flex rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-0.5">
                              {(["json", "tree", "table"] as const).map((v) => (
                                <button
                                  key={v}
                                  type="button"
                                  onClick={() => setOutputView(v)}
                                  className={`px-2 py-0.5 text-[11px] capitalize rounded transition cursor-pointer ${outputView === v
                                      ? "bg-[var(--accent)] text-white"
                                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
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
                              className="p-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              {isFullscreen ? (
                                <ArrowsPointingInIcon className="w-3.5 h-3.5" />
                              ) : (
                                <ArrowsPointingOutIcon className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              onClick={() => copyToClipboard(translatedData)}
                              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:opacity-80 transition cursor-pointer"
                            >
                              Copy JSON
                            </button>
                          </div>
                        </div>

                        {outputView === "json" && (
                          <textarea
                            value={
                              inputMode === "text"
                                ? translatedText
                                : translatedData
                                ? JSON.stringify(translatedData, null, 2)
                                : ""
                            }
                            placeholder={
                              inputMode === "text"
                                ? "Translated text will appear here..."
                                : "Translated JSON will appear here..."
                            }
                            readOnly
                            className="w-full h-[380px] bg-transparent text-emerald-500 placeholder-[var(--text-muted)] p-3.5 font-mono text-xs leading-relaxed outline-none resize-none"
                          />
                        )}

                        {outputView === "tree" && (
                          <div className="h-[380px] overflow-y-auto p-3.5">
                            {translatedData ? (
                              <JsonTreeView data={translatedData} />
                            ) : (
                              <p className="text-xs text-[var(--text-muted)] text-center py-12">
                                Translate JSON to explore the interactive tree view.
                              </p>
                            )}
                          </div>
                        )}

                        {outputView === "table" && (
                          <div className="h-[380px] overflow-y-auto p-3">
                            {translatedData ? (
                              <table className="w-full text-left text-xs">
                                <thead className="text-[var(--text-muted)] border-b border-[var(--border-subtle)]">
                                  <tr>
                                    <th className="py-2 px-2 font-medium">Key</th>
                                    <th className="py-2 px-2 font-medium">Translated Value</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--border-subtle)]">
                                  {flattenJson(translatedData).map((row) => (
                                    <tr key={row.path}>
                                      <td className="py-2 px-2 font-mono text-[var(--text-secondary)] align-top">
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
                                          className="w-full rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2 py-1 text-emerald-500 outline-none focus:border-[var(--accent)]"
                                        />
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            ) : (
                              <p className="text-xs text-[var(--text-muted)] text-center py-12">
                                Translate JSON first to edit in table view.
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          onClick={handleDownload}
                          disabled={!translatedData}
                          className="w-full rounded-md border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-4 py-2 text-xs font-semibold text-emerald-500 flex items-center justify-center gap-2 transition disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowDownTrayIcon className="w-4 h-4" />
                          Download JSON
                        </button>
                        <button
                          type="button"
                          onClick={handleExportCsv}
                          disabled={!translatedData}
                          className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] flex items-center justify-center gap-2 transition disabled:opacity-40 cursor-pointer"
                        >
                          Export CSV
                        </button>
                      </div>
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
                    fetch("/api/memory", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify(entry),
                    }).catch(() => {});
                    setMemoryEntries((prev) => prev.map((m) => (m.id === entry.id ? entry : m)));
                  }}
                  onDelete={(id) => {
                    fetch(`/api/memory?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(
                      () => {}
                    );
                    setMemoryEntries((prev) => prev.filter((m) => m.id !== id));
                  }}
                  onClearAll={() => {
                    fetch("/api/memory?all=true", { method: "DELETE" }).catch(() => {});
                    setMemoryEntries([]);
                    toast.success("Translation memory cleared");
                  }}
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
                    fetch(`/api/projects?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(
                      () => {}
                    );
                    setHistoryItems((prev) => prev.filter((h) => h.id !== id));
                  }}
                  onClearAll={() => {
                    fetch("/api/projects?all=true", { method: "DELETE" }).catch(() => {});
                    setHistoryItems([]);
                    toast.success("History cleared");
                  }}
                />
              )}

              {activeTab === "settings" && (
                <SettingsPanel
                  settings={settings}
                  byokProvider={byokProvider}
                  hasByokKey={hasByokKey}
                  byokKeyLast4={byokKeyLast4}
                  onByokUpdated={(info) => {
                    setByokProvider(info.byokProvider);
                    setHasByokKey(info.hasByokKey);
                    setByokKeyLast4(info.byokKeyLast4);
                  }}
                  onChange={(next) => {
                    const parsed = translationSettingsSchema.safeParse(next);
                    if (!parsed.success) {
                      toast.error(parsed.error.issues[0]?.message || "Invalid settings value.");
                      return;
                    }
                    setSettings(parsed.data);
                    fetch("/api/settings", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify(parsed.data),
                    }).catch(() => {});
                  }}
                  onReset={() => {
                    setSettings(DEFAULT_SETTINGS);
                    fetch("/api/settings", { method: "DELETE" }).catch(() => {});
                    toast.success("Settings reset to defaults");
                  }}
                />
              )}
            </div>
          </main>

          {/* Compact Bottom Status Bar */}
          <footer className="h-8 shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 sm:px-6 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <div className="flex items-center gap-4">
              <span>Keys: {totalSourceKeys}</span>
              <span>
                Translated:{" "}
                {
                  reviewEntries.filter(
                    (e) => e.status === "translated" || e.status === "reviewed" || e.status === "memory"
                  ).length
                }
              </span>
              <span>Failed: {reviewEntries.filter((e) => e.status === "failed").length}</span>
            </div>
            <div>
              JSON:{" "}
              <span className={jsonValidation.valid ? "text-emerald-500" : "text-rose-500"}>
                {jsonValidation.valid ? "Valid" : "Invalid"}
              </span>
            </div>
          </footer>
        </div>
      </div>

      {/* Upgrade Modal */}
      {showUpgradeModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] p-6 shadow-xl">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              Upgrade to Pro Studio
            </h3>
            <p className="mt-2 text-xs text-[var(--text-secondary)] leading-relaxed">
              {upgradeReason || "Unlock higher key limits, OCR-to-JSON, URL Import, and 500,000 monthly AI characters."}
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowUpgradeModal(false)}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowUpgradeModal(false);
                  setActiveTab("settings");
                }}
                className="rounded-md border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-3 py-1.5 text-xs font-medium text-[var(--accent)] cursor-pointer"
              >
                Use Free BYOK Key
              </button>
              <a
                href="/billing"
                className="rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-4 py-1.5 text-xs font-semibold text-white"
              >
                Upgrade Plan
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
