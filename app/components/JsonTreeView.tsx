"use client";

import { useState } from "react";
import { ChevronRightIcon, ChevronDownIcon, ClipboardIcon } from "@heroicons/react/24/outline";
import toast from "react-hot-toast";

type Props = {
  data: unknown;
  name?: string;
  path?: string;
};

export default function JsonTreeView({ data, name = "root", path = "" }: Props) {
  const [expanded, setExpanded] = useState(true);
  const isObject = typeof data === "object" && data !== null;
  const isArray = Array.isArray(data);

  if (!isObject) {
    return (
      <div className="flex items-center justify-between py-1 px-2 rounded hover:bg-white/5 text-xs font-mono group">
        <div className="flex items-center gap-2">
          <span className="text-indigo-300">{name}:</span>
          <span className={typeof data === "string" ? "text-emerald-300" : "text-amber-300"}>
            {JSON.stringify(data)}
          </span>
        </div>
        <button
          type="button"
          title={`Copy path: ${path}`}
          onClick={() => {
            navigator.clipboard.writeText(path || name);
            toast.success(`Copied path: ${path || name}`);
          }}
          className="opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-zinc-200 cursor-pointer"
        >
          <ClipboardIcon className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  const entries = isArray
    ? (data as unknown[]).map((v, i) => [String(i), v] as const)
    : Object.entries(data as Record<string, unknown>);

  return (
    <div className="text-xs font-mono">
      <button
        type="button"
        onClick={() => setExpanded((p) => !p)}
        className="flex items-center gap-1 py-1 px-1 rounded hover:bg-white/5 text-zinc-300 cursor-pointer w-full text-left"
      >
        {expanded ? (
          <ChevronDownIcon className="w-3.5 h-3.5 text-zinc-500" />
        ) : (
          <ChevronRightIcon className="w-3.5 h-3.5 text-zinc-500" />
        )}
        <span className="text-indigo-300">{name}</span>
        <span className="text-zinc-500">
          {isArray ? `[${entries.length}]` : `{${entries.length}}`}
        </span>
      </button>
      {expanded && (
        <div className="pl-4 border-l border-white/10 ml-2">
          {entries.map(([k, v]) => {
            const nextPath = isArray ? `${path}[${k}]` : path ? `${path}.${k}` : k;
            return <JsonTreeView key={k} data={v} name={k} path={nextPath} />;
          })}
        </div>
      )}
    </div>
  );
}
