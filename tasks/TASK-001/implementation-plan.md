# TASK-001 — Implementation Plan: Training Sessions Workspace

Inputs: `tasks/TASK-001/TASK.md`, `tasks/TASK-001/requirements.md` (A1–A3 accepted by developer; F6 confirmed)
Role: `writing-plans`
Status: **Actionable** — D1 approved by developer on 2026-11-27

---

## 1. Application Root and Discovered Context

Application Root = Repository Root (`/`), the only frontend candidate.

| Item | Discovered |
| --- | --- |
| Framework | React 19 (`react`, `react-dom` ^19.3) with `StrictMode` in `src/main.tsx` |
| Build / dev server | Vite 8 (`vite.config.ts`, plugin `@vitejs/plugin-react`) |
| Language | TypeScript ~6.0, project refs: `tsconfig.app.json` (includes `src`), `tsconfig.node.json` (includes `vite.config.ts`) |
| Package manager | npm (`package-lock.json`), Node 26 / npm 11 locally |
| Scripts | `dev`, `build` (`tsc -b && vite build`), `lint` (`eslint .`), `preview` |
| Lint | ESLint flat config: JS + typescript-eslint recommended, react-hooks, react-refresh (vite) |
| Tests / mocks | **None** (F6) |
| Current UI | Vite starter page in `src/App.tsx` / `src/App.css`; global styles in `src/index.css`; static files in `public/` |
| Existing modules/conventions | None beyond the starter — no data layer, router, state library, or CSS framework |

## 2. Current vs Intended Behavior

- **Current:** the app shows the Vite starter (logo, counter, links). No sessions, no requests.
- **Intended:** the app shows a single Training Sessions workspace that loads sessions through a mocked HTTP boundary, filters by status, and creates sessions with validation — as defined by requirements `LIST`, `LOAD`, `ERR`, `FLT`, `CRT`, `VAL`, `SUB`, `CERR`, `MOCK`, `TST`, `MAN`.

---

## 3. Decision D1 — Test Stack and Mocks (**approved by developer, 2026-11-27**)

The repo has no test runner, test libs, or mocks. Requirements TST-2 and MOCK-2 require adding them. Adding dependencies is a human decision; below is the recommended minimal set.

### 3.1 Recommended dev dependencies

| Package | Purpose | Why this one |
| --- | --- | --- |
| `vitest` | Test runner | Native to Vite: reuses `vite.config.ts`, the React plugin, TS and ESM setup with zero extra transpiler config. Jest would require separate Babel/ts-jest + ESM configuration. |
| `jsdom` | DOM environment for tests | Default, well-supported DOM environment for Vitest component tests. |
| `@testing-library/react` | Render components and query by role/label | Drives tests the way a user sees the UI (rulesets: behavior-level, accessible output, no internals/snapshots). |
| `@testing-library/user-event` | Realistic typing/clicking/selecting | Needed to exercise form input, select change, and repeated clicks (SUB-2). |
| `@testing-library/jest-dom` | DOM matchers (`toBeInTheDocument`, `toBeDisabled`, …) | Readable assertions for states; ships a Vitest entry (`@testing-library/jest-dom/vitest`). |
| `msw` (Mock Service Worker) | HTTP mock | Explicitly named in TASK.md. Intercepts real `fetch` calls at the network level, so UI and API code stay production-shaped (MOCK-1) and **the same handlers serve both the browser (dev) and tests (Node)**. Removing it later requires no UI change. |

Versions: the coder installs the current releases whose peer ranges accept the existing `vite@^8` / `react@^19`; `npm install` must complete without peer-dependency errors. All go to `devDependencies`. No runtime dependencies are added.

Install command (to be run by `coder` only after D1 approval):

```bash
npm install -D vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom msw
npx msw init public --save   # generates public/mockServiceWorker.js and records workerDirectory in package.json
```

### 3.2 Rejected alternatives (short)

- **Jest** — extra transform/ESM config duplicating Vite's; heavier for one test.
- **Hand-written fake client / in-memory module** — simpler, but bypasses the HTTP boundary and TASK.md prefers a conventional HTTP mock; also can't be reused unchanged for manual browser checks + tests as cleanly as MSW.
- **json-server / separate mock server** — a running backend-like process; TASK.md says no backend service.
- **Playwright/Cypress E2E** — heavier than needed; one behavior test is enough (Optional: full coverage).

### 3.3 Which test and how to run it

New scripts in `package.json`:

| Script | Command | Use |
| --- | --- | --- |
| `test` | `vitest run` | One-shot run (TST-2 "documented script"); used for verification. |
| `test:watch` | `vitest` | Optional, interactive during development. |

Run:

```bash
npm test            # all tests once
npm run test:watch  # watch mode
```

Tests (file: `src/sessions/SessionsWorkspace.test.tsx`), all rendering `<SessionsWorkspace />` against MSW handlers via `msw/node`:

| # | Test | Covers | Required? |
| --- | --- | --- | --- |
| T1 | **Creates a session and shows it in the list**: render → wait for seeded sessions → open form → type title + future date/time → submit → new title visible in list with `Scheduled` status; form closed/reset. | TST-1 (main flow), LIST-1/2, CRT-1/4/6/8 | **Essential** |
| T2 | **Filters by status**: after load, select `Completed` → only completed titles visible; select `All` → all visible. | FLT-1/2/3 | Recommended (cheap, also satisfies TST-1 on its own) |
| T3 | **List error + Retry**: override GET handler to fail once → error message + Retry visible → click Retry → list visible. | ERR-1…4, MOCK-4 | Recommended (most damaging failure path per `essential-behavior-tests` rule) |
| T4 | **Validation blocks submit**: submit with `"  ab  "` and a past date → both messages shown, no POST sent (spy via MSW request counter). | VAL-1/2/3/5/7 | Optional risk-based |

Minimum to satisfy requirements: **T1**. Recommended scope for the coder: **T1 + T2 + T3**. T4 is listed as an additional opportunity (see §7) — do not block on it.

---

## 4. Provisional Mock-Level Contract (not a full API contract)

Owner note: requirements route payload shape to `api-integration`. Since only a mock exists and TASK.md marks a complete contract as optional, the plan fixes this **minimal provisional** shape; `api-integration` may replace it later without UI changes beyond `types.ts` / `api.ts`.

```text
Session        = { id: string; title: string; status: 'scheduled' | 'completed' | 'cancelled'; startsAt: string /* ISO 8601 UTC */ }
GET  /api/sessions        → 200 Session[]                  | 500 { message }
POST /api/sessions        body { title: string; startsAt: string /* ISO */ }
                          → 201 Session (status 'scheduled') | 400 { message } | 500 { message }
```

UI labels for statuses: `Scheduled`, `Completed`, `Cancelled` (A1). New sessions are `scheduled` (A2).

---

## 5. File-Level Changes

### 5.1 Tooling (after D1 approval)

| File | Change | Why |
| --- | --- | --- |
| `package.json` | Add the devDependencies from §3.1; add `test`, `test:watch` scripts; `msw.workerDirectory` written by `msw init`. | TST-2, MOCK-2 |
| `package-lock.json` | Updated by npm only. | — |
| `vite.config.ts` | Import `defineConfig` from `vitest/config` (keeps Vite config + adds `test` typing). Add `test: { environment: 'jsdom', setupFiles: ['./src/test/setup.ts'] }`. Leave `plugins` unchanged. | Vitest uses the existing Vite config |
| `public/mockServiceWorker.js` | **Generated** by `npx msw init public`. Never hand-edited. | Browser-side MSW |
| `src/test/setup.ts` | Import `@testing-library/jest-dom/vitest`; start `msw/node` server `beforeAll` (`onUnhandledRequest: 'error'`), `afterEach` → `resetHandlers()`, reset mock data, RTL `cleanup()`; `afterAll` → `close()`. | Test harness; isolates tests |

No changes to `tsconfig.*`: test files live under `src` (already included by `tsconfig.app.json`), the jest-dom Vitest entry augments `expect` types via the setup import, and Vitest APIs are imported explicitly (`import { describe, it, expect } from 'vitest'`) — no `globals: true`.

### 5.2 Mocks

| File | Responsibility |
| --- | --- |
| `src/mocks/data.ts` | Seed list (≥ 1 session per status, MOCK-3) and an in-memory store with `resetSessions()` for tests. Created sessions live only for the page/test lifetime (A6). |
| `src/mocks/handlers.ts` | MSW `http.get('/api/sessions')` and `http.post('/api/sessions')` per §4. POST assigns `id`, `status: 'scheduled'`, appends to store, returns 201. Add a short `await delay()` so the loading state (LOAD-1) and pending state (SUB-1) are observable in the browser (MSW's `delay()` is near-instant in Node, so tests stay fast). Server-side re-validation on POST (400) is optional. |
| `src/mocks/browser.ts` | `setupWorker(...handlers)` for dev. |
| `src/mocks/node.ts` | `setupServer(...handlers)` for tests. |

Failure (MOCK-4): tests override with `server.use(http.get('/api/sessions', () => HttpResponse.json({ message: '…' }, { status: 500 }), { once: true }))`. No dev UI toggle is added (out of scope); manual error check, if desired, can be done the same way via `worker.use(...)` — not required by MAN-1.

### 5.3 Feature: `src/sessions/`

Single feature folder; no global/shared abstractions (rule: frontend-boundaries).

| File | Responsibility / contract |
| --- | --- |
| `types.ts` | `SessionStatus`, `Session`, `CreateSessionInput`, `SESSION_STATUSES` list + label map (A1). |
| `api.ts` | Request boundary (MOCK-1). `fetchSessions(signal?) : Promise<Session[]>`, `createSession(input) : Promise<Session>`. Uses `fetch` with JSON; throws an `Error` with a user-safe message on non-2xx or network failure; narrows unknown JSON minimally (array of objects with expected fields). **URL note:** build URLs as `new URL('/api/sessions', window.location.origin)` — Node's `fetch` (used under jsdom) rejects bare relative URLs; this works identically in browser and tests. No UI imports mock data. |
| `validation.ts` | Pure `validateSessionForm({ title, startsAt }, now: Date) → { title?: string; startsAt?: string }`. Rules VAL-1…VAL-5: trim, required, 3–80 inclusive on trimmed length, date+time required, strictly `> now` (local clock, A4). `now` injected for deterministic tests. |
| `SessionsWorkspace.tsx` | Feature container and single owner of remote list state + filter state. State: `status: 'loading' \| 'error' \| 'success'`, `sessions`, `filter: 'all' \| SessionStatus`, `isFormOpen`. Loads on mount via `fetchSessions` with an `AbortController` (cleanup aborts — avoids duplicate/racing update under `StrictMode` double-effect). Renders exactly one of: loading (LOAD), error + Retry (ERR), empty (LIST-4), filtered-empty (FLT-5), list (LIST-2/3). Derives `visibleSessions` from `sessions` + `filter` (no duplicate state, FLT-6). `onCreated(session)`: append to `sessions`; if `filter !== 'all' && filter !== session.status` → set filter `all` (CRT-7, A3); close form. |
| `StatusFilter.tsx` | Labelled native `<select>` ("Status") with `All` + statuses; controlled by `filter`. Native select satisfies single-choice + visible active option (FLT-1/4) with built-in accessibility. |
| `SessionList.tsx` | Presentational list (`<ul>`); each item shows title, status label, start date/time formatted with `Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })` in local time (LIST-3). |
| `CreateSessionForm.tsx` | Inline form shown below the toolbar when open (low-risk UI default, no modal/focus-trap — `ui-designer` not required). Inputs: `Title` (`<input type="text">`) and `Start date and time` (`<input type="datetime-local">`, local value converted to ISO via `new Date(value).toISOString()` before sending), each with `<label>` (CRT-2). On submit: `preventDefault`; if pending → return; run `validateSessionForm(…, new Date())`; errors → show per-field messages linked with `aria-describedby`/`aria-invalid`, no request (VAL-6/7); else set pending, call `createSession({ title: trimmed, startsAt })` (CRT-5). Duplicate guard: a `useRef` in-flight flag checked synchronously **plus** `disabled` submit with "Creating…" text (SUB-1/2) — the ref covers rapid double clicks/Enter before re-render. Failure → form-level message (`role="alert"`), values kept, list unchanged (CERR-1…3). Success → `onCreated(session)`. Cancel button closes without changes (CRT-3). Errors clear on next submit or when the field becomes valid on change (VAL-8). |
| `sessions.css` | Minimal styles for the workspace (layout, error text). Error messages are text, not colour-only (VAL-6). |
| `SessionsWorkspace.test.tsx` | Tests T1–T3 (§3.3). |

Keep component files exporting only components (react-refresh lint rule); constants/types stay in `types.ts`.

### 5.4 App wiring

| File | Change | Why |
| --- | --- | --- |
| `src/main.tsx` | Before `createRoot(...).render`, in dev only: `if (import.meta.env.DEV) { const { worker } = await import('./mocks/browser'); await worker.start({ onUnhandledRequest: 'bypass' }) }`. Dynamic import inside the DEV guard keeps MSW out of the production bundle. | Mocks active for `npm run dev` |
| `src/App.tsx` | Replace starter markup with `<SessionsWorkspace />` (plus a page heading, e.g. "Training sessions"). Drop the now-unused starter imports. | Workspace is the app |
| `src/App.css` | Starter styles become unused: remove the `App.css` import from `App.tsx` (file may stay untouched, or be deleted — coder's choice, no other references). | Avoid starter layout interfering |
| `src/index.css`, `src/assets/*`, `public/favicon.svg`, `public/icons.svg` | **No change.** | Unrelated |

---

## 6. Implementation Order

1. **D1 approval** (developer) → install deps, `msw init`, add scripts, update `vite.config.ts`, add `src/test/setup.ts`. Check that `npm test` starts. With no test files yet, Vitest reports "No test files found" and exits non-zero; that is expected until T1 exists.
2. `src/sessions/types.ts` (contract for everything below).
3. In parallel after step 2:
   - 3a. `src/mocks/data.ts`, `handlers.ts`, `browser.ts`, `node.ts`.
   - 3b. `src/sessions/api.ts`.
   - 3c. `src/sessions/validation.ts`.
4. `SessionList.tsx`, `StatusFilter.tsx` (presentational).
5. `CreateSessionForm.tsx` (depends on 3b, 3c).
6. `SessionsWorkspace.tsx` + `sessions.css` (depends on 3b, 4, 5).
7. `SessionsWorkspace.test.tsx` — T1 essential, then T2, T3. Write beside step 6, not after the fact.
8. Wire `src/main.tsx` (MSW worker) and `src/App.tsx`.
9. Verification (§8) and manual browser check (MAN-1/2).

## 7. Additional Risk-Based Test Opportunities (not required)

For `test-generator` later, only if wanted:

- T4 validation boundaries (2/3/80/81 trimmed chars, whitespace-only, past/now date) — best as unit tests on `validation.ts` with injected `now`.
- SUB-2: double click on submit → exactly one POST (count requests in a handler).
- CERR: POST 500 → form error, values kept, list unchanged.
- CRT-7: create while filter = `Completed` → filter resets to `All`, new session visible.

## 8. Verification Commands

Existing:

```bash
npm run lint    # ESLint
npm run build   # tsc -b && vite build — type-checks src incl. tests, and proves MSW is not required at prod runtime
npm run dev     # start Vite dev server; use the URL Vite prints (do not assume a port)
```

Added by this plan:

```bash
npm test        # vitest run — T1 (+T2, T3) must pass
```

Manual (MAN-1/2): `npm run dev` → open printed URL → observe loading → list with three statuses → change filter → `All` → New session → try invalid input (see messages) → valid future date → submit (button shows "Creating…") → new session visible. Record actual observations in `tasks/TASK-001/workflow-log.md`. Browser console should show MSW "Mocking enabled".

## 9. Risks and Notes

| Risk | Mitigation |
| --- | --- |
| Peer-dependency mismatch of Vitest/MSW with Vite 8 / TS 6 | Install latest releases; stop and report if `npm install` reports peer conflicts — do not force (`--force`/`--legacy-peer-deps`) without developer approval. |
| Relative `fetch` URL fails in Node test env | Absolute URL from `window.location.origin` (§5.3 `api.ts`). |
| StrictMode double-mount → duplicate GET / setState after unmount | `AbortController` in effect cleanup; ignore `AbortError`. |
| `datetime-local` value has no timezone | Interpret as local (A4), convert to ISO UTC before sending; display back in local via `Intl`. |
| Flaky time-based validation in tests | Use a date clearly in the future (e.g. now + 1 day) in T1; inject `now` in validation unit tests. |
| MSW leaking into prod bundle | DEV guard + dynamic import; `npm run build` confirms. |

No feature flag or rollback plan needed — isolated, mock-only onboarding feature.

## 10. Out of Scope (reconfirmed)

Session details/drawers/deep links, search or multiple filters, pagination, full API contract/scenario matrix, screenshot sets, exhaustive responsive/a11y validation, full coverage, CI/deploy, strict TS migration/refactors, edit/delete, auth, localization, persistence after reload, dev-UI error toggles.

## 11. Readiness

- **Resolved:** D1 approved by the developer on 2026-11-27 (dev dependencies in §3.1 and the `msw init` generated file in `public/`). No blocking items remain.
- **Non-blocking:** provisional mock contract (§4) may be revisited by `api-integration`; UI defaults (inline form, native select) may be revisited by `ui-designer`.
- Next role: `coder`. This role does not invoke it.
