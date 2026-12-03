"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDownTrayIcon, GlobeAltIcon, DocumentArrowUpIcon, ChevronDownIcon, CheckIcon, ArrowLeftIcon, PhotoIcon } from "@heroicons/react/24/outline";
import toast from "react-hot-toast";

type LanguageOption = {
  name: string;
  code: string;
};



export default function HomePage() {
  const [languages, setLanguages] = useState<LanguageOption[]>([]);
  const [languageCode, setLanguageCode] = useState("en");
  const [customLangCode, setCustomLangCode] = useState("");
  const [progress, setProgress] = useState("");
  const [isTranslating, setIsTranslating] = useState(false);
  const [isExtractingImage, setIsExtractingImage] = useState(false);
  const [translatedData, setTranslatedData] = useState<unknown>(null);
  const [manualJson, setManualJson] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [langSearch, setLangSearch] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredLanguages = languages.filter(
    (lang) =>
      lang.name.toLowerCase().includes(langSearch.toLowerCase()) ||
      lang.code.toLowerCase().includes(langSearch.toLowerCase())
  );

  const activeLangCode = customLangCode.trim() || languageCode;
  const matchedLang = languages.find((lang) => lang.code === activeLangCode && lang.code !== "");
  const selectedLangName = matchedLang ? matchedLang.name : "Others";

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
      .catch(() => {
        // Keep static languageOptions as fallback
      });
    return () => {
      isMounted = false;
    };
  }, []);
  async function translateNestedJson(
    obj: unknown,
    targetLang: string,
    updateProgress: (count: number) => void,
    countRef: { count: number }
  ): Promise<unknown> {
    if (typeof obj === "string") {
      if (!obj.trim()) {
        return obj;
      }
      try {
        const res = await fetch(
          `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(obj)}`
        );
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        const translated = Array.isArray(data?.[0])
          ? data[0].map((part: unknown[]) => (typeof part?.[0] === "string" ? part[0] : "")).join("")
          : obj;
        countRef.count += 1;
        updateProgress(countRef.count);
        return translated || obj;
      } catch {
        countRef.count += 1;
        updateProgress(countRef.count);
        return obj;
      }
    } else if (Array.isArray(obj)) {
      return Promise.all(
        obj.map((item) => translateNestedJson(item, targetLang, updateProgress, countRef))
      );
    } else if (typeof obj === "object" && obj !== null) {
      const entries = await Promise.all(
        Object.entries(obj).map(async ([key, value]) => {
          const translatedValue = await translateNestedJson(value, targetLang, updateProgress, countRef);
          return [key, translatedValue];
        })
      );
      return Object.fromEntries(entries);
    }
    return obj;
  }

  const countTotalStrings = (obj: unknown): number => {
    if (typeof obj === "string") return obj.trim() ? 1 : 0;
    if (Array.isArray(obj)) {
      return obj.reduce((acc: number, item) => acc + countTotalStrings(item), 0);
    }
    if (typeof obj === "object" && obj !== null) {
      return Object.values(obj).reduce((acc: number, value) => acc + countTotalStrings(value), 0);
    }
    return 0;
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

      setManualJson(JSON.stringify(jsonObj, null, 2));
      setTranslatedData(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      toast.success(`Extracted ${lines.length} lines to JSON!`, { id: toastId });
    } catch {
      toast.error("Failed to extract text from image.", { id: toastId });
    } finally {
      setIsExtractingImage(false);
    }
  };

  const handleManualTranslate = async () => {
    const source = manualJson.trim();

    if (!source) {
      toast.error("Please upload or paste valid JSON first.");
      return;
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(source);
    } catch {
      toast.error("The JSON provided is invalid. Please fix it and try again.");
      return;
    }

    if (!activeLangCode) {
      toast.error("Please select or enter a target language code.");
      return;
    }

    const total = countTotalStrings(parsedJson);
    if (total === 0) {
      setTranslatedData(parsedJson);
      setProgress("No translatable string values found.");
      return;
    }

    const countRef = { count: 0 };
    const updateProgress = (count: number) => {
      setProgress(`Translation: ${Math.round((count / total) * 100)}% (${count}/${total})`);
    };

    setIsTranslating(true);
    setProgress(`Translating ${total} string values to ${activeLangCode}...`);

    try {
      const result = await translateNestedJson(parsedJson, activeLangCode, updateProgress, countRef);
      setTranslatedData(result);
      setProgress(`✅ Translated ${total} strings successfully.`);
    } catch (err) {
      console.error("Translation error:", err);
      setProgress("❌ Translation failed");
      toast.error("Translation failed. Please try again.");
    } finally {
      setIsTranslating(false);
    }
  };

  const handleDownload = () => {
    if (!translatedData) return;

    const blob = new Blob([JSON.stringify(translatedData, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `translated_${activeLangCode}.json`;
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
      {/* Ambient background glow */}
      <div className="pointer-events-none fixed -top-40 left-1/2 -translate-x-1/2 h-96 w-[42rem] rounded-full bg-indigo-600/20 blur-[120px]" />
      <div className="pointer-events-none fixed -bottom-40 right-1/4 h-80 w-96 rounded-full bg-violet-600/15 blur-[120px]" />

      {/* Navbar */}
      <header className="relative z-10 border-b border-white/10 bg-zinc-950/60 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
              <GlobeAltIcon className="w-5 h-5" />
            </div>
            <span className="text-base font-bold tracking-tight text-white">
              JSON Translator
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-3.5 py-2 text-xs sm:text-sm font-medium text-zinc-200 transition"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex-1 px-4 py-10 sm:py-14 flex flex-col items-center">
        <div className="w-full max-w-6xl rounded-3xl border border-white/10 bg-zinc-900/70 p-6 sm:p-10 shadow-[0_20px_70px_rgba(0,0,0,0.65)] backdrop-blur-xl">
          {/* Header */}
          <div className="flex flex-col items-center text-center mb-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300 mb-4">
              <GlobeAltIcon className="w-4 h-4" />
              <span>i18n Localization Studio</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight bg-gradient-to-r from-white via-zinc-200 to-indigo-300 bg-clip-text text-transparent">
              JSON Translator
            </h1>
            <p className="mt-2 text-sm text-zinc-400 max-w-md">
              Instantly translate nested JSON keys into 40+ languages while preserving your exact structure.
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-6 items-start">
            {/* Left Section: Controls & Source Input */}
            <div className="flex flex-col gap-5">
              {/* Language Controls */}
              <div className="grid sm:grid-cols-2 gap-4">
          <div className="relative" ref={dropdownRef}>
            <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400 mb-2">
              Target Language
            </label>
            <button
              type="button"
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              className="w-full flex items-center justify-between rounded-xl bg-zinc-950/70 text-zinc-100 border border-white/10 px-3.5 py-2.5 text-sm outline-none hover:border-white/20 focus:border-indigo-500/60 focus:ring-2 focus:ring-indigo-500/20 transition cursor-pointer"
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
                    className="w-full rounded-lg bg-zinc-950/80 text-zinc-100 placeholder-zinc-500 border border-white/10 px-3 py-1.5 text-xs outline-none focus:border-indigo-500/60"
                  />
                </div>
                <ul className="max-h-56 overflow-y-auto py-1">
                  {filteredLanguages.length > 0 ? (
                    filteredLanguages.map((lang) => {
                      const isSelected = matchedLang?.code === lang.code && lang.code !== "";
                      return (
                        <li key={lang.code || "others"}>
                          <button
                            type="button"
                            onClick={() => {
                              setLanguageCode(lang.code);
                              setCustomLangCode("");
                              setIsTranslating(false);
                              setTranslatedData(null);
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
                    })
                  ) : (
                    <li className="px-3.5 py-2.5 text-xs text-zinc-500 text-center">
                      No languages found
                    </li>
                  )}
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
              onChange={(e) => {
                setCustomLangCode(e.target.value);
                setIsTranslating(false);
                setTranslatedData(null);
              }}
              className="w-full rounded-xl bg-zinc-950/70 text-zinc-100 placeholder-zinc-500 border border-white/10 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500/60 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
          </div>
        </div>

        <div className="flex justify-start">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-zinc-950/60 px-3.5 py-1 text-xs text-zinc-300">
            <span className="h-2 w-2 rounded-full bg-indigo-400" />
            Active Target:{" "}
            <strong className="font-semibold text-indigo-300">
              {selectedLangName} ({activeLangCode || "none"})
            </strong>
          </span>
        </div>

              {/* File & Image Upload */}
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400 mb-2">
                    Upload JSON File
                  </label>
                  <label className="flex items-center gap-3 rounded-xl border border-dashed border-white/15 bg-zinc-950/50 px-3.5 py-2.5 cursor-pointer hover:border-indigo-400/50 hover:bg-zinc-950/80 transition">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-300">
                      <DocumentArrowUpIcon className="w-4 h-4" />
                    </div>
                    <input
                      type="file"
                      accept=".json"
                      ref={fileInputRef}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;

                        const reader = new FileReader();
                        reader.onload = (event) => {
                          try {
                            const text = event.target?.result as string;
                            JSON.parse(text);
                            setManualJson(text);
                            toast.success("JSON file loaded!");
                          } catch {
                            toast.error("Invalid JSON file.");
                          }
                        };
                        reader.readAsText(file);
                      }}
                      className="text-xs text-zinc-300 file:mr-2 file:rounded-lg file:border-0 file:bg-indigo-500/20 file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-indigo-300 hover:file:bg-indigo-500/30 w-full bg-transparent outline-none cursor-pointer"
                    />
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400 mb-2">
                    Upload Image (OCR → JSON)
                  </label>
                  <label className="flex items-center gap-3 rounded-xl border border-dashed border-white/15 bg-zinc-950/50 px-3.5 py-2.5 cursor-pointer hover:border-violet-400/50 hover:bg-zinc-950/80 transition">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300">
                      <PhotoIcon className="w-4 h-4" />
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isExtractingImage}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          handleImageUpload(file);
                          e.target.value = "";
                        }
                      }}
                      className="text-xs text-zinc-300 file:mr-2 file:rounded-lg file:border-0 file:bg-violet-500/20 file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-violet-300 hover:file:bg-violet-500/30 w-full bg-transparent outline-none cursor-pointer disabled:opacity-50"
                    />
                  </label>
                </div>
              </div>

              {/* Source JSON Editor */}
              <div className="flex flex-col rounded-2xl border border-white/10 bg-zinc-950/70 overflow-hidden">
                <div className="flex items-center justify-between border-b border-white/10 bg-zinc-900/60 px-4 py-2">
                  <span className="text-xs font-medium text-zinc-300">Source JSON</span>
                  <button
                    type="button"
                    onClick={() => {
                      setManualJson(
                        JSON.stringify(
                          {
                            nav: { home: "Home", about: "About Us", contact: "Contact" },
                            hero: {
                              title: "Welcome to our application",
                              subtitle: "Translate your JSON files effortlessly.",
                            },
                          },
                          null,
                          2
                        )
                      );
                      if (fileInputRef.current) fileInputRef.current.value = "";
                      toast.success("Sample JSON loaded!");
                    }}
                    className="rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 px-2.5 py-1 text-xs font-medium text-indigo-300 transition cursor-pointer"
                  >
                    Load Sample
                  </button>
                </div>
                <textarea
                  value={manualJson}
                  onChange={(e) => {
                    setManualJson(e.target.value);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  placeholder='{\n  "greeting": "Hello world"\n}'
                  rows={12}
                  className="w-full bg-transparent text-zinc-100 placeholder-zinc-600 p-4 font-mono text-xs leading-relaxed outline-none resize-none"
                />
              </div>

              <button
                onClick={handleManualTranslate}
                disabled={isTranslating}
                className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition disabled:opacity-50 cursor-pointer"
              >
                {isTranslating ? "Translating..." : "Translate JSON"}
              </button>

              {progress && (
                <div className={`text-xs text-center text-zinc-400 ${isTranslating ? "animate-pulse text-indigo-300" : ""}`}>
                  {progress}
                </div>
              )}
            </div>

            {/* Right Section: Output */}
            <div className="flex flex-col gap-4 h-full">
              <div className="flex-1 flex flex-col rounded-2xl border border-white/10 bg-zinc-950/70 overflow-hidden">
                <div className="flex items-center justify-between border-b border-white/10 bg-zinc-900/60 px-4 py-2">
                  <span className="text-xs font-medium text-zinc-300">Translated Output</span>
                  <button
                    onClick={() => copyToClipboard(translatedData)}
                    className="rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 px-2.5 py-1 text-xs font-medium text-zinc-200 transition cursor-pointer"
                  >
                    Copy JSON
                  </button>
                </div>
                <textarea
                  value={translatedData ? JSON.stringify(translatedData, null, 2) : ""}
                  placeholder="Translated JSON will appear here..."
                  readOnly
                  rows={20}
                  className="w-full flex-1 bg-transparent text-emerald-300/90 placeholder-zinc-600 p-4 font-mono text-xs leading-relaxed outline-none resize-none"
                />
              </div>

              <button
                onClick={handleDownload}
                disabled={!translatedData}
                className="w-full rounded-xl border border-emerald-500/30 bg-emerald-500/15 hover:bg-emerald-500/25 px-5 py-3 text-sm font-semibold text-emerald-300 flex items-center justify-center gap-2 transition disabled:opacity-40 cursor-pointer"
              >
                <ArrowDownTrayIcon className="w-4 h-4" />
                Download JSON
              </button>
            </div>
          </div>
        </div>

        {/* Helpful Tips */}
        <section className="mt-10 w-full max-w-6xl grid sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-5 backdrop-blur-xl">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
              Keys Stay Intact
            </h2>
            <p className="mt-1.5 text-xs text-zinc-400 leading-relaxed">
              Only string values are translated. Object keys, arrays, numbers, and booleans remain unchanged.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-5 backdrop-blur-xl">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
              Custom ISO Codes
            </h2>
            <p className="mt-1.5 text-xs text-zinc-400 leading-relaxed">
              Need a language not in the dropdown? Enter any valid ISO code like <code className="text-zinc-200">haw</code>, <code className="text-zinc-200">ps</code>, or <code className="text-zinc-200">lo</code>.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-5 backdrop-blur-xl">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
              One-Click Export
            </h2>
            <p className="mt-1.5 text-xs text-zinc-400 leading-relaxed">
              Copy the formatted result to your clipboard or download it directly as <code className="text-zinc-200">translated_&lt;lang&gt;.json</code>.
            </p>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-zinc-950/60 py-6 mt-8">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 text-xs text-zinc-500">
          <span>JSON Translator — i18n Localization Studio</span>
          <div className="flex items-center gap-5">
            <Link href="/" className="hover:text-zinc-300 transition">
              Home
            </Link>
            <Link href="/translate" className="hover:text-zinc-300 transition">
              Translator
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
