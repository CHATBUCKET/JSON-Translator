export type LanguageOption = {
  name: string;
  code: string;
};

export type TranslationStatus = "pending" | "translated" | "reviewed" | "failed" | "memory";

export type ReviewEntry = {
  path: string;
  source: string;
  translated: string;
  status: TranslationStatus;
  fromMemory?: boolean;
  error?: string;
};

export type TranslationMemoryEntry = {
  id: string;
  sourceLang: string;
  targetLang: string;
  sourceText: string;
  translatedText: string;
  updatedAt: number;
};

export type GlossaryEntry = {
  id: string;
  sourceTerm: string;
  targetTerm: string;
  targetLang: string; // "*" for all languages
  doNotTranslate: boolean;
};

export type TranslationSettings = {
  tone: "neutral" | "formal" | "informal";
  contextInstruction: string;
  preserveHtml: boolean;
  preserveUrlsAndEmails: boolean;
  preservePlaceholders: boolean;
  protectedPatterns: string; // comma-separated words/regexes
  ignoredPaths: string; // comma-separated JSON paths
  concurrency: number;
  chunkSize: number;
};

export type BatchLanguageTask = {
  code: string;
  name: string;
  status: "queued" | "translating" | "paused" | "completed" | "failed" | "cancelled";
  progress: number;
  total: number;
  completedCount: number;
  failedCount: number;
  result: unknown | null;
  error?: string;
};

export type HistoryProject = {
  id: string;
  sourceLang: string;
  targetLang: string;
  createdAt: string;
  completionPercent: number;
  totalStrings: number;
  sourceData: unknown;
  translatedData: unknown;
};

export type JsonDiagnostic = {
  type: "empty" | "null" | "missing" | "duplicate";
  path: string;
  message: string;
};
