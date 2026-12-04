# JSON Translator Studio — Full Documentation

## 1. Overview & Tech Stack
**JSON Translator Studio** is a full-stack developer localization workspace built with:
- **Framework:** Next.js 15.5.9 (App Router, Turbopack)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4 (`app/globals.css`)
- **Database:** MongoDB (`mongodb` Node.js driver)
- **Authentication:** `bcryptjs` + `jose` (HS256 Access & Refresh JWT `httpOnly` cookies)
- **Validation:** Zod (`zod`)
- **Payments:** Razorpay Checkout (INR)
- **UI & Icons:** `@heroicons/react`, `react-hot-toast`, Geist & Geist Mono fonts

---

## 2. Environment Variables (`.env.local` & Vercel)
```env
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB=json_translator_studio
JWT_SECRET=your-long-random-access-secret
JWT_REFRESH_SECRET=your-long-random-refresh-secret
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxx
```
- `.env*.local` is listed in `.gitignore` and untracked from Git.
- Keep `.env.local` locally for `npm run dev`; add the same variables in **Vercel → Settings → Environment Variables** for production.

---

## 3. Routes & Pages
| Route | File | Access | Description |
| :--- | :--- | :--- | :--- |
| `/` | `app/page.tsx` | Public | Landing page with hero preview, capabilities, workflow, demo dashboard, plans (INR), FAQ, and auth-aware CTA (`Sign In` or `Open Translator`). |
| `/login` | `app/login/page.tsx` | Public (redirects to `/dashboard` if signed in) | Sign-in form with Zod validation and password show/hide toggle. |
| `/register` | `app/register/page.tsx` | Public (redirects to `/dashboard` if signed in) | Sign-up form with Zod validation. |
| `/forgot-password` | `app/forgot-password/page.tsx` | Public | Generates a 15-minute password reset link. |
| `/reset-password` | `app/reset-password/page.tsx` | Public | Resets password using the token. |
| `/dashboard` | `app/dashboard/page.tsx` | Protected | User welcome banner, live stats (Saved Projects, Strings Translated, Remaining Balance ₹, Current Plan), Wallet Top-Up modal + Auto-Debit toggle, Recent Projects, and Login Activity. |
| `/translate` | `app/translate/page.tsx` | Protected | 6-module Studio: **JSON Translator** (JSON & Plain Text modes, OCR-to-JSON, CSV, URL import, Tree/Table views), **Translation Review**, **Translation Memory**, **Batch Localization** (ZIP export), **Translation History**, and **Settings**. |
| `/profile` | `app/profile/page.tsx` | Protected | Update profile name, upload profile logo, change password, and view Recent Login History. |
| `/billing` | `app/billing/page.tsx` | Protected | View Current Plan, Remaining Balance (₹), Wallet Top-Up modal + Auto-Debit toggle, upgrade plans via Razorpay, and view Billing & Usage History. |

---

## 4. Authentication & Middleware (`app/lib/auth.ts`, `middleware.ts`)
- **Access Token (`jts_access`):** `15m` expiry, `httpOnly`, `sameSite: "lax"`.
- **Refresh Token (`jts_refresh`):** `7d` expiry, `httpOnly`, `sameSite: "lax"`.
- **Auto-Refresh:** `middleware.ts` verifies `jts_access` on every protected/auth route; if expired, it verifies `jts_refresh` and mints a fresh `jts_access` cookie automatically.
- **Route Guards:** Unauthenticated users visiting `/dashboard`, `/translate`, `/profile`, or `/billing` are redirected to `/login`. Authenticated users visiting `/login`, `/register`, `/forgot-password`, or `/reset-password` are redirected to `/dashboard`.

---

## 5. MongoDB Collections (`app/lib/mongoModels.ts`)
- **`users`**: `name`, `email` (unique index), `passwordHash`, `role` (`"user" | "admin"`), `plan` (`"starter" | "pro" | "team"`), `balanceInr`, `billingHistory` (last 20), `loginHistory` (last 20), `avatarUrl`, `resetTokenHash`, `resetTokenExpires`.
- **`user_projects`**: `userId` (indexed), `fileName`, `sourceLang`, `targetLang`, `sourceData`, `translatedData`, `completionPercent`, `totalStrings`, `createdAt`.
- **`user_memory`**: `userId`, `entryId`, `sourceLang`, `targetLang`, `sourceText`, `translatedText`, `updatedAt`.
- **`user_settings`**: `userId`, `settings` (`tone`, `contextInstruction`, `preserveHtml`, `preserveUrlsAndEmails`, `preservePlaceholders`, `protectedPatterns`, `ignoredPaths`, `concurrency`), `updatedAt`.

---

## 6. API Endpoints
- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/refresh`, `GET /api/auth/me`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`
- **Profile:** `GET / PATCH /api/profile`
- **Studio Data:** `GET / POST / DELETE /api/projects`, `GET / POST / DELETE /api/memory`, `GET / PATCH / DELETE /api/settings`, `POST /api/translate`
- **Plans & Billing:** `GET / POST / PUT /api/plan`, `POST /api/plan/deduct`, `POST /api/razorpay/order`, `POST /api/razorpay/verify`

---

## 7. Plans, INR Wallet & Character-Based Billing (`app/lib/plans.ts`)
| Plan | Monthly Price | Max Keys / File | Rate per Translated Char | Max Batch Languages |
| :--- | :--- | :--- | :--- | :--- |
| **Starter** | ₹0 | 50 | ₹0.02 / char | 2 |
| **Pro Studio** | ₹999/mo | 500 | ₹0.01 / char | 15 |
| **Team** | ₹2,999/mo | 5,000 | ₹0.005 / char | 50 |

- **Plan Upgrades:** Paid via Razorpay Checkout; upgrading a plan does **not** deduct from your remaining `balanceInr`.
- **Translation Deductions:** After each completed translation (JSON or Plain Text), `POST /api/plan/deduct` deducts `Math.max(1, Math.ceil(translatedCharacters * perCharInr))` from `balanceInr`.

---

## 8. Theme & Branding
- **Themes (`app/globals.css`, `app/ThemeToggle.tsx`):**
  - **Dark (Midnight Emerald):** `#070B0A` primary, `#0D1412` secondary, `#121C19` cards, `#1A2924` elevated, `#10B981` emerald accent.
  - **Light (Soft Mint):** `#F7FAF9` primary, `#EEF5F2` secondary, `#FFFFFF` cards, `#E5F2EC` elevated, `#059669` emerald accent.
- **Branding:** Inline SVG `<Logo />` (`app/components/Logo.tsx`) and transparent SVG favicon (`app/icon.svg`) with Rose → Orange → Emerald gradients.
