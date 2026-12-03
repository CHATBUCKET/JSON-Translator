import { JsonDiagnostic } from "./types";

export function validateJsonWithPosition(text: string): {
  valid: boolean;
  data?: unknown;
  error?: string;
  line?: number;
  column?: number;
} {
  if (!text.trim()) {
    return { valid: false, error: "JSON input is empty." };
  }
  try {
    const data = JSON.parse(text);
    return { valid: true, data };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid JSON";
    const posMatch = message.match(/position\s+(\d+)/i);
    let line: number | undefined;
    let column: number | undefined;

    if (posMatch) {
      const pos = Number(posMatch[1]);
      const upToPos = text.slice(0, pos);
      const lines = upToPos.split(/\r?\n/);
      line = lines.length;
      column = lines[lines.length - 1].length + 1;
    }
    return { valid: false, error: message, line, column };
  }
}

export function sortJsonKeys(obj: unknown): unknown {
  if (Array.isArray(obj)) {
    return obj.map(sortJsonKeys);
  }
  if (typeof obj === "object" && obj !== null) {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(obj).sort((a, b) => a.localeCompare(b))) {
      sorted[key] = sortJsonKeys((obj as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return obj;
}

export function flattenJson(obj: unknown, prefix = ""): Array<{ path: string; value: unknown }> {
  if (Array.isArray(obj)) {
    return obj.flatMap((item, idx) =>
      flattenJson(item, prefix ? `${prefix}[${idx}]` : `[${idx}]`)
    );
  }
  if (typeof obj === "object" && obj !== null) {
    return Object.entries(obj).flatMap(([k, v]) =>
      flattenJson(v, prefix ? `${prefix}.${k}` : k)
    );
  }
  return [{ path: prefix || "root", value: obj }];
}

export function setNestedValue(obj: unknown, path: string, newValue: unknown): unknown {
  const clone = structuredClone(obj);
  const parts = path.replace(/\[(\d+)\]/g, ".$1").split(".").filter(Boolean);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let curr: any = clone;
  for (let i = 0; i < parts.length - 1; i++) {
    if (curr[parts[i]] === undefined) return clone;
    curr = curr[parts[i]];
  }
  if (parts.length > 0 && curr && typeof curr === "object") {
    curr[parts[parts.length - 1]] = newValue;
  }
  return clone;
}

export function analyzeJsonDiagnostics(
  rawText: string,
  sourceObj: unknown,
  targetObj?: unknown
): JsonDiagnostic[] {
  const diagnostics: JsonDiagnostic[] = [];

  // Duplicate key detection on raw text
  const seenKeys = new Map<string, number>();
  const keyRegex = /"([^"]+)"\s*:/g;
  let match: RegExpExecArray | null;
  while ((match = keyRegex.exec(rawText)) !== null) {
    const key = match[1];
    seenKeys.set(key, (seenKeys.get(key) || 0) + 1);
  }
  seenKeys.forEach((count, key) => {
    if (count > 1) {
      diagnostics.push({
        type: "duplicate",
        path: key,
        message: `Key "${key}" appears ${count} times in the JSON text.`,
      });
    }
  });

  const flatSource = flattenJson(sourceObj);
  for (const item of flatSource) {
    if (item.value === "") {
      diagnostics.push({
        type: "empty",
        path: item.path,
        message: "Empty string value.",
      });
    } else if (item.value === null) {
      diagnostics.push({
        type: "null",
        path: item.path,
        message: "Null value.",
      });
    }
  }

  if (targetObj !== undefined && targetObj !== null) {
    const targetMap = new Map(flattenJson(targetObj).map((i) => [i.path, i.value]));
    for (const item of flatSource) {
      if (!targetMap.has(item.path) || targetMap.get(item.path) === "") {
        diagnostics.push({
          type: "missing",
          path: item.path,
          message: "Missing or empty in target translation.",
        });
      }
    }
  }

  return diagnostics;
}

export type DiffRow = {
  path: string;
  sourceValue: string;
  targetValue: string;
  status: "unchanged" | "modified" | "added" | "removed";
};

export function computeJsonDiff(sourceObj: unknown, targetObj: unknown): DiffRow[] {
  const sourceMap = new Map(
    flattenJson(sourceObj).map((i) => [i.path, String(i.value ?? "")])
  );
  const targetMap = new Map(
    flattenJson(targetObj).map((i) => [i.path, String(i.value ?? "")])
  );
  const allPaths = Array.from(new Set([...sourceMap.keys(), ...targetMap.keys()]));

  return allPaths.map((path) => {
    const inSource = sourceMap.has(path);
    const inTarget = targetMap.has(path);
    const sVal = sourceMap.get(path) ?? "";
    const tVal = targetMap.get(path) ?? "";

    if (inSource && !inTarget) {
      return { path, sourceValue: sVal, targetValue: "", status: "removed" };
    }
    if (!inSource && inTarget) {
      return { path, sourceValue: "", targetValue: tVal, status: "added" };
    }
    if (sVal !== tVal) {
      return { path, sourceValue: sVal, targetValue: tVal, status: "modified" };
    }
    return { path, sourceValue: sVal, targetValue: tVal, status: "unchanged" };
  });
}

// Pure-JS ZIP builder (STORE method, no external dependencies)
function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function createZipBlob(files: Array<{ path: string; content: string }>): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.path);
    const dataBytes = encoder.encode(file.content);
    const crc = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((sum, p) => sum + p.length, 0);
  const endRecord = new Uint8Array(22);
  const ev = new DataView(endRecord.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, endRecord], {
    type: "application/zip",
  });
}
