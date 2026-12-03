import {
  GlossaryEntry,
  ReviewEntry,
  TranslationMemoryEntry,
  TranslationSettings,
} from "./types";

export const DEFAULT_SETTINGS: TranslationSettings = {
  tone: "neutral",
  contextInstruction: "",
  preserveHtml: true,
  preserveUrlsAndEmails: true,
  preservePlaceholders: true,
  protectedPatterns: "",
  ignoredPaths: "",
  concurrency: 4,
  chunkSize: 20,
};

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true }
    );
  });
}

function protectTokens(
  text: string,
  settings: TranslationSettings,
  glossary: GlossaryEntry[],
  targetLang: string
): { protectedText: string; tokens: string[] } {
  const tokens: string[] = [];
  let result = text;

  const replaceWithToken = (regex: RegExp) => {
    result = result.replace(regex, (match) => {
      const token = `__JTS_${tokens.length}__`;
      tokens.push(match);
      return token;
    });
  };

  // Glossary do-not-translate or exact target term replacement
  for (const entry of glossary) {
    if (!entry.sourceTerm.trim()) continue;
    if (entry.targetLang !== "*" && entry.targetLang !== targetLang) continue;
    const escaped = entry.sourceTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`\\b${escaped}\\b`, "g");
    if (entry.doNotTranslate) {
      replaceWithToken(regex);
    } else if (entry.targetTerm.trim()) {
      result = result.replace(regex, () => {
        const token = `__JTS_${tokens.length}__`;
        tokens.push(entry.targetTerm);
        return token;
      });
    }
  }

  if (settings.preserveHtml) {
    replaceWithToken(/<\/?[a-zA-Z][^>]*>/g);
  }
  if (settings.preserveUrlsAndEmails) {
    replaceWithToken(/https?:\/\/[^\s"'<>]+/g);
    replaceWithToken(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g);
  }
  if (settings.preservePlaceholders) {
    replaceWithToken(/(\{\{[^}]+\}\}|\{[^}]+\}|%[sdif]|%\(\w+\)[sd])/g);
  }
  if (settings.protectedPatterns.trim()) {
    const patterns = settings.protectedPatterns
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    for (const pat of patterns) {
      try {
        replaceWithToken(new RegExp(pat, "g"));
      } catch {
        const escaped = pat.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        replaceWithToken(new RegExp(escaped, "g"));
      }
    }
  }

  return { protectedText: result, tokens };
}

function restoreTokens(text: string, tokens: string[]): string {
  let result = text;
  tokens.forEach((val, idx) => {
    result = result.replace(new RegExp(`__JTS_${idx}__`, "g"), val);
  });
  return result;
}

export async function translateTextWithRetry(
  text: string,
  targetLang: string,
  signal?: AbortSignal,
  maxRetries = 3
): Promise<string> {
  let attempt = 0;
  while (attempt <= maxRetries) {
    if (signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);
    const onParentAbort = () => controller.abort();
    signal?.addEventListener("abort", onParentAbort, { once: true });

    try {
      const res = await fetch(
        `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(
          targetLang
        )}&dt=t&q=${encodeURIComponent(text)}`,
        { signal: controller.signal }
      );
      clearTimeout(timeoutId);
      signal?.removeEventListener("abort", onParentAbort);

      if (res.status === 429 || res.status >= 500) {
        throw new Error(`HTTP_${res.status}`);
      }
      if (!res.ok) {
        throw new Error(`HTTP_${res.status}`);
      }
      const data = await res.json();
      const translated = Array.isArray(data?.[0])
        ? data[0]
            .map((part: unknown[]) => (typeof part?.[0] === "string" ? part[0] : ""))
            .join("")
        : text;
      return translated || text;
    } catch (err) {
      clearTimeout(timeoutId);
      signal?.removeEventListener("abort", onParentAbort);
      if (signal?.aborted) {
        throw new DOMException("Aborted", "AbortError");
      }
      attempt += 1;
      if (attempt > maxRetries) {
        throw err;
      }
      const backoff = Math.min(800 * Math.pow(2, attempt - 1), 6000);
      await sleep(backoff, signal);
    }
  }
  return text;
}

export async function translateJsonObject(params: {
  sourceData: unknown;
  targetLang: string;
  settings: TranslationSettings;
  glossary: GlossaryEntry[];
  memoryEntries: TranslationMemoryEntry[];
  onProgress?: (completed: number, total: number) => void;
  onMemorySave?: (entry: TranslationMemoryEntry) => void;
  signal?: AbortSignal;
  isPaused?: () => boolean;
}): Promise<{
  translatedData: unknown;
  reviewEntries: ReviewEntry[];
  memoryHits: number;
  failedCount: number;
}> {
  const {
    sourceData,
    targetLang,
    settings,
    glossary,
    memoryEntries,
    onProgress,
    onMemorySave,
    signal,
    isPaused,
  } = params;

  const ignoredSet = new Set(
    settings.ignoredPaths
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean)
  );

  const memoryMap = new Map<string, string>();
  for (const m of memoryEntries) {
    if (m.targetLang === targetLang) {
      memoryMap.set(m.sourceText, m.translatedText);
    }
  }

  const tasks: Array<{
    path: string;
    value: string;
    assign: (val: string) => void;
  }> = [];

  const clone = structuredClone(sourceData);

  function collect(node: unknown, path: string, setter: (v: string) => void) {
    if (ignoredSet.has(path)) return;
    if (typeof node === "string") {
      if (node.trim()) {
        tasks.push({ path, value: node, assign: setter });
      }
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((item, idx) => {
        const p = path ? `${path}[${idx}]` : `[${idx}]`;
        collect(item, p, (v) => {
          node[idx] = v;
        });
      });
      return;
    }
    if (typeof node === "object" && node !== null) {
      const rec = node as Record<string, unknown>;
      for (const key of Object.keys(rec)) {
        const p = path ? `${path}.${key}` : key;
        collect(rec[key], p, (v) => {
          rec[key] = v;
        });
      }
    }
  }

  collect(clone, "", () => {});

  const total = tasks.length;
  let completed = 0;
  let memoryHits = 0;
  let failedCount = 0;
  const reviewEntries: ReviewEntry[] = new Array(total);

  let cursor = 0;
  const concurrency = Math.max(1, Math.min(10, settings.concurrency || 4));

  async function worker() {
    while (cursor < total) {
      if (signal?.aborted) {
        throw new DOMException("Aborted", "AbortError");
      }
      while (isPaused?.()) {
        await sleep(250, signal);
      }

      const index = cursor++;
      const task = tasks[index];

      const memHit = memoryMap.get(task.value);
      if (memHit !== undefined) {
        task.assign(memHit);
        memoryHits += 1;
        completed += 1;
        reviewEntries[index] = {
          path: task.path,
          source: task.value,
          translated: memHit,
          status: "memory",
          fromMemory: true,
        };
        onProgress?.(completed, total);
        continue;
      }

      try {
        const { protectedText, tokens } = protectTokens(
          task.value,
          settings,
          glossary,
          targetLang
        );
        const rawTranslated = await translateTextWithRetry(
          protectedText,
          targetLang,
          signal
        );
        const finalTranslated = restoreTokens(rawTranslated, tokens);
        task.assign(finalTranslated);
        completed += 1;
        reviewEntries[index] = {
          path: task.path,
          source: task.value,
          translated: finalTranslated,
          status: "translated",
          fromMemory: false,
        };
        memoryMap.set(task.value, finalTranslated);
        onMemorySave?.({
          id: `${targetLang}:${task.value}`,
          sourceLang: "auto",
          targetLang,
          sourceText: task.value,
          translatedText: finalTranslated,
          updatedAt: Date.now(),
        });
      } catch (err) {
        if (signal?.aborted) throw err;
        failedCount += 1;
        completed += 1;
        reviewEntries[index] = {
          path: task.path,
          source: task.value,
          translated: task.value,
          status: "failed",
          error: err instanceof Error ? err.message : "Translation failed",
        };
      }
      onProgress?.(completed, total);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, total || 1) }, worker));

  return {
    translatedData: clone,
    reviewEntries,
    memoryHits,
    failedCount,
  };
}
