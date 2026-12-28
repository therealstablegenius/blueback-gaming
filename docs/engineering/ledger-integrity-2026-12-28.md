# Fictional 3D ledger room — immutable audit and receipt, 2026-12-28 11:50 CST

**Reserve only.** Exact school release 194eb8022aa24a0db9316f13481be3345e9e14d1; stacked exact #332 ef7c1fc74538eecdbe998252974d1437003dd9d3, not the unrelated main game deployment. Main inspected db42bba452495098fc4282635059fd46f3248aab. Independent ledger specialist reproduced a specific API-level failure (not demonstrated reachable through normal current UI): after physical transfer of both cartridges and audit of honest longer B, the returned mutable branch allowed a nested transaction edit; independent SHA verification failed, but cached validity still permitted record/export as valid. Mutable checkpoint, audit flags and report reconstruction were also exposed. This is a classroom model integrity failure, not a real cryptocurrency or production security breach.

## Requirements and source-informed design
- [NIST FIPS 180-4 (Aug 2015 final; revision planning)](https://csrc.nist.gov/pubs/fips/180-4/upd1/final), [W3C WebCrypto Level 2 Working Draft 21 Dec 2026](https://www.w3.org/TR/2026/WD-webcrypto-2-20261221/) (permissive document license), [NASA-STD-7009B Change 1, active 03/05/2024](https://standards.nasa.gov/standard/nasa/nasa-std-7009) reviewed for integrity, verification and traceability principles. No adoption of new draft API, cryptographic module/certification, protocol (HLA/DIS/DDS), paid library or external data. [MDN Object.freeze](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/freeze) explains shallow freeze limitations; implementation original, no source copied. No claims of full standards compliance.
- LRI-1: freeze bounded generated synthetic JSON recursively and expose only read-only nonconfigurable integrity getters. Use per-instance private WeakMap for scenario, immutable branch pair, checkpoint, audit, audit binding, private busy/recorded flags. One bounded branch reference across awaited proof and balance verification; actual UI sees same getter contract.
- LRI-2: physical isolate/restore changes branch pair only through the existing authorized action, sets audit and associated branch identity null. Initial negative report remains immutable and distinct. Final RECORD requires prior valid audit of exact current branch pair; tie holds rather than chooses; still requires both seated and existing scenario gates.
- LRI-3: capture one immutable receipt on RECORD and return a defensive copy every export. No output reconstruction from mutable motion clock/journal after recording. Existing model values/geometry and 60 Hz step unchanged; 114 ticks/cartridge, 228 ticks total. No new per-tick hashing or allocation. Snapshot overhead and memory not measured. Public motion/rail/journal fields remain cooperative simulation state; this does not harden arbitrary hostile JS or prove records against external tampering. No real values, money, wallets, students, or network.
- LRI-4: pending selector now explicitly says load to apply; status reflects actual loaded scene scenario, not future selection and changes only when status differs. Existing physical rack, cartridges, audit keys, controls, aria status, reduced-motion and reports retained. No changes to menu, generic course assessments, graphics, models, game logic or other simulators. Assets original and unchanged as documented in #332.
- LRI-5: fail closed on missing/rejected digest, serialize audit and re-audit after restore; existing no-WebGL/context-loss gate preserved. Actual browser regressions (including pending selection vs exported loaded scenario) added to browser script, not run.

## Baseline vs candidate verification
| Test | Exact #332 | Candidate |
|---|---|---|
| Nested edit accepted after valid audit | Yes | No, rejected |
| Independent recheck after edit attempt | Invalid | Valid (edit prevented) |
| RECORD after attempted edit | Incorrectly accepted invalid branch | Correctly accepted unchanged valid branch |
| Exports after motion/journal mutation post-RECORD | Changed | Stable defensive copy |
| Inherited room tests | 8/8 | 8/8 |
| 9 incremental model cases | 1/9 (8 fail) | 9/9 |
| 6 deliberately weakened variants | N/A | All detected |
| Exact scenario label/markup checks | Not present | 5/5 isolated mock/static checks |

Evidence: [results](evidence/ledger-integrity-20261228/results.json). Independent specialist reproduced original; lead reran exact branch of source. Execution: environment relay failed, so used V8 isolate with exact imported source and exact test bodies (ESM import/export removed, synchronous assertion equivalents and async test queue). Original `simkit-blockchain.js` unchanged, independent ASCII SHA-256 digest shim used only for test fixture data, checked empty/abc/56-byte known answers. No Node or browser-native WebCrypto or crypto module validation this pass; no real hardware or elapsed performance measured. The 3 known-answer tests are not counted in 17 cases. Prior #332 native Node and software WebGL results are historical only.
Reproduce on actual checkout: `node school-simulators/build.mjs`; `node --test school-simulators/ledger-room.test.mjs`. Native runtime SHA-256 required. For browser comparisons run `python school-simulators/ledger-room-browser.py` from a common parent directory using exact #332 checkout named ledger-parent and candidate checkout named ledger-integrity-reserve, each prebuilt dist-school-preview; CHROMIUM_EXECUTABLE points to actual installed Chromium, existing Playwright environment. New evidence directory separated to avoid overwriting historical screenshots. Expect direct 3D interaction, mobile reduced motion, pending selector labeling, same export, no-WebGL/missing SHA/context loss checks. No browser screenshots this pass.

## Dated scorecard — 2026-12-28
Comparator: [PC Building Simulator 2](https://www.pcbuildingsim.com/) (released PC equipment/workshop simulation, public product description documents 1,200+ components and diagnostic tools; no purchase or direct matched run); [educational blockchain demo](https://andersbrownworth.com/blockchain/) (browser domain reference, no copied code or UI). Score 0 absent, 1 basic, 2 demonstrated classroom capability, 3 measured independently comparable leader, U unverified. Feature existence vs leading PC title only; all comparative measurement U. Parent #332 historical Chromium 158, AMD EPYC 9V74 software SwiftShader, desktop 1280×800 and emulated 390×844 touch/reduced motion; no comparable measurements this run, actual GPU/physical mobile unknown.
| Dimension | Prior → current | Relative status / gap |
|---|---|---|
| Photoreal/material fidelity | 1→1 | Below intended AAA fidelity; no new visual evidence |
| Geometry/scale/environment | 2→2 | Original bounded cartridge rig; below documented commercial hardware content breadth |
| Lighting/reflections/GI | 1→1 | Direct/hemisphere; no calibrated GI or reflections |
| Characters/rigging/animation | 0→0 | No characters required; existing deterministic motion unchanged |
| Staging/camera | 2→2 | Existing 3D desk unchanged; matched staging U |
| Game-feel/depth/input | 2→2 | Existing physical gate; stricter model audit/restore consistency, actual feel/latency U |
| Onboarding/UI/accessibility | 2→2 | Actual-vs-pending scenario clarity mock-tested; current keyboard/touch/AT U |
| Frame times/load/memory | U→U | No current actual frames, p50/p95/p99, memory, input latency |
| Audio | U→U | No current listening/narration verification |
| Save/recovery/reliability | 2→2 | 8 newly discriminating model cases now pass; recorded local receipt stable, durability U |
| Network/multiplayer | N/A | Fictional offline; no real network |
| Georeference | N/A | Indoor classroom |
No leader outperformance or commercial-equivalent result claimed; game control/graphics comparison remains open. Existing runtime state-integrity improvement is proven only at cooperative model API level.

## Portfolio, school and release check
Read exact roster 27 IDs plus SIMKIT.md on both school and earlier training branches. Carried forward portfolio inventory 133 rows including 121 unique main navigation destinations (213 anchors, aliases/support/external not unique games). New KC 3D original church/sanctuary source integration was found in two main commits; landing unchanged; no new route or graphics assessment. Direct live checks for root, Institute and KC 3D unavailable. Main historical monitor report 15:38 UTC health/all-clear not an actual current rendering or interaction check. Exact current Cloudflare main push run 52347389780 succeeded; Azure run 52347389924 failed. School QA run 52068503543 failed; school deploy 52068503539 previously succeeded. No release action. [Main source diff](https://github.com/therealstablegenius/blueback-gaming/compare/2bdb50124eb4a26c51cd328601f798455ee346fe...db42bba452495098fc4282635059fd46f3248aab).
Workflow audit: audited base 212e496872b822cc247ef0f06e7030217cdaad50 → current main 60 commits, 164 paths, no .github changes. Same audited base → exact school 14 ahead, only 2 added workflows: school deploy restricted to exact school ref on push and dispatch, QA read-only jobs; no path changes in #332. Candidate reserve branch and stacked draft base #332 only, no production refs/workflows modified. No release. 27-row/eight-domain matrix updated, next public specialist corrections. Four adult-only roster entries remain gated pending separate appropriate access and educational scope (no completed deliveries counted).
