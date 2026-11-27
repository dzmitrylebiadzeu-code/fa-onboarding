Code review: TASK-001, commit 255aa95

Verdict: NEEDS-CHANGES. Three things should be fixed before this is complete: a cancel-while-saving race, unreadable error text in dark mode, and a test that doesn't prove the title is trimmed. Everything else is minor.

I reviewed 4705e52..255aa95 ("TASK-001: implement sessions workspace") against requirements.md and implementation-plan.md. The uncommitted change to workflow-log.md is not included. I wrote this code earlier in this session, so this is a self-review; for an independent read, run code-reviewer in a fresh session.

Should fix

1. Cancelling while a save is in progress still creates the session (breaks CRT-3).
src/sessions/CreateSessionForm.tsx:124 and :64, src/sessions/SessionsWorkspace.tsx:38-41
- What goes wrong: you submit a valid form, then click Cancel while "Creating…" is shown (the mock waits a few hundred ms). The form closes, but the request keeps going. When it succeeds, onCreated still runs and the session appears in the list.
- Why it matters: the user cancelled, but a session was created anyway, both in the list and in the mock data.
- Fix: disable Cancel while saving, or ignore the result once the form has closed. Disabling is the simpler, more predictable option.

2. Error text is hard to read in dark mode (VAL-6, CERR-1).
src/sessions/sessions.css:62
- What goes wrong: .sessions-field-error and .sessions-form-error use a fixed #c62828. index.css sets color-scheme: light dark, and in dark mode the background is #16171d. That gives a contrast ratio of about 2.9:1, below the 4.5:1 minimum for normal text.
- Why it matters: validation and save-error messages are hard to read for anyone using dark mode.
- Fix: add a colour variable for errors with a lighter value inside the existing prefers-color-scheme: dark block, scoped to the sessions styles.

3. Test T1 doesn't prove the title is sent trimmed (CRT-5).
src/sessions/SessionsWorkspace.test.tsx:30 and :38
- What goes wrong: the test types '  Onboarding workshop  ', then looks it up with findByText('Onboarding workshop'). Testing Library's default text matching trims whitespace before comparing, so the test would still pass if the code sent the untrimmed title.
- Why it matters: if trimming broke, nothing would catch it.
- Fix: check the request body the mock receives (title === 'Onboarding workshop'), or match with normalizer: (s) => s so whitespace is compared exactly.

Minor

4. If the mock fails to start, the dev page stays blank. src/main.tsx:12
enableMocking().then(render) has no .catch. If worker.start() rejects (for example, no service-worker support, or the page opened over plain HTTP on a LAN address), the app never renders and only the console shows why. Rendering anyway after logging the error would make the cause visible. This affects dev only; production skips the mock entirely.

5. Over-long titles with emoji or accents are rejected early. src/sessions/validation.ts:13-15
.trim().length counts UTF-16 code units, so an emoji counts as 2. A title of 79 visible characters plus one emoji fails the 80-character limit. Counting with [...trimmed].length fixes it. Low impact for this task.

6. The mock worker file ships in the production build.
public/mockServiceWorker.js is copied into dist/ because everything in public/ is. Nothing registers it in production, so it's harmless. If unwanted, leave it out of the published build.

7. The plan document is out of date in two places. implementation-plan.md §5.1 and §5.4
- It still says onUnhandledRequest. MSW 3 renamed this to onUnhandledFrame, and the code correctly uses the new name.
- It doesn't mention the eslint.config.js change, which adds the generated worker file to the lint ignore list.

The code is right in both cases; only the document needs updating.

8. Unused CSS class. src/sessions/SessionList.tsx:18
The sessions-item-status--{status} modifier class has no styles. Remove it or style it.

9. The new-session form doesn't reset after a successful save.
The form unmounts on success, so it starts empty when reopened. This is correct, but nothing tests it.

What matches the requirements

- Mock boundary (MOCK): the UI never imports mock data. All data goes through api.ts using fetch, and the MSW mock stays out of the production JavaScript.
- Loading and errors (LOAD, ERR): the workspace is always in exactly one of loading, error or loaded. Retry goes back to loading. The duplicate request from React's dev-mode double effect is cancelled and its abort is ignored.
- Filter (FLT): filtered sessions are computed from the list rather than stored twice. The filter switches back to All when a new session would be hidden (CRT-7).
- Double submit (SUB-1/2): a guard flag plus a disabled submit button stop a second request.
- Validation (VAL): messages sit next to their fields and are linked to them for screen readers, focus moves to the first invalid field, and messages clear once the field is fixed.
- Save failure (CERR): the message shows, the typed values are kept, and nothing is added to the list.

Test gaps (not blocking, beyond T1–T3)

- Duplicate submit: no test proves a double click sends exactly one request (SUB-2).
- Save failure: the failed-save path is untested (CERR-1…3).
- Filter reset: creating a session while a status filter is active is untested (CRT-7).
- Validation edges: the 2/3/80/81-character limits, a whitespace-only title, and a past date are untested (VAL-1…5).
- States: the loading state (LOAD-1) and both empty states (LIST-4, FLT-5) are never checked.

Not checked by this review

- Browser check: the manual check (MAN-1/2) isn't visible in the commit. workflow-log.md has uncommitted changes I didn't review.
- Checks not re-run: I didn't re-run npm test, lint or build. My earlier run, on code identical to this commit, passed all three.

Suggested follow-up:
- coder: findings 1–3, plus 4–5 if you want them.
- test-generator: the test gaps above.
- docs-generator or writing-plans: the plan update in finding 7.

Stopping here; I haven't edited anything or started any other role.
