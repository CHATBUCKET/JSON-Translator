# JSON Translator Studio — Backend Architecture & Documentation

This document explains how the backend of **JSON Translator Studio** works, including MongoDB integration, authentication, authorization, token lifecycle, API routes, and security.

---

## 1. Environment Configuration (`.env.local`)

Next.js loads environment variables from `.env.local` (never commit `.env.local` to Git):

```env
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB=json_translator_studio
JWT_SECRET=your-long-random-access-secret
JWT_REFRESH_SECRET=your-long-random-refresh-secret
```

---

## 2. MongoDB Connection (`app/lib/mongodb.ts`)

- Uses the official `mongodb` Node.js driver.
- Caches `global._mongoClientPromise` so Next.js hot-reloads in development and serverless invocations in production reuse the same connection pool instead of opening new connections on every request.
- `getDb()` returns the `Db` instance for `MONGODB_DB`.

---

## 3. MongoDB Collections & Schemas (`app/lib/mongoModels.ts`)

### A. `users` Collection (`UserDocument`)
- `email` has a **unique index** (`{ email: 1 }, { unique: true }`).
- Fields:
  - `_id`: `ObjectId`
  - `name`: `string`
  - `email`: `string` (lowercase, trimmed)
  - `passwordHash`: `string` (`bcryptjs` hash with cost factor `12`)
  - `role`: `"user" | "admin"`
  - `avatarUrl`: `string` (optional base64 data URL or image URL)
  - `loginHistory`: `Array<{ timestamp: Date, userAgent: string, ip: string }>` (capped to last 20 logins via `$slice: -20`)
  - `resetTokenHash` / `resetTokenExpires`: temporary SHA-256 hashed password reset token (15-minute expiry)
  - `createdAt`, `updatedAt`: `Date`

### B. `user_projects` Collection (`UserProjectDocument`)
- Compound index on `{ userId: 1, createdAt: -1 }` for fast per-user history queries.
- Stores `fileName`, `sourceLang`, `targetLang`, `sourceData`, `translatedData`, `completionPercent`, `totalStrings`, `createdAt`.

### C. `user_memory` Collection
- Stores per-user Translation Memory phrase pairs (`userId`, `entryId`, `sourceLang`, `targetLang`, `sourceText`, `translatedText`, `updatedAt`).

---

## 4. Authentication & Token Lifecycle (`app/lib/auth.ts`)

Authentication uses **two `httpOnly` JWT cookies** signed with `jose` (`HS256`):

| Cookie | Purpose | Expiry | Secret |
| :--- | :--- | :--- | :--- |
| `jts_access` | Short-lived access token | `15m` | `JWT_SECRET` |
| `jts_refresh` | Long-lived refresh token | `7d` | `JWT_REFRESH_SECRET` (or `JWT_SECRET`) |

### Why `httpOnly` Cookies?
- The browser **automatically attaches** `jts_access` and `jts_refresh` to every same-origin request (`fetch("/api/...")` and page navigations).
- Client-side JavaScript (`document.cookie`) **cannot** read `httpOnly` cookies, protecting tokens from XSS attacks.

### Automatic Token Refresh (`middleware.ts`)
1. On every request to `/translate/*`, `/profile/*`, `/login`, `/register`, `/forgot-password`, or `/reset-password`:
   - `middleware.ts` reads `jts_access` and verifies it with `verifyAccessToken()`.
   - If `jts_access` is expired or missing, it reads `jts_refresh` and verifies it with `verifyRefreshToken()`.
   - If `jts_refresh` is valid, `middleware.ts` signs a **new `jts_access` cookie** (`15m`) and attaches it to the response seamlessly.
2. **Route Guards:**
   - Unauthenticated user visiting `/translate` or `/profile` → redirected to `/login?redirect=<path>`.
   - Authenticated user visiting `/login`, `/register`, `/forgot-password`, or `/reset-password` → redirected to `/translate`.

---

## 5. API Endpoints

### Authentication (`/api/auth/*`)
- **`POST /api/auth/register`**: Validates `name`, `email`, `password` with Zod, checks duplicate email (`409`), hashes password (`bcryptjs`), inserts user (`role: "user"`), sets `jts_access` + `jts_refresh` cookies.
- **`POST /api/auth/login`**: Validates credentials with Zod, verifies password hash (`401` on mismatch), appends `{ timestamp, userAgent, ip }` to `loginHistory` (last 20), sets `jts_access` + `jts_refresh` cookies.
- **`POST /api/auth/logout`**: Clears both `jts_access` and `jts_refresh` cookies (`maxAge: 0`).
- **`POST /api/auth/refresh`**: Verifies `jts_refresh` cookie and issues a fresh `jts_access` cookie.
- **`GET /api/auth/me`**: Returns `{ user }` from the verified JWT cookie (`401` if unauthenticated).
- **`POST /api/auth/forgot-password`**: Generates a 32-byte random token, stores its SHA-256 hash + 15-minute expiry in MongoDB.
- **`POST /api/auth/reset-password`**: Verifies SHA-256 token hash & expiry, hashes new password, clears reset token fields.

### User Profile (`/api/profile`)
- **`GET /api/profile`**: Requires valid session (`getSessionUser()`). Returns `name`, `email`, `role`, `avatarUrl`, `loginHistory`.
- **`PATCH /api/profile`**: Zod-validated update for `name`, `avatarUrl`, and optional password change (verifies `currentPassword` before hashing `newPassword`). Re-signs `jts_access` and `jts_refresh` if `name` changed.

### Cloud Sync & Proxy (`/api/projects`, `/api/memory`, `/api/translate`)
- **`GET / POST / DELETE /api/projects`**: Syncs the user's last 20 translation projects in MongoDB (`user_projects`).
- **`GET / POST / DELETE /api/memory`**: Syncs the user's Translation Memory entries in MongoDB (`user_memory`).
- **`POST /api/translate`**: Authenticated server-side proxy for Google Translate (`translate.googleapis.com`).
