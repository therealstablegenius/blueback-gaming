# Blueback portfolio coverage — 2026-12-26 09:55 CST

Main and live build manifest inspected at b94cec40609e96d68541e60171d65d223a67f301 (CST 2026-12-26). Five commits since prior matrix: aerospace, civic references/parks, reserve narrative and audio, monitor. No canonical route changes in comparison; reserve additions are staged content, not discovered live routes. Current live casino-floor index and chess-arena source matched. All older observations are historical unless specifically noted. Rubric: [graphics-quality-baseline.md](../../graphics-quality-baseline.md).

| Canonical route or component | Public entry | Current evidence | Next test |
|---|---|---|---|
| `/` | `/` | Current live HTTP 200; manifest SHA-256 match; gameplay U. | P1 rotate visual, controls, accessibility, device and reliability baseline |
| `/cabinet?mode=classic` | `/cabinet?mode=classic` | Historical 9 paired profiles per mode; current live cabinet document/CSS verified still has old credit label. #144 resynchronized; fresh isolated gate pending. | P0 physical GPU, iOS/Android, screen reader, receipt while focused |
| `/cabinet?mode=five` | `/cabinet?mode=five` | Historical 9 paired profiles per mode; current live cabinet document/CSS verified still has old credit label. #144 resynchronized; fresh isolated gate pending. | P0 physical GPU, iOS/Android, screen reader, receipt while focused |
| `/cabinet?mode=royale` | `/cabinet?mode=royale` | Historical 9 paired profiles per mode; current live cabinet document/CSS verified still has old credit label. #144 resynchronized; fresh isolated gate pending. | P0 physical GPU, iOS/Android, screen reader, receipt while focused |
| `/cabinet?mode=single` | `/cabinet?mode=single` | Historical 9 paired profiles per mode; current live cabinet document/CSS verified still has old credit label. #144 resynchronized; fresh isolated gate pending. | P0 physical GPU, iOS/Android, screen reader, receipt while focused |
| `/casino-floor/#/chess` | `/casino-floor/#/chess` | Current live source matches baseline. #241 exact head 2e43f5a8 passed build, six suites (721 passed, 3 skipped) paired 44/44 interactions, 256/256 rays, 12/12 positions and 10 captures; idle invalidation 120→0 and submission slots 144→48. | P0 resync/latest main, actual mobile/desktop GPU and assistive tech; P1 materials and lighting |
| `/casino-floor/#/dominoes` | `/casino-floor/#/dominoes` | Historical #196 merged; 08:53 CST live compiled JS and index manifest match; CSS and All Fives engine source parity. Found render destroys focused controls; #248 exact-head CI passed: 0/16→16/16 retained focus, full suites 721 pass/3 skip; live baseline reproduced focus loss twice. HOLD physical/AT and current main. | P0 paired focus, full route, physical devices and AT; P1 long-board legibility, network |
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
| `/casino-floor/diesel.html` | `/diesel`, `/start-yo-diesel` | Current live source matches snowy board baseline. #174 historical exact paired screenshot verified: sampled dry-vs-snow board delta 141.65→0 desktop and 149.67→0 mobile; terrain/roads still snowy; roll, broker, camera, driving preserved in synthetic tests. Fresh held head c31f2789 passed 725 tests, 3 skipped, no failures, paired and Graphics; 5 subsequent main commits leave latest-base integration U. #177 cab/depot work overlaps. | P0 latest-main CI, physical device and readable mobile framing; P1 depot/cab assets, route/map design, docking, audio/recovery |
| `/casino-floor/doobeflunkin.html` | `/doobeflunkin` | 10:45 CST live 1363×936: launch button enters Level 1; opaque opening held over multiple observations, then original desk/board geometry appeared. Current source matches live story-engine blob. Draft first opening: paired software rendering 0/3→3/3 visible classroom, 18/18 dialogue controls per version, unchanged 56 room draws per profile. Narrow reduced-motion title card issue identified; refined draft 6/6 source tests; new CI pending. | P0 verify readable reduced-motion title and exact new head, unchanged dialogue, controls on physical devices; P1 wall/ceiling materials, realistic light fixtures, character anatomy/animation, bounded school learning UX |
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
| `/casino-floor/killa-city.html` | `/killa-city` | Current live source baseline; #137 exact head 58d02c41 passed build, six suites (721 passed, 3 skipped), general Graphics, paired desktop/portrait input and 10 visual captures; unchanged 1.583m virtual movement, idle HUD mutations 2040→0 per profile. | P0 latest main rerun, actual physical GPU/touch and accessibility; coordinate #127 overlap |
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
| Oracle chess arena | `/casino-floor/#/walk` | #241 paired 4 profiles: idle invalidations 120→0 per buffer, 256/256 total ray hits, 12/12 positions, 144→48 submission slots; exact-head desktop/portrait full-route 44/44 and 10 captures passed. | P0 physical devices, assistive technology and exact-current-main CI; P1 materials/lighting, input accessibility, game depth |
| Oracle Sankofa amphitheater | `/casino-floor/#/walk` | U, source inventory only this pass | P1 stage visibility and safe audio check |
| Shared card table geometry / card backs and faces | `/room?game=blackjack` | U, source inventory only this pass | P1 card contrast, orientation, accessibility; practice only |
| KC 3D / airport | `/kc-3d` | U, source inventory only this pass | P1 civil simulation staging and original aircraft, coordinate #221 owner |
| KC 3D / rail and transit | `/kc-3d` | U, source inventory only this pass | P1 track scale, arrival display, no location data |
| Truth Ave / streetcar stops and pedestrian scene | `/truth-ave` | U, source inventory only this pass | P1 map/animation/lighting, coordinate feed worker |
| I-70 / truck cab and environmental corridor | `/i-70` | U, source inventory only this pass | P1 environmental detail, input and cab personalization; coordinate #177/#174 |

114 route/component/adjacent portal rows plus 10 explicit nested component rows. Aliases may share engines, not 114 distinct games. No purchases, accounts or public play transactions. Sound, multiplayer, full recovery, assistive technology, real GPU/device and map fidelity remain unknown unless explicitly verified. Next rotation: Killa City #137, I-70/Diesel #177/#174, Floor Dominoes runtime, then longest-unverified; return Oracle Sanctum character reach/lighting and Broadway stage, test #145 separately. Keep drafts held until exact current-main and release gates; do not merge overlapping patches independently.



05:56 CST update: main/live `b15a4ca9d784cc772e479f6e5b146bfc7702b6ef`; live arena unchanged. No route inventory changes identified in source compare, so 114 + 10 coverage rows remain. Follow-up limited to held chess mobile path and evidence, no new scene audit. See updated [scorecard](README.md). Next rotation remains as above.

06:51 CST update: main/live 431c794f44fe5ab4d6d27e8305659617b5eae9fe; public casino-floor index and chess arena verified. No canonical route changes in three subsequent commits. Killa City canonical entry HTTP 200, source matched old #137 baseline in repository. Dedicated current-main revalidation pending; no change in overall coverage or scores.


07:54 CST refresh: main and live build manifest ecb8bfef7f3c5a297b4aba57a58c1f541297a39a, build 13:30:44 UTC. Six more commits since 431c794f; no fresh full route crawl and 114+10 rows remain inherited, not distinct titles. Live compiled Diesel, Chess and Killa source returned HTTP 200 and matched source baseline. Previous-pass new exact CI artifacts: [Chess](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51950300708/artifacts/17912823623), [Killa](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51950451271/artifacts/17912149908). Diesel winter board evidence [historical exact screenshot set](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51795370109/artifacts/17852731006), reviewed all four snowy canvas views this pass; fresh gate required because main has advanced. #177 [historical paired evidence](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51805208213/artifacts/17856143787) synthetic cab customization and 216 depot marks at +1 draw/+432 triangles, public practice domino chain inspection; overlapping with #174, do not merge independently. No verified industry outperformance. Next rotation: Floor Dominoes full runtime, Casino 777 demo/receipt clarity, then longest-unverified scene, with held Chess/Killa/Diesel retests after stability changes. All physical-device, full accessibility, network, audio and save/recovery gaps still U unless explicitly evaluated.


08:57 CST refresh: main/live bdae3717df2d7354ae58c4e24f326c01d3d21766, built 14:40:21 UTC. Five commits since ecb8bfef, only aerospace-core.js and monitor-report.md changed; no route inventory change in source comparison. Floor Dominoes DOM source and public assets inspected. Full route recrawl and physical device baseline deferred. Diesel exact held-head [paired gate](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51957331556), [fresh artifact](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51957331556/artifacts/17915064714), [Graphics gate](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51957331546) passed at c31f2789, not this latest main. No deployment. Next rotation: casino 777 demo and receipt clarity without a live wager, then longest-unverified 3D scene; follow up Floor Dominoes paired CI. No peer outperformance established.

09:55 CST update: inspected current main `e7550133854f7313f1b90697618b5de24797a34f`; production manifest `a670350a39965828598a2e30b091ca696b5a460e` (15:15:33 UTC). Live cabinet, stage.js, app.js SHA-256 match manifest; stage.css matches current main blob. No changes to cabinet source since prior draft base. Since preceding matrix, 221 changed paths are voice recordings/manifests, aerospace-core.js and monitor-report.md; no new route changes identified within that delta. 114 route/portal + 10 nested rows inherited, full route crawl pending. #144 current-main paired build/regression workflow staged, pending. Next rotate longest-unverified original 3D scene, and recheck Killa/Diesel and Oracle holds. No industry outperformance claim or release.


10:48 CST refresh: current main `240e1fe85d2b20181b508263fecff1d89030bc68`, production build `4d42d3a7e7cb9c0f12da1aca8de8fc4f5c28a98b` (16:34:23 UTC). Seven commits since last graphics pass; aerospace-core.js restored to intact blob, plus lobby/floor CSS/index changes. New University grouping links existing routes (institute, operating room, EKG, anatomy, OSATS, practice, Diesel, courtroom, DooBeFlunkin); advertised seven tracks and 37 courses are source claims, not newly verified individual games. Route rows remain 114+10 inherited; no full recrawl. DooBeFlunkin selected for rotation, original school set still stylized. See [scorecard](README.md). Recheck exact-current-main cabinet #144, dominoes #248 and held Oracle/Killa/Diesel after restored build; no new release or peer outperformance.

11:53 CST refresh: main/live `a30fa5267caecee8950829036d487845002dac8d`, build 17:39:21 UTC, production deployment passed. Eleven main commits since selected base; municipal/education/assets/civic and aerospace changes, no overlapping selected engine or CSS changes. Six canonical selected shells 200 plus home; no full route crawl, 114+10 rows inherited. #251 prior exact paired and Graphics passed, artifact visually reviewed, found reduced-motion heading invisible on both compact profiles; isolated follow-up synced from current main, fresh CI pending. See [scorecard](README.md). Continue fair rotation to held #144/#248 and longest-unverified, Killa/Diesel/Oracle. Physical hardware, assistive tech, actual audio, game-wide metrics remain U; no industry outperformance or release.
