# JSON Translator Studio

A developer-focused JSON localization workspace built with **Next.js 15 (App Router)**, **TypeScript**, and **Tailwind CSS v4**. Translate nested JSON files into 40+ languages while preserving keys, structure, and interpolation placeholders.

---

## Features

- **JSON Translator (`/translate`):**
  - Dynamic language list fetched from LibreTranslate + custom ISO/BCP-47 language code input.
  - Drag-and-drop & multi-file upload (`.json`, `.csv`, and images via OCR-to-JSON).
  - Fetch JSON directly from public URLs.
  - Editor with Undo/Redo, autosave drafts, `Ctrl+Enter` shortcut, Format, Minify, Alphabetical Key Sorting, and line/column syntax error reporting.
  - Output views: **Raw JSON**, **Interactive Tree View** (with path copy), and **Editable Key-Value Table**.
  - Export as `.json` or `.csv`, or copy to clipboard.
- **Translation Review:** Side-by-side source and translated strings, inline editing, status badges (`Translated`, `Memory`, `Reviewed`, `Failed`, `Pending`), revert, and completion percentage.
- **Translation Memory:** IndexedDB-backed phrase cache that reuses matching translations automatically.
- **Batch Localization:** Multi-language translation queue with per-language progress, pause/resume/cancel, retry failed, and organized `locales/<lang>/common.json` ZIP export.
- **Translation History:** Stores the last 20 translation projects in IndexedDB for quick restore or export.
- **Advanced Settings:** Placeholder/HTML/URL protection, custom protected patterns, ignored JSON paths, tone, and request concurrency (1–10).
- **Dark & Light Themes:** Persistent theme toggle across the landing page and studio.

---

## Tech Stack

- **Framework:** Next.js 15.5.9 (App Router, Turbopack)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4
- **Validation:** Zod
- **Storage:** IndexedDB (with `localStorage` fallback)
- **Icons & UI:** `@heroicons/react`, `react-hot-toast`, Geist & Geist Mono fonts

---

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Scripts

- `npm run dev` — Start development server
- `npm run build` — Build for production
- `npm run start` — Start production server
- `npm run lint` — Run ESLint

---

## Project Structure

```text
app/
├── page.tsx                  # Landing page (/)
├── translate/page.tsx        # Localization Studio (/translate)
├── layout.tsx                # Root layout, SEO metadata, Toaster
├── globals.css               # Design tokens & theme styles
├── icon.svg                  # App favicon
├── ThemeToggle.tsx           # Dark/Light theme toggle
├── components/
│   ├── AppHeader.tsx         # Studio top header
│   ├── AppSidebar.tsx        # Collapsible navigation sidebar
│   ├── DashboardOverview.tsx # Live project completion stats
│   ├── ReviewPanel.tsx       # Translation Review workspace
│   ├── MemoryPanel.tsx       # Translation Memory manager
│   ├── BatchPanel.tsx        # Batch queue & ZIP export
│   ├── HistoryPanel.tsx      # Translation History (last 20)
│   ├── SettingsPanel.tsx     # Advanced Settings
│   ├── JsonTreeView.tsx      # Expandable JSON tree viewer
│   ├── Logo.tsx              # Inline SVG brand logo
│   └── ui/                   # Reusable UI primitives
└── lib/
    ├── types.ts              # TypeScript interfaces
    ├── schemas.ts            # Zod validation schemas
    ├── db.ts                 # IndexedDB wrapper
    ├── jsonUtils.ts          # JSON validation, diff, sort, ZIP builder
    └── translator.ts         # Translation engine with retry & backoff
```

---

## External Services Disclosure

- **Translation:** String values are sent to Google Translate's public endpoint (`translate.googleapis.com`).
- **Languages:** Supported language lists are fetched from `libretranslate.com`.
- **OCR:** Uploaded images are processed via `api.ocr.space`.
- **Local Data:** Translation Memory and History are stored locally in your browser's IndexedDB.



