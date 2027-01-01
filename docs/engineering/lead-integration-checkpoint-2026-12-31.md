# Blueback University lead integration checkpoint — 2026-12-31

## Candidate and boundaries

- Current `main`: `20317faae3469baf5d5e27eeedc2754fb9a20490`
- Latest main change: Aerospace kernel v6.13 ground-effect option.
- Comparison with the last University lobby commit `61238d251361098b10dc3b52aae296c15af5895b`: only `axiom0-casino/floor/aerospace-core.js` and `monitor-report.md) changed. No University course, school simulator, or map file changed in that delta.
- This checkpoint is documentation-only. It does not change maps, routes, boundaries, saves, missions, Site access, simulator runtime, or deployment.

## University surface

- Authorized Site: `https://blueback-university-stem.adventurousflour.chatgpt.site`
- Observed Site version: 15
- Observed source commit: `b3f62242e7e7714af34796fd7d7bd8960c80af2f`
- Observed status: active
- Observed access metadata: public
- Alignment: **not demonstrated** against current `main`; no Site write was made. The public-access observation conflicts with the standing private-access preservation requirement and remains a governance blocker.

## School release handoff

The most recent isolated school workflow passed source, registrar, Chromium, simulator, Doctor Academy, mobile-emulation and action-room tests, and uploaded Worker version `a6d091a6-9966-4475-90e0-a62a50a69ca9`. Its post-deploy verifier then failed on HTTP 403 for `/university-directory.html`, HTTP 401 at a Cloudflare challenge, and a timeout waiting for `/blueback-university/`. Treat the Worker as deployed-but-unverified; do not claim a validated public release or perform an automatic rollback.

## Open coordination

- PR #690 — University catalog correction: draft/held.
- PR #696 — academic QA gate evidence: draft/held.
- Current reserve simulator and graphics PRs remain non-overlapping and must not be merged as a bundle.
- No school PR is accepted for main/live publication in this checkpoint.

## Recording queue

- Progress file version 4 is unchanged.
- Verified new clips: 320; total recorded: 460.
- Next start: 321.
- Last verified pack: `Blueback-Howard-0000257-0000320.zip`.
- No new audio is counted in this checkpoint.

## Release gate

**HOLD.** Before any University publication, independently rerun the school Worker verification, resolve the Site access/source alignment, and rerun failed shared Cloudflare/Azure checks. Keep all map expansion and map-affecting writes paused. No learner outcomes, accreditation, licensure credit, or complete WCAG conformance is claimed.
