# JSON Translator Studio — Full Documentation

## 1. Overview & Tech Stack
**JSON Translator Studio** is a full-stack developer localization workspace built with:
- **Framework:** Next.js 15.5.9 (App Router, Turbopack)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4 (`app/globals.css`)
- **Database:** MongoDB (`mongodb` Node.js driver)
- **Authentication:** `bcryptjs` + `jose` (HS256 Access & Refresh JWT `httpOnly` cookies)
- **AI Chatbot:** Google Gemini (`gemini-flash-latest`) with Pollinations AI fallback (`POST /api/chat`)
- **Validation:** Zod (`zod`)
- **UI & Icons:** `@heroicons/react`, `react-hot-toast`, Geist & Geist Mono fonts

---

## 2. Environment Variables (`.env.local` & Vercel)
```env
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB=json_translator_studio
JWT_SECRET=your-long-random-access-secret
JWT_REFRESH_SECRET=your-long-random-refresh-secret
GEMINI_API_KEY=your-gemini-api-key
```
- `.env*.local` is listed in `.gitignore` and untracked from Git.
- Keep `.env.local` locally for `npm run dev`; add the same variables in **Vercel → Settings → Environment Variables** for production.

---

## 3. Routes & Pages
| Route | File | Access | Description |
| :--- | :--- | :--- | :--- |
| `/` | `app/page.tsx` | Public | Landing page with hero preview, capabilities, workflow, demo dashboard, FAQ, and auth-aware navbar (`Sign Out` when signed in, `Sign In` for guests). |
| `/translate` | `app/translate/page.tsx` | Public (Guest or Signed-In) | 6-module Studio: **JSON Translator** (JSON & Plain Text modes, OCR-to-JSON, CSV, YAML, XML, `.strings`, `.po`, `.arb`, URL import, Tree/Table views, RTL support), **Translation Review** (QA checks + Back-Translation), **Translation Memory**, **Batch Localization** (ZIP export), **Translation History**, and **Settings**. |
| `/login` | `app/login/page.tsx` | Public (redirects to `/dashboard` if signed in) | Sign-in form with Zod validation and password show/hide toggle. |
| `/register` | `app/register/page.tsx` | Public (redirects to `/dashboard` if signed in) | Sign-up form with Zod validation. |
| `/forgot-password` | `app/forgot-password/page.tsx` | Public | Generates a 15-minute password reset link. |
| `/reset-password` | `app/reset-password/page.tsx` | Public | Resets password using the token. |
| `/dashboard` | `app/dashboard/page.tsx` | Protected | User welcome banner, live stats (Saved Projects, Strings Translated, Memory Phrases, Recent Logins), Recent Projects, and Login Activity. |
| `/profile` | `app/profile/page.tsx` | Protected | Update profile name, upload profile logo, change password, and view Recent Login History. |

---

## 4. Authentication & Middleware (`app/lib/auth.ts`, `middleware.ts`)
- **Access Token (`jts_access`):** `15m` expiry, `httpOnly`, `sameSite: "lax"`.
- **Refresh Token (`jts_refresh`):** `7d` expiry, `httpOnly`, `sameSite: "lax"`.
- **Auto-Refresh:** `middleware.ts` verifies `jts_access` on protected/auth routes; if expired, it verifies `jts_refresh` and mints a fresh `jts_access` cookie automatically.
- **Route Guards:**
  - Unauthenticated users visiting `/dashboard` or `/profile` are redirected to `/login`.
  - Authenticated users visiting `/login`, `/register`, `/forgot-password`, or `/reset-password` are redirected to `/dashboard`.
  - `/translate` is open to everyone; `AppSidebar` and `AppHeader` check `/api/auth/me` to show **Sign Out** when signed in or **Sign In** for guests.

---

## 5. MongoDB Collections (`app/lib/mongoModels.ts`)
- **`users`**: `name`, `email` (unique index), `passwordHash`, `role` (`"user" | "admin"`), `loginHistory` (last 20), `avatarUrl`, `resetTokenHash`, `resetTokenExpires`.
- **`user_projects`**: `userId` (indexed), `fileName`, `sourceLang`, `targetLang`, `sourceData`, `translatedData`, `completionPercent`, `totalStrings`, `createdAt`.
- **`user_memory`**: `userId`, `entryId`, `sourceLang`, `targetLang`, `sourceText`, `translatedText`, `updatedAt`.
- **`user_settings`**: `userId`, `settings` (`tone`, `contextInstruction`, `preserveHtml`, `preserveUrlsAndEmails`, `preservePlaceholders`, `protectedPatterns`, `ignoredPaths`, `concurrency`), `updatedAt`.

---

## 6. API Endpoints
- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/refresh`, `GET /api/auth/me`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`
- **Profile:** `GET / PATCH /api/profile`
- **Projects (Full CRUD + Pagination):** `GET` (`?page=1&limit=20`), `POST`, `PUT`, `PATCH`, `DELETE` (`/api/projects`)
- **Translation Memory (Full CRUD):** `GET`, `POST`, `PUT`, `PATCH`, `DELETE` (`/api/memory`)
- **Settings:** `GET / PATCH / DELETE /api/settings`
- **Translation & AI:** `POST /api/translate` (rate-limited at 120 req/min), `POST /api/chat` (Gemini AI Chatbot with Pollinations fallback)

---

## 7. Quality Assurance, Formats & Theme
- **QA Engine (`app/lib/qa.ts`):** Detects missing translations, placeholder mismatches (`{{name}}`, `{count}`, `%s`, `%d`), HTML tag mismatches, untranslated strings, and length outliers (`>2.5x`), plus RTL language detection (`ar`, `he`, `fa`, `ur`, `ps`).
- **Multi-Format Support (`app/lib/formats.ts`):** Parse & export **JSON**, **CSV**, **YAML**, **Android `strings.xml`**, **iOS `.strings`**, **Gettext `.po`/`.pot`**, and **Flutter `.arb`**.
- **Themes (`app/globals.css`, `app/ThemeToggle.tsx`):**
  - **Dark (Midnight Emerald):** `#070B0A` primary, `#0D1412` secondary, `#121C19` cards, `#1A2924` elevated, `#10B981` emerald accent.
  - **Light (Soft Mint):** `#F7FAF9` primary, `#EEF5F2` secondary, `#FFFFFF` cards, `#E5F2EC` elevated, `#059669` emerald accent.
- **Branding:** Inline SVG `<Logo />` (`app/components/Logo.tsx`) and transparent SVG favicon (`app/icon.svg`).
