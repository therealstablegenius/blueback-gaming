# Blueback portfolio coverage — 2026-12-26 (CST)

Main and live build manifest inspected at b94cec40609e96d68541e60171d65d223a67f301 (CST 2026-12-26). Five commits since prior matrix: aerospace, civic references/parks, reserve narrative and audio, monitor. No canonical route changes in comparison; reserve additions are staged content, not discovered live routes. Current live casino-floor index and chess-arena source matched. All older observations are historical unless specifically noted. Rubric: [graphics-quality-baseline.md](../../graphics-quality-baseline.md).

| Canonical route or component | Public entry | Current evidence | Next test |
|---|---|---|---|
| `/` | `/` | Current live HTTP 200; manifest SHA-256 match; gameplay U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/cabinet?mode=classic` | `/cabinet?mode=classic` | 9 paired profile observations per mode; revised draft fit and disclosure. Royale receipt only. See current scorecard. | P0 physical GPU, iOS/Android, screen reader, receipt while focused |
| `/cabinet?mode=five` | `/cabinet?mode=five` | 9 paired profile observations per mode; revised draft fit and disclosure. Royale receipt only. See current scorecard. | P0 physical GPU, iOS/Android, screen reader, receipt while focused |
| `/cabinet?mode=royale` | `/cabinet?mode=royale` | 9 paired profile observations per mode; revised draft fit and disclosure. Royale receipt only. See current scorecard. | P0 physical GPU, iOS/Android, screen reader, receipt while focused |
| `/cabinet?mode=single` | `/cabinet?mode=single` | 9 paired profile observations per mode; revised draft fit and disclosure. Royale receipt only. See current scorecard. | P0 physical GPU, iOS/Android, screen reader, receipt while focused |
| `/casino-floor/#/chess` | `/casino-floor/#/chess` | Chess module source-matched; paired component rendering and ray/position checks. Exact f906f5b6 CI full build, six suites, general Graphics + paired 44/44 route assertions (desktop/portrait reduced motion), component and ten visual captures passed; synced current main, rerun pending. | P0 current-main exact-head rerun, physical device, keyboard/screen-reader; P1 material realism and physical GPU |
| `/casino-floor/#/dominoes` | `/casino-floor/#/dominoes` | Historical #196 merged; live compiled dominoes.js matches current manifest and contains canonical pip positions; runtime U. | P1 practice runtime, mobile legibility and network |
| `/casino-floor/#/floor` | `/casino-floor/#/floor` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/#/hallway` | `/casino-floor/#/hallway` | Historical prior-pass #120 hold; compact hit failures. Current runtime U. | P0 mobile picker/doors and radio overlay |
| `/casino-floor/#/studio` | `/casino-floor/#/studio` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/#/tv` | `/casino-floor/#/tv` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/#/walk` | `/casino-floor/#/walk` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/ales-circle.html` | `/ales-circle` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/alone.html` | `/alone` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/operating-room.html` | `/operating-room`, `/or`, `/surgery`, `/surgery-sim` | Prior software-renderer local checks 47/75→75/75; 3/3 existing CPU tests. Exact-head CI candidate compact debrief failed (74/75); three focused local repeat runs 20/20 each, did not reproduce; #235 held. | P0 actual touch devices, audio/HUD focus, physical performance; P1 camera fit, authored materials, educational review |
| `/casino-floor/anatomy.html` | `/anatomy` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/ekg.html` | `/ekg` | Historical HTTP 200/source match. Paired emulated browser input 37/54→52/54; exact-head paired CI reproduced compact and landscape post-drag Reset failures; general graphics/build and existing tests passed. #237 held. | P0 physical compact/landscape touch recovery, radio overlap; P1 educator review, broader documented curriculum, no clinical validation |
| `/casino-floor/badly-broken.html` | `/badly-broken` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/black-salt.html` | `/casino-floor/black-salt.html` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/black-salt.html?part=1` | `/black-salt` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/black-salt.html?part=2` | `/black-salt-2` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/black-salt.html?part=3` | `/black-salt-3` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/book-tour.html` | `/book-tour` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/bullet-train.html` | `/train` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/causeway.html` | `/causeway` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/cave-kit.html` | `/cave-kit` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/cave-world.html` | `/cave-world` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/certificate.html` | `/certificate` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/courtroom.html` | `/courtroom` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/crossing.html` | `/crossing` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/crossroads.html` | `/crossroads` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/diesel.html` | `/diesel` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/doobeflunkin.html` | `/doobeflunkin` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/drag.html` | `/drag` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/dungeon-chamber.html` | `/dungeon` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/estates.html` | `/estates` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/fleet.html` | `/fleet` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/gate70.html` | `/last-exit` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/heavell.html` | `/heavell` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/heist.html` | `/heist` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/homes.html` | `/homes` | Prior inventory; current runtime U. | P1 map accuracy, motion, streaming and actual GPU; coordinate mapping/feed workers |
| `/casino-floor/howard-mall.html` | `/mall` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/i70.html` | `/i-70` | Prior inventory; current runtime U. | P1 map accuracy, motion, streaming and actual GPU; coordinate mapping/feed workers |
| `/casino-floor/index.html` | `/casino-floor/` | Current live HTTP 200; manifest SHA-256 match; gameplay U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/institute.html` | `/institute` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/kc-3d.html` | `/kc-3d` | Source changed in #221; airport operations owned by separate worker; graphics U. | P1 map accuracy, motion, streaming and actual GPU; coordinate mapping/feed workers |
| `/casino-floor/kc-3d.html?tab=3rd-district` | `/3rd-district` | Prior inventory; current runtime U. | P1 map accuracy, motion, streaming and actual GPU; coordinate mapping/feed workers |
| `/casino-floor/kc-3d.html?tab=tour` | `/tour` | Prior inventory; current runtime U. | P1 map accuracy, motion, streaming and actual GPU; coordinate mapping/feed workers |
| `/casino-floor/keeper.html` | `/keeper-of-the-rage` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/killa-city.html` | `/killa-city` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/magic-girl-black.html` | `/magic-girl-black` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/npc-reactions.html` | `/npc-reactions` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/osats.html` | `/osats` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/ozark-dive.html` | `/dive` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/paramotor.html` | `/paramotor` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/paseo.html` | `/paseo` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/practice.html` | `/practice` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/prison-sim.html` | `/prison-sim` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/prison-werewolf.html` | `/prison-werewolf` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/prospect.html` | `/prospect` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/queen.html` | `/infinite-queen` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/registrar.html` | `/registrar` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/riverboat.html` | `/casino-floor/river-run.html` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/she-devil.html` | `/she-devil` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/slaughterhaus-8.html` | `/slaughterhaus-8` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/solitaire/index.html` | `/casino-floor/solitaire/index.html` | Prior paired gesture/keyboard/animation evidence 38/38; exact prior-head workflow passed [51918913747](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51918913747), still draft #131, not deployed. | P0 current main resync and physical/accessibility gates |
| `/casino-floor/stl-nights.html` | `/stl-nights` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/sunken-town.html` | `/casino-floor/sunken-town.html` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/the-things-we-keep.html` | `/the-things-we-keep` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/truth-ave.html` | `/truth-ave` | Prior inventory; current runtime U. | P1 map accuracy, motion, streaming and actual GPU; coordinate mapping/feed workers |
| `/casino-floor/truth-ave.html?city=anc` | `/anchorage` | Prior inventory; current runtime U. | P1 map accuracy, motion, streaming and actual GPU; coordinate mapping/feed workers |
| `/casino-floor/truth-ave.html?city=como` | `/columbia` | Prior inventory; current runtime U. | P1 map accuracy, motion, streaming and actual GPU; coordinate mapping/feed workers |
| `/casino-floor/truth-ave.html?city=cpt` | `/cape-town` | Prior inventory; current runtime U. | P1 map accuracy, motion, streaming and actual GPU; coordinate mapping/feed workers |
| `/casino-floor/truth-ave.html?city=dxb` | `/dubai` | Prior inventory; current runtime U. | P1 map accuracy, motion, streaming and actual GPU; coordinate mapping/feed workers |
| `/casino-floor/truth-ave.html?city=jc` | `/jefferson-city` | Prior inventory; current runtime U. | P1 map accuracy, motion, streaming and actual GPU; coordinate mapping/feed workers |
| `/casino-floor/truth-ave.html?city=ldn` | `/london` | Prior inventory; current runtime U. | P1 map accuracy, motion, streaming and actual GPU; coordinate mapping/feed workers |
| `/casino-floor/truth-ave.html?city=stl` | `/st-louis` | Prior inventory; current runtime U. | P1 map accuracy, motion, streaming and actual GPU; coordinate mapping/feed workers |
| `/casino-floor/truth-ave.html?city=tyo` | `/tokyo` | Prior inventory; current runtime U. | P1 map accuracy, motion, streaming and actual GPU; coordinate mapping/feed workers |
| `/casino-floor/truthave.html` | `/truthave` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/underground.html` | `/underground` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/werewolf.html` | `/world-tour` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/casino-floor/wicked.html` | `/wicked-cricket` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/genine/index.html` | `/genine` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/mandingo-wave-radio` | `/mandingo-wave-radio` | Prior inventory; current runtime U. | P0 handoff overlay; no audio changes |
| `/nasa-maps/index.html` | `/nasa-maps/index.html` | Prior inventory; current runtime U. | P1 map accuracy, motion, streaming and actual GPU; coordinate mapping/feed workers |
| `/orbital.html` | `/orbital.html` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/room?game=baccarat` | `/room?game=baccarat` | Live public mode menu markup verified, no system/friend session created. | P1 practice-only legibility and table lifecycle; coordinate multiplayer |
| `/room?game=bid-whist` | `/room?game=bid-whist` | Prior inventory; current runtime U. | P1 practice-only legibility and table lifecycle; coordinate multiplayer |
| `/room?game=bingo` | `/room?game=bingo` | Prior inventory; current runtime U. | P1 practice-only legibility and table lifecycle; coordinate multiplayer |
| `/room?game=blackjack` | `/room?game=blackjack` | Prior inventory; current runtime U. | P1 practice-only legibility and table lifecycle; coordinate multiplayer |
| `/room?game=craps` | `/room?game=craps` | Prior inventory; current runtime U. | P1 practice-only legibility and table lifecycle; coordinate multiplayer |
| `/room?game=dominoes` | `/room?game=dominoes` | Prior inventory; current runtime U. | P1 practice-only legibility and table lifecycle; coordinate multiplayer |
| `/room?game=holdem` | `/room?game=holdem` | Prior inventory; current runtime U. | P1 practice-only legibility and table lifecycle; coordinate multiplayer |
| `/room?game=pai-gow` | `/room?game=pai-gow` | Prior inventory; current runtime U. | P1 practice-only legibility and table lifecycle; coordinate multiplayer |
| `/room?game=pitty-pat` | `/room?game=pitty-pat` | Prior inventory; current runtime U. | P1 practice-only legibility and table lifecycle; coordinate multiplayer |
| `/room?game=poker` | `/room?game=poker` | Prior inventory; current runtime U. | P1 practice-only legibility and table lifecycle; coordinate multiplayer |
| `/room?game=roulette` | `/room?game=roulette` | Prior inventory; current runtime U. | P1 practice-only legibility and table lifecycle; coordinate multiplayer |
| `/room?game=slots` | `/room?game=slots` | Prior inventory; current runtime U. | P1 practice-only legibility and table lifecycle; coordinate multiplayer |
| `/room?game=solitaire` | `/room?game=solitaire` | Prior inventory; current runtime U. | P1 practice-only legibility and table lifecycle; coordinate multiplayer |
| `/room?game=spades` | `/room?game=spades` | Prior inventory; current runtime U. | P1 practice-only legibility and table lifecycle; coordinate multiplayer |
| `/room?game=three-card` | `/room?game=three-card` | Prior inventory; current runtime U. | P1 practice-only legibility and table lifecycle; coordinate multiplayer |
| `/room?game=trucker-bingo` | `/room?game=trucker-bingo` | Prior inventory; current runtime U. | P1 practice-only legibility and table lifecycle; coordinate multiplayer |
| `/room?game=tunk` | `/room?game=tunk` | Prior inventory; current runtime U. | P1 practice-only legibility and table lifecycle; coordinate multiplayer |
| `/room?game=video-poker` | `/room?game=video-poker` | Prior inventory; current runtime U. | P1 practice-only legibility and table lifecycle; coordinate multiplayer |
| `/slaughterhouse9/index.html` | `/slaughterhouse9/` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/slots.html` | `/slots.html` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/the-don/director-cam.html` | `/the-don/director-cam.html` | Prior inventory; current runtime U. | P1 coordinate dedicated worker; original staged visuals and device test |
| `/the-don/garden.html` | `/the-don/garden.html` | Prior inventory; current runtime U. | P1 coordinate dedicated worker; original staged visuals and device test |
| `/the-don/index.html` | `/the-don/` | Prior inventory; current runtime U. | P1 coordinate dedicated worker; original staged visuals and device test |
| `/the-don/mobility.html` | `/the-don/mobility.html` | Prior inventory; current runtime U. | P1 coordinate dedicated worker; original staged visuals and device test |
| `/the-don/skyshield.html` | `/the-don/skyshield.html` | Prior inventory; current runtime U. | P1 coordinate dedicated worker; original staged visuals and device test |
| `https://eliworkstation.com` | `https://eliworkstation.com` | Prior inventory; current runtime U. | P0 handoff overlay; no audio changes |
| `https://inthemargin.bluebackgaming.com/` | `https://inthemargin.bluebackgaming.com/` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `https://truckitup.io/` | `https://truckitup.io/` | Prior inventory; current runtime U. | P1 rotate visual, controls, accessibility, device and reliability baseline |

## Explicit scene/component coverage (not additional games)

| Core component | Public entry | Current coverage | Next test |
|---|---|---|---|
| Casino floor / Oracle Classic | `/casino-floor/#/floor` | U, source inventory only this pass | P1 original cabinet materials, receipts, touch; no wagers |
| Casino floor / active doors and decor | `/casino-floor/#/hallway` | U, source inventory only this pass | P0 compact hit-testing and ambient interference, #120/#143 |
| Oracle Sanctum / reading and character movement | `/casino-floor/#/walk` | Historical #145 exact-head general graphics gate passed; still draft and current-main integration and device verification U. | P1 #145 reduced-motion and texture lifetime; character reach and PBR |
| Oracle chess arena | `/casino-floor/#/walk` | Current paired component scene: 4 profiles idle matrix invalidations 120→0 each buffer; 64/64 ray hits per profile; capture 144→48 submitted instances in 3 moving profiles; screenshots identical at rest. Current local portrait touch 11/11 both, drawer fixture 9/9 targets; desktop candidate incomplete. Draft held. | P0 full route, actual touch/GPU; P1 material/lighting, input accessibility and broader game depth |
| Oracle Sankofa amphitheater | `/casino-floor/#/walk` | U, source inventory only this pass | P1 stage visibility and safe audio check |
| Shared card table geometry / card backs and faces | `/room?game=blackjack` | U, source inventory only this pass | P1 card contrast, orientation, accessibility; practice only |
| KC 3D / airport | `/kc-3d` | U, source inventory only this pass | P1 civil simulation staging and original aircraft, coordinate #221 owner |
| KC 3D / rail and transit | `/kc-3d` | U, source inventory only this pass | P1 track scale, arrival display, no location data |
| Truth Ave / streetcar stops and pedestrian scene | `/truth-ave` | U, source inventory only this pass | P1 map/animation/lighting, coordinate feed worker |
| I-70 / truck cab and environmental corridor | `/i-70` | U, source inventory only this pass | P1 environmental detail, input and cab personalization; coordinate #177/#174 |

114 route/component/adjacent portal rows plus 10 explicit nested component rows. Aliases may share engines, not 114 distinct games. No purchases, accounts or public play transactions. Sound, multiplayer, full recovery, assistive technology, real GPU/device and map fidelity remain unknown unless explicitly verified. Next rotation: Killa City #137, I-70/Diesel #177/#174, Floor Dominoes runtime, then longest-unverified; return Oracle Sanctum character reach/lighting and Broadway stage, test #145 separately. Keep drafts held until exact current-main and release gates; do not merge overlapping patches independently.



05:56 CST update: main/live `b15a4ca9d784cc772e479f6e5b146bfc7702b6ef`; live arena unchanged. No route inventory changes identified in source compare, so 114 + 10 coverage rows remain. Follow-up limited to held chess mobile path and evidence, no new scene audit. See updated [scorecard](README.md). Next rotation remains as above.

06:51 CST update: main/live 431c794f44fe5ab4d6d27e8305659617b5eae9fe; public casino-floor index and chess arena verified. No canonical route changes in three subsequent commits. Killa City canonical entry HTTP 200, source matched old #137 baseline in repository. Dedicated current-main revalidation pending; no change in overall coverage or scores.
