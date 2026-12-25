# Blueback Gaming realism coverage ledger — 2026-12-25 CST, The Howard Mall mezzanine guards

Previous ledger: [The Things We Keep floor finishes](https://github.com/therealstablegenius/blueback-gaming/tree/realism/keep-floor-finishes-20261225-1347/docs/realism-evidence/2026-12-25-keep-floor-finishes). Inspected exact main `225089555be863f1907f21e2eca3c14a0fb3566c`, lobby/gallery, `src/site-assets.ts`, build allowlist, universe door export, reserve PLAN, relevant Mall modules, graphics Mall branches, open PRs, AXIOM renderer/quality asset configuration and fixed-point module, and isolated THE DON `3c733e5f91278e55f8f64594b7575380b902d237` (31 ahead/281 behind main; no competing edits). Main #186 Domino practice room inspector is merged; #187 St. Louis public river gauge is open. Current Mall grounding/desktop branches were inspected, no modification to their crowd/LOD/shelf/shading work. No production checks or changes.

## Coverage rotation

Status: **Q** = source/gateway confirmed, realism baseline and local play check queued, not modified by this pass. **C** = verified isolated candidate on the indicated branch, release not approved. **I** = index/component; test independently if interactive, not a separate title. Prior workers' draft candidates are context, not our verification or releases.

| Door ID | Title | Source route | This pass / next check |
|---|---|---|---|
| truth-ave | TRUTH AVE | `/casino-floor/truthave.html` | **C (prior pass)** — `realism/truth-family-gait-20261225-0547`: 1,440/1,440 whole-body floating samples → 0/1,440 unsupported gait poses; 11-bone procedural family rigs; 2,880 actual deformed sole samples, max support drift 0.763 mm at tested 120 Hz; corrected reverse-facing group direction. 9/9 CityLife tests; nested 51/51; desktop/touch fixture passed. Full city/every alias, dense crowd and hardware still HOLD. [Evidence](https://github.com/therealstablegenius/blueback-gaming/tree/realism/truth-family-gait-20261225-0547/docs/realism-evidence/2026-12-25-truth-family-gait). |
| kc-3d | KANSAS CITY IN 3D | `/kc-3d` | **C (prior pass)** — `realism/kc3d-apex-ducts-20261225-0647`: original opt-in four closed shrouds, 256 → 0 welded boundary edges; same rotor and envelope; high 11,488 → 14,816 visible triangles, mobile 11,488 → 9,824, same 27 visible aircraft meshes. Six paired geometry/pose regressions, parent and candidate six existing aero groups each; four local software-WebGL keyboard/touch flight fixtures. Full city/device/CI gates held. |
| mall | THE HOWARD MALL | `/mall` | **C (current)** — `realism/mall-mezzanine-20261225-1447`: existing fictional second-story mezzanine visual guard height 0.605→1.10 m, longitudinal uncovered length 8→0 m (both sides), 400 unsupported guard parts→0, 400→200 box instances / 4,800→2,400 guard triangles. 100 slab positions untouched; all other instanced box transforms/materials match per tier. Two paired CPU geometry groups, two existing Mall rule groups per revision, four architecture-only Three WebGL snapshots, four real-page keyboard/touch/elevator/receipt-panel sessions with rendering explicitly held. Full-page baseline renderer crashed; continuous play, full build/CI/device/speaker checks HOLD. Shopper gait queued; shared crowd graphics branch untouched. [Evidence](README.md). |
| queen | INFINITE QUEEN | `/infinite-queen` | Q — Inspect character equipment fit and locomotion. |
| prospect | PROSPECT | `/prospect` | Q — Inspect crew/vehicle scale and contact. |
| paseo | PASEO | `/paseo` | Q — Inspect date NPC face/gesture. |
| keeper | KEEPER OF THE RAGE | `/keeper-of-the-rage` | **C (prior pass)** — `realism/keeper-flight-20261225-0447`: 3D airborne gait cycle stops; velocity-driven tuck/landing poses; drawn fallback articulated knees and zero airborne walk; 5 focused test groups, 8 existing regression groups (81 winning runs plus narration/routing checks). See [prior evidence](https://github.com/therealstablegenius/blueback-gaming/tree/realism/keeper-flight-20261225-0447/docs/realism-evidence/2026-12-25-keeper-air-pose). Release hold. |
| she-devil | SHE DEVIL | `/she-devil` | Q — Graphics PR #162 lighting/weather merged in main `3689671`; avoid duplicating. |
| heist | BLUEBACK HEIST | `/heist` | Q — Inspect environment material/contact, not mission changes. |
| arena | KILLA CITY ARENA | `/killa-city` | **C (prior pass)** — `realism/arena-post-top-20261225-0747`: 8 original closed metal heads/16 downward panes; 16→3 mesh batches; high 352→2016 triangles, low 352→1312; 6/6 paired CPU groups, existing 2/2 parent and candidate, 4/4 actual local solo desktop/touch WebGL sessions. Same lamp light values, collision, state, audio and input; [evidence](https://github.com/therealstablegenius/blueback-gaming/tree/realism/arena-post-top-20261225-0747/docs/realism-evidence/2026-12-25-arena-post-top). Hardware/full release HOLD. Rig/contact still queued; #127/#137 untouched. |
| ales | ALES CIRCLE | `/ales-circle` | Q — Measure title-specific realism before scoped improvement. |
| badly | BADLY BROKEN | `/badly-broken` | Q — Measure title-specific realism before scoped improvement. |
| heavell | HEAVELL: THE VEIL | `/heavell` | **C (prior, Home / chapter 1)** — `realism/heavell-home-contact-20261225-1247`: 4 unsupported seats, 0.418 m bare gap → all 16 legs seated to existing rug and all 32 supports to seat within 0.000001 m; +1 draw, +384 triangles in each tested quality, 0 new textures. Focused 2/6 → 6/6; core 10/10 each; four paired actual local start/move/pause/re-enter software-WebGL desktop/touch sessions. [Evidence](https://github.com/therealstablegenius/blueback-gaming/tree/realism/heavell-home-contact-20261225-1247/docs/realism-evidence/2026-12-25-heavell-chair-contact). No release or hardware FPS claim; creature anatomy and remaining environment still queued. |
| stlnights | SHOW ME THE DARK | `/stl-nights` | Q — Graphics #114 held; new reserve episodes through 11 on current main; inspect story-specific character motion. |
| wicked | WICKED CRICKET | `/wicked-cricket` | Q — Measure title-specific realism before scoped improvement. |
| salt1 | BLACK SALT | `/black-salt` | Q — Measure title-specific realism before scoped improvement. |
| salt2 | BLACK SALT: THE DARKER CUT | `/black-salt-2` | Q — Measure title-specific realism before scoped improvement. |
| salt3 | BLACK SALT: NO NAME LEFT | `/black-salt-3` | Q — Measure title-specific realism before scoped improvement. |
| underground | THE UNDERGROUND | `/underground` | Q — Measure title-specific realism before scoped improvement. |
| courtroom | COURTROOM | `/courtroom` | Q — Measure title-specific realism before scoped improvement. |
| dungeon | DUNGEON CHAMBER | `/dungeon` | Q — Measure title-specific realism before scoped improvement. |
| prison-sim | PRISON BLOCK | `/prison-sim` | Q — Measure title-specific realism before scoped improvement. |
| prison-werewolf | PRISON BREAKOUT | `/prison-werewolf` | Q — Measure title-specific realism before scoped improvement. |
| last-exit | THE LAST EXIT | `/last-exit` | Q — Measure title-specific realism before scoped improvement. |
| cave-world | THE CATHEDRALS | `/cave-world` | Q — Measure title-specific realism before scoped improvement. |
| cave-kit | CAVE EXPEDITION | `/cave-kit` | Q — Measure title-specific realism before scoped improvement. |
| i70 | I-70 ACROSS MISSOURI | `/i70` | **C (prior pass)** — `realism/i70-snowbank-normals-20261225-0947`: 42,840 normal probes, mean angular error 1.447° → 0°, maximum 23.323° → 0° versus actual indexed triangles; identical position/color/index SHA-256, 2,420 vertices / 3,840 triangles / one bank mesh, 121 visible rows + two non-rendered neighbor rows. Scoped normals, edge persistence, snow/bridge/thaw regressions and paired software-WebGL camera captures. [Evidence](https://github.com/therealstablegenius/blueback-gaming/tree/realism/i70-snowbank-normals-20261225-0947/docs/realism-evidence/2026-12-25-i70-bank-normals). Full release/hardware HOLD. #96/#125/#177 and civic route worker untouched. |
| drag | DRAG HOWARD AGAINST THE WORLD | `/drag` | Q — Measure title-specific realism before scoped improvement. |
| train | SHOW-ME BULLET | `/train` | Q — Graphics #151 held; avoid headlight work. |
| diesel | START YO DIESEL | `/start-yo-diesel` | Q — Measure title-specific realism before scoped improvement. |
| sky-run | SKY RUN | `/sky-run` | Q — Measure title-specific realism before scoped improvement. |
| estates | BLUEBACK ESTATES | `/estates` | **C (prior pass, airfield prop)** — `realism/estates-windcone-20261225-1147`: reversed cone (0 m throat, 1.10 m distal opening) → original correct tapered open 0.90 m throat, 0.26 m trailing opening, 3.75 m cloth length and cardinal downwind directions. Retained mast/runway/collision; 10→252/368/592 prop tris (low/medium/high), 1→3 draws, no textures. 4/4 scoped CPU groups, four paired actual buildEstate desktop/touch scene fixtures; full-page baseline Chromium crashed before candidate play, mobile fixture timing increased; release HOLD. Independent #149 courtyard work untouched; horse/rider contact still queued. [Evidence](https://github.com/therealstablegenius/blueback-gaming/tree/realism/estates-windcone-20261225-1147/docs/realism-evidence/2026-12-25-estates-windcone). |
| fleet | GULF FLEET | `/fleet` | Q — draft #163 owns chart/hull silhouettes; avoid duplication. |
| river-run | RIVER RUN | `/river-run` | Q — Measure title-specific realism before scoped improvement. |
| dive | OZARK DEEP | `/dive` | Q — Graphics #147 particle candidate held; inspect animal motion separately. |
| sunken-town | THE SUNKEN TOWN | `/casino-floor/sunken-town.html` | Q — Measure title-specific realism before scoped improvement. |
| crossing | THE LONG SWIM | `/crossing` | Q — #164 alternating swimmer stroke / reduced motion; avoid overlap. |
| stl | THE RIVER LEDGER | `/st-louis` | Q — Measure title-specific realism before scoped improvement. |
| como | THE ASH LEDGER | `/columbia` | Q — Measure title-specific realism before scoped improvement. |
| jc | THE WALLS LEDGER | `/jefferson-city` | Q — Measure title-specific realism before scoped improvement. |
| london | WEREWOLF IN LONDON | `/london` | **C (prior pass, Nightmare 5 scene)** — `realism/london-cart-contact-20261225-1047`: original mobile barbecue cart body 0.40 m above its flat ground, 0 → four 0.60 m wheels seated at measured visible ground (all eight desktop/touch wheel probes <0.001 m absolute gap); +3 instance draw calls / +584 triangles, no textures/changes to rules or collider. CPU London 1/4 baseline → 4/4; the four tour profiles each 4/4 unchanged; actual local desktop/touch start, movement, pause/resume, scene build/clear, camera captures. [Evidence](https://github.com/therealstablegenius/blueback-gaming/tree/realism/london-cart-contact-20261225-1047/docs/realism-evidence/2026-12-25-london-cart-contact). HOLD for full build, release, hardware and other nightmare scenes. |
| dubai | WEREWOLF IN DUBAI | `/dubai` | Q — Measure title-specific realism before scoped improvement. |
| cape-town | WEREWOLF IN CAPE TOWN | `/cape-town` | Q — Measure title-specific realism before scoped improvement. |
| tokyo | WEREWOLF IN TOKYO | `/tokyo` | Q — Measure title-specific realism before scoped improvement. |
| anchorage | WEREWOLF IN ANCHORAGE | `/anchorage` | Q — Measure title-specific realism before scoped improvement. |
| werewolf | EVERY WEREWOLF | `/werewolf` | I — Measure title-specific realism before scoped improvement. |
| oracle-city | THE ORACLE CITY | `/casino-floor/#/walk` | Q — Graphics #113, #145 held; do not overlap skyline/Sanctum. |
| chess | PINNACLE CHESS | `/casino-floor/#/chess` | Q — Measure title-specific realism before scoped improvement. |
| tables | EVERY TABLE | `/#rooms` | I — Index; individual table rows below. |
| slots | THE SLOTS | `/slots.html` | Q — Five standalone cabinets; presentation-only, no payouts. |

## Main gallery additions, isolated development and supporting modes
| Title or component | Source route / source path | Status |
|---|---|---|
| THE DON: Warrior in the Garden, 9 chapters, two roles | `/the-don`, isolated `the-don-production` | **C (previous pass)** — `the-don-production` @ `3c733e5f...`: 0 → 29 original recordings (29/230 cues); 2 energy-linked check-ins; 93 → 96 scoped Node checks. See isolated README for prior browser/waveform evidence. 201 cues remain; isolated head unchanged on this pass. |
| THE DON vehicle operations | `/the-don/mobility.html` | I/Q — main/arsenal and PR #108, don't compete |
| THE DON Director Cam | `/the-don/director-cam.html` | I/Q — separate main component |
| THE DON Skyshield | `/the-don/skyshield.html` | I/Q — separate main component |
| THE DON Living Garden | `/the-don/garden.html` | I/Q — separate main component |
| GENINE | `/genine`, `public/genine/index.html` | **C (prior character + prior environment)** — `realism/genine-half-kneel-20261225-0247` @ `2b595940b6bb0d55801200997c434d7e972cff99`: 1,177/1,212 → 0/1,212 floor-contact failures (>5 mm penetration or hover); all 14 authored kneeling cues at two camera aspects 28 failures → 0; 23/23 Genine Node groups. Browser/CI/release on HOLD. Existing warning, routes, story/dialogue, vehicles, audio intact. Evidence: [prior branch](https://github.com/therealstablegenius/blueback-gaming/tree/realism/genine-half-kneel-20261225-0247/docs/realism-evidence/2026-12-25-genine-half-kneel).  Prior independent branch `realism/genine-road-orm-20261225-0847`: 0→3 complete packed ORM-source material sets (asphalt/brick/sidewalk; full desktop, roughness-only coarse-pointer tier), 20→24 scoped Node groups, same exact paired street mesh/camera, 632→632 desktop and 580→580 touch draws, desktop/touch game smoke plus missing-ORM and canvas fallback. See [evidence](https://github.com/therealstablegenius/blueback-gaming/tree/realism/genine-road-orm-20261225-0847/docs/realism-evidence/2026-12-25-genine); full release HOLD. Prior cast candidate neither overwritten nor merged. |
| Slaughterhouse 9 | `/slaughterhouse9`, `public/slaughterhouse9/index.html` | **C (prior pass), Act II Ram Gate** — `realism/sh9-ram-gait-20261225-0347`: 598 → 0 / 1,210 supporting poses below floor by more than 15 mm; 2,460 continuous planted intervals max drift 1.78e-15 m (CPU mesh/IK coordinates); 12 scoped tests passed. Act I and hub regressions passed; III–IX scheduled, tiger legacy preserved; browser/mobile + CI hold. Evidence: [prior branch](https://github.com/therealstablegenius/blueback-gaming/tree/realism/sh9-ram-gait-20261225-0347/docs/realism-evidence/2026-12-25-sh9-ram-gait). |
| The Things We Keep | `/the-things-we-keep` | **C (prior pass)** — `realism/keep-floor-finishes-20261225-1347`: current main's actual side-on 3D rebuild, 13 houses. Wrong room finish 21/53 solid room fragments → 0/53 (323.1 → 0 m); 802.5 m intact, hole retained; 0.30 m tile and 0.14 m board courses, PBR roughness by intended floor. 14→27 total slabs / 168→324 floor tris across all 13; actual touch camera 57→58 calls, 5,556→5,568 triangles. 5/5 existing groups per revision (26 complete tape runs), three new groups, 51/51 nested checks. Touch single-frame pair and four controlled non-WebGL fallback browser sessions. Continuous 3D/desktop browser renderer crashed on baseline, hardware/full build/CI HOLD. [Evidence](https://github.com/therealstablegenius/blueback-gaming/tree/realism/keep-floor-finishes-20261225-1347/docs/realism-evidence/2026-12-25-keep-floor-finishes). |
| In the Margin | root `in-the-margin/`; lobby external link | Q — source and new reserve expeditions confirmed; separate routing/release still not verified |
| Chroma Toxic Causeway | `/causeway` | I/Q — #157 candidate metric deck; do not overlap |
| Oracle Hallway / Sanctum / Casino Hall / Amphitheater | `/casino-floor/#/hallway`, `#/walk`, floor scene modules | I/Q — existing #120/#145 and related graphics branches; no duplicated work |
| Truth Ave playable canonical 3D | `/truth-ave`, `/casino-floor/truth-ave.html`; gallery `truthave.html` | Q — separate entry aliases, not another game |
| Werewolf London Nine Nightmares | `london-nightmare.js`, `london-nightmare-core.js` | I/Q — nine optional nightmare scenes within London title; inspect all distinct scenes |
| Mandingo Wave Radio | `/mandingo-wave-radio` | I — standalone audio player, not game; excluded from edits |
| NPC reactions / flight / tour / map | KC 3D tabs and supporting routes | I/Q — coordinate civic-map and graphics, no duplicative changes |
| Reserve episodes | `reserve/show-me-the-dark/`, `reserve/truth-ave/`, other PLAN folders | Q — current reserve PLAN 32/1,000 built and 0 released; Truth through 14, Show Me the Dark Night 11, Tokyo night 2, Infinite Queen challenge 13, HEAVELL side trial 4, In the Margin expedition 3 and other series entries; source reserve only, not assumed live. |
| Stratusphere / Mandingo Stratusphere | name searched against inspected gallery/router/build and current relevant branches | Not confirmed — no separate route/source evidence in inspected inventory; do not assume |
| Other Heavell series titles (Hellaven etc.) | The Veil confirmed in `heavell-core.js`; others not confirmed | Not confirmed — do not create replacement |

## Individual casino titles/modes (presentation only; no transaction, RNG, payout, peer-pay, wallet, ledger or account edits)
| Game | Source mode/route | Status |
|---|---|---|
| Classic 777 | `/cabinet?mode=classic` | Q — #144 cabinet controls draft; avoid duplicate |
| Five Reels single line | `/cabinet?mode=single` | Q |
| Five Reels five lines | `/cabinet?mode=five` | Q |
| Blueback Royale | `/cabinet?mode=royale` | Q |
| Standalone five cabinets | `/slots.html` | Q — separate runtime |
| Orbital Slots | `/orbital.html` | Q |
| Oracle Classic floor | `/casino-floor/#/floor` | Q |
| Silver Solitaire | `portal/solitaire/index.html` | Q — #131 gesture hold, single-player/system/friend mode recheck |
| Solitaire | `/room?game=solitaire` | Q — separate room rules and practice |
| Blackjack | `/room?game=blackjack` | Q |
| Five-card draw Poker | `/room?game=poker` | Q |
| Baccarat | `/room?game=baccarat` | Q |
| Dominoes | `/room?game=dominoes` | Q — main #186 public chain inspector merged, independent realism check not executed. |
| Dominoes Classic / All Fives floor | `/casino-floor/#/dominoes` | Q — #146 pips hold |
| Roulette | `/room?game=roulette` | Q |
| Tunk | `/room?game=tunk` | Q — #116 held |
| Pitty Pat | `/room?game=pitty-pat` | Q — #116 held |
| 777 Duel | `/room?game=slots` | Q |
| Craps | `/room?game=craps` | Q |
| Spades | `/room?game=spades` | Q |
| Bid Whist | `/room?game=bid-whist` | Q |
| Texas Hold'em | `/room?game=holdem` | Q |
| Three Card Poker | `/room?game=three-card` | Q — #110 held |
| Pai Gow Poker | `/room?game=pai-gow` | Q — #110 held |
| Video Poker | `/room?game=video-poker` | Q |
| Bingo | `/room?game=bingo` | Q — #111 held |
| Trucker Bingo | `/room?game=trucker-bingo` | Q — #111 held |

## Rotation decisions and handoff

- THE DON (isolated unchanged): 29 recordings from approved original audio candidate; 201 remaining cues and additional speech/geometry work. Preserve `the-don-production` without competing code.
- GENINE: half-kneel contact candidate @ `2b595940b6bb0d55801200997c434d7e972cff99` (browser/CI hold from that pass). Slaughterhouse 9: Act II Ram Gate hooves candidate @ `89714d79e2527995f92eeb547753bf6596f894ab` (browser/CI hold from that pass). No prior branch changed.
- Previous Keeper airborne character silhouette candidate at `a45fa6403bcc2f5269c4f04e32de787f78a66f75`. Prior milestone: Truth Ave family pedestrian contact, scale, articulation and facing in `city-life.js`; no GIS, path coordinates, shared crowd/runner rig, missions, dialogue, payment or audio changes. Paired CPU/WebGL evidence in README. Shared entry aliases (London and other relay cities) require their full game gate.
- Prior planned rotation: I-70, London, Estates, Heavell (coordinate GIS/graphics). Recheck The Things We Keep staged changes and Arena rig/contact independently. Aerospace: satellite.js 7.2.0 pinned source-only transforms passed four numerical groups and strict-CSP smoke; package tarball, full SGP4/WASM and dependency/security review remain pending before import. At this pass main fixed-point module has been revised; 4/4 signed multiply/divide combinations now pass. Broad trig sweep still fails (max error 0.52404), integration HOLD; see latest evidence. Keep THE DON dedicated narration separate.
- Coordinate held #167 Cathedral Cave minerals, #165 Sky Run work lamp, #164 Long Swim, #163 Gulf Fleet, #161 WebGPU, #157 Causeway, #151 train, #149 Estates, #147 Ozark, #146 dominoes, #145 Oracle, #144 cabinet, #138 London facade, #137 Arena HUD, #108 DON vehicles, #107 DON characters, #105 DON original audio. Radio outside scope. No merge or deploy. Read newest `realism/*` evidence ledger and dedicated DON ledger next pass.

- Previous pass: Arena original metal housing and seated optical panes only. Paired game screenshots, recorded source checks, existing regressions, provenance and numerical aerospace review in README. No GIS, account or shared engine changes; no third-party code/assets ingested into gameplay. No main merge/deploy.

- Previous pass: GENINE environment revisit addresses an independent verified missing material channel defect, without competing with earlier character work. Next **I-70** (oldest planned target), then London, Estates, Heavell, other queued games; give unvisited titles priority. Use separate branch and preserve all existing held candidates. NASA catalog [GMAT R2026](https://software.nasa.gov/software/GSC-19640-1) reviewed as an open-source mission analysis candidate, exact distribution license/dependencies unresolved. Prior satellite.js review is not duplicated; no code imported and no asset redistribution in this pass. Prior Q32.32 signed arithmetic defect remains integration blocker. Schedule isolated civilian SDK evaluation after engine coordination. Keep dedicated DON audio and character work separate.

- **Prior pass: I-70** — original geometry and Lambert snow shader retained; local road scenery light now follows true snowbank triangles and does not change at streaming boundaries. Next **London**, then Estates, Heavell, other queued games. Coordinate London facade #138 and current GIS/crossing work; favor independent verified defect. Recheck actual new titles and prior isolated candidates each pass. Aerospace source review: NASA-AMMOS 3DTilesRendererJS v0.5.5 pinned `11d084ce0038a0a79fc86db747dd36e4086ed5ae`, Apache-2.0; Three peer range includes r170, actual runtime compatibility/dependency licenses and security not verified, no import, assets or provider access. No changes to THE DON, main, production, payments or unrelated resources. Continue authorized original narration reconciliation on the isolated DON branch separately.

- **Previous pass: London** — original cart undercarriage in Night 5 only, no changes to facade #138, creature/claw branch or the civic map. Shared nightmare module is gated to London, preserving other tour city art; their CPU fixtures pass. Next **BLUEBACK ESTATES** (horse/rider contact and gait, coordinate existing #149 night lighting), then **HEAVELL: THE VEIL**, then oldest unverified doors/modes. Review pending release evidence before integrating any prior branches. Astronomy Engine v2.1.19 (MIT, pinned `61dc07020aaa6885d2c7f688a4d82beaf6edb9ef`) source-only evaluation: 4/4 numerical fixtures; no code imported into game, package/browser/security review held. Continue the dedicated THE DON branch without competing code; no release authorization exercised.


- **Prior pass: Blueback Estates** — measured backwards civilian windsock independently of horse rig and courtyard #149. FAA AC 150/5345-27F factual scale; original cloth and metal primitive assets, JetCore simulated wind visual only. Full page crash before candidate game interaction means HOLD; exact full-build/CI and physical-device checks unrun. Pair fixture screenshots and geometry regressions passed. JSBSim 1.3.3 pin `66f7fafc07fe13e7ede9db20873030fed2881713` reviewed (upstream LGPL 2.1, atmosphere file notice LGPL 2-or-later; full SPDX and linking compliance review outstanding, no source import). NASA NESC atmospheric/orbital checks candidate; no assets acquired for redistribution. **Next: HEAVELL: THE VEIL** (original 36-chapter canon, side trials in reserve), then oldest unvisited game. Keep THE DON's 201 remaining recordings and character work on its dedicated branch; do not create competing code; return to horse/rider movement after resolving full-page harness. No main merge/deploy.

- **Prior pass: HEAVELL: THE VEIL** — measured missing chair underframes in original chapter 1 interior; independently verified all supports' metric contact; preserved seat silhouettes, dark wood material, lighting, existing game logic and map. No new external asset in game. Existing `heavell` branch is an older baseline; no active Heavell PR found. Local actual entry checks and paired diagnostic images in README. NASA DSN 70 m dish GLB downloaded for evaluation only, exact blob SHA reproduced; rights/marking and metric/LOD gates prevent redistribution yet. NASA Open MCT 4.3.1 Apache-2.0 exact source/license reviewed, no imported dependency. Next **THE HOWARD MALL** (shopper gait/floor contact; verify before editing), then INFINITE QUEEN / PASEO and other unvisited titles. Dedicated THE DON remains at 29/230 original cues; 201 pending, no competing branch. No release authorization exercised.


- **Prior pass: The Things We Keep** — newly rebuilt main made room finish assignment an independent high-impact environment defect. Material/metric UV layer only; no author text, story, rules, save, audio, geography, casino, controls, campaign, or shared rig/engine changes. The prior planned Mall pass is next; then Infinite Queen, Paseo and remaining oldest unvisited titles. Keep the isolated DON's 29/230 approved original recordings and 201 missing cues under its existing branch; no competing work. GeographicLib geodesic v2.2.0 pinned source, MIT, four source-only numerical groups passed, no imported package or in-game adapter; see README. No new cleared spaceflight visual asset and no SpaceX ingestion; earlier NASA dish and aerospace dependency review gates remain held. No merge or deploy.



- **Current pass: The Howard Mall** — original stone and brass balustrade corrected on both quality modes, no changes to physics, floor plan, shopper, one-clerk, plot, audio, controls or campaign. 0.605 → 1.10 m high and 8 → 0 m missing guard extent; existing 100 slab instances and other box transforms/materials remain intact. Source-only NASA NAIF SPICE N0067 review: custom NAIF rules permit incorporating required components in commercial tools with restrictions; unmodified Toolkit mirroring requires written clearance, kernel rights differ by provider. No code or kernels imported, CSP/WASM packaging, dependencies, security and numerical ephemeris checks pending. Latest main fixed-point signed arithmetic gate repaired (4/4), trig sweep fails by 0.52404 at cardinal angles; hold civilian SDK integration, do not overlap engine owner's work. Next **INFINITE QUEEN**, then PASEO / other unvisited games; revisit Mall gait separately with graphics owner. Dedicated THE DON remains 29/230 original recorded cues; 201 pending, no new branch or competing edits. Main, release and production untouched.
