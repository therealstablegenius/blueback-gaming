# Reserve evidence — hangar presentation write suppression — December 29, 2026

Parent `affb58c9a4c2f615abc09d11047303149dbba315` on `the-don-arsenal`. The previous milestone suppressed unchanged fleet-row writes, but the actual page's `select`, `renderHangar`, and comparison updater still unconditionally wrote the same text, accessible names, and button attributes on each refresh. This change applies equivalent changed-value guards to the surrounding hangar. No map, mission, campaign, character, geometry, PBR art, asset catalog, controls, physics, save protocol, shared runtime, or deployment files changed. This is not a frame-rate or graphical fidelity measurement.

## Actual runtime event regression

The Node test imports the real pinned `mobility.js`, routes its existing event handlers, uses actual catalog and record logic (a minimal DOM/renderer double tracks requested writes), and tests pinned comparison, repeated selection, one record notification, alternate selection, empty results, clearing and unpinning. It also checks that records and mounted fleet/comparison controls remain intact, focus remains on the craft during unchanged refresh, no renderer or preview allocates, no app storage writes occur, and no operation starts.

| Scenario | Parent requested DOM writes | Candidate |
| --- | ---: | ---: |
| 20 unchanged full hangar refreshes | 1,220 | 0 |
| Re-select same craft | 51 | 0 |
| Changed Cairn course/support record | 67 | 7 |

Seven legitimate writes are the three changed filter labels, the vehicle record, selected-record label, and two comparison cells. The tests confirm actual new values, not just suppressed writes. The 58 catalog entries, 20 utilities, 33 vehicles, 12 domains, both modes and nine campaign episodes remain unchanged.

Native Node v24.24.0, 29 retrieved files verified against exact Git blob SHAs of parent. Run with:
```sh
node --test the-don-tests/{arsenal,mobility,mobility-input,mobility-readiness,mobility-progress,mobility-hangar,mobility-comparison,mobility-hangar-write-guard}.test.mjs
node --check public/the-don/mobility.js
```
Parent 43/44 groups (new write regression fails), candidate 44/44. The existing 594 craft/role/episode readiness combinations pass. The new real-DOM regression script `the-don-tests/mobility_hangar_write_browser.py` syntax-compiles; Chromium launch failed before page navigation because `/usr/lib/chromium/chromium` is missing (wrapper exits 127). It uses deliberate graphics module doubles, so even a future pass will not certify WebGL. Browser/physical GPU/mobile/controller, full production build, and complete live map boot/movement/navigation/asset/context recovery remain unverified. No release gate bypass.

## Read-only production observation and protection

Main `a17914d6b1c4fc7dc78e980da99390e6ba3d6b2b`; production foundation `1c87fde006311308057cfebc6186f38cb372e8e6`; arsenal diverged (156 ahead, 42 behind before this commit). Existing draft PR #266 targets the foundation and remains draft. Both base/feature's six workflows reviewed; none auto-deploys from an arsenal push or PR. Main deploy workflows only activate on matching main or manual dispatch; main Don-specific release gate targets `the-don-release`. No production deploy was queued or running at recheck (two unrelated reserve CI jobs were running). External Cloudflare deployment state not independently accessible.

Important: the latest main deploy Action [52565477580](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52565477580) reported success, but the subsequent [monitor job 52565876220](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52565876220) actual logs (10:39–10:43 a.m. Central) show HTTP 403 from Truth Ave Relay, home and /health among other routes, and 0/5 real-browser smoke checks pass, including Truth Ave short-URL navigation timeout (15 seconds). Monitor's outer success status is not evidence of live map health. The monitor reports 1/200 sampled files missing, did not republish. Existing open issue [#347](https://github.com/therealstablegenius/blueback-gaming/issues/347#issuecomment-8192670896) records the incident; screenshot artifact [18163243065](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52565876220/artifacts/18163243065). This is an observed access/navigation failure, not proof of a WebGL crash or its cause. The Azure check for the same main SHA failed at Test and deploy was skipped ([52565477857](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52565477857)).

Separate release-stop risk: current main monitor calls `node deploy/live-files.mjs --restore` on schedule; source can dispatch `deploy-casino.yml` on main if 5+ sampled files are missing and rate limit allows. Main Map worker also retains a scheduled main-writing path. No trigger, restoration, rollback, shared runtime edit or production write was performed by this milestone. The monitor result should be investigated read-only and deployment automation reviewed separately before any map release. No speculative rollback.
