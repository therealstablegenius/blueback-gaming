# 2026-12-29 — HRM opening narration isolation (reserve)

**In progress: no release.** Parent audit pinned main a5f7d533f463c7d5369b0a731778f9340c81fb5c. Scope: one opening-router line and regression evidence only. The existing sound mixer, clip assets, floor/game logic, receipts, verification, accounts and odds remain unchanged. Do not merge or deploy.

## Confirmed failure and paired evidence

`opening.js` sets the opening view and dispatches `blueback-room`; neither clears the mixer's previous hallway greeting. The exact main source and actual mixer were replayed under deterministic disposable in-memory browser substitutes (not a browser/device). No game actions or production requests.

| Reproduction | Main | Candidate |
|---|---|---|
| Open hallway, return to opening before first gesture, unlock | stale welcome fetched and started | zero stale requests/starts |
| Unlock hallway, return to opening while decoding | stale welcome started after route change | old request allowed, zero starts |
| Completed first welcome, return to opening, toggle master | second welcome fetch/start | only the original welcome; stopped on return |
| Fresh opening to hallway positive control | one welcome request/start | one welcome request/start |

The smallest correction uses the existing `BBAudio.speak('')` cancellation/replay-buffer reset when routing to opening. It affects neither HRM media play nor global sound/voice preferences. Existing clips remain untouched.

Regression: `node --test deploy/test-casino-opening-narration.mjs` (negative control on pinned main; candidate green expected); native headless Chromium fixture uses both exact source scripts, original local welcome recording, actual browser decode and buffer-source starts at desktop 1280×800 and touch-emulated 390×844. The fixture is deliberately minimal; it does not certify full layout, iPhone silent switch, speaker output or external media. Sequential full gates and nested test/demo are queued via PR-only CI. Current main Azure root failures and known reserved radio diagnostic/layout repairs are separate (#528, #531); do not bypass or bundle those gates. Existing bfcache/machine-switch reserves #504 and #494 do not touch this route.

No main update or production action. Production workflow triggers on main/exact unrelated branches only; graphics-live is read-only QA. Exact-head CI evidence to be appended after completion.
