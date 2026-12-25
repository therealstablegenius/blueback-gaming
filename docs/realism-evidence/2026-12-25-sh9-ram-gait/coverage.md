# Blueback Gaming realism coverage ledger — 2026-12-25 CST, Slaughterhouse 9 rotation

Previous ledger: `docs/realism-evidence/2026-12-25-genine-half-kneel/coverage.md` on `realism/genine-half-kneel-20261225-0247` @ `2b595940b6bb0d55801200997c434d7e972cff99`; original on `the-don-production` @ `3c733e5f91278e55f8f64594b7575380b902d237`. Inspected/current feature baseline: main `bbaa64259879e97f4161a703fd92c403aa9968e1` (one commit beyond prior baseline: civic/map work, no Slaughterhouse 9 files). Rechecked main gallery `public/index.html`, `src/site-assets.ts`, `deploy/build-casino.mjs`, `axiom0-casino/floor/universe.js` (50 door records), actual Slaughterhouse 9 act/route/release modules and hub tests. Source gate at this date opens Acts I and II; III–IX are present in source but scheduled, not asserted live. Main gallery/source inventory is not proof of live production playability. Reviewed 43 open PRs incl. new #164 Crossing stroke; no SH9-specific open candidate or branch found. No production or account activity.

## Coverage rotation

Status: **Q** = source/gateway confirmed, realism baseline and local play check queued, not modified by this pass. **C** = verified isolated candidate on the indicated branch, release not approved. **I** = index/component; test independently if interactive, not a separate title. Prior workers' draft candidates are context, not our verification or releases.

| Door ID | Title | Source route | This pass / next check |
|---|---|---|---|
| truth-ave | TRUTH AVE | `/casino-floor/truthave.html` | Q — Inspect NPC gait and camera; coordinate truth/civic workers. |
| kc-3d | KANSAS CITY IN 3D | `/kc-3d` | Q — Coordinate civic GIS and shared motion; compare NPC walking/vehicle contact. |
| mall | THE HOWARD MALL | `/mall` | Q — Inspect human interaction and shopper gait. |
| queen | INFINITE QUEEN | `/infinite-queen` | Q — Inspect character equipment fit and locomotion. |
| prospect | PROSPECT | `/prospect` | Q — Inspect crew/vehicle scale and contact. |
| paseo | PASEO | `/paseo` | Q — Inspect date NPC face/gesture. |
| keeper | KEEPER OF THE RAGE | `/keeper-of-the-rage` | Q — New title, NEXT — inspect authored character/readability or contact before a scoped improvement. |
| she-devil | SHE DEVIL | `/she-devil` | Q — Graphics PR #162 lighting/weather merged in main `3689671`; avoid duplicating. |
| heist | BLUEBACK HEIST | `/heist` | Q — Inspect environment material/contact, not mission changes. |
| arena | KILLA CITY ARENA | `/killa-city` | Q — Graphics PR #127 touch recovery held; inspect rig/foot contact independently. |
| ales | ALES CIRCLE | `/ales-circle` | Q — Measure title-specific realism before scoped improvement. |
| badly | BADLY BROKEN | `/badly-broken` | Q — Measure title-specific realism before scoped improvement. |
| heavell | HEAVELL: THE VEIL | `/heavell` | Q — Only The Veil verified; check creature anatomy and scale. |
| stlnights | SHOW ME THE DARK | `/stl-nights` | Q — Graphics #114 held; new reserve episode 10 on current main; inspect story-specific character motion. |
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
| i70 | I-70 ACROSS MISSOURI | `/i70` | Q — Graphics #125 held; coordinate route and vehicle worker. |
| drag | DRAG HOWARD AGAINST THE WORLD | `/drag` | Q — Measure title-specific realism before scoped improvement. |
| train | SHOW-ME BULLET | `/train` | Q — Graphics #151 held; avoid headlight work. |
| diesel | START YO DIESEL | `/start-yo-diesel` | Q — Measure title-specific realism before scoped improvement. |
| sky-run | SKY RUN | `/sky-run` | Q — Measure title-specific realism before scoped improvement. |
| estates | BLUEBACK ESTATES | `/estates` | Q — Graphics #149 night lighting held; inspect horse/rider only with branch coordination. |
| fleet | GULF FLEET | `/fleet` | Q — draft #163 owns chart/hull silhouettes; avoid duplication. |
| river-run | RIVER RUN | `/river-run` | Q — Measure title-specific realism before scoped improvement. |
| dive | OZARK DEEP | `/dive` | Q — Graphics #147 particle candidate held; inspect animal motion separately. |
| sunken-town | THE SUNKEN TOWN | `/casino-floor/sunken-town.html` | Q — Measure title-specific realism before scoped improvement. |
| crossing | THE LONG SWIM | `/crossing` | Q — #164 alternating swimmer stroke / reduced motion; avoid overlap. |
| stl | THE RIVER LEDGER | `/st-louis` | Q — Measure title-specific realism before scoped improvement. |
| como | THE ASH LEDGER | `/columbia` | Q — Measure title-specific realism before scoped improvement. |
| jc | THE WALLS LEDGER | `/jefferson-city` | Q — Measure title-specific realism before scoped improvement. |
| london | WEREWOLF IN LONDON | `/london` | Q — Nine Nightmares source modules verified; keep London-specific look. |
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
| GENINE | `/genine`, `public/genine/index.html` | **C (prior pass)** — `realism/genine-half-kneel-20261225-0247` @ `2b595940b6bb0d55801200997c434d7e972cff99`: 1,177/1,212 → 0/1,212 floor-contact failures (>5 mm penetration or hover); all 14 authored kneeling cues at two camera aspects 28 failures → 0; 23/23 Genine Node groups. Browser/CI/release on HOLD. Existing warning, routes, story/dialogue, vehicles, audio intact. Evidence: [prior branch](https://github.com/therealstablegenius/blueback-gaming/tree/realism/genine-half-kneel-20261225-0247/docs/realism-evidence/2026-12-25-genine-half-kneel). |
| Slaughterhouse 9 | `/slaughterhouse9`, `public/slaughterhouse9/index.html` | **C (this pass), Act II Ram Gate** — `realism/sh9-ram-gait-20261225-0347`: 598 → 0 / 1,210 supporting poses below floor by more than 15 mm; 2,460 continuous planted intervals max drift 1.78e-15 m (CPU mesh/IK coordinates); 12 scoped tests passed. Act I and hub regressions passed; III–IX scheduled, tiger legacy preserved; browser/mobile + CI hold. Evidence: [README](README.md). |
| The Things We Keep | `/the-things-we-keep` | Q — actual title registered in router/build/gallery, not in door export |
| In the Margin | root `in-the-margin/`; lobby external link | Q — source existence, separate routing/release not yet verified |
| Chroma Toxic Causeway | `/causeway` | I/Q — #157 candidate metric deck; do not overlap |
| Oracle Hallway / Sanctum / Casino Hall / Amphitheater | `/casino-floor/#/hallway`, `#/walk`, floor scene modules | I/Q — existing #120/#145 and related graphics branches; no duplicated work |
| Truth Ave playable canonical 3D | `/truth-ave`, `/casino-floor/truth-ave.html`; gallery `truthave.html` | Q — separate entry aliases, not another game |
| Werewolf London Nine Nightmares | `london-nightmare.js`, `london-nightmare-core.js` | I/Q — nine optional nightmare scenes within London title; inspect all distinct scenes |
| Mandingo Wave Radio | `/mandingo-wave-radio` | I — standalone audio player, not game; excluded from edits |
| NPC reactions / flight / tour / map | KC 3D tabs and supporting routes | I/Q — coordinate civic-map and graphics, no duplicative changes |
| Reserve episodes | `reserve/show-me-the-dark/`, `reserve/truth-ave/` | Q — main reserve has Night 10, Truth episode 013 and newly added Cape Town Night 2 and Infinite Queen challenge 12; inventory only, not assumed released |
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
| Dominoes | `/room?game=dominoes` | Q |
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

- THE DON (isolated unchanged): 29 recording candidate retained; 201 outstanding cues and further measured speech/geometry work remain. No competing branch/code.
- GENINE (prior pass): half-kneel contact candidate @ `2b595940b6bb0d55801200997c434d7e972cff99`; browser/CI hold retained. Legacy map branch untouched.
- Current pass: Slaughterhouse 9, Act II Ram Gate; one original rig milestone. Grounded cloven hooves; distance-driven diagonal support, leg articulation and swing clearance. Actual CPU mesh/world transform and real game step regressions; no terrain, route, act availability, story, control, narration, save, payout, co-op, or gameplay-rule changes. The source gate opens I/II only at inspection time. No changes to Act I code or the tiger pose path used by future Acts III/V. Candidate hold pending actual browser/device visual checks; local Chromium binary missing and cloud browser could not reach local fixture.
- Next: Keeper of the Rage (title confirmed in universe and build), then The Things We Keep, Truth Ave, Kansas City in 3D, Arena, I-70, London, Estates, Heavell, continue oldest unverified rows. Revisit Slaughterhouse 9 as acts unlock or for a separate Act I roadside animal milestone. Revisit THE DON after rotation or on arrival of approved additional audio.
- Coordination: #164 swimmer motion, #163 fleet chart, #161 WebGPU, #157 Causeway, #151 train, #149 Estates, #147 Ozark, #146 dominoes, #145 Oracle, #144 cabinet, #143 radio outside scope, #138 London facade, #137 Arena HUD, #108 Don vehicles, #107 Don character, #105 Don audio. Main latest civic commit touches KC/London/Cape Town/Truth map resources only; no overlaps with SH9. Don't merge or deploy. The next worker should read newest `realism/*` evidence ledger and isolated Don ledger before choosing target.

