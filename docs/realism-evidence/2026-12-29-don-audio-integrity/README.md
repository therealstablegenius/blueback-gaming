# Realism rotation: recorded narration integrity and held candidate follow-up — 2026-12-29 CST

**Reserve evidence only. No release approval; no runtime, asset, map, account, payment, workflow or production changes.** Parent: isolated `the-don-production` at `1c87fde006311308057cfebc6186f38cb372e8e6`. Current inspected main: `958da5fbdb6e71c58cf9a2c241d584d047e04043`. Previous rotation: [Mind ground travel #495](https://github.com/therealstablegenius/blueback-gaming/pull/495), [coverage ledger at exact candidate head](https://github.com/therealstablegenius/blueback-gaming/blob/1b8dc8597bf18f75df21183e697c82398cfaf724/docs/realism-evidence/2026-12-29-mind-ground-travel/coverage.md). This audit is a separate documentation-only child to avoid changing the dedicated branch or competing with #389.

## THE DON — newly executed source-integrity checks

Read the isolated narration directory listing, manifest.json, scripts.json, reconciliation.json, narration-player.js and speech-envelope.js. Compare every recording row against GitHub's three independent data sets: isolated file SHA/size, source PR #105 changed-file SHA at `b29972b48883e69d31aa88e2a543b91ae6cc2338`, and the exact manifest and catalog key/file/voice tuple. In the isolated metadata check, verify that active timing falls within clip duration and active frame counts do not exceed total recorded frames. These checks ran on fetched JSON and source text in an in-memory JavaScript runtime; no media decoder or browser ran in this pass.

| Check | Observed result |
|---|---:|
| Catalog keys / unique keys | 230 / 230 |
| Manifest entries / files on isolated branch / reconciliation rows | 29 / 29 / 29 |
| Isolated SHA, size, manifest mapping, catalog mapping, timing-bound checks all pass | 29/29 |
| Source PR #105 original source path and blob SHA matches | 29/29 |
| Missing manifest files / unlisted MP3s | 0 / 0 |
| Installed binary bytes (GitHub directory metadata) | 2,932,060 |
| Sum of previously measured clip durations (metadata, not re-decoded) | 485.88 seconds |
| Static caption playback durations matching reconciliation | 9/9 |
| Fictional Don speech envelopes matching stored frame count, bounded amplitudes | 2/2, each 167 frames at 0.04 s |
| Manifest recorded on current main | 0 |
| Unrecorded authored cues on isolated branch | 201/230 |

Recorded: 27 narrator clips; two original fictional Don lines. Missing: 104 fictional Don, 88 coalition partner, nine narrator cues. Overall existing isolated coverage 12.61%; main's empty manifest is a **source finding only**, not a live audibility test. Preserve the current 29 source-matched recordings; no score imported. Prior reconciliation metadata flags 18 float-decoded positive sample peaks (maximum +1.44 dBFS), and the existing notes say player attenuation is applied where supported. This is a review queue, not a newly measured clipping diagnosis. Human acoustic/transcript review and physical-device playback remain outstanding; energy envelopes do not establish phoneme alignment. No new recording or voice identity claim. Next audio priority: check the availability of authorized exact matching original actor cues; independently decode and measure peak/headroom and actual audible media on desktop and touch before additional imports. Keep captions and fictional dialogue labels.

Links: [isolated manifest](https://github.com/therealstablegenius/blueback-gaming/blob/1c87fde006311308057cfebc6186f38cb372e8e6/public/the-don/narration/manifest.json), [catalog](https://github.com/therealstablegenius/blueback-gaming/blob/1c87fde006311308057cfebc6186f38cb372e8e6/public/the-don/narration/scripts.json), [reconciliation](https://github.com/therealstablegenius/blueback-gaming/blob/1c87fde006311308057cfebc6186f38cb372e8e6/public/the-don/narration/reconciliation.json), [original source PR #105](https://github.com/therealstablegenius/blueback-gaming/pull/105/files), [main manifest](https://github.com/therealstablegenius/blueback-gaming/blob/958da5fbdb6e71c58cf9a2c241d584d047e04043/public/the-don/narration/manifest.json). Existing isolated crate tier budgets 732/528/468 triangles were recorded in the parent commit, not rebenchmarked. Weathered rock child #389 remains held due to its documented browser blocker. No geometry or quality tier changes this pass.

## Previous rotation: now verified exact-head hosted CI result

Mind candidate #495, exact head `1b8dc8597bf18f75df21183e697c82398cfaf724`: [workflow 52468392985](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52468392985) completed **success**, including checkout at that SHA, syntax checks, native harness, integrated casino build, Playwright Chromium desktop plus emulated touch paired test, and artifact upload. Independently inspected hosted job log; these are tests run in that existing CI, not rerun locally in this pass. All four browser cases finished with no reported errors and pause/reset success. Walk retained the same displacement (145 units in one simulated second); blocked position held at (934, 1000). False stationary step events fell 2 → 0 on both desktop and touch, while unobstructed steps remained 2 on both. Native 39 assertions passed, walk/sprint speeds 145/230 units/s preserved, candidate step interval 55.1 units. Two original Canvas silhouettes; no copied assets. [Paired screenshot artifact](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52468392985/artifacts/18120974621) uploaded (1,084,298 bytes); individual images were not viewed during the present pass. No physical device, audio audibility, FPS, full campaign or release-quality claim. Existing standalone-source reconciliation and branded KC asset work remain separate holds. No merge/publish/deploy.

## Next rotation — Hooligan KC source decision

Main gallery/routing/source confirm Hooligan KC and Mind registered as browser preview distributions. The Hooligan main export is compiled Godot PCK/WASM. Metadata identifies the original `reserve/hooligan-kc-godot-20261228` project. Read original source against the metadata's pinned Git blob SHAs: `hk_cast_visual.gd` `15a785dc3f3d8520f6a065a613e32a6e078310a7`; `main_alley.gd` `92e1a392e1570490dfebd453c57550929b110816`; `assets/hk/README.md` `ef04288d4ad5f7fb8296864887e3832da62c5906`. All three match the current export's manifest. Existing cast detail function constructs four spheres (head, hands, hair); a follower has a primitive capsule torso, 1.65 m collider and 1.5 m visual capsule; the initial scene uses original fictional static boxes and uniform roughness .87. The asset README explicitly says no shared Blueback/AXIOM dependency is bundled and approved game art is a future replacement. Therefore imported KC heritage/architecture and original rigged cast are not demonstrated by this source; do not promise an existing real map or final models. Highest-impact next scoped candidate: original cast limb silhouettes, planted gait and consistent articulated joints within preserved collision envelope, or one measured River Market/West Bottoms-inspired original frontage with PBR and supported contact after original-source reconciliation. Coordinate separate Godot repo and any existing reserve edits before changing original code; never patch compiled export by hand. Require Godot import, all 13 scenario checks, paired matching-camera web/desktop/touch regressions, and no gameplay/save/input regression. No floor geometry, map or combat logic changes attempted.

## Inventory and coordination

Re-read current main `axiom0-casino/floor/universe.js`: 60 distinct door IDs and 60 distinct routes. These include course rooms and indices; not a count of playable or released independent games. Earlier full non-door, casino, support-mode and reserve ledger retained in [prior rotation](https://github.com/therealstablegenius/blueback-gaming/blob/1b8dc8597bf18f75df21183e697c82398cfaf724/docs/realism-evidence/2026-12-29-mind-ground-travel/coverage.md) and [isolated historical ledger](https://github.com/therealstablegenius/blueback-gaming/blob/1c87fde006311308057cfebc6186f38cb372e8e6/docs/realism-coverage.md). Main additionally has the saga folder with two main campaigns as previously audited in #395; Hooligan, Mind, Genine, Holler, Hells Half Acre, Scream and Slaughterhouse 9 source folders; none treated as extra doors based solely on folder naming. Stratusphere not confirmed by current door list; HEAVELL: The Veil confirmed, further series unverified. Read recent 30 open PR records; avoid duplicated casino QA #505/#504, street #502/#500, forklift #496/#503, civic #501, ST L #485 and existing Mind #495. No account/financial changes.

| Door ID | Title | Route |
|---|---|---|
| truth-ave | TRUTH AVE | `/casino-floor/truthave.html` |
| crossroads | CROSSROADS: THE NINTH FREQUENCY | `/crossroads` |
| level-zero | LEVEL ZERO: THE VEILED ARCHITECT | `/level-zero` |
| institute | BLUEBACK INSTITUTE | `/institute` |
| anatomy | THE HUMAN BODY | `/anatomy` |
| operating-room | OPERATING ROOM | `/operating-room` |
| ekg | EKG LAB | `/ekg` |
| slaughterhaus-8 | SLAUGHTERHAUS 8: THE EIGHTH DOOR | `/slaughterhaus-8` |
| alone | ALONE | `/alone` |
| magic-girl-black | MAGIC GIRL BLACK | `/magic-girl-black` |
| doobeflunkin | MR. DOOBEFLUNKIN | `/doobeflunkin` |
| kc-3d | KANSAS CITY IN 3D | `/kc-3d` |
| mall | THE HOWARD MALL | `/mall` |
| queen | INFINITE QUEEN | `/infinite-queen` |
| prospect | PROSPECT | `/prospect` |
| paseo | PASEO | `/paseo` |
| keeper | KEEPER OF THE RAGE | `/keeper-of-the-rage` |
| she-devil | SHE DEVIL | `/she-devil` |
| heist | BLUEBACK HEIST | `/heist` |
| arena | KILLA CITY ARENA | `/killa-city` |
| ales | ALES CIRCLE | `/ales-circle` |
| badly | BADLY BROKEN | `/badly-broken` |
| heavell | HEAVELL: THE VEIL | `/heavell` |
| stlnights | SHOW ME THE DARK | `/stl-nights` |
| wicked | WICKED CRICKET | `/wicked-cricket` |
| salt1 | BLACK SALT | `/black-salt` |
| salt2 | BLACK SALT: THE DARKER CUT | `/black-salt-2` |
| salt3 | BLACK SALT: NO NAME LEFT | `/black-salt-3` |
| underground | THE UNDERGROUND | `/underground` |
| courtroom | COURTROOM | `/courtroom` |
| dungeon | DUNGEON CHAMBER | `/dungeon` |
| prison-sim | PRISON BLOCK | `/prison-sim` |
| prison-werewolf | PRISON BREAKOUT | `/prison-werewolf` |
| last-exit | THE LAST EXIT | `/last-exit` |
| cave-world | THE CATHEDRALS | `/cave-world` |
| cave-kit | CAVE EXPEDITION | `/cave-kit` |
| i70 | I-70 ACROSS MISSOURI | `/i70` |
| drag | DRAG HOWARD AGAINST THE WORLD | `/drag` |
| train | SHOW-ME BULLET | `/train` |
| diesel | START YO DIESEL | `/start-yo-diesel` |
| sky-run | SKY RUN | `/sky-run` |
| estates | BLUEBACK ESTATES | `/estates` |
| fleet | GULF FLEET | `/fleet` |
| river-run | RIVER RUN | `/river-run` |
| dive | OZARK DEEP | `/dive` |
| sunken-town | THE SUNKEN TOWN | `/casino-floor/sunken-town.html` |
| crossing | THE LONG SWIM | `/crossing` |
| stl | THE RIVER LEDGER | `/st-louis` |
| como | THE ASH LEDGER | `/columbia` |
| jc | THE WALLS LEDGER | `/jefferson-city` |
| london | WEREWOLF IN LONDON | `/london` |
| dubai | WEREWOLF IN DUBAI | `/dubai` |
| cape-town | WEREWOLF IN CAPE TOWN | `/cape-town` |
| tokyo | WEREWOLF IN TOKYO | `/tokyo` |
| anchorage | WEREWOLF IN ANCHORAGE | `/anchorage` |
| werewolf | EVERY WEREWOLF | `/werewolf` |
| oracle-city | THE ORACLE CITY | `/casino-floor/#/walk` |
| chess | PINNACLE CHESS | `/casino-floor/#/chess` |
| tables | EVERY TABLE | `/#rooms` |
| slots | THE SLOTS | `/slots.html` |

AXIOM config lists seven assets × low/medium/high tiers; engine README records WebGL2-tested pipeline with KTX2/Meshopt, calibration rig, IK and streaming; game-specific import is necessary and native WebGPU/physical GPU testing remains limited. Reviewed staged asset manifest; no new external acquisitions, imports, purchases, or license claims this pass. Existing reserve civilian aerospace work #322 (NASA LRO scoped education/information asset, not commercial use) and #435 (pinned Astronomia MIT lunar illumination code) stay separate; no override of their eligibility constraints.

## Execution and freeze gate

Local workspace connection failed before command execution; no local shell/Godot/FFmpeg/browser, before/after scene renders, actual hardware sound or frame times ran here. Remote GitHub read access permitted the source-data checks above and observation of the already completed exact-head Mind CI. No game code improvement claimed in this audit. Before creating this documentation-only child, inspected all six workflow definitions on isolated Don parent and 24 on main. Direct deployment push triggers are main-only (Azure additionally builds azure-* but deploy job explicitly requires main); Don release gate matches the-don-release, not this branch. No matching deployment push trigger for this child; no dispatch, main push, production upload, publishing or merge requested. Scheduled workflows are independent and unmodified. Next title remains Hooligan KC once the execution environment is available, followed by the oldest uncovered portfolio title and approved Don narration review.
