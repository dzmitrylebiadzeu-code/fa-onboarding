# TASK-001 — Requirements: Training Sessions Workspace

Source: `tasks/TASK-001/TASK.md`
Role: `requirements-analyst`
Status: **Ready for planning** (no blocking questions)

## 1. Goal

A trainer opens one workspace, sees training sessions loaded through a replaceable mock request boundary, narrows the list by status, and creates a new session (title + future date/time) that then appears in the list.

## 2. User

- **Trainer** — the only user role. No authentication, roles, or permissions are in scope.

## 3. Required User Flow

1. Open the workspace → sessions load from the mock API.
2. Filter sessions by one status (or show `All`).
3. Open the create form.
4. Create a session with a title and a future date/time.
5. See the created session in the list.

## 4. Functional Requirements and Acceptance Criteria

Each AC is independently verifiable. IDs are referenced by plans and tests.

### 4.1 Sessions list (LIST)

| ID | Acceptance criterion |
| --- | --- |
| LIST-1 | When the workspace opens, sessions are requested through the mock request boundary (not hard-coded in the UI). |
| LIST-2 | Every displayed session shows its **title**, **status**, and **start date/time**. |
| LIST-3 | Start date/time is shown in a human-readable form in the user's local time (both date and time visible). |
| LIST-4 | When the request succeeds with zero sessions, a short empty message is shown instead of a blank area (e.g. "No sessions yet"). |

### 4.2 Loading state (LOAD)

| ID | Acceptance criterion |
| --- | --- |
| LOAD-1 | While the sessions request is pending, a visible loading indicator/message is shown. |
| LOAD-2 | While loading, neither the session list nor the error state nor the empty message is shown. |
| LOAD-3 | The loading indicator disappears once the request succeeds or fails. |

### 4.3 Request-error state (ERR)

| ID | Acceptance criterion |
| --- | --- |
| ERR-1 | When the sessions request fails, one understandable error message is shown in plain language (no raw stack traces, status codes only as optional detail). |
| ERR-2 | The error state offers a **Retry** action. |
| ERR-3 | Activating Retry re-sends the request and shows the loading state again (LOAD-1). |
| ERR-4 | If the retry succeeds, the error disappears and the list is shown (LIST-2). |

### 4.4 Status filter (FLT)

| ID | Acceptance criterion |
| --- | --- |
| FLT-1 | A single status filter control is available with an `All` option and one option per session status. Only one option can be active at a time. |
| FLT-2 | `All` is selected by default when the workspace opens. |
| FLT-3 | Selecting a status shows only sessions with that status; selecting `All` shows every loaded session. |
| FLT-4 | The currently active filter option is visibly indicated. |
| FLT-5 | When the selected status matches no sessions, a short empty message is shown (e.g. "No sessions with this status"). |
| FLT-6 | Changing the filter does not require a page reload and does not lose already-created sessions. |

### 4.5 Create session (CRT)

| ID | Acceptance criterion |
| --- | --- |
| CRT-1 | A clearly labelled action (e.g. "New session") opens the create form. |
| CRT-2 | The form has exactly two user inputs: **Title** and **Start date/time**. Each input has a visible label. |
| CRT-3 | The form can be closed/cancelled without creating a session; the list is unchanged. |
| CRT-4 | On submit with valid data, a create request is sent through the same replaceable mock request boundary. |
| CRT-5 | The title is sent **trimmed** (leading/trailing whitespace removed). |
| CRT-6 | On success, the form closes (or resets) and the new session appears in the list with its title, status, and start date/time (LIST-2). |
| CRT-7 | The created session remains visible: if the active filter would hide it, the filter switches to `All` (see assumption A3). |
| CRT-8 | A newly created session receives the default "upcoming" status (see assumption A2). |

### 4.6 Validation (VAL)

| ID | Acceptance criterion |
| --- | --- |
| VAL-1 | Title is required. Empty or whitespace-only title → message, e.g. "Title is required". |
| VAL-2 | Trimmed title length must be **3–80 characters inclusive**. 2 trimmed chars → invalid; 3 → valid; 80 → valid; 81 → invalid. Message, e.g. "Title must be 3–80 characters". |
| VAL-3 | Length is measured after trimming (e.g. `"  ab  "` is invalid, `"  abc  "` is valid). |
| VAL-4 | Start date/time is required — both date and time. Missing → message, e.g. "Start date and time are required". |
| VAL-5 | Start date/time must be strictly later than the current moment at submit time. Past or equal → message, e.g. "Start time must be in the future". |
| VAL-6 | Validation messages are shown next to the related field and are readable as text (not colour-only). |
| VAL-7 | When validation fails, no create request is sent and the entered values are kept. |
| VAL-8 | A validation message disappears once the related field becomes valid (on change or on next submit). |

### 4.7 Submission in progress (SUB)

| ID | Acceptance criterion |
| --- | --- |
| SUB-1 | While the create request is pending, the submit action is disabled and shows a pending indication (e.g. "Creating…"). |
| SUB-2 | Repeated clicks or Enter presses during a pending request do not send additional requests — exactly one session is created. |
| SUB-3 | After the request completes (success or failure), the submit action becomes available again if the form is still open. |

### 4.8 Create failure (CERR)

| ID | Acceptance criterion |
| --- | --- |
| CERR-1 | When the create request fails, an understandable error message is shown in the form (e.g. "Could not create the session. Please try again."). |
| CERR-2 | Entered values are preserved so the user can resubmit without retyping. |
| CERR-3 | No session is added to the list on failure. |

### 4.9 Mock boundary (MOCK)

| ID | Acceptance criterion |
| --- | --- |
| MOCK-1 | All session data (list and create) flows through an HTTP client or an equivalent replaceable request boundary; UI code does not import mock data directly. |
| MOCK-2 | The repository has no existing mock mechanism (F6), so a conventional HTTP mock (MSW or equivalent, per TASK.md) is introduced as a new dev dependency. It is used only for development and tests, and swapping it out must not require UI changes. (Selection belongs to `architect`/`writing-plans`, not this document.) |
| MOCK-3 | The mock provides an initial set of sessions covering more than one status so filtering is observable. |
| MOCK-4 | The mock can produce a failing response for the list request so ERR-1…ERR-4 can be exercised (manually or in a test). |
| MOCK-5 | No backend service is implemented. |

### 4.10 Essential test (TST)

| ID | Acceptance criterion |
| --- | --- |
| TST-1 | At least one behavior-level automated test covers the main flow — filtering (FLT-3) **or** successful creation (CRT-6). |
| TST-2 | The repository has no test runner or test libraries (F6), so a minimal test setup is added as dev dependencies, compatible with the existing framework and build tooling. It is started by one documented package script (e.g. `test`), and the TST-1 test passes when run through it. (Selection belongs to `architect`/`writing-plans`, not this document.) |

### 4.11 Manual check (MAN)

| ID | Acceptance criterion |
| --- | --- |
| MAN-1 | The application is started with existing scripts and the flow list → filter → create is exercised once in a browser. |
| MAN-2 | What was actually observed is recorded in `tasks/TASK-001/workflow-log.md` (Manual Browser Observation). Unperformed checks are reported as unperformed. |

## 5. Constraints

- Use the repository's existing framework, package manager, scripts, and test stack.
- Do not rewrite unrelated code or configuration.
- Do not add features beyond the required flow.
- Report incomplete behavior honestly.

## 6. Non-goals (explicitly out of scope)

- Session details, drawers, deep links.
- Search or multiple/combined filters.
- Pagination.
- A complete API contract or scenario matrix.
- Desktop/mobile screenshot sets.
- Exhaustive responsive and accessibility validation (basic labels/readable messages in VAL-6 / CRT-2 only).
- Full test coverage.
- CI, deployment, or a public URL.
- Strict TypeScript migration or unrelated refactoring.
- Editing or deleting sessions, authentication/permissions, localization, persistence across page reload.

## 7. Facts, Assumptions, Decisions

### Facts (from TASK.md)

- F1: Displayed fields: title, status, start date/time.
- F2: Filter = `All` + one status filter.
- F3: Title: trimmed, 3–80 chars. Date/time: required, future.
- F4: Duplicate submission must be prevented while pending.
- F5: Mock data stays behind a replaceable request boundary; no backend.
- F6 (confirmed by developer): `package.json` has no test runner, no test libraries, and no mock mechanism. Meeting TST-1/TST-2 and MOCK-2 therefore requires adding new dev dependencies and a test script.

### Assumptions (non-blocking defaults — correct if wrong)

| ID | Assumption | Effect |
| --- | --- | --- |
| A1 | Session statuses are a small fixed set: `Scheduled`, `Completed`, `Cancelled`. The filter is one single-select control with `All` + these values. | FLT-1, MOCK-3 |
| A2 | A newly created session gets status `Scheduled` (it starts in the future). The user does not choose a status in the form. | CRT-2, CRT-8 |
| A3 | If the active filter would hide a newly created session, the filter resets to `All` so the "see the created session" step is always satisfied. | CRT-7 |
| A4 | "Future" is evaluated against the user's local clock at submit time; date/time is entered and displayed in local time. | LIST-3, VAL-5 |
| A5 | List ordering is not specified; any stable order is acceptable. Placement of the new item is not constrained as long as it is visible. | LIST, CRT-6 |
| A6 | Created sessions need to persist only for the current page lifetime (mock); persistence after reload is not required. | Non-goals |
| A7 | UI copy is English only; example messages above are indicative, not mandatory wording. | VAL, ERR, CERR |

### Decisions requiring human authority

- None blocking. A1–A3 are product defaults the developer may override before planning.

## 8. Gaps and Owners

| Gap | Owner |
| --- | --- |
| Request boundary shape, state ownership, where the mock lives, choice of mock mechanism | `architect` / `api-integration` |
| Minimal session payload shape for list/create (mock-level only, not a full contract) | `api-integration` |
| Layout of list, filter control, and form (modal vs inline) | `ui-designer` (optional; low-risk defaults acceptable) |
| File-level plan, test placement | `writing-plans` |
| No test runner, test libraries, or mock mechanism in the repository (F6): choose the minimal test stack and HTTP mock that fit the existing framework and build tooling, plus the test script | `architect` → `writing-plans` (the developer approves the new dev dependencies) |

## 9. Readiness

**Ready.** Requirements are implementation-ready under assumptions A1–A7. Recommended next role: `writing-plans` (optionally `architect` first for the request-boundary/mock decision). This role does not invoke it.
