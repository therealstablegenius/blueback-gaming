# Held games and upgrades, saved on branches for future special releases

Howard's direction, 2026-12-23: "All reserve games for future releases." Everything below is already saved in this repository on its own branch and is not on the live site. The weekly reserve drop may release one held item a week as a headline (see the rules at the end).

## Released

- 2026-12-23: THE DON (the-don-release, the-don-production, the-don-arsenal) released at /the-don on Howard's direction ("Publish"). All 45 DON tests, npm test 289, axiom0-casino 51 and demo, test:release 170, test:saas 5 passed; Chrome check clean.

## Held games

| Branch | Last change | Commits not on main | Last note |
|---|---|---|---|
| `the-don-release` | 2026-12-23 | 23 | THE DON release: wait for embedded cave fleet initialization in browser regression |
| `the-don-production` | 2026-12-23 | 14 | THE DON: add situational comedy, running jokes and success banter |
| `the-don-arsenal` | 2026-12-23 | 21 | THE DON: instance cave scenery and cut measured draw calls 82.7 percent |
| `river-run` | 2026-12-20 | 4 | River Run HELM VIEW: the game is played inside the photoreal plates, chart moves to the GPS inset |
| `graphics/river-run-20261223` | 2026-12-23 | 1 | River Run: silty water with reflections and wake, a real hull, mud banks and seasonal trees |
| `graphics/river-run-2-20261223` | 2026-12-23 | 1 | River Run round 2: THE LEDGER readable, barge tows, captain, towns |
| `graphics/river-run-captains-20261223` | 2026-12-24 | 4 | Merge main into River Run captains |
| `slider-run-paraglider` | 2026-12-20 | 2 | Add Slider Run paraglider asset pack: KC to STL for White Castle, back for barbecue (photoreal art, GPS route, |
| `casino-controls-3d-hall` | 2026-12-18 | 2 | Pi 5 touchscreen kiosk setup script |
| `game/kc3d-npc-reactions` | 2026-12-22 | 1 | Howard Mall and Kansas City 3D: characters see, hear and remember you (draft) |
| `npc-vision` | 2026-12-22 | 4 | Howard Mall: catch small and quick waves |
| `game/london-cue1-moon-2026-12-21` | 2026-12-21 | 1 | London Cue 1: rising moon, MOON meter, Stage 5 wolf, vehicle lockout, howl |
| `game/london-howl-moon-sprint-7968042` | 2026-12-21 | 1 | Give The London Howl a timed wolf sprint, pursuit cost, claws and a three-bell finale |
| `game/london-hud-crowding-2026-12-21` | 2026-12-21 | 1 | London: fix HUD crowding at 390x844, 844x390 and 1280x720 |
| `london-twelve-cues` | 2026-12-21 | 3 | Merge main: one moon and one meter, keep the howl ring and the wolf-can't-drive message; London on a phone hel |
| `oracle-truth-ave-visuals-v2` | 2026-12-20 | 2 | Fix Oracle visual check: load the floor ES module as ESM inside the CommonJS axiom0-casino package |
| `live-look` | 2026-12-22 | 1 | Live look: pictures of 35th & Prospect from the live site |
| `digital-twin/kernel-v1-20261223` | 2026-12-24 | 1 | Add simulation kernel V1 and opt-in ?twin=1 mode (work in progress) |
| `living-city/department-core-v1-20261223` | 2026-12-23 | 11 | Test dated civic events and holiday service exceptions |
| `graphics/axiom-campaign-billboard` | 2026-12-24 | 1 | Kansas City 3D: campaign film billboard at 27th & Prospect |

## Held upgrades and fixes

Graphics, fix and street-atlas branches not yet on main (many are marked work in progress or "hold"):

- `fix/777-receipt-ux-20261223` (2026-12-23): Keep the demo disclosure and receipt visible in 777 Focus mode
- `fix/blueback-browser-asset-types-20261223` (2026-12-23): Set browser asset types and check public game launches through the Workers assets binding
- `fix/blueback-connection-recovery-20261223` (2026-12-23): Keep riders visible on flat terrain and protect room and hub recovery
- `fix/blueback-rider-radio-20261223` (2026-12-23): Protect first taps and room recovery, keep Estates riders visible and test game launches
- `fix/highway-input-20261223` (2026-12-23): Release I-70 driving inputs on focus loss and pause
- `fix/hub-reconnect-20261223` (2026-12-23): Wait for multiplayer admission and back off failed reconnects in three worlds
- `fix/jet-core-restore-20261223` (2026-12-23): Restore jet-core.js after placeholder text replaced it
- `fix/live-restore-20261223` (2026-12-24): Merge main
- `graphics/aerial-ground-20261222` (2026-12-22): Monitor: allow Killa City's first wave time on software rendering
- `graphics/arena-20261221` (2026-12-21): Study original arena masonry facades and restrained night lighting; hold for performance validation
- `graphics/axiom-campaign-billboard` (2026-12-24): Kansas City 3D: campaign film billboard at 27th & Prospect
- `graphics/axiom-i70` (2026-12-24): Merge remote-tracking branch 'origin/main' into graphics/axiom-i70
- `graphics/axiom-kc-live-screen` (2026-12-24): Merge main into graphics/axiom-kc-live-screen
- `graphics/axiom-pipeline-foundation-shared` (2026-12-21): Graphics: AXIOM Hyper-Engine shared pipeline foundation
- `graphics/axiom-streaming-teardown-20261223` (2026-12-23): Sync AXIOM graphics candidate and record browser gate and card-room evidence
- `graphics/benchmark-tables-20261223-1347` (2026-12-23): Solitaire: original batched 3D overview and accessible controls; record benchmark gate
- `graphics/black-salt-20261222-1744` (2026-12-22): Graphics: detail shared horror RV, scale scene cells and HUD (performance hold)
- `graphics/bullet-cab-20261221` (2026-12-21): Graphics: Show-Me Bullet original cab, portrait framing and accessible driving controls
- `graphics/cabinet-20261222-1247` (2026-12-22): Upgrade standalone 777 reel geometry and accessible rendering
- `graphics/card-tables-20261223-1247` (2026-12-23): Author physical card-table art for baccarat and five-card draw
- `graphics/casino-20261221` (2026-12-21): Casino 3D tables: real layouts, recursive picking, context restore, physical materials
- `graphics/causeway-structure-20261223-0447-synced` (2026-12-23): Stage original Causeway bridge architecture and culling; hold for frame-cost validation
- `graphics/cave-20261222` (2026-12-22): Cave World: original mineral surfaces, bounded lighting and touch exploration
- `graphics/character-motion-20261222` (2026-12-22): Estates: captured walk, run and standing motion for the player on foot
- `graphics/character-run-20261222` (2026-12-22): Docs and evidence for the Estates run fix
- `graphics/diesel-rig-20261221` (2026-12-21): Graphics: original diesel truck body, cab sightline and articulated wheel animation; hold release fo
- `graphics/drag-strip-20261223-0547` (2026-12-23): Audit Drag Howard materials and spectator render culling (hold for regression gates)
- `graphics/estate-horse-gait-20261221` (2026-12-21): Seat Estates riders and articulate horse gait; validate pose and contact
- `graphics/estates-mounted-rig-20261221` (2026-12-21): Graphics: seat Estates horse riders and articulate quadruped limbs
- `graphics/hands-20261223` (2026-12-24): WIP: She Devil closed hands (fist and grip) and shoulder patch
- `graphics/hud-overlaps-20261222` (2026-12-22): Missouri cities share one HUD layout; short windows keep captions clear of the task list
- `graphics/i70-bike-traffic-20261222` (2026-12-23): Docs: I-70 motorcycle, traffic and trooper car evidence
- `graphics/i70-car-trees-20261222` (2026-12-23): I-70: correct where the extra triangles come from
- `graphics/i70-hero-car-20261221` (2026-12-21): Graphics candidate: original I-70 coupe and instanced wheels; hold for performance
- `graphics/i70-hud-20261222` (2026-12-22): I-70: music player and Ezmerelda clear of the speedometer and trip read-out
- `graphics/i70-light-20261222` (2026-12-23): I-70: evidence and scores for sun shadows, night light and the skyline
- `graphics/i70-phone-winter-20261223` (2026-12-23): Docs: I-70 phone night, downtown, seasons and tail lamps evidence
- `graphics/i70-road-kit-20261221` (2026-12-21): Graphics preview: integrate I-70 original roadway PBR maps with tested fallback
- `graphics/i70-road-kit-20261222` (2026-12-22): I-70 road kit: evidence and notes for the automatic fallback
- `graphics/i70-scenery-clearance-20261222` (2026-12-22): Merge main
- `graphics/i70-snow-round2-20261223` (2026-12-23): Merge main
- `graphics/i70-town-buildings-20261222` (2026-12-22): I-70 visual test: read the detail flag before the forced failure
- `graphics/i70-winter-20261223` (2026-12-23): Merge main; keep both baseline sections
- `graphics/kc3d-aerial-zoom-20261222` (2026-12-22): Kansas City in 3D: load aerial photos on desktop
- `graphics/killa-city-light-20261223` (2026-12-23): Killa City: evidence, licences and scores for the street light
- `graphics/last-exit-20261221-2350` (2026-12-22): Last Exit: original road and vehicle rendering candidate; hold for performance
- `graphics/london-bridges-20261223-1147` (2026-12-23): London bridge detail study: paired graphics evidence, fallback checks and HOLD release gate
- `graphics/london-lod-20261221` (2026-12-21): Optimize London fallback geometry and zero-light shadows; record readback release gate
- `graphics/london-nightmare-creature-20261223-0247` (2026-12-23): Prototype articulated werewolf hand silhouettes; hold on mobile performance gate
- `graphics/london-she-devil-production-20261221` (2026-12-21): Improve London offline architecture and She Devil character rendering; record performance release ga
- `graphics/mall-20261223-0747` (2026-12-23): Mall: original contact grounding and stock fixtures, HOLD low-tier performance gate
- `graphics/music-player-spots-20261223` (2026-12-23): Keep the music player off gauges and controls in Estates, Heist and Paseo
- `graphics/ozark-karst-20261221` (2026-12-21): docs: finish Ozark Deep full-tier comparison and retain deployment hold
- `graphics/ozark-water-20261221` (2026-12-21): Graphics: physically informed Ozark Deep water optics and dive HUD
- `graphics/radio-box-layout-20261223` (2026-12-24): WIP Sexchun 8 Radio layout: phone band docking, read-out weights, survey viewport checks
- `graphics/radio-start-fix-20261223` (2026-12-24): Radio box: keep the whole box on screen and its switch inside it
- `graphics/river-lighting-20261221` (2026-12-21): Document isolated desktop/mobile retest and retain release hold
- `graphics/river-run-2-20261223` (2026-12-23): River Run round 2: THE LEDGER readable, barge tows, captain, towns
- `graphics/river-run-20261223` (2026-12-23): River Run: silty water with reflections and wake, a real hull, mud banks and seasonal trees
- `graphics/river-run-captains-20261223` (2026-12-24): Merge main into River Run captains
- `graphics/safehouse-sign-20261222` (2026-12-22): Truth Ave: safe-house sign readable from the start, talk button clear of the map
- `graphics/she-devil-men-20261223` (2026-12-24): Merge main into She Devil men
- `graphics/she-devil-rider-20261223` (2026-12-24): Merge main
- `graphics/sky-run-20261221` (2026-12-21): Graphics: Sky Run aerial perspective, pilot pose and flight controls
- `graphics/solitaire-startup-20261223-1447` (2026-12-23): Solitaire: optimize original overview shader and atlas startup; preserve safe release gate
- `graphics/sunken-town-20261222` (2026-12-22): Record verified Sunken Town Cloudflare release evidence (graphics branch only)
- `graphics/truth-ave-20261221` (2026-12-21): Graphics candidate: KC procedural ground and safe-house path; hold for performance
- `street-v27-prospect-verified` (2026-12-23): Street atlas v27: correct eight Prospect mission checkpoints

## Rules for releasing a held item

1. Only an item whose last note does not say WIP, prototype, study, audit or hold, and that the weekly worker judges finished after reading its branch.
2. Merge it into a fresh branch from main, keep both sides of any conflict, and run every test the weekly drop runs plus the item's own tests and pictures.
3. Release at most one held item a week, as that week's headline, only if everything passes. Otherwise leave it held and say why.
4. Record it in RELEASES.md and mark it released here.
