# Courtroom — graphics and game-feel scorecard, 2026-12-25 08:55 CST

**HOLD.** No merge/deploy. Main audited: [d216816be27de9febd5c0ffba3dbd7d90f5c0709](https://github.com/therealstablegenius/blueback-gaming/commit/d216816be27de9febd5c0ffba3dbd7d90f5c0709); immutable baseline JS blob 5a3c18ace60acb434a0d1de9a5881fc0a7853334. Live [Courtroom](https://bluebackgaming.com/courtroom), redirects to /casino-floor/courtroom.html. Before: cloud browser screenshot (1363×936 viewport, GPU/physical display unknown): central lamp masks upper inscription/seal, gold type on pale wall, stylized faces and repetitive wood. Auto off, Wide, Next from EXAMINATION to TESTIMONY, Objection→OBJECTION_INTERRUPT, credibility 0→−1. No docket, sentences, wagers, credentials, production writes by the audit or purchases. Audio controls off, not listening. Source match is not proof of exact production release parity.

Candidate: move central pendant/light from y=6.2 to 7.6 m, in 9m ceiling room; same x/z, color/intensity, other lights and cameras. Four original batched box elements (two wall mounts, bronze frame, dark walnut substrate), sign plane 5mm clear of face. No external assets; reuse existing generated materials and original inscription; no new dependency. Source exact-delta test proves no rule/FSM/UX/account/backend changes. Two CPU tests passed, seven aspect ratios 0.46–2.15: conservative vertical NDC gap from −0.0824 to −0.1649 before; +0.0737 to +0.1474 after. This is geometric projection, not actual screenshot perception or accessibility conformance. Syntax check as ES module passed. CI paired Chromium baseline/candidate in low desktop/mobile and high desktop, reduced-motion, fixed seed, no external API/WS/media, screenshots and render/readback expected; pending until job result.

## Qualitative scoring — baseline, not AAA certification

Scale 0=absent, 1=broken, 2=primitive, 3=basic functional, 4=serviceable but visibly below target, 5=coherent indie, 6=polished indie, 7=high quality, 8=near-leading, 9=leading under comparable evidence, 10=above leader under comparable evidence. U=unverified; no averaging unknowns.

| Rubric | Baseline /10 | Evidence and deficit |
|---|---:|---|
| Material fidelity | 4 | authored repeating wood, marble, carpet; procedural 128/256 px textures; low uses baked vertex colors; high bump and roughness |
| Geometry/scale/environment | 4 | room millwork and seal readable but simplified, lamp occlusion |
| Lighting/indirect/reflections | 3 | source high synthetic float HDR, hemisphere + directional + 3 points; no physically solved GI, true scene reflections or dense contact shadows; low baked approximation |
| Character anatomy/motion | 3 | articulated head/arm primitives, no skeletal skinning, facial rig or lipsync |
| Camera/staging/FX | 4 | six authored shots; wide title obstructed; reduced motion source supported |
| Gameplay/input | 5 | working manual live Next/Objection, credibility; scripted classic choices; physical latency U |
| UI/legibility | 4 | text HUD and camera controls; in-scene sign weak, small/mobile touch unverified |
| Performance/scaling | U | source quality tiers and DPR cap only; physical FPS/load/peak memory U |
| Regression/polish | 4 | live narrow flow succeeds; candidate CPU 2/2, broad regression pending |

Industry references: [iCivics Argument Wars](https://ed.icivics.org/resources/game/210/argument-wars) browser/tablet case evidence, decision aid, glossary, English voiceover, Spanish edition; [Capcom Apollo Justice cross-examination manual](https://static.capcom.com/manuals/aaaj/AAAJ_DS_DMNL_EN.pdf#page=12) handheld press/evidence mechanics, stylistic reference only; [Epic Lumen GI/reflections](https://dev.epicgames.com/documentation/unreal-engine/lumen-global-illumination-and-reflections-in-unreal-engine) contemporary high-end rendering method reference, not same-platform quantitative test. No competing title was run under comparable hardware/settings. Across all metrics, quantitative outperforming/comparable = NONE VERIFIED.

| Metric | Benchmark status | Next reproducible check |
|---|---|---|
| Realistic materials, anatomy, motion, GI/reflection | below high-end technique target based on authored/source features, not measured title-v-title | identical close-up/wide images, production rig, calibrated probe/roughness; frame-budget validation |
| Gameplay depth/onboarding | below documented decision-support/evidence-selection breadth in classic mode only; KC docket not tested | inspect evidence-choice UX and distinct outcomes; glossary/help, maintain original rules |
| Camera/input feel and keyboard | U comparison; working narrow live flow | six cameras, next/objection/ruling, runtime and real input-to-display latency |
| Frame time/stability/load/memory | U | paired actual drawing buffers, median/p95/p99 RAF and real hardware, isolated load/peak memory |
| Desktop/mobile controls, navigation/accessibility | U comparison | reduced-motion, keyboard focus, touch target, viewport, screen-reader, physical mobile |
| Audio | U actual listening | gesture activation, narrator clarity/off, isolation; no synthetic listening claims |
| Save/recovery/network/multiplayer/reliability | U | controlled local fixtures, reconnect/resume/context restore, no private accounts |
| KC map fidelity, casino demo/receipt | N/A to this fictional courtroom room; tracked across portfolio | see coverage matrix |

Prioritize safe plaque/sightline proof first; next original character/hair/cloth meshes, camera-safe faces, calibrated lightmaps/probes and LOD; then onboarding/evidence UX in coordination with gameplay worker. Target stable 60 FPS (16.67 ms) on capable devices, no achieved claim. Reproduce CPU: export COURT_BASELINE_FILE pointing to exact pinned baseline; node --test deploy/test-courtroom-plaque.mjs. Browser: npm run build:casino, npm run test:release, npm run test:saas, node deploy/courtroom-plaque-pair.mjs with engine Playwright installed. Evidence from branch workflow artifact, no production route touched. Hold until exact candidate paired tests, screenshots, physical GPU/mobile, accessibility/audio, full live release safeguards and sync with stability worker are verified. See [portfolio matrix](portfolio.md).
