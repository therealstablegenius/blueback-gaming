# Independent academic QA gate — 2026-12-30

## Scope and safety

This is a non-deploying QA handoff from current `main` commit `61238d251361098b10dc3b52aae296c15af5895b`. No map data, map boundaries, saves, missions, production assets, or Site settings were changed during this audit. The December 29 map expansion pause and map stability stop remain in force. No rollback was attempted.

## Current release evidence

### School-only simulator workflow

Workflow run 52882224692 on branch `school/reconcile-main-20261230`:

- School and registrar regression tests: passed.
- Chromium install and school asset assembly: passed.
- Simulator browser suite: passed for the logged desktop, emulated-mobile, keyboard, Doctor Academy, fallback, and action-room checks.
- Isolated Worker deploy: succeeded.
- Published Worker version: `a6d091a6-9966-4475-90e0-a62a50a69ca9`.
- Post-deploy verification: failed. The verifier received HTTP 403 for `/university-directory.html`, then HTTP 401 from a Cloudflare challenge, and timed out waiting for `a[href="/blueback-university/"]`.

Disposition: **deployed but not accepted**. Do not claim the public school surface is verified. Do not automatically roll back.

### Shared main workflows

The current `main` commit is `61238d251361098b10dc3b52aae296c15af5895b`, message “University: put the upgraded labs in the Grand Lobby and restore mobile access”.

- Cloudflare casino deploy run 52882281229: failed. 230 tests passed; `test-full-casino.mjs` failed the stamped voice/captions/hash assertion at `test-full-casino.mjs:59`.
- Azure deploy/check run 52882281207: failed before deployment. 658 tests ran: 651 passed, 4 failed, 3 skipped. Failures were aerospace waypoint-closeness, body-axis relative-wind API, custom-ground/external-force control, and narrator readiness (1,038 lines still waiting for the voice worker).

Disposition: **shared release gate failed; no main release acceptance**.

## University Site state

The authorized Site project remains version 15 at `https://blueback-university-stem.adventurousflour.chatgpt.site`. Read-only metadata reports active status and public access. This run did not change Site content or access. The Site does not yet provide evidence that the new main-branch university links are live.

## Map protection finding

The current main diff includes Africa/map-related files. Because the standing instruction now pauses all map expansion, this audit makes no changes to them and does not infer that they are safe to publish. Future map work remains held pending Howard’s explicit resume and the full map boot/movement/navigation/assets/WebGL recovery gate.

## Release gate

**FAIL / HOLD**

Required next checks:

1. Resolve the school Worker’s 403/401 challenge and rerun the post-deploy campus-directory verification.
2. Repair the shared Cloudflare stamped-voice assertion and the four Azure failures.
3. Re-run the independent school browser/mobile/keyboard suite from the resulting exact candidate.
4. Confirm the University Site source/version and private-access decision before any Site publication.
5. Keep all map changes out of the release candidate.

No learner outcomes, accreditation, licensure credit, or full WCAG conformance are claimed.
