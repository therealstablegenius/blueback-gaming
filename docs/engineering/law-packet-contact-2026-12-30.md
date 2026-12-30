# 2026-12-30 05:47 CST — Law / moot court, packet support (reserve)
Status: tested isolated school candidate, **not live, not merged, no release request**. No geographic work, map datasets, mission/save/geometry edits, ordinary game assets, rules, casino, player data or deployments. School public catalog still points to `practice3d.html?lab=law`; advanced physical courtroom remains the #328 → #396 → #546 reserve chain. This stacks only on exact #546 `5d17d00f03aff56c2a815f1e3f44f6ca831fb3dc` rather than editing that public generic route or duplicating commercial Courtroom #642. Next roster candidate: broker.

## Requirement, model and evidence
Law-LAB-SUPPORT-01: both existing original folders rest on their selected horizontal shelf in fictional model coordinates (engineering tolerance 1e-6 authored m), while moving, paused, reviewed/sealed, returned and reset. No claims about actual courtroom processes, load, friction, deformation, equipment dimensions or physical validation.
Independent specialist reproduced exact original r170 folder and seal scaled .42 (underside +0.02520000056 model m), deck upper bound 0.94500000179 and archive 0.92999999911. Existing root Y .96/.94 floats 40.199999/35.200001 mm above those surfaces. Candidate caches each folder's actual precise transformed lower bound and both original shelf upper bounds at construction; draw selects cached Y. Root Y approximately .9198/.9048; no new mesh, material, scene, asset, dependency, per-frame bound traversal or allocation. Original x/z, cart signed wheel roll, fixed-step core, timing, packet ownership, state gates, narration and routing unchanged. Seal geometry included even when hidden. No real contact solver or support under dynamic tipping; horizontal supports translate only in Z.

| Evidence | Exact #546 parent | Candidate |
|---|---:|---:|
| Model cart underside gap | 40.199999 mm | 0 sampled |
| Archive gap | 35.200001 mm | 0 sampled |
| Minimum horizontal margin | 16.500007 mm | 16.500007 mm |
| Original scoped Node tests | 68/68 | 68/68 |
| Added test suite | geometry reproduction and source guard | 2/2, 70/70 total |
| Deterministic both-order replay | 668 fixed steps, 20 model m | 668, 20, identical |
| Isolated artifact file count | 76 | 76, only law-room.js differs |

Independent specialist measured 2704 placements; checked-in analytical test adds paused samples (2720 placements). Paired real local WebGL browser independently reads original built object transforms during actual keyboard and touch UI work using a test-only read probe appended in served module (not shipped). Desktop A→B, mobile B→A, 28 placements per profile/build, 56 per candidate; candidate contact residual 0, unchanged margin. Both profiles completed real load/move/pause/review/return/store/record/export/reset; exact paired JSON reports equal, no page errors, no attempted external requests, no horizontal overflow. Injected WebGL context loss disables movement/record/export/reset; automatic restoration remains unverified (room requires reload). No live accounts, real cases or student data. Eight paired original/candidate canvas images and raw results are in [evidence/law-packet-20261230](evidence/law-packet-20261230/).

## Rendering, benchmark and timing
Chromium 158.0.8127.0, ANGLE Vulkan SwiftShader software rendering, AMD EPYC 9V74 reported virtual host CPU, Linux x86_64 6.18.64, Node 24.24.0, Three r170 (pinned 0.170.0, existing MIT library, exact three.module.js blob 6bc781491ae24ffd29ee22c8f019cdb67c2c61b7). Desktop 1280×800 DPR1 keyboard; 390×844 DPR1 touch/mobile emulation with reduced motion, not physical phone. Sequential same profile/build tests. 24 requestAnimationFrame intervals p50/p95/p99, ms; callback timing isn't GPU time, idle canvas is not continuously redrawn, no stable FPS claim. Probe and screenshots may bias samples. 

| Profile | Idle parent → candidate | Active parent → candidate |
|---|---|---|
| Desktop | 16.7/16.7/16.7 → 16.7/16.8/100 | 16.7/16.7/16.8 → 16.7/16.7/16.8 |
| Mobile touch/reduced | 16.7/16.8/33.3 → 16.7/16.8/83.4 | 16.7/16.8/16.8 → 16.7/16.7/16.8 |

Idle p99 worsened in these short samples; no performance win, desktop prior #546 slower p95 not resolved by today’s correction. Repeat in isolated hardware sessions, measure render/tick and input latency, memory, GC and longer p95/p99. 

Benchmark: Capcom's *The Great Ace Attorney Chronicles* (2021 PC/Switch/PS4) official [Capcom USA features walkthrough](https://www.youtube.com/watch?v=lSfal7fi5gw) and [publisher PlayStation product description](https://store.playstation.com/en-us/concept/235149/) document investigations, evidence, witnesses and courtroom mechanics. No purchase or code/assets copied, no comparable settings or hardware capture available. Blueback classroom cart is a different fictional spatial training task, not a narrative trial game; feature depth below that documented title in investigation, character, dialogue and courtroom variety. All quantitative cross-title comparisons unverified. No outperforming/comparable industry metric asserted. Only within-Blueback geometric improvement verified.

Score scale 0 absent; 1 simplified prototype; 2 functional but incomplete; 3 demonstrated comprehensive on test scope; 4 comparable independent industry evidence; U unverified. Scores are candidate-only qualitative source/screenshots and tests, not commercial fidelity claims.
| Component | Parent → candidate | Cross-title result / gap |
|---|---|---|
| Material realism | 1→1 | Below aspirational; flat colors, no texture/PBR capture beyond existing standard material; commercial comparable measurement U |
| Geometry/scale/contact | 1→2 | Measured internal contact gain, no actual dimensional calibration; comparator U |
| Lighting/indirect/reflection/atmosphere | 1→1 | Existing basic broad lighting, no verified GI/reflections/shadows; comparator U |
| Character anatomy/rig/movement | 0→0 | No active character anatomy; commercial documented witness diversity below; comparator rendering U |
| Camera/effects/staging | 2→2 | Overview/detail fictional scene, basic composition; U |
| Gameplay depth/feel | 2→2 | Verified two-packet actions; documented narrative feature depth below; input latency U |
| UI/navigation/onboarding | 2→2 | Keyboard/touch, clear objective/status, no horizontal overflow; assistive tech and comparator U |
| Frame pacing/load/memory/device | 1→1 | Software timing above, idle outlier; real hardware/load/memory U |
| Audio, save/recovery, network/multiplayer | U→U | Speech hook untouched, no actual listening; local export tested, durable save/context restore U; network/multiplayer N/A for isolated local task |
| Polish/regression/reliability | 2→2 | Local paired controls and geometry, full repo and real hardware gate U |

Sources: [Three.js Box3 precise world bounds](https://threejs.org/docs/pages/Box3.html) checked 2026-12-30; installed version pinned r170, no new dependencies or external files. [NASA-STD-7009B Change 1](https://standards.nasa.gov/standard/NASA/NASA-STD-7009) active public standard, 2024-03-05; requirements traceability, independent specialist reproduction and software verification only; no NASA certification, physical validation, OSI/ANARI/EMVA or interoperability conformance.

## Reproduce
From exact #546 and candidate separately, with repo's existing dependencies installed, `node school-simulators/build.mjs`. Candidate `node --test school-simulators/*.test.mjs`. Set LAW_BASELINE to parent/dist-school-preview (absolute path) and optional CHROMIUM_EXECUTABLE, then from candidate `python school-simulators/law-packet-browser.py`; Python Playwright and Chromium required. All test HTTP uses loopback. Test probe only exists in local server's law-room response. Results baseline/candidate in evidence folder. Exact parent 112 source/workflow blob identities checked from GitHub directory listing (including 26 workflows); only built JS differs. New report/logs/screenshots not in school artifact.

## Read-only release audit and hard gates
Live build marker and latest main both `3be3b59f5f2dd58678b4255958af1a94ae36e1b4` (built 11:12:17Z 12/30); Cloudflare run 52737555831 / Azure 52737555834 wrapper success, not playable evidence. Main advanced from d4c045bf by two monitor-report.md-only commits (24b81d58, 3be3b59f) that described independent all-clear; both triggered production wrappers under current main workflow. No runtime source changed in that compare, but CI results below remain conflicting and gate open. Current monitor 52738023456 job 163224786341 actually reported **22/36 HTTP checks, 0/5 real-browser smoke**, including Truth Ave short URL 15s waitForURL timeout, hallway 30s waitForSelector timeout, 3D world walk 90s waitForFunction timeout; numerous HTTP 403 and two websocket errors in runner. This runner-specific denial does not establish every user's site outage or root cause. Catalog direct cloud browser read succeeded; map boot not retested by this worker. Existing map stability issue and #615 active scheduled map worker remain blockers; no scheduling or release change in this pass. School head 194eb802 QA 52068503543 failed, independently deployed school wrapper 52068503539 success. Prior #656 full graphics CI 52735750186 engine refusal: duplicate wx declaration in aerospace-core.js and missing imports court-cases.js, court-people.js, kmkc-scenarios.js in that stacked older build; visuals skipped; not asserted as current main cause. #656 specific paired job 52735750261 skipped. Separate owners retain these; no speculative fixes or merged changes.

26 exact parent workflows checked: production push branches main, azure-**, exact school release, the-don-release or voices only; monitor workflow_run follows production casino deploy. Reserve branch name `reserve/simkit-law-packet-contact-20261230-0547` does not match; PR targets #546 reserve, not main or school. No workflow modifications, triggers dispatched, deployment, rollback or main write. Draft is not release approval. Full repository build, graphics pipeline, whole game regression, production map boot/movement/navigation/assets/context recovery, physical device, assistive UX and actual audio remain blocked/unverified; do not promote. 
