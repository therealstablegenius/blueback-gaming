# THE DON — deliberate vehicle record recovery (reserve only)

Date: December 27, 2026 (America/Chicago). Parent: the-don-arsenal 4ccc8439a283bcaf5c9cc4f5ec68c3f299ee8bf9. Inspected campaign branch the-don-production at 3ed555fbbce6f86fd0af8f3cc1d69c829b6eab56 and main at 9e386cb87c7c1258fbe5769546581cd405aae843.

## Why this matters
The previous reserve checkpoint retained readable fleet bests during a temporary storage outage, and completing another course could save pending scores. A player who had already finished a course had no deliberate recovery action without replaying. The new **Retry local records** controls in the debrief and hangar permit a single user-initiated retry without advancing time, replaying, allocating a graphics context, or editing inventory.

- A fresh authoritative Garden read is required before every write. Read denial or malformed JSON cannot be overwritten from the cached snapshot.
- Retry merges only the existing page-session ring/support bests, including zero-ring attempts, under the existing score bounds. It preserves the latest Garden fields and skips unnecessary writes.
- Hangar filter browsing stays read-only. Retry refreshes facets, records and the pinned comparison; search, category, order, role, chapter and render quality are preserved.
- Debrief retry updates record labels only; checkpoint rows, role, chapter, final state and replay remain unchanged. When the retry control disappears after success, focus returns to an existing filter or Return to hangar.
- Original catalog remains 58 entries across 12 domains: 33 playable vehicles, 20 playable utilities, 2 baseline equipment entries and 3 concepts. Nine episode sectors and both roles remain intact. No new artwork or vehicle physics, no assets or third-party imports, no character, facial, dialogue, narration, map or unrelated changes.

## Executed evidence
- Parent scoped native tests: 249/249 passed with Node 24.24.0 and the repository's pinned Three.js 0.170.0 locally available build.
- Added two failing record-retry checks before implementing the method; both originally failed because retry did not exist.
- Candidate scoped native tests: **253/253 passed**, including two new record tests and two real event-loop regression tests using native simulation with DOM/renderer doubles. The debrief case uses a virtual standard-layout controller, denied write, successful retry, one persistent write and unchanged final simulation/checkpoint rows; the hangar case verifies recovered facets, stable pin/context and zero unnecessary writes.
- Real localhost Chromium 158: **2/2** browser hangar cases passed (1280×900 desktop and 390×844 emulated portrait touch). Both verify blocked reads, failed retry, recovery from authoritative data, preserved role/chapter/comparison/filter, focus restoration, zero storage writes when no pending score, zero canvas allocation and no horizontal overflow. No uncaught page errors.
- No new geometry, materials or animation loops. No new GPU benchmark; no physical phone/controller, real-device FPS, complete browser debrief run, integrated campaign/narration or full repository release build performed.

## Reproduction
Run locally on the arsenal branch with the repository-pinned Three.js module copied to public/casino-floor/three.module.js (build output, not committed). From repo root:
```sh
node --test the-don-tests/*.test.mjs
python -m http.server 8766 --bind 127.0.0.1
# in separate shell, with Playwright installed and Chromium available:
LOCAL_TEST_URL=http://127.0.0.1:8766/ node the-don-tests/browser-mobility-record-retry.cjs
# Optional PLAYWRIGHT_MODULE and CHROMIUM_PATH select preinstalled tools.
```

## Integration/release guard
Reserve branch only. The arsenal branch and campaign/realism branch are divergent, and draft PR #266 was reported conflicted. Do not merge, update main, run a deployment workflow, or publish. Reconcile on a separately approved integration branch and retest the actual combined release first.
