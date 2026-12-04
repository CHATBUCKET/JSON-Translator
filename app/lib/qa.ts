import { ReviewEntry } from "./types";

export type QaIssueType =
  | "missing"
  | "placeholder_mismatch"
  | "html_mismatch"
  | "untranslated"
  | "length_outlier";

export type QaIssue = {
  path: string;
  type: QaIssueType;
  message: string;
};

const PLACEHOLDER_REGEX = /(\{\{[^}]+\}\}|\{[^}]+\}|%[sdif]|%\(\w+\)[sd])/g;
const HTML_TAG_REGEX = /<\/?[a-zA-Z][^>]*>/g;

export function runTranslationQa(entries: ReviewEntry[]): Map<string, QaIssue[]> {
  const issuesMap = new Map<string, QaIssue[]>();

  for (const entry of entries) {
    const issues: QaIssue[] = [];
    const src = entry.source.trim();
    const tgt = entry.translated.trim();

    if (!tgt) {
      issues.push({
        path: entry.path,
        type: "missing",
        message: "Translated value is empty.",
      });
    } else {
      if (src.length > 3 && src === tgt && entry.status !== "memory") {
        issues.push({
          path: entry.path,
          type: "untranslated",
          message: "Translation matches source text.",
        });
      }

      const srcPlaceholders: string[] = src.match(PLACEHOLDER_REGEX) || [];
      const tgtPlaceholders: string[] = tgt.match(PLACEHOLDER_REGEX) || [];
      for (const ph of srcPlaceholders) {
        if (!tgtPlaceholders.includes(ph)) {
          issues.push({
            path: entry.path,
            type: "placeholder_mismatch",
            message: `Missing placeholder ${ph}`,
          });
        }
      }

      const srcTags = src.match(HTML_TAG_REGEX) || [];
      const tgtTags = tgt.match(HTML_TAG_REGEX) || [];
      if (srcTags.length !== tgtTags.length) {
        issues.push({
          path: entry.path,
          type: "html_mismatch",
          message: `HTML tag count mismatch (${srcTags.length} vs ${tgtTags.length})`,
        });
      }

      if (src.length >= 10 && tgt.length > src.length * 2.5) {
        issues.push({
          path: entry.path,
          type: "length_outlier",
          message: "Translation is unusually long (>2.5x source).",
        });
      }
    }

    if (issues.length > 0) {
      issuesMap.set(entry.path, issues);
    }
  }

  return issuesMap;
}

const RTL_LANGS = new Set(["ar", "he", "fa", "ur", "ps", "sd", "ug", "yi"]);

export function isRtlLanguage(code: string): boolean {
  const base = code.toLowerCase().split("-")[0];
  return RTL_LANGS.has(base);
}
