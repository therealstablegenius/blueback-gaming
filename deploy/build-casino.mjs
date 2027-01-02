import {stamp} from './stamp.mjs';
import {createRequire} from 'node:module';
import {orDelete,refuseBrokenBuild} from './check-modules.mjs';
import {writePolicies} from './policies.mjs';
import {buildEngine} from './build-engine.mjs';
import {writeStorePages} from './store-pages.mjs';
import {buildSync} from 'esbuild';
import {readdirSync,cpSync,existsSync,mkdirSync,readFileSync,rmSync,statSync,writeFileSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const repo=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const floorFiles=['kc-visiphone-dock.js','diesel-world.js','bb-campaign.js','og-truth-ave.jpg','kc-premium-offerings.js','court-evidence.html','court-evidence.js','court-law-cases.js','simkit-law.js','simkit-court-view.js','kc3d-remote-drive.js','truth-ave-drills.js','kc-tour.js','kc-ground.js','kc-today.js','motor-pool.js','sexchun8.js','narrator.js','said.json','sexchun8-lines.js','sexchun8.css','kc-tour-data.js','kc-tour-lines.js','kc-tour-book.js','book-tour.html','book-tour.js','book-tour.css','tour-share.jpg','kc-honk.js','kc-honk.css','kc-voice.js','kc-rides.js','bb-player.js','kc-signs.js','kc-third.js','kc-district.js','universe.js','walk-kit.js','walk-kit.css','causeway.html','causeway.js','howard-shift.js','howard-mall.html','howard-mall.css','howard-mall.js','howard-mall-core.js','drag.html','drag.css','drag.js','drag-live.js','fleet.html','fleet.css','fleet.js','fleet-core.js','fleet-ocean.js','fleet-audio.js','fleet-narration.js','stl-nights.html','stl-nights.css','stl-nights.js','stl-core.js','stl-kit.js','wicked.html','wicked.css','wicked.js','wicked-book.js','wicked-core.js','wicked-hell.js','wicked-kit.js','wicked-levels.js','wicked-pack.js','wicked-page.js','wicked-streets.js','hell-sim.js','wicked-dread.js','blueback-capstone.js','satan-ledger.js','validate-hell-pack.js','blueback-sigils.js','heavell.html','heavell.css','heavell.js','heavell-core.js','heavell-kit.js', 'heavell-dread.js', 'heavell-ending.js', 'heavell-weigh.js','heavell-lines.js','queen.html','queen.css','queen.js','queen-core.js','queen-kit.js','queen-rig.js','queen-gear.js','queen-ik.js','queen-ballistics.js','queen-camera.js','queen-sound.js','badly-broken.html','badly-broken.css','badly-broken.js','badly-core.js','badly-lines.js','story-voice.js','noir-models.js','ales-circle.html','ales-circle.css','ales-circle.js','ales-core.js','ales-models.js','story-kit.js','salt-core.js','black-salt.html','black-salt.css','black-salt.js','the-things-we-keep.html','the-things-we-keep.css','the-things-we-keep.js','crossroads.html','crossroads.js','crossroads.css','crossroads-book.js','crossroads-core.js','crossroads-trailer.mp4','misfits-world.js','aerospace-core.js','aerospace-subsystems.js','aerospace-rig.js','aerospace-starship.js','aerospace-bridge.js','aerospace-bridge-slots.js','aerospace-worker.js','aerospace-hud.js','story-engine.js','misfits.css','slaughterhaus-8.html','slaughterhaus-8.js','slaughterhaus-8-book.js','alone.html','alone.js','alone-book.js','magic-girl-black.html','magic-girl-black.js','magic-girl-black-book.js','doobeflunkin.html','institute.html','institute.js','institute.css','institute-catalog.js','registrar.html','registrar.js','practice.html','practice.js','institute-tests.js','osats.html','osats.css','osats.js','certificate.html','certificate.css','certificate.js','anatomy.html','anatomy.css','anatomy.js','operating-room.html','operating-room.css','operating-room.js','operating-room-core.js','operating-room-mpm.js','operating-room-worker.js','ekg.html','ekg.css','ekg.js','ekg-core.js','university-share.jpg','university-commercial.mp4','doobeflunkin.js','doobeflunkin-book.js','keep-book.js','keep-core.js','keep-levels.js','keep-view.js','keep-say.js','keep-game.js','bb-sight.js','bb-sight.css','bb-sight-core.js','bb-sight-worker.js','kc-grid.js','kc-live.js','kc-3d.html','kc-3d.css','kc-3d.js','kc-on-the-beat.js','kc-member-identity.js','kc-exchange.js','kc-gameplay-capture.js','kc-bodycam.js','kc-premium-members.js', 'kc-map-materials.js','aero-models.js','kc-people.js','kc-society.js','kc-dash.js', 'kc-traffic.js','npc-aerospace-core.js','kc-air-npcs.js', 'kc-souls.js', 'kc-souls-view.js', 'kc-mind.js', 'kc-home.js', 'kc-shops.js', 'bb-interior.js', 'bb-fishing.js', 'bb-camera.js', 'bb-npc-vision.js', 'bb-speech.js', 'kc-court.js', 'npc-reactions.html', 'npc-reactions.css', 'npc-reactions.js', 'npc-reactions-sample.json', 'kc-drive.js','aero-vehicles.js','index.html','floor.css','crypto-lite.js','engine.js','floor.js','tv.js','rack.js','dealer-portrait.js','dominoes-allfives.js','dominoes.js','rooms.js','opening.js','walk.js','kc-world.js','casino-hall.js','sanctum.js','amphitheater.js','oracle-audio.js','ezmerelda-oracle.js','stage-queue.js','presence.js','stage-presets.js','ezmerelda-voice.js','ezmerelda-portrait.js','ez-checkin.js','ez-checkin.css','chess-game.js','chess-arena.js','chess-engine.js','chess-audio.js','chess-tactics.js','chess-oracle.js','chess-broadcast.js','promo-screen.js','truth-ave.html','bb-store.js','bb-report.js','game-sw.js','game-pwa.js','truth-ave-icon-192.png','truth-ave-icon-512.png','truth-ave-icon-maskable-512.png','werewolf-icon-192.png','werewolf-icon-512.png','werewolf-icon-maskable-512.png','truth-ave.css','truth-ave.js','truth-ave-core.js','truth-ave-seal.js','run-record.js','truth-ave-atlas.js','local-city-streets.js','kc-streets.js','kc-centerlines.js','truth-ave-humans.js','truth-ave-master.js','truth-ave-audio.js','truth-ave-net.js','bb-playfab.js','truth-ave-armory.js','truth-ave-ballistics.js','truth-ave-transit.js','truth-ave-clip.js','truth-ave-realism.js','truth-ave-traffic.js','truth-ave-neurokinetic.js','truth-ave-gestures.js','truth-ave-silhouette.js','truth-ave-swarm.js','truth-ave-vocal.js','truth-ave-spatial.js','truth-ave-subtitles.js','truth-ave-proximity.js','truth-ave-face.js','truth-ave-voice.js','truth-ave-radio.js','truth-ave-combat.js','truth-ave-vehicle.js','truth-ave-arsenal.js','truth-ave-tactical.js','truth-ave-police.js','truth-ave-musclecar.js','truth-ave-carphysics.js','truth-ave-v8.js','truth-ave-openings.js','game-input.js','phone-hud.js','phone-hud.css','truthave.html','truth-ave-privacy.html','truth-ave-terms.html','truth-ave-privacy.css','truth-ave-privacy.js','truthave.css','truth-ave-key.jpg','truth-ave-street.jpg','truthave-d1.webp','truthave-d2.webp','truthave-d3.webp','truthave-d4.webp','truthave-d5.webp','truthave-d6.webp','truthave-d7.webp','truthave-d8.webp','truthave-d9.webp','killa-city.html','killa-city.css','killa-light.js','killa-city.js','kc-kit.js','kc-storefronts.js','truth-ave-city.js','werewolf-tour.js','stl-landmarks.js','london-landmarks.js','london-crossings.js','london-environment.js','london-nightmare.js','london-nightmare-core.js','gnc-apn-guidance.js','london-keyart.webp','werewolf.html','werewolf.css','gate70.html','gate70.js','gate70-core.js','gate70-fly.js','gate70-farm.js','gps-mapper.js','gate70.css','cave-kit.html','cave-kit.js','cave-kit.css','prison-sim.html','prison-sim.js','prison-sim.css','prison-werewolf.html','prison-werewolf.js','prison-werewolf.css','afro-drac.js','car-gadgets.js','underground-dungeon-props.js','underground.html','city-life-core.js','underground-store.js','city-life.js','underground.js','underground.css','courtroom.html','courtroom.js','courtroom.css','dungeon-chamber.html','dungeon-chamber.js','dungeon-chamber.css','crossing.html','crossing.js','crossing-core.js','crossing.css','cave-world.html','cave-world.js','cave-world-page.js','cave-world.css','underground-core.js','underground-guillotine.js','underground-bull.js','underground-pit.js','underground-snare.js','underground-lasers.js','underground-gadgets.js','underground-ice.js','underground-cave.js','underground-bats.js','underground-crawl.js','underground-flood.js','underground-eels.js','orbit-core.js','orbit-bay.js','i70.html','i70.css','i70.js','i70-kit.js','i70-exits.js','live-feeds.js','truth-ave-travel.js','bb-chat.js','bb-chat.css','estates.html','estates.css','estates.js','estates-data.js','estate-world.js','jet-core.js','jet-avionics.js','jet-atc.js','geo-tiles.js','manual.html','manual.css','sunken-town.html','sunken-town.css','sunken-town.js','sunken-town-3d.js','river-plate-launch.js','river-plate-interior.js','river-plate-confluence.js','river-plate-captain.js','photo-art.js','photo-i70-keyart.js','photo-i70-rig.js','photo-i70-weigh.js','photo-i70-chase.js','photo-estate.js','photo-stallion.js','photo-clydesdales.js','photo-horsechase.js','hall-v2.js','hall/scenes.json','hall/flagship.webp','estate-horses.js','estate-equine.js','geo-terrain.js','ez-copilot.js','ez-copilot.css','bb-sfx.js','bb-music.js','estate-farm.js','estate-farm-world.js','air-patrol.js','estate-story.js','bb-notify.js','bb-notify.css','ozark-dive.html','ozark-dive.js','ozark-dive.css','dive-physics.js','dive-world.js','dive-life.js','photo-dive-surface.js','photo-dive-town.js','photo-dive-cave.js','photo-dive-chamber.js','paramotor.html','paramotor.js','paramotor.css','paramotor-core.js','paramotor-menu.js','paraglider-asset.js','diesel.html','diesel.js','diesel.css','diesel-core.js','truck-it-up-board.webp','riverboat.html','riverboat.js','river-look.js','river-boat.js','river-traffic.js','river-towns.js','river-captain.js','river-helmsman.js','river-howard.js','riverboat.css','boat-core.js','riverboat-art.js','bullet-train.html','bullet-train.js','bullet-train.css','bullet-train-core.js','bullet-trivia-bank.js','bullet-cab.js','bullet-quiz-voice.js','estate-raid.js','estate-raid-core.js','heist.html','heist.js','heist-surfaces.js','heist.css','heist-core.js','heist-hook.js','prospect.html','prospect.js','prospect-render.js','prospect.css','prospect-core.js','prospect-mission.js','prospect-mission.css', 'prospect-outside.js', 'paseo.html', 'paseo.js', 'paseo-render.js', 'paseo.css', 'paseo-core.js', 'paseo-mansion.js', 'kc-sky.js', 'kc-vehicles.js', 'she-devil.html', 'she-devil.js', 'she-devil-men.js','she-devil-light.js','she-devil-sky.js','she-devil-street-kit.js', 'she-devil.css', 'she-devil-core.js', 'she-devil-story.js', 'deep-funk.js', 'voices.js','estate-house.js','diesel.webmanifest','chamber-sims.html','chamber-sims.css','chamber-sims.js','chamber-sims-preview.js','chamber-brand.js','chamber-machines.js','chamber-economy.js','kenworth-triples.js','heli-core.js','standards/isa-atmosphere.js','chamber-flight.js','discovery-flight.js','barber-chair.js','truth-ave-action.js','court-action.js','kmkc-action.js','swim-action.js','diesel-sw.js','diesel-pwa.js','diesel-icon-192.png','diesel-icon-512.png','diesel-icon-maskable-512.png'];
floorFiles.push('mo-work-zones.js','kc-flight.js','kc-civic.js','kc-third-tour.js','kc-civic-data.js','kc-civic.css','nasa-regional.js');
floorFiles.push('keeper.html','keeper.css','keeper.js','keeper-core.js','keeper-levels.js','keeper-book.js','keeper-art.js','keeper-view.js','keeper-gps.js','keeper-places.js','keeper-sound.js','keeper-say.js','keeper-city.json','keeper-floor.mp4','keeper-floor.jpg','keeper-share.jpg');
floorFiles.push('river-stage.js','kmkc-air-core.js','kmkc-air-view.js','kmkc-airport.js','kc-rail-view.js','transport-audio.js','public-safety-manager.js','kc-living-core.js','kc-living-view.js','kc-municipal-justice.js','kc-community-core.js','kc-station-view.js','kc-community-view.js');
floorFiles.push('mystery-reels.html','mystery-reels.js');
floorFiles.push('the-gay-area-opening.js','the-gay-area-screens.js','the-gay-area.css','the-gay-area.html','the-gay-area.js','the-gay-area-city.js','the-gay-area-book.js');
floorFiles.push('kc-roofs.js','kc-real.js');
floorFiles.push('homes.html','homes.js','homes.css','homes-core.js','homes-list.js','homes-signs.js','homes-photos.js','homes-tour.js','homes-commute.js'); // homes for sale, on the live Kansas City map
floorFiles.push('level-zero-book.js','level-zero-core.js','level-zero-lessons.js','level-zero-ui.js','level-zero.css','level-zero.html','level-zero.js'); // Level Zero — isolated new game release
floorFiles.push('kc-stl-landmarks.js','kc-terrain-physics.js'); // Missouri extension of KC-3D: St. Louis/corridor set pieces + world-wide terrain physics
floorFiles.push('kc-expansion-landmarks.js','i55-route.js','i35-route.js','i44-route.js'); // Chicago + Oklahoma extensions of KC-3D: set pieces and the interstate centerlines
floorFiles.push('kc-balloon.js','kc-boat.js'); // the balloon and boat modes of KC-3D (Howard, 2026-12-27)
floorFiles.push('kc-trip-routes.js'); // directional trip routes + trip vehicles (car/van/motorcycle/18-wheeler/hovercraft) for KC-3D (Howard, 2026-12-27)
floorFiles.push('kc-us66-landmarks.js','us66-route.js','us66-join-route.js','kc-us66-trip.js'); // Route 66 end to end (Howard, 2026-12-28): the Mother Road's centerlines, its trip assembly on kc-trip-routes.js, and its set pieces
floorFiles.push('branch-howidian-sanctuary.js','kc-howidian-charter.js','kc-howidian-church.js'); // Branch Howidian Church in KC-3D (Howard, 2026-12-28): his sanctuary module, the Charter text, and the living-city integration at E 18th & Prospect
floorFiles.push('kc-police.js','kc-police-roster.js','kc-municipal-laws.js','kc-law-link-guard.js','kc-law-enforcement-engine.js','kc-tactical-audio.js','kc-tactical-support.js','kc-officer-rig.js','kc-cue-rig-bridge.js','kc-cue-matrix-data.js','kc-enforcement-ui.js','kc-enforcement.css'); // Law Enforcement Engine in KC-3D (Howard, 2026-12-28): his engine/roster/laws/guard/tactical kit + the world side (patrols, polygons, signal nodes) and the vanilla overlays
floorFiles.push('howard-rice-aerospace.js','flight-school.js','aerospace-booking-rental.js','aerospace-menu-entry.js','flight-school-menu-entry.js','discovery-rotation.js','discovery-conversation.js','discovery-narration-expanded.js','flight-school-hangar.js','flight-school-lesson.js','flight-school-logbook.js','flight-school-aircraft.js','flight-school-spectator.js'); // Howard Rice Aerospace + the Flight School in the living world (Howard, 2026-12-28): company, school, desk, hangars, lesson, logbook, aircraft memory, spectator
// Include the whole dependency chain of the desks already imported by kc-3d.js.
floorFiles.push('flight-school-narration.js', 'kc-marinas-desk.js', 'kc-living-code.js',
  'kc-offense-copy.js', 'kc-law-citations.js', 'kcmo-code-library.js', 'kcmo-code-index.js',
  'kc-truth-logistics.js');
floorFiles.push(...[
  'truth-career', 'truth-depot-clock', 'truth-fleet', 'truth-freight-board',
  'truth-hubs', 'truth-logistics-data', 'truth-menu-entry', 'truth-personal-rigs',
  'truth-rental', 'truth-rig-visual', 'truth-trucks-memory', 'truth-world-paths',
].map(name => 'truth-logistics/' + name + '.js'));
floorFiles.push('kc-precinct-hq.js'); // KCPD Headquarters in KC-3D (Howard, 2026-12-28): the precinct HQ set piece at Locust & E 12th — ON THE BEAT dispatch origin, the Chief's office over the door; its kc3d/precinct assets ride the kc3d recursive copy
floorFiles.push('kc-railroad.js','kc-railroad.css','kc-rail-core.js','kc-rail-stock.js','kc-rail-sound.js','kc-rail-luxury.js','kc-rail-people.js'); // the Railroad: drivable trains on the living map
floorFiles.push('kc-visiphone-dock.js'); // Visiphone tab in KC-3D (Howard, 2026-12-31): kc-3d.js imports it, so the build needs it
floorFiles.push('kc-bigblue-dock.js'); // Big Blue dock for KC-3D (Howard, 2026-12-31): the Fish button's framed panel for Big Blue, the map's fishing sim; the game itself ships from public/big-blue/
floorFiles.push('discovery-narration.js','simkit-core.js'); // R7: the Discovery Flight, fully narrated — its narration module, and the SimKit core it and chamber-sims.js import
floorFiles.push('bb-credits.js','bb-cosmetic-shop.js','cosmetic-shop.html'); // the Vanity Shop (monetization layer): shared play-credit wallet + vanity-only cosmetic shop + its floor page
// Existing /court-3d and /dump-sim redirects must land on complete pages.
floorFiles.push('court-3d.html','court-3d.css','court-3d.js','court-3d-core.js',
  'dump-sim.html','dump-sim.css','dump-sim-page.js','dump-sim.js','kc3d-tickets.js','kc3d-tickets-catalog.js');
// Existing floor modules needed by the barber, court, truck, KC3D and airport imports.
floorFiles.push('simkit-barber.js','court-cases.js','court-people.js','simkit-dynamics.js','simkit-rig.js','kc3d-simkit.js','kmkc-scenarios.js','court-offences.js','kc3d-standing.js','kc3d-citizen-link.js','kc3d-barber.js','kc3d-works.js','kc3d-swim.js','kc3d-court.js','kc3d-tunnels.js','kmkc-ambience.js','simkit-aviation.js','kc3d-report.js','simkit-dump.js','simkit-swim.js');
const i70ExitIndex=floorFiles.indexOf('i70-exits.js');
if(i70ExitIndex<0) throw new Error('i70-exits.js missing from casino floor build');
floorFiles.splice(i70ExitIndex + 1, 0, 'i70-route.js', 'i70-scenery.js', 'i70-buildings.js', 'i70-car.js', 'i70-vehicle.js', 'i70-bike.js', 'i70-fleet.js', 'i70-trees.js', 'i70-towers.js', 'i70-sun.js', 'i70-light.js', 'i70-skyline.js', 'i70-downtown.js', 'i70-season.js', 'i70-snow.js', 'i70-snowfall.js');
// I-70 corridor (KCMO<->STL expansion): these files are in the repo and were deployed 2026-12-27
// (d6b5bfbb), but were never added to this allowlist, so every allowlist build since has dropped
// them and /casino-floor/i70-corridor/* 404s live. Publish them alongside the I-70 game (additive).
floorFiles.push('i70-corridor/corridor-data.js','i70-corridor/corridor-config.js','i70-corridor/corridor-landmarks.js','i70-corridor/corridor-traffic.js','i70-corridor/corridor-items.js','i70-corridor/items-ledger-seed.json','i70-corridor/cab-adapter.js','i70-corridor/i70-run-upgrade.js','i70-corridor/ASSETS-USED.md','i70-corridor/INTEGRATION.md','i70-corridor/tests/test-corridor.mjs','i70-corridor/tests/test-cab-adapter.mjs','simkit-replay.js','simkit-dead-reckoning.js');
// casino-floor name -> file in assets/photoreal
export const streetKit=Object.fromEntries(['atlas-color','atlas-normal','atlas-orm','rooms','sidewalk'].flatMap(n=>['','-512'].map(q=>[`street-kit-${n}${q}.webp`,`models/kc-street-kit/${n}${q}.webp`]))); // She Devil's street
export const i70Kit={'i70-kit-road.glb':'models/i70-road-segment-40ft/i70-road-segment-40ft.glb','i70-kit-guardrail.glb':'models/i70-guardrail-mgs/i70-guardrail-mgs_lod0.glb','i70-kit-guardrail-lod1.glb':'derived/i70/guardrail-lod1.glb','i70-kit-sign-kc.glb':'models/i70-guide-sign-kansas-city/i70-guide-sign-kansas-city_lod0.glb','i70-kit-grass-base.webp':'derived/i70/grass-base.webp','i70-kit-grass-normal.webp':'derived/i70/grass-normal.webp','i70-kit-night-env.webp':'derived/i70/night-env.webp'};
// Start Yo Diesel's road and yard surfaces, made smaller from the originals by tools/photoreal/derive_diesel.py
export const dieselKit={'diesel-asphalt.webp':'derived/diesel/asphalt.webp','diesel-asphalt-normal.webp':'derived/diesel/asphalt-normal.webp','diesel-concrete.webp':'derived/diesel/concrete.webp'};
// Sexchun 8 Radio goes on every game page. [page, options]; corner: 0 bottom left, 1 top left, 2 top right, 3 bottom right, 4 right side.
// Black Salt can use the camera, so nothing outside this site loads there: he plays his own beat instead of YouTube.
const QUIET=new Set(['level-zero.html','mystery-reels.html','homes.html','manual.html','truth-ave-privacy.html','truth-ave-terms.html','npc-reactions.html','book-tour.html','truthave.html','werewolf.html','truth-ave-store.html','cosmetic-shop.html','truth-ave-store-ldn.html']);
export const RADIO_CORNER={'truth-ave.html':4,'room.html':3,'paseo.html':0,'she-devil.html':0,'bullet-train.html':0,'black-salt.html':0};
/** Games with their own player for recorded lines, and pages that aren't games. Everything else gets the narrator (narrator.js). */
const OWN_VOICE=new Set(['the-gay-area.html','heavell.html','stl-nights.html','badly-broken.html','fleet.html','wicked.html']);
export function addNarrator(out){
  const dir=join(out,'casino-floor'),pages=readdirSync(dir).filter(f=>f.endsWith('.html')&&!QUIET.has(f)&&!OWN_VOICE.has(f)&&f!=='index.html');
  for(const f of pages){const file=join(dir,f),html=readFileSync(file,'utf8');if(html.includes('data-narrator'))continue;writeFileSync(file,html.replace('</head>','<script type="module" src="/casino-floor/narrator.js" data-narrator></script>\n</head>'));}
  return pages;
}
export function addRadio(out){
  const dir=join(out,'casino-floor'),pages=[...readdirSync(dir).filter(f=>f.endsWith('.html')&&!QUIET.has(f)).map(f=>[join(dir,f),f]),[join(out,'room.html'),'room.html']];
  for(const [file,name] of pages){const html=readFileSync(file,'utf8');if(!html.includes('</body>')||!html.includes('</head>'))throw Error('No place for the radio: '+name);
    // Some pages ship the same station for direct use outside the build.
    if (html.includes('data-sexchun8') && html.includes('/casino-floor/sexchun8.css')) continue;
    writeFileSync(file,html.replace('</head>','<link rel="stylesheet" href="/casino-floor/sexchun8.css">\n</head>').replace('</body>',`<script type="module" src="/casino-floor/sexchun8.js" data-sexchun8 data-youtube="${name==='black-salt.html'?'no':'yes'}" data-corner="${RADIO_CORNER[name]??2}"></script>\n</body>`));}
  return pages.map(p=>p[1]);
}
export function buildCasino(out=join(repo,'dist-casino')) {
  out=resolve(out);
  // Never erase source files or an arbitrary output directory.
  if(out!==join(repo,'dist-casino'))throw Error('Build output must be dist-casino');
  return orDelete(out,()=>assemble(out)); // a build that fails at any step leaves nothing to publish
}
function assemble(out) {
  const rootPublic=join(repo,'public'),floor=join(repo,'axiom0-casino','floor');
  for(const artifact of ['media/afrotron-promo.mp4','media/afrotron-promo.webp','media/rooms.webp','media/blueback-opening.mp4','media/opening-poster.webp','index.html','room.html','room.js','club-api.js','admin.html','admin.js','sw.js']) {
    const file=join(rootPublic,artifact);
    if(!existsSync(file)||!statSync(file).size)throw Error('Missing required asset: '+artifact);
  }
  for(const name of floorFiles)if(!existsSync(join(floor,name)))throw Error('Missing floor asset: '+name);
  const priorVideo=join(floor,'hrm-opening.mp4'),priorPoster=join(floor,'hrm-seal-poster.jpg');
  const preservedOpening=existsSync(priorVideo)&&existsSync(priorPoster)&&statSync(priorVideo).size>100000&&statSync(priorPoster).size>10000;
  let floorHtml=readFileSync(join(floor,'index.html'),'utf8');
  // If the newer floor cut is absent in Git, use the existing checked-in
  // lobby opening rather than leave missing files. Retain the real root video.
  if(!preservedOpening)floorHtml=floorHtml.replace('poster="hrm-seal-poster.jpg"','poster="/media/opening-poster.webp"').replace('src="hrm-opening.mp4"','src="/media/blueback-opening.mp4"');
  rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});
  cpSync(rootPublic,out,{recursive:true});
  buildSync({entryPoints:[join(repo,'graphics/table.js')],bundle:true,minify:true,format:'iife',target:'es2022',logOverride:{'import-is-undefined':'error'},outfile:join(out,'blueback3d.js')});
  cpSync(join(repo,'graphics/THREE-LICENSE.txt'),join(out,'THREE-LICENSE.txt'));
  const target=join(out,'casino-floor');mkdirSync(target);
  cpSync(join(repo,'node_modules/three/build/three.module.js'),join(target,'three.module.js'));
  for(const name of floorFiles)cpSync(join(floor,name),join(target,name));
  // The existing standalone Klondike rules run entirely in the browser.
  // Ship the plain-web edition, without marketplace SDKs or test files.
  const soloDir=join(target,'solitaire');mkdirSync(soloDir);
  for(const name of ['game.js','rules.js','platform.js','style.css'])cpSync(join(repo,'portal','solitaire',name),join(soloDir,name));
  const soloHtml=readFileSync(join(repo,'portal','solitaire','index.html'),'utf8')
    .replace('<!--PLATFORM_SDK-->','')
    .replace('<header id="hud">','<header id="hud"><a class="mode-back" href="/room?game=solitaire">← Game modes</a>')
    .replace('<main id="board"','<p class="single-note">Single player · No wagers · Progress saved on this device</p><main id="board"');
  writeFileSync(join(soloDir,'index.html'),soloHtml);
  // Host navigation, no changes to the card rules or marketplace editions.
  writeFileSync(join(soloDir,'style.css'),readFileSync(join(soloDir,'style.css'),'utf8')+
    '\n.mode-back{color:#f4efe2;border:1px solid #d4af5f;border-radius:8px;padding:8px;font-size:13px;text-decoration:none;white-space:nowrap;touch-action:manipulation}.single-note{font-size:12px;text-align:center;padding:4px 6px;color:#dfe6ef}.mode-back:focus-visible{outline:2px solid white;outline-offset:2px}@media(prefers-reduced-motion:reduce){.card,.card.hint,.card.shake,.slot.hint,#board.won .card,#splash,#toast{animation:none!important;transition:none!important}}\n');

  // Ship the seven Truth Ave episodes in the same job list as the original six.
  buildSync({entryPoints:[join(floor,'prospect-core.js')],bundle:true,format:'esm',target:'es2022',
    charset:'utf8',external:['./aero-models.js'],outfile:join(target,'prospect-core.js')});
  cpSync(join(repo,'src/drag-core.mjs'),join(target,'drag-core.js')); // the drag server judges races with these same rules
  cpSync(join(floor,'fleet-narration'),join(target,'fleet-narration'),{recursive:true}); // Ziggy's recorded lines for Gulf Fleet
  cpSync(join(floor,'tour-voice'),join(target,'tour-voice'),{recursive:true}); // Ezmerelda's recorded lines
  cpSync(join(floor,'queen-voice'),join(target,'queen-voice'),{recursive:true}); // Queen Arrion's
  cpSync(join(floor,'badly-voice'),join(target,'badly-voice'),{recursive:true}); // everything Badly Broken says
  cpSync(join(floor,'heavell-voice'),join(target,'heavell-voice'),{recursive:true});
  cpSync(join(floor,'sexchun8-voice'),join(target,'sexchun8-voice'),{recursive:true}); // the DJ on every station
  cpSync(join(floor,'stl-voice'),join(target,'stl-voice'),{recursive:true});
  cpSync(join(floor,'wicked-voice'),join(target,'wicked-voice'),{recursive:true}); // Wicked Cricket's cast
  cpSync(join(floor,'keeper-map'),join(target,'keeper-map'),{recursive:true}); // Keeper of the Rage: nine real blocks
  if(existsSync(join(floor,'said-voice')))cpSync(join(floor,'said-voice'),join(target,'said-voice'),{recursive:true}); // the narrator, every game
  if(existsSync(join(floor,'discovery-voice-expanded')))cpSync(join(floor,'discovery-voice-expanded'),join(target,'discovery-voice-expanded'),{recursive:true}); // the Flight School's 937-line expansion library (Howard, 2026-12-28)
  cpSync(join(repo,'src/tour-core.mjs'),join(target,'tour-core.js')); // the history bus runs on this timetable on both ends
  // Body tracking for characters who can see (bb-sight.js). Pinned to 0.10.21: later versions send usage logs to Google.
  { const vision=join(repo,'node_modules/@mediapipe/tasks-vision'),sight=join(target,'sight'),code=readFileSync(join(vision,'vision_bundle.cjs'),'utf8').replace(/\n?\/\/# sourceMappingURL=.*/,'');
    if(/https?:\/\/[a-z0-9.-]*googleapis\.com/.test(code))throw Error('This tasks-vision version reports usage to Google. Use 0.10.21.');
    mkdirSync(sight);writeFileSync(join(sight,'vision.js'),code);for(const f of ['vision_wasm_internal.js','vision_wasm_internal.wasm'])cpSync(join(vision,'wasm',f),join(sight,f));cpSync(join(floor,'pose-lite.task'),join(sight,'pose-lite.task'));cpSync(join(repo,'docs/MEDIAPIPE-LICENSE.txt'),join(sight,'MEDIAPIPE-LICENSE.txt')); }
  // The campaign pack every game's signs and screens show (bb-campaign.js). A file named in the pack must exist.
  { const dir=join(floor,'campaign'),pack=JSON.parse(readFileSync(join(dir,'pack.json'),'utf8'));for(const f of [...pack.signs,...pack.banners,...pack.videos,...(pack.film?[pack.film.file,pack.film.poster]:[])])if(!existsSync(join(dir,f)))throw Error('Campaign pack names a missing file: '+f);if(!/^Paid for by .+, .+, Treasurer$/.test(pack.paidFor))throw Error('Campaign pack needs its "Paid for by" line');cpSync(dir,join(target,'campaign'),{recursive:true}); }
  cpSync(join(floor,'hall'),join(target,'hall'),{recursive:true}); // Hallway V2 concept art (flagship + 100 scenes)
  cpSync(join(floor,'london3d'),join(target,'london3d'),{recursive:true});
  // Retain the desk's own recorded instruction when packaged with the source.
  for (const [lessons, name] of [['narration/flight-school', /^fs-[a-z0-9-]+\.mp3$/], ['narration/gay-area', /^[0-9]{3}-[a-z0-9-]+\.mp3$/]]) if (existsSync(join(floor, lessons))) {
    mkdirSync(join(target, lessons), {recursive:true});
    for (const clip of readdirSync(join(floor, lessons), {withFileTypes:true})) {
      if (clip.isFile() && name.test(clip.name))
        cpSync(join(floor, lessons, clip.name), join(target, lessons, clip.name));
    }
  }
  cpSync(join(floor,'kc3d'),join(target,'kc3d'),{recursive:true}); // Truth Ave v2 kit: Howard avatar, City Hall, skyline sculpture, PBR materials
  // Bloom for the Oracle world: Three.js addons bundled against the shared three.module.js.
  buildSync({entryPoints:[join(floor,'postfx-src.js')],bundle:true,minify:true,format:'esm',target:'es2022',outfile:join(target,'postfx.js'),external:['three']});
  buildSync({entryPoints:[join(floor,'gltf-src.js')],bundle:true,minify:true,format:'esm',target:'es2022',outfile:join(target,'gltf.js'),external:['three']});
  { const g=join(target,'gltf.js'),gx=readFileSync(g,'utf8').replace(/from\s*"three"/g,'from"./three.module.js"');if(/from\s*"three"/.test(gx))throw Error('gltf.js must import the shared three.module.js');writeFileSync(g,gx); }
  // Google's photo city: tile streaming + glTF + Draco, and the decoder itself served from here.
  buildSync({entryPoints:[join(floor,'real-city-src.js')],bundle:true,minify:true,format:'esm',target:'es2022',outfile:join(target,'real-city.js'),external:['@bb/three'],alias:{'three/addons':join(repo,'node_modules/three/examples/jsm'),three:'@bb/three'}});
  { const q=join(target,'real-city.js'),qx=readFileSync(q,'utf8').replace(/from\s*"@bb\/three"/g,'from"./three.module.js"');if(/["']@bb\/|["']three["'/]/.test(qx)||!qx.includes('./three.module.js'))throw Error('real-city.js must import the shared three.module.js');writeFileSync(q,qx); }
  mkdirSync(join(target,'draco'),{recursive:true});for(const f of ['draco_wasm_wrapper.js','draco_decoder.wasm','draco_decoder.js'])cpSync(join(repo,'node_modules/three/examples/jsm/libs/draco/gltf',f),join(target,'draco',f));
  // Anatomy explorer: glTF + meshopt + orbit controls, bundled against the shared three.module.js.
  buildSync({entryPoints:[join(floor,'anatomy-src.js')],bundle:true,minify:true,format:'esm',target:'es2022',outfile:join(target,'anatomy-kit.js'),external:['three']});
  { const a=join(target,'anatomy-kit.js'),ax=readFileSync(a,'utf8').replace(/from\s*"three"/g,'from"./three.module.js"');if(/from\s*"three"/.test(ax))throw Error('anatomy-kit.js must import the shared three.module.js');writeFileSync(a,ax); }
  if(existsSync(join(floor,'anatomy')))cpSync(join(floor,'anatomy'),join(target,'anatomy'),{recursive:true}); // body models built by .github/workflows/anatomy-build.yml
  // I-70 road kit: its loaders, plus only the staged photoreal files the game uses (assets/ itself is never deployed).
  buildSync({entryPoints:[join(floor,'i70-kit-src.js')],bundle:true,minify:true,format:'esm',target:'es2022',outfile:join(target,'i70-kit-loaders.js'),external:['three']});
  { const k=join(target,'i70-kit-loaders.js'),kx=readFileSync(k,'utf8').replace(/from\s*"three"/g,'from"./three.module.js"');if(/from\s*"three"/.test(kx))throw Error('i70-kit-loaders.js must import the shared three.module.js');writeFileSync(k,kx); }
  for(const [name,src] of Object.entries({...i70Kit,...streetKit,...dieselKit}))cpSync(join(repo,'assets/photoreal',src),join(target,name));
  const postfx=join(target,'postfx.js'),fx=readFileSync(postfx,'utf8').replace(/from\s*"three"/g,'from"./three.module.js"');
  if(/from\s*"three"/.test(fx)||!fx.includes('./three.module.js'))throw Error('postfx.js must import the shared three.module.js');
  writeFileSync(postfx,fx);
  buildEngine(repo,target); // AXIOM pipeline modules from engine/axiom (opt-in)
  // The Pinnacle Game: chess.js rules, Stockfish 19 (GPL-3.0) and the Sovereign core.
  buildSync({entryPoints:[join(floor,'chess-rules-src.js')],bundle:true,minify:true,format:'esm',target:'es2020',outfile:join(target,'chess-rules.js'),logLevel:'error'});
  const sf=join(repo,'node_modules/stockfish/bin');
  for(const f of ['stockfish-19-lite-single.js','stockfish-19-lite-single.wasm'])cpSync(join(sf,f),join(target,f));
  cpSync(join(repo,'node_modules/stockfish/Copying.txt'),join(target,'STOCKFISH-LICENSE.txt'));
  cpSync(join(repo,'node_modules/chess.js/LICENSE'),join(target,'CHESSJS-LICENSE.txt'));
  // The Rust engine is compiled to WebAssembly in CI; without it the page uses the JavaScript path.
  const sov=join(repo,'engines/sovereign/target/wasm32-unknown-unknown/release/sovereign.wasm');
  if(existsSync(sov))cpSync(sov,join(target,'sovereign.wasm'));
  // HLS for the Sankofa Stage, loaded only when an .m3u8 link plays (Safari plays HLS natively).
  buildSync({entryPoints:[join(repo,'node_modules/hls.js/dist/hls.light.mjs')],bundle:true,minify:true,format:'esm',target:'es2020',outfile:join(target,'hls.js'),logLevel:'error'});
  // Bundle local speech only on pages whose CSP disallows fetching audio.
  function bank(names){
    const clips=Object.fromEntries(names.map(k=>[k,readFileSync(join(rootPublic,'voice',k+'.mp3')).toString('base64')]));
    return 'window.BluebackClips='+JSON.stringify(clips)+';\n';
  }
  const banter=readdirSync(join(rootPublic,'voice')).filter(f=>/^(opening|twist|finish)[a-z]\.mp3$/.test(f)).map(f=>f.slice(0,-4));
  if(banter.length!==34)throw Error('Missing Ezmerelda speech clips');
  writeFileSync(join(out,'ez-asides.js'),bank(banter).replace('window.BluebackClips=', 'Object.assign(window.BluebackClips,').replace('};', '});'));
  const floorBank=bank(['welcome','floor','walk','tv','studio','dominoes','won','lost','tie','turn','win','push','partial','loss']);
  writeFileSync(join(target,'floor.js'),floorBank+readFileSync(join(floor,'floor.js'),'utf8'));
  writeFileSync(join(target,'index.html'),floorHtml);
  if(preservedOpening){cpSync(priorVideo,join(target,'hrm-opening.mp4'));cpSync(priorPoster,join(target,'hrm-seal-poster.jpg'));}
  const standalone=readFileSync(join(repo,'blueback-casino','index.html'),'utf8')
    .replace('<summary>Ezmerelda\'s brain — Ollama connector</summary>',"<summary>Ezmerelda — local narration</summary><p>Managed SaaS: Ollama is disabled pending verification audit.</p>")
    .replace(/<p class="fine">Ezmerelda hosts from her local brain by default[\s\S]*?<\/p>/,'<p class="fine">Ezmerelda uses local deterministic narration on the managed service.</p>')
    .replace('id="ollamaTest"','id="ollamaTest" disabled')
    .replace('id="ollamaEndpoint"','id="ollamaEndpoint" disabled')
    .replace('id="ollamaModel"','id="ollamaModel" disabled')
    .replace('Not tested. Local brain hosting.','Local brain hosting. Managed Ollama connection disabled.');
  // Standalone cabinets have inline-only CSP. Bundle the same mixer at build time.
  function withAudio(html,id='alternate'){
    const style=readFileSync(join(rootPublic,'stage.css'),'utf8').split('#ez-aside{').at(-1);
    const mixer=bank([id,...banter])+readFileSync(join(rootPublic,'casino-audio.js'),'utf8')+'\n'+readFileSync(join(rootPublic,'screen-fit.js'),'utf8');
    if(!html.includes("function tone(")||!html.includes("$('soundBtn').addEventListener"))throw Error('Standalone audio hooks missing');
    return html
      .replace('<button id="soundBtn"', '<button id="ez-chat">♥ Ez</button><button id="hostBtn">Voice</button><button id="soundBtn"')
      .replace(/function tone\([^)]*\)\{[\s\S]*?\n\}/, 'function tone(f,d,type,delay,vol){BBAudio.tone(f,d,type,delay,vol)}')
      .replace(/\$\('soundBtn'\)\.addEventListener\('click',function\(\)\{[\s\S]*?\n\}\);/, "BBAudio.bind($('soundBtn')); BBAudio.bindVoice($('hostBtn')); BBAudio.banter($('ez-chat')); BBAudio.speak('Welcome to Blueback Gaming.','"+id+"'); window.addEventListener('blueback-sound',function(){if(!BBAudio.enabled&&typeof ambientNodes!=='undefined'&&ambientNodes)$('ambientBtn').click()});")
      .replace('if(!soundOn)', 'if(!BBAudio.enabled)')
      .replace('audio=audio||new (window.AudioContext||window.webkitAudioContext)();','audio=BBAudio.unlock();')
      .replace('connect(audio.destination)','connect(BBAudio.output)')
      .replace('o.start();lfo.start();return o;', 'o.start();lfo.start();return {stop:function(){o.stop();lfo.stop()}};')
      .replace('</head>',()=>'<style>#ez-aside{'+style+'</style><script>'+mixer+'</script></head>');
  }
  writeFileSync(join(out,'slots.html'),withAudio(standalone));
  writeFileSync(join(out,'orbital.html'),withAudio(readFileSync(join(repo,'orbital-slots','index.html'),'utf8'),'orbital'));
  writeStorePages(target); // app-store editions of Truth Ave and the werewolf
  addNarrator(out); addRadio(out); // after the store editions, which carry no YouTube
  writePolicies(repo,out); // /privacy/<game>: one privacy policy per game
  createRequire(import.meta.url)('../institute/coursework/build.mjs').buildCampus(out);
  stamp(repo,out);
  refuseBrokenBuild(repo,out); // last: throws if any game code in it cannot load
  return {out,preservedOpening};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const r=buildCasino();
  console.log('Built full casino:',r.out);
  console.log(r.preservedOpening?'Original floor opening preserved.':'Floor uses existing checked-in Blueback opening; separate HRM cut not in source.');
}

