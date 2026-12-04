import { flattenJson } from "./jsonUtils";

export type SupportedFormat = "json" | "csv" | "yaml" | "xml" | "strings" | "po" | "arb";

export function parseFormatToJson(content: string, fileName: string): Record<string, string> {
  const ext = fileName.split(".").pop()?.toLowerCase() || "";

  if (ext === "xml") {
    const result: Record<string, string> = {};
    const regex = /<string\s+name="([^"]+)"[^>]*>([\s\S]*?)<\/string>/g;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(content)) !== null) {
      result[m[1]] = m[2].replace(/\\'/g, "'").replace(/\\"/g, '"').trim();
    }
    return result;
  }

  if (ext === "strings") {
    const result: Record<string, string> = {};
    const regex = /"([^"]+)"\s*=\s*"([^"]*)"\s*;/g;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(content)) !== null) {
      result[m[1]] = m[2];
    }
    return result;
  }

  if (ext === "po" || ext === "pot") {
    const result: Record<string, string> = {};
    const blocks = content.split(/\r?\n\r?\n/);
    for (const block of blocks) {
      const idMatch = block.match(/msgid\s+"([^"]*)"/);
      const strMatch = block.match(/msgstr\s+"([^"]*)"/);
      if (idMatch && idMatch[1]) {
        result[idMatch[1]] = strMatch?.[1] || idMatch[1];
      }
    }
    return result;
  }

  if (ext === "yaml" || ext === "yml") {
    const result: Record<string, string> = {};
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const idx = trimmed.indexOf(":");
      if (idx > 0) {
        const k = trimmed.slice(0, idx).trim();
        const v = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
        if (k) result[k] = v;
      }
    }
    return result;
  }

  // Default: JSON / ARB
  return JSON.parse(content) as Record<string, string>;
}

export function exportJsonToFormat(data: unknown, format: SupportedFormat): {
  content: string;
  mime: string;
  ext: string;
} {
  const flat = flattenJson(data).filter((r) => typeof r.value === "string");

  if (format === "xml") {
    const lines = flat.map(
      (r) =>
        `  <string name="${r.path.replace(/[^a-zA-Z0-9_]/g, "_")}">${String(r.value)
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")}</string>`
    );
    return {
      content: `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n${lines.join("\n")}\n</resources>`,
      mime: "application/xml",
      ext: "xml",
    };
  }

  if (format === "strings") {
    const lines = flat.map(
      (r) => `"${r.path}" = "${String(r.value).replace(/"/g, '\\"')}";`
    );
    return { content: lines.join("\n"), mime: "text/plain", ext: "strings" };
  }

  if (format === "po") {
    const blocks = flat.map(
      (r) => `msgid "${r.path}"\nmsgstr "${String(r.value).replace(/"/g, '\\"')}"`
    );
    return { content: blocks.join("\n\n"), mime: "text/plain", ext: "po" };
  }

  if (format === "yaml") {
    const lines = flat.map(
      (r) => `${r.path}: "${String(r.value).replace(/"/g, '\\"')}"`
    );
    return { content: lines.join("\n"), mime: "text/yaml", ext: "yaml" };
  }

  if (format === "csv") {
    const rows = [
      "Key,Value",
      ...flat.map(
        (r) =>
          `"${r.path.replace(/"/g, '""')}","${String(r.value).replace(/"/g, '""')}"`
      ),
    ];
    return { content: rows.join("\n"), mime: "text/csv", ext: "csv" };
  }

  return {
    content: JSON.stringify(data, null, 2),
    mime: "application/json",
    ext: format === "arb" ? "arb" : "json",
  };
}
