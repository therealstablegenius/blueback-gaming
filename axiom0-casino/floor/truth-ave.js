/**
 * ============================================================================
 * KANSAS CITY: TRUTH AVE RELAY — Blueback 3D Engine
 * A first-person chase through real Kansas City streets inside Blueback Gaming.
 *
 *  - 9-task extraction sequence: Tasks 1–8 open Truth Ave, Task 9 keeps your soul
 *  - Howard, the Oracle of the Core: muscular, handsome, fast; phases through
 *    buildings, cuts off intersections, 11500K singularity field, soul-tether lock
 *  - Bound Sentinels on Independence Ave, 18th & Vine and Prospect; rival runners
 *    you can divert Howard onto with decoy telemetry beacons
 *  - GTA-style AfroKoin store (B): Blueback demo credits, nonredeemable
 *  - Opening, broadcast and three endings narrated (SpeechSynthesis + captions)
 *  - Player physics: AxiomHyperGeodesicCore (Q64.64, 240 Hz, wall-run, grapple)
 *  - City: KCMOStreetAtlasEngine (WGS84 projection, live OSM + weather, offline grid)
 * No real money, no wagering. Progress, AFK balance and soul status stay in localStorage.
 * ============================================================================
 */
import { place, roadside } from './bb-campaign.js';
import { CitySigns } from './kc-signs.js';
import { HonkCorner } from './kc-honk.js';
import * as THREE from './three.module.js';
import { AxiomHyperGeodesicCore, blackbodyRGB, rayAABB, EYE } from './truth-ave-core.js';
import { SealChain } from './truth-ave-seal.js';
import { KCMOStreetAtlasEngine, WINDOW_LIGHTS } from './truth-ave-atlas.js';
import { CityLook, createAsphaltTextures } from './truth-ave-realism.js';
import { CityTraffic } from './truth-ave-traffic.js';
import { CarRadio, DEFAULT_CAR_RADIO } from './truth-ave-radio.js';
import { StreetCombat } from './truth-ave-combat.js';
import { VehicleSystem, gaitName, HORSE_COLORS } from './truth-ave-vehicle.js';
import { ARSENAL_WEAPONS, ATTACHMENTS, SLOTS, fitFor, effectiveStats, buildGunModel } from './truth-ave-arsenal.js';
import { TacticalSystem, TACTICAL_CATALOG, TACTICAL_ORDER } from './truth-ave-tactical.js';
import { bounty } from './truth-ave-combat.js';
import { PoliceSystem } from './truth-ave-police.js';
import { VehicleFX } from './truth-ave-musclecar.js';
import { ProceduralV8Audio } from './truth-ave-v8.js';
import { RUNNERS, buildRunner, buildHoward, buildSentinel, animateHuman, tickHoward } from './truth-ave-humans.js';
import { AxiomAudioSystem, SCENE_SCRIPTS, TAUNTS } from './truth-ave-audio.js';
import { nextOpening } from './truth-ave-openings.js';
import { loadSettings, applySubtitles, installRemap, GamepadInput, renderSettings, diff } from './game-input.js';
import { AXIOM_ARMORY_CATALOG, AxiomArmorySystem, SHIELD_KNOCKBACK, SHIELD_STUN } from './truth-ave-armory.js';
import { AxiomNetClient } from './truth-ave-net.js';
import { playfab } from './bb-playfab.js';
import { TransitSystem } from './truth-ave-transit.js';
import { ApexSwarmCognition, SwarmWallCollider } from './truth-ave-swarm.js';
import { ClipRecorder, ClipPlayer, pickMime } from './truth-ave-clip.js';
import { paseoFountain, skylineLandmark, kitOn, QUALITY_LOW, worldPBR } from './kc-kit.js';
import { reserveStorefronts, placeStorefronts, StoreClerk } from './kc-storefronts.js';
import { CITY, cityText } from './truth-ave-city.js';
import { buildCitySet } from './stl-landmarks.js';
import { openInside } from './bb-interior.js';
import { renderLive } from './live-feeds.js';
import { createChat, chatTyping } from './bb-chat.js';
import { STORE } from './bb-store.js';
import { openReport } from './bb-report.js';
import { createCopilot } from './ez-copilot.js';
import { ARTISTS, pickFor } from './bb-music.js';
import { GATEWAYS, CITY_ORDER, tripMiles, leaveCity, takeArrival } from './truth-ave-travel.js';
import { ESTATE } from './estates-data.js';
import { ProspectMission } from './prospect-mission.js';
import { missionBuildings } from './kc-grid.js';
import { LiveCity, StreetFurniture, bend, kcMaterials, DISTRICTS, findPlace, tileAt, inCore, onGrid, KC_CREDIT } from './kc-live.js';
import { DayJob, fetchToday, kcDay, pickSpots, todayCard } from './kc-today.js';
import { createKCSky } from './kc-sky.js';
import { AERO, aeroModel } from './aero-models.js';
import { StreetPeople } from './kc-people.js';
import { ProceduralVocalSynth, VOICE_PROFILES } from './truth-ave-vocal.js';
import { SpatialVocalEmitter } from './truth-ave-spatial.js';
import { SubtitleSyncHUD } from './truth-ave-subtitles.js';
import { CityLife } from './city-life.js';
import { ProximityDialogueManager, DIALOGUE_PRIORITY } from './truth-ave-proximity.js';
import { StreetConversation } from './truth-ave-voice.js';
// London only: the Nine Nightmares and the werewolf form (no other city downloads them)
const LDN = CITY.werewolf ? await import('./london-nightmare.js') : null;

const $ = (id) => document.getElementById(id);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = window.matchMedia('(pointer: coarse)').matches;
// Full quality on every device by default (Howard's call); ?quality=low brings back the low-power mode.
const LOW = QUALITY_LOW;
const params = new URLSearchParams(location.search);
const LONDON_ASSET_PREVIEW = CITY.id === 'ldn' && params.get('london-assets') !== '0' && kitOn('london-env');
renderLive(document.getElementById('live-feeds'), CITY.id, CITY.name.toUpperCase(), document.getElementById('btn-resume'));

/* ---------- THE HIGHWAY: I-70 connects every Truth Ave city ---------- */
const arrival = takeArrival(CITY.id); // you drove in from I-70: same ride, same health, same heat
function currentRide() {
  const d = vehicles && vehicles.driving;
  return { ...(d && d.model ? { model: d.model } : {}), veh: d ? d.kind : 'car', color: d && d.color, hp: state.phase === 'running' ? state.health : 100, heat: police ? police.heat : 0 };
}
function hitTheHighway(to) {
  const ride = currentRide();
  if (ride.heat > 0) audio.caption('Police are on you — the Highway Patrol will be listening.', 2500);
  leaveCity(CITY.id, to, ride);
}
function buildHighway() { // called once the save has loaded (it shows your estate)
  const box = document.getElementById('highway'); if (!box || !GATEWAYS[CITY.id]) return;
  const head = document.createElement('div'); head.className = 'hw-head'; head.textContent = `THE HIGHWAY · I-70 EXIT ${GATEWAYS[CITY.id].exit}`; box.append(head);
  for (const id of CITY_ORDER) {
    if (id === CITY.id) continue;
    const g = GATEWAYS[id], b = document.createElement('button');
    b.type = 'button'; b.className = 'hw-go'; b.dataset.city = id;
    b.innerHTML = `<strong>${g.name}</strong><span>${Math.round(tripMiles(CITY.id, id))} mi · Exit ${g.exit}${g.spur ? ' · ' + g.spur : ''}</span>`;
    b.addEventListener('click', () => hitTheHighway(id));
    box.append(b);
  }
  const fine = document.createElement('p'); fine.className = 'hw-fine'; fine.textContent = 'You keep your ride (car or bike), your health and your heat. Take the exit at the other end and you roll straight in. Every control and rule: the manual at /manual.';
  box.append(fine);
  // Your estate outside this city: garage, horses, the airstrip and the jet (Blueback Estates)
  const est = ESTATE[CITY.id];
  if (est) {
    const a = document.createElement('a'); a.className = 'hw-go hw-estate'; a.href = `/estates?at=${est.id}`;
    const owned = (save.estates || []).includes(est.id);
    a.innerHTML = `<strong>${owned ? '🏠 Go to' : '🏷 See'} ${est.estate}</strong><span>${owned ? 'Your estate · garage, stables, airstrip, the jet' : 'Your estate here · the deed is waiting'}</span>`;
    a.addEventListener('click', () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* */ } });
    box.append(a);
  }
}
/* The rest of Kansas City: every street, building and address outside the mission map, loaded around you (kc-live.js). */
let liveFurniture = null, livePeople = null, liveSigns, liveHonk = null, riding = false, liveRide = null, liveModel = aeroModel(params.get('ride')) ? params.get('ride') : null;
let dropIn = (() => { const m = /^(-?\d+\.\d+),(-?\d+\.\d+)$/.exec(params.get('at') || ''); if (!m || CITY.id !== 'kc') return null; const t = tileAt(+m[1], +m[2]); return onGrid(t.c, t.r) ? { lat: +m[1], lon: +m[2] } : null; })();
const BEND = { amount: { value: 0 }, time: { value: 0 } };
function startLiveCity() {
  if (params.get('live') === '0') return;
  const hall = atlas.latLonToMeters(39.0997, -94.5786);
  const live = new LiveCity(scene, atlas.geo, {
    materials: kcMaterials(WINDOW_LIGHTS), ring: LOW ? 1 : 2, skip: (c, r) => inCore(c, r) && !live.real, shadows: !LOW, detail: !LOW,
    omit: (b) => kcSkyline && Math.hypot(b.x - hall.x, b.z - hall.z) < 45, // our City Hall model stands here
    options: (t) => (inCore(t.c, t.r) ? { roads: false, open: (x, z) => atlas._clear(x - 2, x + 2, z - 2, z + 2) && !live.landmarks.some((w) => x + 1.5 > w.minX && x - 1.5 < w.maxX && z + 1.5 > w.minZ && z - 1.5 < w.maxZ) } : null),
    onTile: (t) => {
      if (inCore(t.c, t.r)) { t.signs = []; for (const c of t.colliders) if (c.tree) { c.live = t; atlas.colliders.push(c); core?.addCollider(c); } return; } // the mission map paves its own roads, and its walls are always up
      for (const s of t.streets) for (let i = 1; i < s.pts.length; i++) atlas.roadSegments.push({ streetName: s.name.toUpperCase(), x1: s.pts[i - 1].x, z1: s.pts[i - 1].z, x2: s.pts[i].x, z2: s.pts[i].z, width: s.width, arterial: s.arterial, localOSM: true, live: t });
      for (const c of t.colliders) { c.live = t; atlas.colliders.push(c); core?.addCollider(c); }
    },
    offTile: (t) => {
      for (let i = atlas.roadSegments.length - 1; i >= 0; i--) if (atlas.roadSegments[i].live === t) atlas.roadSegments.splice(i, 1);
      atlas.colliders = atlas.colliders.filter((c) => c.live !== t); core?.spatialIndex.removeWhere((c) => c.live === t);
    },
  });
  /** Real houses for the mission map: every outline and address there, minus what a road or a landmark already covers. */
  atlas.realHouses = async () => {
    const jobs = []; for (let c = 44; c <= 47; c++) for (let r = 67; r <= 73; r++) jobs.push([c, r]); live.store.keep += jobs.length;
    const got = (await Promise.race([Promise.all(jobs.map(([c, r]) => live.store.load(c, r))), new Promise((_, no) => setTimeout(() => no(Error('slow')), 25000))])).filter((t) => t && !t.missing.length);
    if (got.length < jobs.length) throw Error(got.length + ' of ' + jobs.length + ' map squares'); live.landmarks = atlas.colliders.slice();
    const { keep, boxes } = missionBuildings(got, atlas.roadSegments, { clear: (...b) => atlas._clear(...b), walls: live.landmarks }); let n = 0; for (const [t, list] of keep) n += list.length; if (n < 200) throw Error('only ' + n + ' buildings');
    for (const [t, list] of keep) t.buildings = list; for (const b of boxes) atlas.addCollider({ ...b, tag: 'KC_HOUSE' }); live.mission = got; live.bend = BEND; live.real = true; return n; // held, so the squares are never fetched twice
  };
  live.inMission = (x, z) => { const t = live.tileOf(x, z); return inCore(t.c, t.r); };
  atlas.liveCity = live; liveFurniture = new StreetFurniture(scene, live, LOW ? { corners: 3, numbers: 8 } : {}); livePeople = new StreetPeople(scene, live, { max: LOW ? 60 : 220, reach: LOW ? 90 : 130 }); liveSigns = new CitySigns(scene, live, { ground: () => 0, camera, low: LOW }); liveHonk = new HonkCorner(scene, camera, { canvas: renderer.domElement, geo: atlas.geo, near: (x, z, r) => live.near(x, z, r), ground: () => 0, signs: liveSigns });
  atlas.federalBuildings = async () => { // OpenStreetMap is down: raise the mission map from FEMA/ORNL outlines instead
    const jobs = []; for (let c = 44; c <= 47; c++) for (let r = 67; r <= 73; r++) jobs.push(live.store.load(c, r));
    const got = await Promise.race([Promise.all(jobs), new Promise((_, no) => setTimeout(() => no(Error('slow')), 20000))]);
    return got.flatMap((t) => (t ? t.buildings : []));
  };
  buildDistrictPanel();
}
function buildDistrictPanel() {
  const box = $('kc-go'); box.hidden = false;
  box.innerHTML = '<h3>Go anywhere in Kansas City</h3><form><input name="q" maxlength="100" autocomplete="off" placeholder="2701 Prospect Ave, or 39th & Main" aria-label="Address or corner"><button>Go</button></form><div class="kc-found kc-places" hidden></div><div class="kc-places kc-list"></div><p class="web-only"><a href="/kc-3d">See the whole city on the 3D map</a></p><p class="web-only"><a href="/kc-3d?tab=civic" target="_blank" rel="noopener noreferrer">Kansas City civic map and public services (new tab)</a></p><p role="status"></p><p class="fine"></p>';
  const say = (t) => { box.querySelector('[role=status]').textContent = t; }, found = box.querySelector('.kc-found');
  const button = (label, lat, lon) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.addEventListener('click', () => rideTo(lat, lon, label, say)); return b; };
  box.querySelector('.kc-list').append(...DISTRICTS.map((d) => button(d.name, d.lat, d.lon)));
  box.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault(); const q = e.target.q.value.trim(); if (!q) return; say('Looking up ' + q + '…'); found.hidden = true;
    try { const hits = await findPlace(q); if (!hits.length) return say('No match. Try a street number and name, or a corner like 39th & Main.'); if (hits.length === 1) return rideTo(hits[0].lat, hits[0].lon, hits[0].label, say); found.replaceChildren(...hits.map((h) => button(h.label, h.lat, h.lon))); found.hidden = false; say('Pick one:'); } catch (err) { say(err.message); }
  });
  const pick = document.createElement('label'); pick.className = 'kc-ride'; pick.textContent = 'Arrive in '; const sel = document.createElement('select'); sel.append(new Option('Muscle car', ''), ...Object.values(AERO).map((a) => new Option(a.name, a.id))); sel.value = liveModel || ''; sel.addEventListener('change', () => { liveModel = sel.value || null; }); pick.append(sel); box.querySelector('form').after(pick);
  box.querySelector('.fine').textContent = KC_CREDIT + '. Roofs, porches, colors and street widths are ours.';
}
/** Ride to a real place. Never a shortcut through the nine tasks: inside the mission map it only takes you home. */
async function rideTo(lat, lon, label, say = toast) {
  const live = atlas.liveCity, t = tileAt(lat, lon);
  if (!live || !core || state.phase !== 'running') return say('Start a run first.');
  if (riding) return;
  if (howard.active) return say('Howard is awake. Lose him first.');
  if (police?.heat > 0) return say('Police are on you. Lose them first.');
  if (state.inTruth || state.truthOpen) return say('The Fold is open. Finish it first.');
  if (!onGrid(t.c, t.r)) return say('That is outside the Kansas City map.');
  let p;
  if (inCore(t.c, t.r)) {
    if (live.inMission(core.x, core.z)) return say(label + ' is in the mission map. Walk or drive there.');
    const h = wpPos(0); p = { x: h.x, z: h.z + 5, yaw: 0 }; label = 'the safe house. ' + label + ' is a drive from here';
  } else { riding = true; say('Loading ' + label + '…'); try { p = await live.arrive(lat, lon); } catch (err) { return say(err.message); } finally { riding = false; } if (state.phase !== 'running') return; }
  const d = vehicles?.driving;
  if (d) vehicles.place(d, p.x, p.z, p.along ?? p.yaw + Math.PI); // cars point down the street, not at the house
  core.setPosition(p.x, p.z); yaw = p.yaw; pitch = 0; live.update(p.x, p.z);
  if (!d && vehicles) { // the ride you picked is waiting; one at a time, so streets don't fill up with them
    if (liveRide && vehicles.cars.includes(liveRide) && liveRide !== vehicles.driving) vehicles.remove(liveRide);
    liveRide = vehicles.add(p.x + Math.cos(p.yaw) * 2.8, p.z - Math.sin(p.yaw) * 2.8, p.along ?? p.yaw + Math.PI, liveModel ? undefined : 0x8a1f2b, 'car', liveModel); liveRide.stolen = true;
  }
  logEvent('RIDE', { lat: +lat.toFixed(5), lon: +lon.toFixed(5) });
  say('You are at ' + label + '.'); if (say !== toast) togglePause(false); toast('You are at ' + label + (p.street ? ' on ' + p.street : '') + '.');
}
function applyArrival() {
  if (!arrival || arrival.used || state.mode === 'howard' || !vehicles) return;
  arrival.used = true;
  state.health = arrival.hp;
  const x = core.x + 2.6, z = core.z;
  const car = vehicles.add(x, z, yaw + Math.PI, arrival.color, arrival.veh, arrival.model); car.stolen = true;
  toggleCar();
  if (arrival.heat > 0) police?.crime(arrival.heat, 0, 'HIGHWAY PATROL RADIOED AHEAD');
  toast(`Off I-70 at Exit ${arrival.via} — welcome to ${CITY.name}.${arrival.hp < 100 ? ` (${arrival.hp}% health)` : ''}${arrival.heat > 0 ? ' The Highway Patrol called ahead.' : ''} Pause (P) → THE HIGHWAY to drive on.`);
}
if (CITY.id === 'kc') {
  document.body.dataset.city = 'kc';
  document.querySelector('.intro-kicker').textContent = 'KANSAS CITY, MISSOURI  /  EAST SIDE  /  09 TASKS';
  $('kc-credit').textContent = 'Street geometry · U.S. Census Bureau TIGER/Line 2025. Live buildings and businesses · © OpenStreetMap contributors. Weather · National Weather Service and Open-Meteo.';
  if (params.get('photo') !== 'off') {
    const art = document.createElement('div');
    art.id = 'kc-districts';
    for (const id of [1, 5, 8]) {
      const img = document.createElement('img');
      img.alt = ''; img.src = './truthave-d' + id + '.webp'; art.append(img);
    }
    Promise.all([...art.children].map(img => img.decode())).then(() => {
      const hero = $('photo-truth-hero');
      hero.before(art);
      const note = document.createElement('p'); note.className = 'mono fine';
      note.textContent = 'NORTHEAST  /  18TH & VINE  /  CITY HALL  ·  CONCEPT ART';
      art.after(note);
    }).catch(() => {}); // retain the original highway plate
  }
}
// Other cities localise the HUD and add their own story.
if (CITY.text.length) {
  document.title = CITY.title + ' // BLUEBACK 3D ENGINE';
  document.body.dataset.city = CITY.id; if (CITY.werewolf) document.body.dataset.wolf = ''; // every werewolf city shares London's HUD layout
  // Real-world names (THE HIGHWAY destinations, live feeds, other players' chat) are marked data-real and never rewritten.
  const fix = (n) => { if (n.parentElement && n.parentElement.closest('[data-real]')) return; const t = n.nodeValue, r = cityText(t); if (r !== t) n.nodeValue = r; };
  const walk = (root) => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) fix(n); };
  for (const el of document.querySelectorAll('[aria-label]')) el.setAttribute('aria-label', cityText(el.getAttribute('aria-label')));
  walk(document.body);
  new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') fix(m.target); else for (const n of m.addedNodes) { if (n.nodeType === 3) fix(n); else if (n.nodeType === 1) walk(n); } } })
    .observe(document.body, { subtree: true, childList: true, characterData: true });
  if (CITY.story) {
    const h1 = document.querySelector('#intro-screen h1');
    if (h1) {
      const k = document.createElement('div'); k.className = 'mono story-kicker'; k.textContent = CITY.story.title; k.hidden = CITY.story.title === h1.textContent; // no second copy of the game's name
      const p = document.createElement('p'); p.className = 'story-intro'; p.textContent = CITY.story.intro;
      h1.after(k, p);
    }
  }
}

/* ============================================================================
   1. TASKS, STORE CATALOG, SAVED PROGRESS
   ========================================================================== */
export const TASKS = [
  { id: 1, zone: 'HOME SAFE HOUSE', title: '1. Sync Q32.32 Safe House Deck', reward: 75, kelvin: '3200K IDLE', k: 3200, hold: 1.5 },
  { id: 2, zone: 'INDEPENDENCE AVE', title: '2. Inject Telemetry at Independence Pod', reward: 100, kelvin: '6800K SPIN', k: 6800, hold: 3, pod: true, fastHash: true, fragment: 1 },
  { id: 3, zone: 'CLIFF DRIVE BLUFFS', title: '3. Align Cliff Drive Signal Dish', reward: 100, kelvin: '6800K SPIN', k: 6800, hold: 3 },
  { id: 4, zone: 'THE PASEO FOUNTAIN', title: '4. Cool Core in The Paseo Fountain', reward: 125, kelvin: '3200K COOLED', k: 3200, hold: 3 },
  { id: 5, zone: '18TH & VINE DISTRICT', title: '5. Match Live 18th & Vine Radio', reward: 125, kelvin: '6800K SPIN', k: 6800, hold: 2.4, tuner: true, fastHash: true, fragment: 2 },
  { id: 6, zone: 'PROSPECT AVENUE', title: '6. Recover Prospect Ave Dead-Drop', reward: 150, kelvin: '6800K SPIN', k: 6800, hold: 2.5, fragment: 3 },
  { id: 7, zone: 'PROSPECT & TRUMAN', title: '7. Survive 11500K Singularity Hold', reward: 200, kelvin: '11500K SINGULARITY', k: 11500, hold: 15, zoneHold: 7, pod: true, fastHash: true },
  { id: 8, zone: 'TRUTH AVE PORTAL', title: '8. Manifest Truth Ave Gate (Exit Map)', reward: 150, kelvin: '11500K FOLD', k: 11500, hold: 4, invariants: 43 },
  { id: 9, zone: 'INSIDE TRUTH AVE', title: '9. CORE INVERSION: Sever Soul-Ledger', reward: 300, kelvin: 'SOUL UNBOUND', k: 11500, hold: 5 },
];

for (const t of TASKS) { const o = CITY.tasks && CITY.tasks[t.id - 1]; if (o) Object.assign(t, o); }

export const STORE_CATALOG = [
  { id: 'boots', name: 'Kinetic Carbon Runners', cost: 120, desc: '+25% permanent sprint speed across Independence & Prospect.', kind: 'permanent' },
  { id: 'jammer', name: 'Blackbody Signal Decoy', cost: 150, desc: 'Blinds Howard for 6 seconds & resets his proximity tether. Press G to fire. Stackable.', kind: 'charge' },
  { id: 'hasher', name: 'Unit 04 Overclock Key', cost: 180, desc: 'Instant-completes relay hashing on pods without waiting (Task 2 instant; the Task 7 Singularity hold runs at half time).', kind: 'permanent' },
  { id: 'stims', name: 'Paseo Electrolyte Pack', cost: 100, desc: 'Doubles stamina regeneration rate during long sprints.', kind: 'permanent' },
  { id: 'ransom', name: 'Ledger Ransom', cost: 500, desc: "Buy your soul back off Howard's ledger. Clears your Bound status.", kind: 'ransom' },
];

for (const it of STORE_CATALOG) it.desc = cityText(it.desc);
// City story (St. Louis: "The River Ledger") replaces Howard's scripts and corridor taunts.
if (CITY.story) {
  Object.assign(SCENE_SCRIPTS, CITY.story.scripts);
  Object.assign(TAUNTS, CITY.story.taunts);
  TAUNTS['INDEPENDENCE AVE'] = CITY.story.taunts['WASHINGTON AVE'] || TAUNTS['INDEPENDENCE AVE'];
}

// Each city edition is its own game with its own privacy policy (deploy/policies.mjs); the Terms page is Truth Ave's.
const CITY_POLICY = { stl: 'river-ledger', como: 'ash-ledger', jc: 'walls-ledger', ldn: 'werewolf-in-london', dxb: 'werewolf-in-dubai', cpt: 'werewolf-in-cape-town', tyo: 'werewolf-in-tokyo', anc: 'werewolf-in-anchorage' }[CITY.id];
if (CITY_POLICY) { const line = document.getElementById('legal-line'), a = document.createElement('a'), t = document.createElement('a'); a.href = '/privacy/' + CITY_POLICY; a.textContent = 'Privacy Policy'; t.href = '/casino-floor/truth-ave-terms.html'; t.textContent = 'Terms of Service'; if (line) line.replaceChildren(CITY.game + ' ', t, ' · ', a); }
const SAVE_KEY = 'bb-truth-ave-v1';
function loadSave() {
  const base = { afk: 250, soul: 'free', owned: {}, jammers: 0, runs: 0, escapes: 0, freeEscapes: 0, best: 0, callsign: '', armory: { owned: [], thumper: 0, syringe: 0, coolant: 0, equipped: null, ammo: {}, armor: 0, medkits: 0 } };
  try { const v = { ...base, ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; v.armory = { ...base.armory, ...(v.armory || {}) }; v.armory.att ||= { owned: [], fit: {} }; v.tactical ||= []; return v; } catch { base.armory.att = { owned: [], fit: {} }; base.tactical = []; return base; }
}
const save = loadSave();
if (!/^[a-f0-9]{24}$/.test(save.rid || '')) save.rid = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');
buildHighway();
function setSoul(v, at = Date.now()) { if (save.soul !== v) { save.soul = v; save.boundAt = at; } }
function persist() { save._at = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode: progress lasts this visit */ } playfab.push(SAVE_KEY, save); renderAfk(); }
// PlayFab cloud save (Azure): the newer of the local and cloud copies wins. Off until a Title ID is set in bb-playfab.js.
if (playfab.enabled) playfab.sync(SAVE_KEY, save).then((best) => { if (best !== save) { Object.assign(save, best); try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* */ } renderAfk(); } });
/** One wallet, one number: every AFK readout (HUD, combat bar, store, Gunsmith) shows the same balance, same format. */
const fmtAfk = (n) => Math.floor(Number(n) || 0).toLocaleString('en-US');
let shownAfk = null;
function renderAfk(force = false) {
  const v = fmtAfk(save.afk); if (!force && v === shownAfk) return; shownAfk = v;
  for (const [id, txt] of [['hud-afk', `${v} AFK`], ['hud-afk2', v], ['store-afrokoin', v], ['gs-afk', v]]) { const el = document.getElementById(id); if (el) el.textContent = txt; }
}

/* ============================================================================
   1b. PLAY-TIME TRACKER [TRUTH-FOCUS 2026-12-30] — play time + next-day returns.
   Privacy-clean by construction: an anonymous per-browser id (random, stored
   locally, never sent anywhere else), no names, no accounts, no fingerprints.
   The server keeps only DAILY AGGREGATES per game (sessions, total seconds,
   next-day returns) in the Machine store — see POST /truth-ave/play and
   GET /truth-ave/stats in src/machine.ts. Fire-and-forget: a dead endpoint
   costs the game nothing. Reusable for any floor game via BB_PLAY_TRACK.
   ========================================================================== */
const BB_PLAY_TRACK = (() => {
  const GAME = 'truth-ave';
  let sid = '', startedAt = Date.now(), visibleMs = 0, visSince = null, sent = false;
  try {
    sid = localStorage.getItem('bb-play-sid') || '';
    if (!/^[a-z0-9-]{8,40}$/i.test(sid)) { sid = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); localStorage.setItem('bb-play-sid', sid); }
  } catch { sid = 'p' + Date.now().toString(36); }
  const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  let returnedNextDay = false;
  try {
    const last = localStorage.getItem('bb-play-last');
    returnedNextDay = !!last && last < todayStr();
    localStorage.setItem('bb-play-last', todayStr());
  } catch { /* private mode: no memory, no return credit */ }
  const post = (kind, beacon) => {
    const body = JSON.stringify({ sid, game: GAME, kind, seconds: Math.round(visibleMs / 1000), returned_next_day: kind === 'start' ? returnedNextDay : undefined });
    try {
      if (beacon && navigator.sendBeacon) { navigator.sendBeacon('/truth-ave/play', new Blob([body], { type: 'application/json' })); return; }
      fetch('/truth-ave/play', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(() => {});
    } catch { /* analytics never breaks the game */ }
  };
  const tick = () => { if (visSince !== null) { visibleMs += Date.now() - visSince; visSince = Date.now(); } };
  if (document.visibilityState === 'visible') visSince = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { visSince = Date.now(); }
    else { tick(); visSince = null; post('end', true); }
  });
  window.addEventListener('pagehide', () => { tick(); post('end', true); });
  setInterval(() => { tick(); post('beat'); }, 30000);
  post('start');
  startedAt = Date.now();
  return { sid, get seconds() { tick(); return Math.round(visibleMs / 1000); } };
})();

/* ============================================================================
   2. RENDERER, SCENE, LIGHTS
   ========================================================================== */
const stage = $('tv-stage');
const renderer = new THREE.WebGLRenderer({ antialias: !LOW, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LOW ? 1 : 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const NIGHT = new THREE.Color(0x06080f), DAY = new THREE.Color(0x1c2838), UV_WHITE = new THREE.Color(0xd9ccff);
const skyBase = NIGHT.clone();
scene.background = skyBase.clone();
scene.fog = new THREE.FogExp2(skyBase.getHex(), 0.0052);
// Realistic city look: real Kansas City sun, atmospheric sky + sky-lit reflections, shadows (not on Pi/phones), bloom.
const cityLook = new CityLook(renderer, scene, { low: LOW, lat: CITY.anchor.lat, lon: CITY.anchor.lon });
scene.background = null;
let composer = null, uvAmt = 0;
function draw() { if (composer) composer.render(); else renderer.render(scene, camera); }
function castShadows(obj) { if (!LOW) obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; } }); return obj; }
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.08, 1600);
camera.rotation.order = 'YXZ';
scene.add(camera); // first-person armory viewmodel rides on the camera

const hemi = new THREE.HemisphereLight(0x8ab4f8, 0x1e1b18, 0.85); scene.add(hemi);
const moon = new THREE.DirectionalLight(0xbfd2ff, 0.55); moon.position.set(-300, 400, 200); scene.add(moon);
const lantern = new THREE.PointLight(0xffd7a0, 2.2, 26, 1.5); scene.add(lantern);          // ambient spill around the runner
const singularity = new THREE.PointLight(0xd8b4fe, 0, 260, 1.2); scene.add(singularity);   // Task 7: 11500K corridor flood

/* ============================================================================
   3. STATE
   ========================================================================== */
const audio = new AxiomAudioSystem();
const atlas = new KCMOStreetAtlasEngine(scene, { low: LOW, londonAssetPreview: LONDON_ASSET_PREVIEW });
const cityLife = new CityLife(scene, atlas, { seed: 11 + (CITY.id || 'kc').length * 7, apartments: 600 });
// Truth Ave v2 kit: Kansas City City Hall on the western skyline, at its real bearing (414 E 12th St), held on the
// horizon past 1.3 km. Scenery only — no collider, never blocks the run if it fails to load.
let kcSkyline = null, stlSet = null, londonEnvironment = null;
if (CITY.kit && kitOn('skyline')) { const ch = atlas.latLonToMeters(39.0997, -94.5786); skylineLandmark(scene, 'kcmo_city_hall', { x: ch.x, z: ch.z, rotY: 0.2, maxDist: 1300, flood: 0xffc27a }).then((s) => { kcSkyline = s; }); }
const armory = new AxiomArmorySystem(scene, camera);
armory.useKernel(CITY.anchor?.alt ?? 0); // rounds fly on Howard's aerospace kernel, in the air at this city's height above sea level
armory.reserve = (save.armory.ammo ||= {});
let toastTimer = 0;
function toast(text) { const el = $('event-toast'); el.textContent = text; el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 4200); }
// Ezmerelda rides with you when you drive: turn-by-turn, police warnings, your name (ez-copilot.js)
/** Ezmerelda picks the music for this city when you get in a car (at most every 3 minutes). */
function ezDJ() {
  if (globalThis.BBStation?.on || !radio.power || radio.mutedInCar || audio.muted) return false;
  const now = performance.now(); if (now - (state.ezDjAt ?? -1e9) < 180000) return false;
  const a = ARTISTS[pickFor(CITY.id)]; if (!a || !radio.playArtist(a.name, a.ids)) return false;
  state.ezDjAt = now; ez.dj(a.name); return a.name;
}
const ez = createCopilot({ name: () => (typeof save !== 'undefined' && save.callsign) || null });
function streetAt(x, z) {
  if (atlas.kcMap || atlas.localStreetCount || atlas.bridgeDecks) {
    const { street } = atlas.getPlayerLocationTelemetry(x, z);
    return street === 'OFF STREET' || street === CITY.grid ? null : street;
  }
  let best = null, d0 = 30;
  for (const r of atlas.roadSegments) {
    if (!r.streetName) continue;
    const vx = r.x2 - r.x1, vz = r.z2 - r.z1, L = vx * vx + vz * vz || 1, u = Math.max(0, Math.min(1, ((x - r.x1) * vx + (z - r.z1) * vz) / L));
    const d = Math.hypot(x - (r.x1 + vx * u), z - (r.z1 + vz * u)) - (r.width || 10) / 2; if (d < d0) { d0 = d; best = r.streetName; }
  }
  return best;
}
// Player chat: Enter to talk to the runners in this city (see bb-chat.js)
const chat = createChat({
  send: (m) => { if (!net.online) { if (m.t === 'chat' || m.t === 'ping') chat.sys('Offline solo — nobody on the grid to hear you yet.'); return; } net.send(m); },
  myId: () => net.id, me: () => (core ? { x: core.x, z: core.z } : null), players: () => net.players(), world: 'city', scene, title: 'runners', bottom: 300,
});
// COMMS rides just above the health panel, whatever height that panel is (the werewolf cities and Kansas City place their own)
if (!CITY.werewolf && CITY.id !== 'kc') {
  const bars = document.querySelector('.bars'), place = () => { const r = bars.getBoundingClientRect(); if (r.height && !document.body.classList.contains('ph-on')) document.documentElement.style.setProperty('--bbc-bottom', Math.round(innerHeight - r.top + 44) + 'px'); };
  if (bars) { new ResizeObserver(place).observe(bars); addEventListener('resize', place); }
}
const net = new AxiomNetClient(scene, {
  onStatus: (st) => { $('hud-net').textContent = st; },
  onCount: (n) => { $('hud-runners').textContent = n; },
  onEvent: (text) => toast(text),
  onComms: (m, mesh) => chat.handle(m, mesh),
  onRescued: (by) => {
    setSoul('free'); persist(); if (core) core.soulTetherIntegrity = 100; state.boundStart = false;
    audio.shatter(); flash(0.8); audio.speak(`${by} broke your hash-chain. Your soul is yours again, Runner.`); updateHUD();
  },
  onLedger: (m) => {
    const local = save.soul === 'bound';
    if (m.bound !== local && state.mode !== 'howard') {
      setSoul(m.bound ? 'bound' : 'free', m.updated); persist();
      if (m.bound && core && state.phase === 'running') { core.soulTetherIntegrity = Math.min(core.soulTetherIntegrity, 50); if (!howard.active) howard.wakeAt = state.runTime + 6; toast("The Soul-Ledger says your soul is bound to Howard."); }
      if (!m.bound) toast('The Soul-Ledger shows your soul is free.');
      updateHUD();
    }
    if (m.stats) state.ledgerStats = m.stats;
  },
  onAuctions: () => { if (!$('store-modal').classList.contains('hidden')) renderStoreUI(); },
  onRefund: (amount, note) => { save.afk += amount; persist(); toast(`+${amount} AFK — ${note}`); updateHUD(); },
  onBid: (ok, m) => { if (!ok) { save.afk += m.amt || 0; persist(); toast(m.reason === 'own-soul' ? "You can't bid to keep your own soul bound." : 'That auction just closed — pledge returned.'); } else toast(`Pledged ${m.amt} AFK to ${m.side === 'free' ? 'FREE' : 'CLAIM'}.`); renderStoreUI(); updateHUD(); },
  onFreed: () => { setSoul('free'); persist(); if (core) core.soulTetherIntegrity = 100; state.boundStart = false; audio.shatter(); flash(0.8); audio.speak('The Soul-Auction bought you free, Runner.'); updateHUD(); },
  onSoulTaken: (name) => { if (state.mode === 'howard') { state.huntSouls++; save.afk += 100; state.earned += 100; persist(); audio.chord(220); toast(`You took ${name}'s soul. +100 AFK.`); } },
  onHowardDenied: () => { toast('Another player is Howard right now. Try again when the seat is free.'); if (state.mode === 'howard' && state.phase === 'running') { save.afk += 300; persist(); resetToIntro(); } },
  onRescuer: (name) => { save.afk += 250; state.earned += 250; persist(); audio.chord(700); audio.caption(`CO-OP RESCUE: you freed ${name}. +250 AFK rescue bounty.`, 5000); updateHUD(); },
});
const seals = new SealChain(); // SHA-256 seal over every tick of a run, one block a second
let core = null, waypoints = [], baseColliders = [], storefronts = [], storeClerk = null;
const state = {
  phase: 'loading', paused: false, character: 'marcus', taskIndex: 0, progress: 0, fragments: 0,
  truthOpen: false, inTruth: false, truthEnteredAt: 0, truthTraversed: false, soulSevered: false,
  t7Plugged: false, tunerOpen: false, tunerFreq: 88.0, tunerTarget: 99.1, invariants: 0,
  decoys: 0, anchorUsed: false, runTime: 0, lastTaunt: -99, lastZone: '', shatterCd: 0,
  boundStart: false, manifest: '', log: [], earned: 0, shieldUsed: false, coolantActive: false, firing: false, ePrev: false, mode: 'runner', huntLeft: 0, huntSouls: 0, dashCd: 0, ledgerStats: null,
  health: 100, lastHurt: -99, foodUsed: {}, downed: false, vPrev: false, camSwing: 0, stallNoted: false,
};
let transit = null, clipPlayer = null, traffic = null, combat = null, vehicles = null, tactical = null, police = null, vehFX = null;
const v8 = new ProceduralV8Audio(audio);
const MAGS = { axiom_pdw_762: 30, paseo_arc_railgun: 6, independence_scatter_12: 8, kc9_sidearm: 15, pulse_carbine: 30, void_shotgun: 8, rail_sniper: 5, arc_smg: 25, plasma_launcher: 4 };
const CRATE = { paseo_arc_railgun: 3, plasma_launcher: 1 }; // rounds per crate "magazine" for heavy guns
const ALL_WEAPONS = [...AXIOM_ARMORY_CATALOG.filter((i) => i.category === 'WEAPON'), ...ARSENAL_WEAPONS];
const findItem = (id) => AXIOM_ARMORY_CATALOG.find((i) => i.id === id) || ARSENAL_WEAPONS.find((i) => i.id === id);
const kitFor = (w) => (w && w.arsenal ? fitFor(w, save.armory.att.fit, save.armory.att.owned) : {});
const combatStats = { kills: 0, wave: 0 };
const GUN_SOUND = { axiom_pdw_762: 'rifle', paseo_arc_railgun: 'rail', independence_scatter_12: 'shotgun', kc9_sidearm: 'pistol', pulse_carbine: 'rifle', void_shotgun: 'shotgun', rail_sniper: 'sniper', arc_smg: 'smg', plasma_launcher: 'launcher' };
const radio = new CarRadio(document.getElementById('car-radio'), audio);
const clip = new ClipRecorder();
const howard = {
  mesh: null, active: false, x: 0, z: 0, vx: 0, vz: 0, stun: 0, divert: null, divertT: 0, phaseCd: 0,
  los: true, losT: 0, kelvin: 3200, dist: Infinity, wakeAt: Infinity, shieldOff: 0, lastKnown: null,
};
const thumpers = [];

/* ============================================================================
   4. WORLD OBJECTS: PODS, BEACON, DECOYS, CHARACTERS
   ========================================================================== */
const podMeshes = [];
const podGeo = new THREE.CylinderGeometry(0.6, 0.6, 2.4, 24);   // 1.2 × 2.4 × 1.2 m Orbital Relay Pod
const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 140, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xf5b942, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
scene.add(beam);
const ring = new THREE.Mesh(new THREE.RingGeometry(6.6, 7, 64), new THREE.MeshBasicMaterial({ color: 0xd8b4fe, transparent: true, opacity: 0.7, side: THREE.DoubleSide }));
ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
const decoyPickups = [];
const sentinels = [], rivals = [];
const lineup = new THREE.Group(); scene.add(lineup);
const grappleLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0x38e8ff }));
grappleLine.visible = false; grappleLine.frustumCulled = false; scene.add(grappleLine);
const chainGeo = new THREE.BufferGeometry(); chainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 24), 3));
const chains = new THREE.LineSegments(chainGeo, new THREE.LineBasicMaterial({ color: 0xd8b4fe, transparent: true, opacity: 0.85 }));
chains.visible = false; chains.frustumCulled = false; scene.add(chains);

function wpPos(i) { const w = waypoints[i]; return { x: w.worldPos.x, z: w.worldPos.z, y: w.y || 0 }; }

function buildPods() {
  TASKS.forEach((t, i) => {
    const mat = new THREE.MeshStandardMaterial({ color: i === 8 ? 0xd8b4fe : 0xf5b942, emissive: i === 8 ? 0x9333ea : 0xd97706, emissiveIntensity: 0.9, roughness: 0.2, metalness: 0.8 });
    const mesh = new THREE.Mesh(podGeo, mat);
    if (atlas.kcMap) {
      // The active core glows through a ribbed metal shroud.
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.64, 1.55, 12), atlas.mats.metal);
      mesh.add(shell);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.61, 0.045, 6, 24), atlas.mats.laneMarking);
      band.rotation.x = Math.PI / 2;
      for (const y of [-1.16, -0.78, 0.78, 1.16]) {
        const rim = band.clone(); rim.position.y = y; mesh.add(rim);
      }
    }
    const p = wpPos(i);
    mesh.position.set(p.x, p.y + 1.2, p.z);
    if (i === 8) mesh.visible = false;
    scene.add(mesh); podMeshes.push(mesh);
  });
}
function resetPods() {
  podMeshes.forEach((m, i) => {
    m.material.color.setHex(i === 8 ? 0xd8b4fe : 0xf5b942); m.material.emissive.setHex(i === 8 ? 0x9333ea : 0xd97706);
    m.visible = i !== 8;
  });
}

function buildDecoys() {
  const geo = new THREE.TetrahedronGeometry(0.6), mat = new THREE.MeshBasicMaterial({ color: 0x38e8ff, wireframe: true });
  for (const x of CITY.decoys) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, 1.4, 4);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 12, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0x38e8ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    b.position.y = 5; m.add(b); scene.add(m); decoyPickups.push({ mesh: m, taken: false });
  }
}

const SENTINEL_ROUTES = CITY.sentinels; // KC: Independence Ave, Prospect Ave, 18th & Vine ×2
function buildSentinels() {
  for (const r of SENTINEL_ROUTES) {
    const mesh = castShadows(buildSentinel(RUNNERS[r.base]));
    mesh.position.set(r.a[0], 0, r.a[1]); scene.add(mesh);
    sentinels.push({ mesh, route: r, t: Math.random(), dir: 1, x: r.a[0], z: r.a[1], stun: 0, speed: 0 });
  }
}
function resetSentinels() { sentinels.forEach((s) => { s.x = s.route.a[0]; s.z = s.route.a[1]; s.stun = 0; s.mesh.position.set(s.x, 0, s.z); }); }

// Rival runners (the three you didn't pick) jog loops along real arterials.
const RIVAL_LOOPS = CITY.rivals; // KC: Independence Ave, The Paseo, Prospect Ave
function buildRivals(chosen) {
  rivals.forEach((r) => scene.remove(r.mesh)); rivals.length = 0;
  Object.keys(RUNNERS).filter((k) => k !== chosen).forEach((id, i) => {
    const loop = RIVAL_LOOPS[i % RIVAL_LOOPS.length], mesh = castShadows(buildRunner(id));
    mesh.position.set(loop[0][0], 0, loop[0][1]); scene.add(mesh);
    const off = i >= RIVAL_LOOPS.length ? 0.5 : 0, sx = loop[0][0] + (loop[1][0] - loop[0][0]) * off, sz = loop[0][1] + (loop[1][1] - loop[0][1]) * off;
    mesh.position.set(sx, 0, sz);
    rivals.push({ id, mesh, loop, leg: 1, x: sx, z: sz, speed: 4.6 + i * 0.5, bound: false });
  });
}

function buildLineup() {
  const h = wpPos(0);
  const ids = Object.keys(RUNNERS);
  ids.forEach((id, i) => {
    const m = castShadows(buildRunner(id)); m.position.set(h.x - 3 + i * 2, 0, h.z + 9); m.userData.id = id;
    lineup.add(m);
  });
  const hw = buildHoward(); hw.position.set(h.x, 0, h.z + 6); lineup.add(hw);
  lineup.userData.howard = hw;
  const key = new THREE.SpotLight(0xffe2b8, 60, 30, 0.7, 0.5, 1.4); key.position.set(h.x + 2, 7, h.z + 16); key.target.position.set(h.x, 1, h.z + 8);
  lineup.add(key, key.target);
}

/* ============================================================================
   5. INPUT: KEYBOARD, MOUSE, TOUCH
   ========================================================================== */
const keys = {};
let yaw = 0, pitch = 0, jumpEdge = false, grappleMouse = false;
const touchInput = { x: 0, y: 0, sprint: false, interact: false, grapple: false, active: false };
const running = () => state.phase === 'running' && !state.paused;
/** Raw mouse input (no OS acceleration) where the browser supports it. */
function lockMouse() {
  const el = renderer.domElement;
  const fallback = () => {
    try { el.requestPointerLock?.()?.catch?.(() => {}); } catch { /* keyboard/drag controls remain available */ }
  };
  try {
    const pending = el.requestPointerLock?.({ unadjustedMovement: true });
    pending?.catch?.(fallback);
  } catch { fallback(); }
}

/* ---------- player settings: difficulty, remapped keys, controller, subtitles (game-input.js) ---------- */
const settings = loadSettings();
const ACTIONS = [
  ['forward', 'Move forward', 'KeyW'], ['back', 'Move back', 'KeyS'], ['left', 'Strafe left', 'KeyA'], ['right', 'Strafe right', 'KeyD'],
  ['sprint', 'Sprint', 'ShiftLeft'], ['crouch', 'Crouch / slide', 'KeyC'], ['jump', 'Jump', 'Space'], ['interact', 'Interact', 'KeyE'], ['grapple', 'Grapple', 'KeyQ'],
  ['car', 'Steal / exit car', 'KeyV'], ['reload', 'Reload / radio power', 'KeyR'], ['decoy', 'Decoy', LDN ? 'Comma' : 'KeyF'], ['jammer', LDN ? 'Howl (wolf) / jammer' : 'Jammer', 'KeyG'], ['cloak', 'Cloak', 'KeyX'],
  ['thumper', 'Thumper', 'KeyT'], ['medkit', LDN ? 'Medkit / howl (wolf)' : 'Medkit', 'KeyH'], ['frag', 'Frag (hold)', 'KeyZ'], ['emp', 'EMP', 'KeyK'], ['stim', 'Stim', 'KeyJ'], ['shield', 'Wall', 'KeyL'],
  ['dart', 'Recon dart / mute radio', 'KeyM'], ['optic', 'Cycle optic', 'KeyY'], ['muzzle', 'Cycle muzzle', 'KeyU'], ['grip', 'Cycle grip', 'KeyI'],
  ['store', 'AfroKoin store', 'KeyB'], ['gunsmith', 'Gunsmith', 'KeyN'], ['pause', 'Pause', 'KeyP'], ['holster', 'Holster', 'Backquote'], ['blade', 'Blade', 'Digit0'],
  ['punch', 'Punch (fists)', 'KeyO'], ...(LDN ? [['wolf', 'Turn into the wolf', 'KeyF']] : []), ['tuneDown', 'Radio tune down', 'BracketLeft'], ['tuneUp', 'Radio tune up', 'BracketRight'],
].map(([id, label, code]) => ({ id, label, code }));
const PAD_MAP = { 0: 'Space', 1: 'KeyC', 2: 'KeyE', 3: 'KeyV', 4: 'KeyQ', 5: 'KeyR', 6: 'aim', 7: 'fire', 8: 'KeyB', 9: 'KeyP', 10: 'ShiftLeft', 11: 'KeyF', 12: 'KeyJ', 13: 'KeyH', 14: 'KeyZ', 15: 'KeyK' };
const PAD_NAMES = { Space: 'Jump', KeyC: 'Crouch / slide', KeyE: 'Interact', KeyV: 'Car', KeyQ: 'Grapple (hold)', KeyR: 'Reload', aim: 'Aim', fire: 'Fire', KeyB: 'Store', KeyP: 'Pause', ShiftLeft: 'Sprint (hold)', KeyF: 'Decoy', KeyJ: 'Stim', KeyH: 'Medkit', KeyZ: 'Frag (hold)', KeyK: 'EMP' };
if (LDN) { PAD_MAP[15] = 'KeyG'; PAD_NAMES.KeyF = 'Turn into the wolf'; PAD_NAMES.KeyG = 'Howl (wolf) / jammer'; PAD_NAMES.KeyH = 'Medkit / howl (wolf)'; }
installRemap(ACTIONS, () => settings);
applySubtitles(settings);
window.addEventListener('keydown', (e) => {
  if (chatTyping()) return;
  if (e.repeat && !['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'ArrowLeft', 'ArrowRight'].includes(e.code)) return;
  keys[e.code] = true;
  if (state.phase !== 'running') return;
  if (e.code === 'KeyB') toggleStore();
  else if (e.code === 'KeyN') { if ($('gunsmith').classList.contains('hidden')) openGunsmith(); else closeGunsmith(); return; }
  else if (e.code === 'Escape' || e.code === 'KeyP') { if (!$('gunsmith').classList.contains('hidden')) closeGunsmith(); else if (!$('store-modal').classList.contains('hidden')) toggleStore(); else togglePause(); }
  if (state.paused) return;
  if (vehicles && vehicles.driving) { // in-car radio controls (guns and gadgets are stowed while driving)
    if (e.code === 'KeyR') { radio.togglePower(); return; }
    if (e.code === 'BracketRight') { radio.tune(1); return; }
    if (e.code === 'BracketLeft') { radio.tune(-1); return; }
    if (e.code === 'KeyM') { radio.mutedInCar = !radio.mutedInCar; toast(radio.mutedInCar ? 'Car radio muted.' : 'Car radio on.'); return; }
  }
  if (e.code === 'Space') { jumpEdge = true; e.preventDefault(); }
  if (e.code.startsWith('Arrow') && state.phase === 'running') e.preventDefault(); // arrows move, never scroll
  if (e.code === (LDN ? 'Comma' : 'KeyF')) fireDecoy();
  if (LDN && e.code === 'KeyF') shiftWolf();
  if (e.code === 'KeyG') { if (nightmare && nightmare.lycan.on) howl(); else fireJammer(); }
  if (e.code === 'KeyR') armory.reload();
  if (e.code === 'KeyX') useCloak();
  if (e.code === 'KeyT') throwThumper();
  if (/^Digit[1-9]$/.test(e.code)) equipByKey(e.code.slice(-1));
  if (e.code === 'KeyY') cycleAttachment('optic');
  if (e.code === 'KeyU') cycleAttachment('muzzle');
  if (e.code === 'KeyI') cycleAttachment('underbarrel');
  if (e.code === 'KeyZ' && tactical && tactical.startCook()) state.cooking = true;
  if (e.code === 'KeyK') useTactical('emp_pulse');
  if (e.code === 'KeyJ') useTactical('stim_injector');
  if (e.code === 'KeyL') useTactical('deploy_shield');
  if (e.code === 'KeyM') useTactical('recon_dart');
  if (e.code === 'KeyV') toggleCar();
  if (e.code === 'KeyO') punch();
  if (e.code === 'KeyH') { if (nightmare && nightmare.lycan.on) howl(); else useMedkit(); } // London: H howls in wolf form
  if (e.code === 'Digit0') { if (save.armory.owned.includes('tactical_blade')) equipWeapon('tactical_blade'); else holster(); }
  if (e.code === 'Backquote') holster();
  if (state.tunerOpen && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { tune(e.code === 'ArrowLeft' ? -0.1 : 0.1); e.preventDefault(); }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'KeyZ' && state.cooking) useTactical('frag_grenade'); });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement === renderer.domElement && running()) {
    if (vehicles && vehicles.driving) { state.camSwing = Math.max(-1.2, Math.min(1.2, (state.camSwing || 0) - e.movementX * 0.003)); return; }
    const sens = 0.0022 * settings.sens * Math.min(1, camera.fov / 75); // slower aim when zoomed in
    yaw -= e.movementX * sens;
    pitch = Math.max(-1.35, Math.min(1.35, pitch - e.movementY * sens * (settings.invertY ? -1 : 1)));
  }
});
// Right-click: aim down sights with a gun out; grapple bare-handed (Q always grapples).
const canAim = () => armory.equippedWeapon && !armory.equippedWeapon.ballistics.melee;
renderer.domElement.addEventListener('mousedown', (e) => {
  if (e.button === 2) { if (canAim()) armory.adsHeld = true; else grappleMouse = true; }
  if (e.button === 0 && document.pointerLockElement === renderer.domElement) { state.firing = true; state.fireEdge = true; }
});
window.addEventListener('mouseup', (e) => { if (e.button === 2) { grappleMouse = false; armory.adsHeld = false; } if (e.button === 0) state.firing = false; });
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
renderer.domElement.addEventListener('click', () => { if (running() && !touchInput.active) lockMouse(); });
window.addEventListener('wheel', (e) => { if (!running()) return; if (state.tunerOpen) tune(e.deltaY > 0 ? -0.1 : 0.1); else if (document.pointerLockElement === renderer.domElement) cycleWeapon(e.deltaY > 0 ? 1 : -1); }, { passive: true });
document.addEventListener('pointerlockchange', () => {
  // Esc releases the mouse: treat it as pause, never leave the run uncontrolled.
  if (!document.pointerLockElement && state.phase === 'running' && !state.paused && !touchInput.active) togglePause(true);
});

function setupTouch() {
  touchInput.active = true; document.body.classList.add('touch'); $('touch').hidden = false;
  const stick = $('stick'), knob = $('stick-knob');
  let stickId = null, lookId = null, lx = 0, ly = 0;
  const center = () => { const r = stick.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; };
  stick.addEventListener('pointerdown', (e) => { stickId = e.pointerId; stick.setPointerCapture(e.pointerId); move(e); });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) move(e); });
  const end = (e) => { if (e.pointerId === stickId) { stickId = null; touchInput.x = touchInput.y = 0; knob.style.transform = ''; } };
  stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
  function move(e) {
    const c = center(); let dx = e.clientX - c.x, dy = e.clientY - c.y; const d = Math.hypot(dx, dy), m = c.r * 0.8;
    if (d > m) { dx = dx / d * m; dy = dy / d * m; }
    touchInput.x = dx / m; touchInput.y = -dy / m; knob.style.transform = `translate(${dx}px, ${dy}px)`;
  }
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; } });
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerId !== lookId || !running()) return;
    const k = 0.005 * settings.sens; yaw -= (e.clientX - lx) * k; pitch = Math.max(-1.35, Math.min(1.35, pitch - (e.clientY - ly) * k * (settings.invertY ? -1 : 1))); lx = e.clientX; ly = e.clientY;
  });
  cv.addEventListener('pointerup', (e) => { if (e.pointerId === lookId) lookId = null; });
  document.querySelectorAll('#touch [data-t]').forEach((b) => {
    const t = b.dataset.t;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault(); audio.init();
      if (t === 'interact') touchInput.interact = true;
      else if (t === 'grapple') touchInput.grapple = true;
      else if (t === 'jump') jumpEdge = true;
      else if (t === 'slide') keys.KeyC = true;
      else if (t === 'sprint') { touchInput.sprint = !touchInput.sprint; b.classList.toggle('on', touchInput.sprint); }
      else if (t === 'decoy') fireDecoy();
      else if (t === 'jammer') fireJammer();
      else if (t === 'wolf') shiftWolf();
      else if (t === 'howl') { if (nightmare && !nightmare.lycan.on) toast('Only the wolf can howl. Tap WOLF first.'); else howl(); }
      else if (t === 'store') toggleStore();
      else if (t === 'pause') togglePause();
      else if (t === 'fire') { state.firing = true; state.fireEdge = true; }
      else if (t === 'aim') { if (canAim()) { armory.adsHeld = !armory.adsHeld; b.classList.toggle('on', armory.adsHeld); } }
      else if (t === 'frag_grenade') { if (tactical && tactical.startCook()) { state.cooking = true; setTimeout(() => { if (state.cooking) useTactical('frag_grenade'); }, 900); } }
      else if (TACTICAL_CATALOG[t]) useTactical(t);
      else if (t === 'cloak') useCloak();
      else if (t === 'thumper') throwThumper();
      else if (t === 'car') toggleCar();
      else if (t === 'med') useMedkit();
      else if (t === 'reload') armory.reload();
      else if (t === 'next') cycleWeapon(1);
      else if (t === 'more') { $('touch').classList.toggle('more-open'); b.classList.toggle('on'); }
    });
    const up = () => { if (t === 'interact') touchInput.interact = false; if (t === 'grapple') touchInput.grapple = false; if (t === 'slide') keys.KeyC = false; if (t === 'fire') state.firing = false; };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
  });
}

/* ============================================================================
   6. STORE, PAUSE, CHARACTER SELECT
   ========================================================================== */
function toggleStore() {
  if (state.phase !== 'running') return;
  const modal = $('store-modal'), opening = modal.classList.contains('hidden');
  if (!$('pause-modal').classList.contains('hidden')) $('pause-modal').classList.add('hidden');
  modal.classList.toggle('hidden', !opening);
  state.paused = opening;
  if (opening) { document.exitPointerLock?.(); renderStoreUI(); }
  else if (!touchInput.active) lockMouse();
}
function togglePause(force) {
  if (state.phase !== 'running') return;
  const modal = $('pause-modal'), opening = force === true ? true : modal.classList.contains('hidden');
  $('store-modal').classList.add('hidden');
  modal.classList.toggle('hidden', !opening);
  state.paused = opening;
  if (opening) {
    document.exitPointerLock?.(); window.speechSynthesis?.pause?.();
    $('pause-stats').textContent = `${RUNNERS[state.character].name} · TASKS ${state.taskIndex}/9 · ${fmtTime(state.runTime)} · ${fmtAfk(save.afk)} AFK`;
  } else { window.speechSynthesis?.resume?.(); if (!touchInput.active) lockMouse(); }
}
$('btn-resume').addEventListener('click', () => togglePause(false));
/* ---------- controller (Gamepad API, standard mapping) ---------- */
const pad = { x: 0, y: 0, menuPrev: {}, focus: 0 };
const gamepad = new GamepadInput({
  active: () => running(),
  move: (x, y) => { pad.x = x; pad.y = y; },
  look: (dx, dy) => {
    if (vehicles && vehicles.driving) { state.camSwing = Math.max(-1.2, Math.min(1.2, (state.camSwing || 0) + dx)); return; }
    const z = Math.min(1, camera.fov / 75); yaw += dx * z; pitch = Math.max(-1.35, Math.min(1.35, pitch + dy * z));
  },
  fire: (d) => { state.firing = d && running(); if (d) state.fireEdge = true; },
  aim: (d) => { if (canAim()) armory.adsHeld = d; else grappleMouse = d; },
  press: (code, down) => { const ev = new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }); ev.bbDirect = true; window.dispatchEvent(ev); },
  notice: (m) => toast(m),
}, PAD_MAP, () => settings);
/** Menus with a controller: d-pad / left stick moves the highlight, A presses it, B backs out. */
function padMenus() {
  const p = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find((g) => g && g.connected); if (!p) return;
  const open = ['ta-settings', 'gunsmith', 'store-modal', 'pause-modal', 'ending-screen', 'intro-screen'].map($).find((n) => n && !n.classList.contains('hidden'));
  if (!open) return;
  const list = [...open.querySelectorAll('button:not(:disabled):not([hidden]), input[type=range]')].filter((b) => b.offsetParent !== null); if (!list.length) return;
  const edge = (i, on) => { const was = pad.menuPrev[i]; pad.menuPrev[i] = on; return on && !was; };
  const down = edge('d', p.buttons[13]?.pressed || (p.axes[1] || 0) > 0.6), up = edge('u', p.buttons[12]?.pressed || (p.axes[1] || 0) < -0.6);
  if (down) pad.focus = (pad.focus + 1) % list.length; if (up) pad.focus = (pad.focus - 1 + list.length) % list.length;
  pad.focus = Math.min(pad.focus, list.length - 1);
  if (down || up || !open.contains(document.activeElement)) list[pad.focus].focus();
  if (edge('a', p.buttons[0]?.pressed)) list[pad.focus].click();
  if (edge('b', p.buttons[1]?.pressed)) { if (!$('ta-settings').classList.contains('hidden')) closeSettings(); else if (state.paused) togglePause(false); }
}
/* ---------- settings panel (difficulty, subtitles, look, keys, controller) ---------- */
function openSettings() {
  renderSettings($('ta-settings-body'), { actions: ACTIONS, settings, padMap: PAD_MAP, padActions: PAD_NAMES, title: 'SETTINGS — TRUTH AVE' });
  $('ta-settings').classList.remove('hidden'); document.exitPointerLock?.();
}
function closeSettings() { $('ta-settings').classList.add('hidden'); }
$('btn-settings').addEventListener('click', openSettings);
$('btn-settings-intro').addEventListener('click', openSettings);
$('ta-settings-close').addEventListener('click', closeSettings);
$('btn-restart').addEventListener('click', () => { $('pause-modal').classList.add('hidden'); state.paused = false; resetToIntro(); });
$('btn-sound').addEventListener('click', (e) => { audio.setMuted(!audio.muted); e.target.textContent = 'SOUND: ' + (audio.muted ? 'OFF' : 'ON'); });
$('btn-voice').addEventListener('click', (e) => { audio.voiceOn = !audio.voiceOn; globalThis.BBNarrator?.set(audio.voiceOn); if (!audio.voiceOn) window.speechSynthesis?.cancel(); e.target.textContent = "HOWARD'S VOICE: " + (audio.voiceOn ? 'ON' : 'OFF'); });
// Street talk slider (cities with a chatter list, i.e. London): 0 off, 1 quiet, 2 normal, 3 busy. Remembered on this device.
{ const wrap = $('chat-wrap'), range = $('chat-level'), val = $('chat-val'), NAMES = ['OFF', 'QUIET', 'NORMAL', 'BUSY'];
  if (wrap && CITY.chatter) {
    wrap.hidden = false; let lv = 2; try { const v = parseInt(localStorage.getItem('ta-chat-level'), 10); if (v >= 0 && v <= 3) lv = v; } catch { /* */ }
    const set = (n) => { lv = n; range.value = String(n); val.textContent = NAMES[n]; audio.chatLevel = n; if (n === 0) window.speechSynthesis?.cancel(); try { localStorage.setItem('ta-chat-level', String(n)); } catch { /* */ } };
    range.addEventListener('input', () => set(parseInt(range.value, 10))); set(lv);
  } }
// Master audio controls: BASS (0-100, default 60) and CLEAR VOICE. Remembered on this device. Applied when the audio engine starts.
{ const range = $('bass-level'), val = $('bass-val'), cv = $('btn-clear-voice'), note = $('audio-note');
  let bass = 60, clear = true;
  try { const b = parseInt(localStorage.getItem('ta-bass'), 10); if (b >= 0 && b <= 100) bass = b; if (localStorage.getItem('ta-clear-voice') === '0') clear = false; } catch { /* */ }
  const apply = () => { const c = audio.chain; if (c) { c.setBass(bass); c.setClearVoice(clear); if (note) note.textContent = c.label(); } };
  const setBass = (n) => { bass = n; range.value = String(n); val.textContent = n + '%'; try { localStorage.setItem('ta-bass', String(n)); } catch { /* */ } apply(); };
  const setClear = (on) => { clear = on; cv.textContent = 'CLEAR VOICE: ' + (on ? 'ON' : 'OFF'); cv.setAttribute('aria-pressed', String(on)); try { localStorage.setItem('ta-clear-voice', on ? '1' : '0'); } catch { /* */ } apply(); };
  range.addEventListener('input', () => setBass(parseInt(range.value, 10))); cv.addEventListener('click', () => setClear(!clear));
  range.value = String(bass); val.textContent = bass + '%'; cv.textContent = 'CLEAR VOICE: ' + (clear ? 'ON' : 'OFF'); cv.setAttribute('aria-pressed', String(clear));
  window.addEventListener('ta-audio-ready', apply); audio.applyMaster = apply; }
$('btn-close-store').addEventListener('click', toggleStore);
$('btn-radio-save').addEventListener('click', () => {
  const links = $('radio-links').value.split(/\s+/).filter(Boolean).slice(0, 25);
  save.radioLinks = links; persist();
  const n = radio.setLinks([...(CITY.radio || DEFAULT_CAR_RADIO), ...links]);
  $('radio-note').textContent = n ? `${n} song/mix link(s) on the car radio.` : 'No valid YouTube links yet.';
});
$('btn-radio-toggle').addEventListener('click', (e) => { radio.on = !radio.on; e.target.textContent = 'CAR RADIO: ' + (radio.on ? 'ON' : 'OFF'); });
$('radio-files').addEventListener('change', async (e) => {
  audio.init();
  const n = await radio.deck.loadFiles(e.target.files || []);
  if (n) { radio.source = 'files'; $('radio-source').value = 'files'; }
  $('radio-note').textContent = n ? `${n} track(s) loaded — they play from the cruising cars (this visit only; nothing is uploaded).` : 'Those files could not be played. Try MP3, M4A or WAV.';
});
$('radio-source').addEventListener('change', (e) => { radio.source = e.target.value; radio.fellBack = false; radio.failed.clear(); $('radio-note').textContent = `Car radio: ${radio.status}.`; });
$('btn-topup-afk').addEventListener('click', () => { save.afk += 100; persist(); audio.playTone(780, 0.2); renderStoreUI(); updateHUD(); });

function owned(id) { return !!save.owned[id]; }
const EXTRA_SUPPLY = [
  { id: 'armor_plates', category: 'SUPPLY', consumable: true, name: 'Armor Plates (+50)', costAFK: 100, desc: 'Restores 50 armor (max 100). Armor absorbs 70% of incoming Syndicate fire until it wears through.' },
  { id: 'tactical_refill', category: 'SUPPLY', consumable: true, name: 'Refill All Tactical Charges', costAFK: 175, desc: 'Instantly refills every unlocked frag, EMP, stim, barricade and recon-dart charge.' },
];
function storeItems(cat) {
  const base = AXIOM_ARMORY_CATALOG.filter((i) => i.category === cat);
  return cat === 'WEAPON' ? base.concat(ARSENAL_WEAPONS) : cat === 'SUPPLY' ? base.concat(EXTRA_SUPPLY) : base;
}
function buyTactical(id) {
  const spec = TACTICAL_CATALOG[id];
  if (save.tactical.includes(id) || save.afk < spec.costAFK) return;
  save.afk -= spec.costAFK; save.tactical.push(id); persist();
  if (tactical && state.phase === 'running' && state.mode === 'runner') { tactical.owned.push(id); tactical.equipment[id].charges = spec.maxCharges; }
  audio.chord(640); renderStoreUI(); updateHUD(); updateCombatHud(true);
}
function renderStoreUI() {
  renderAfk(true);
  const box = $('store-items'); box.textContent = '';
  // Live Soul-Auction board
  const ah = document.createElement('div'); ah.className = 'store-section mono'; ah.textContent = 'LIVE SOUL-AUCTION BOARD — pool AFK to FREE a bound runner, or bid to CLAIM them as a Sentinel for your crew'; box.append(ah);
  if (!net.online) { const n = document.createElement('p'); n.className = 'mono fine store-wide'; n.textContent = 'Connect to the live KCMO grid (start a run) to see and bid on auctions.'; box.append(n); }
  else if (!net.auctions.length) { const n = document.createElement('p'); n.className = 'mono fine store-wide'; n.textContent = 'No souls on the block right now.'; box.append(n); }
  for (const a of net.auctions) {
    const div = document.createElement('div'); div.className = 'store-item ransom';
    const h4 = document.createElement('h4'); h4.textContent = `${a.name}'s soul`;
    const left = Math.max(0, Math.round((a.closes - Date.now()) / 1000));
    const p = document.createElement('p'); p.textContent = `Receipt ${a.receipt}… · closes in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} · FREE ${a.free} AFK vs CLAIM ${a.claim} AFK · ${a.bidders} pledge(s). Losing pledges are returned.`;
    div.append(h4, p);
    const row = document.createElement('div'); row.className = 'bid-row';
    for (const [side, amt] of [['free', 50], ['free', 250], ['claim', 50], ['claim', 250]]) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (side === 'claim' ? ' btn-secondary' : '');
      b.textContent = `${side === 'free' ? 'FREE' : 'CLAIM'} +${amt}`; b.disabled = save.afk < amt;
      b.addEventListener('click', () => { if (save.afk < amt) return; save.afk -= amt; persist(); net.bid(a.id, side, amt); renderStoreUI(); updateHUD(); });
      row.append(b);
    }
    div.append(row); box.append(div);
  }
  for (const item of STORE_CATALOG) {
    if (item.kind === 'ransom' && save.soul !== 'bound') continue;
    const div = document.createElement('div'); div.className = 'store-item' + (item.kind === 'ransom' ? ' ransom' : '');
    const h = document.createElement('h4'); h.textContent = item.name;
    const p = document.createElement('p'); p.textContent = item.desc;
    div.append(h, p);
    if (item.kind === 'charge') { const o = document.createElement('div'); o.className = 'owned mono'; o.textContent = `CHARGES: ${save.jammers}`; div.append(o); }
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn';
    const have = item.kind === 'permanent' && owned(item.id);
    b.textContent = have ? 'EQUIPPED' : `BUY (${item.cost} AFK)`;
    b.disabled = have || save.afk < item.cost;
    b.addEventListener('click', () => buy(item));
    div.append(b); box.append(div);
  }
  const sections = { WEAPON: 'WEAPONS — AXIOM KINETIC + ARSENAL (FIT ARSENAL GUNS IN THE GUNSMITH)', TOOL: 'TACTICAL FIELD TOOLS & BREACHING GEAR', SUPPLY: 'BIOMETRIC SUPPLIES & SOUL-LEDGER CONSUMABLES' };
  const A = save.armory;
  for (const [cat, label] of Object.entries(sections)) {
    const h = document.createElement('div'); h.className = 'store-section mono'; h.textContent = label; box.append(h);
    for (const item of storeItems(cat)) {
      const div = document.createElement('div'); div.className = 'store-item';
      const h4 = document.createElement('h4'); h4.textContent = item.name;
      const p = document.createElement('p'); p.textContent = item.desc;
      div.append(h4, p);
      const have = !item.consumable && A.owned.includes(item.id);
      const count = item.id === 'seismic_thumper_beacon' ? A.thumper : item.id === 'soul_anchor_syringe' ? A.syringe : item.id === 'unit04_coolant_canister' ? A.coolant : null;
      if (count !== null || (cat === 'WEAPON' && have)) {
        const o = document.createElement('div'); o.className = 'owned mono';
        o.textContent = count !== null ? `IN PACK: ${count}` : (A.equipped === item.id ? `EQUIPPED · KEY ${item.key}` : `OWNED · KEY ${item.key}`); div.append(o);
      }
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn';
      if (cat === 'WEAPON' && have) { b.textContent = A.equipped === item.id ? 'EQUIPPED' : 'EQUIP'; b.disabled = A.equipped === item.id; b.addEventListener('click', () => { equipWeapon(item.id); renderStoreUI(); }); }
      else { b.textContent = have ? 'OWNED' : `BUY (${item.costAFK} AFK)`; b.disabled = have || save.afk < item.costAFK; b.addEventListener('click', () => buyArmory(item)); }
      div.append(b); box.append(div);
    }
  }
  const th = document.createElement('div'); th.className = 'store-section mono'; th.textContent = 'TACTICAL LOADOUT — UNLOCK ONCE, CHARGES RECHARGE EVERY RUN'; box.append(th);
  for (const id of TACTICAL_ORDER) {
    const spec = TACTICAL_CATALOG[id], have = save.tactical.includes(id);
    const div = document.createElement('div'); div.className = 'store-item';
    const h4 = document.createElement('h4'); h4.textContent = `${spec.name} [${spec.key}]`;
    const p = document.createElement('p'); p.textContent = spec.desc; div.append(h4, p);
    if (have) { const o = document.createElement('div'); o.className = 'owned mono'; const e = tactical?.equipment[id]; o.textContent = `UNLOCKED · KEY ${spec.key}${e && state.phase === 'running' ? ` · ${e.charges}/${spec.maxCharges} CHARGES` : ''}`; div.append(o); }
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn';
    b.textContent = have ? 'UNLOCKED' : `UNLOCK (${spec.costAFK} AFK)`; b.disabled = have || save.afk < spec.costAFK; b.addEventListener('click', () => buyTactical(id));
    div.append(b); box.append(div);
  }
}
function buyArmory(item) {
  const A = save.armory;
  if (save.afk < item.costAFK || (!item.consumable && A.owned.includes(item.id))) return;
  save.afk -= item.costAFK;
  if (!item.consumable) A.owned.push(item.id);
  if (item.category === 'WEAPON') { if (MAGS[item.id]) A.ammo[item.id] = (A.ammo[item.id] || 0) + MAGS[item.id] * 2; equipWeapon(item.id); }
  if (item.id === 'seismic_thumper_beacon') A.thumper++;
  if (item.id === 'unit04_coolant_canister') A.coolant++;
  if (item.id === 'soul_anchor_syringe') { A.syringe++; if (core) core.stamina = core.staminaMax; }
  if (item.id === 'ammo_bundle') addAmmo(item.effect.mags);
  if (item.id === 'kevlar_vest') A.armor = 100;
  if (item.id === 'field_medkit') A.medkits = (A.medkits || 0) + 1;
  if (item.id === 'armor_plates') A.armor = Math.min(100, (A.armor || 0) + 50);
  if (item.id === 'tactical_refill' && tactical) for (const id of TACTICAL_ORDER) if (tactical.owned.includes(id)) tactical.equipment[id].charges = TACTICAL_CATALOG[id].maxCharges;
  persist(); applyGear(); audio.chord(620); renderStoreUI(); updateHUD();
}
/** Give every owned gun `mags` magazines (Coil Lance: 3 rounds per "mag"). */
function addAmmo(mags) {
  const A = save.armory;
  for (const id of Object.keys(MAGS)) if (A.owned.includes(id)) A.ammo[id] = (A.ammo[id] || 0) + (CRATE[id] || MAGS[id]) * mags;
  persist();
}
function useMedkit() {
  if (!running() || !(save.armory.medkits > 0) || state.health >= 100) return;
  save.armory.medkits--; persist();
  state.health = Math.min(100, state.health + (state.character === 'tasha' ? 75 : 50)); audio.chord(500);
  audio.caption(state.character === 'tasha' ? 'Tasha patches herself up like the paramedic she is. +75 health.' : 'Field medkit: +50 health.', 2500); updateHUD();
}
/* ---------- London: the wolf (F), the howl (G) and the Nine Nightmares (london-nightmare.js) ---------- */
let nightmare = null, wolfGun = null;
function shiftWolf() {
  if (!nightmare || !running() || state.mode === 'howard' || (vehicles && vehicles.driving)) return;
  const r = nightmare.lycan.toggle();
  if (r === 'low') { toast(`You need ${LDN.LYCAN.need}% Lunar Rage to turn. Claw hits and finished stages fill it.`); return; }
  wolfShape(r === 'wolf');
}
function wolfShape(on) {
  if (on) { wolfGun = armory.equippedWeapon ? armory.equippedWeapon.id : null; holster(); audio.playTone(140, 0.5, 'sawtooth', 0.16); audio.playTone(420, 0.9, 'triangle', 0.12, 0.35); audio.caption('THE WOLF IS OUT. Faster, higher, harder to hurt. ' + (touchInput.active ? 'FIRE to claw, HOWL to howl, WOLF to turn back.' : 'CLICK to claw, G to howl, F to turn back.'), 4500); flash(0.35); } else { if (wolfGun) equipWeapon(wolfGun); wolfGun = null; audio.thud(); }
  nightmare.shape(); updateHUD();
}
function howl() {
  if (!nightmare || !running()) return;
  if (!nightmare.lycan.howl()) { if (nightmare.lycan.on) toast(`A howl costs ${LDN.LYCAN.howlCost}% Lunar Rage.`); return; }
  const L = LDN.LYCAN; nightmare.howlFx(core.x, core.z); audio.playTone(140, 0.5, 'sawtooth', 0.2); audio.playTone(420, 0.8, 'triangle', 0.18, 0.4); audio.caption('BLOOD MOON HOWL', 2000);
  const push = (o) => { const dx = o.x - core.x, dz = o.z - core.z, d = Math.hypot(dx, dz) || 1; o.x += dx / d * L.howlPush; o.z += dz / d * L.howlPush; };
  const near = (o) => Math.hypot(o.x - core.x, o.z - core.z) < L.howlR;
  if (combat) combat.crew.forEach((c, i) => { if (c.down || !near(c)) return; combat.stun(i, 1.9, true); const spec = combat.damage(i, L.howlDmg, { x: c.x, y: c.h * 0.6, z: c.z }); if (spec) { state.health = Math.min(100, state.health + L.howlHeal); onCrewDown(spec, false, 'HOWL'); } });
  for (const q of sentinels) if (near(q)) q.stun = Math.max(q.stun, 3);
  if (howard.active && near(howard)) howard.stun = Math.max(howard.stun, 1.9);
  if (nightmare.run.active) for (const f of nightmare.run.active.foes) if (f.alive && f.kind !== 'beast' && near(f)) push(f);
}
/** One frame of the nightmares. Howard, the police and the crews wait outside while one is open. */
function updateNightmare(dt, driving) {
  const run = nightmare.run, L = nightmare.lycan, swipe = state.nmSwipe || ((!!keys.KeyE || touchInput.interact) && !state.nmPrev);
  state.nmPrev = !!keys.KeyE || touchInput.interact; state.nmSwipe = false; nightmare.settle(dt);
  nightmare.tickMoon(dt, state.taskIndex, state.progress); nightmare.tickFx(dt);
  if (nightmare.moonFull && !nightmare.moonTurned && !driving && state.mode !== 'howard') { // Stage 5: the full moon turns you, once a run
    nightmare.moonTurned = true;
    if (!L.on) { if (L.rage < LDN.LYCAN.need) L.gain(LDN.LYCAN.need - L.rage); L.toggle(); wolfShape(true); }
    toast('FULL MOON · STAGE 5 · THE WOLF IS OUT'); logEvent('FULL_MOON', { task: state.taskIndex + 1 });
  }
  if (driving && L.on) { L.on = false; wolfShape(false); } else if (L.update(dt)) { wolfShape(false); audio.caption('The rage runs out. You are a man again, in what is left of your shirt.', 3500); }
  if (L.on && armory.equippedWeapon) holster();
  const ev = nightmare.update(dt, { x: core.x, z: core.z, feet: core.y - EYE, interact: !!keys.KeyE || touchInput.interact, swipe, stage: state.taskIndex, onFoot: !driving, inFold: state.inTruth, reach: L.on ? 1.4 : 1 });
  for (const e of ev) {
    if (e.t === 'start') { audio.speak(e.s.say, e.s.kind === 'beast' ? 0.4 : 0.8); flash(0.4); logEvent('NIGHTMARE', { id: e.s.id }); }
    else if (e.t === 'win') {
      save.afk += e.s.reward; state.earned += e.s.reward; persist(); L.gain(e.s.id === 1 ? 100 : 25); state.health = Math.min(100, state.health + 25); audio.chord(660); flash(0.4);
      audio.speak(e.s.win); toast(`NIGHTMARE ${e.s.id}/9 SURVIVED · +${e.s.reward} AFK${e.s.item ? ' · ' + e.s.item : ''}`); logEvent('NIGHTMARE_DONE', { id: e.s.id }); updateHUD();
      setTimeout(() => { if (running() && !run.active) audio.caption('TRUE ' + CITY.name.toUpperCase() + ' — ' + e.s.fact, 9000); }, Math.max(6000, e.s.win.length * 75 + 500));
      if (e.s.id === 1) setTimeout(() => { if (running()) toast('Your claws are out. Press F to turn into the wolf.'); }, 4600);
    } else if (e.t === 'lose') { audio.speak(e.s.lose); audio.thud(); } else if (e.t === 'leave') audio.caption('The nightmare folds shut behind you. It will keep.', 3000);
    else if (e.t === 'hurt') hurt(e.n * diff(settings).dmg, e); else if (e.t === 'warp') core.setPosition(e.x, e.z);
    else if (e.t === 'swipe') { nightmare.swipe(); audio.playTone(520, 0.12, 'sawtooth', 0.09); if (e.hit) L.gain(LDN.LYCAN.hit); }
    else if (e.t === 'fold') { if (!reducedMotion) yaw += 47 * Math.PI / 180; flash(0.3); } else if (e.t === 'growl') audio.playTone(85, 0.5, 'sawtooth', 0.2);
    else if (e.t === 'tone') audio.playTone(e.f, 0.2, 'sine', 0.06); else if (e.t === 'good') audio.chord(520); else if (e.t === 'stamp') { audio.thud(); audio.playTone(900, 0.08, 'square', 0.05); }
    else if (e.t === 'bad' || e.t === 'boom') audio.thud(); else if (e.t === 'zap' || e.t === 'anchor') audio.shatter();
    if (state.phase !== 'running') return;
  }
  const a = run.active, roar = a && a.s.kind === 'bridge' ? a.meter * a.meter : 0; // the leviathan's rumble swells as it closes
  if (roar || state.nmRoar) { audio.collapse(roar); state.nmRoar = roar > 0; }
  if (!a) return;
  if (howard.active) howard.stun = Math.max(howard.stun, 0.4);
  if (a.prompt) { $('prompt').hidden = false; $('prompt').textContent = a.prompt; }
  if (run.holdsWave) state.truthEnteredAt += dt; // the wave waits for the duel
}
function hurt(amount, from = null) {
  if (state.phase !== 'running' || state.mode === 'howard') return;
  if (nightmare && nightmare.lycan.on) amount *= LDN.LYCAN.soak;
  const A = save.armory;
  if (A.armor > 0) { const soak = Math.min(A.armor, amount * 0.7); A.armor -= soak; amount -= soak; } // armor absorbs 70% until it wears through
  state.health -= amount; state.lastHurt = state.runTime;
  const el = $('hurt'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  if (from) { // directional arc: which way the shot came from
    const dx = from.x - core.x, dz = from.z - core.z, rel = Math.atan2(dx * Math.cos(yaw) - dz * Math.sin(yaw), -dx * Math.sin(yaw) - dz * Math.cos(yaw));
    const arc = $('dmg-arc'); arc.style.transform = `rotate(${rel}rad)`; arc.classList.remove('on'); void arc.offsetWidth; arc.classList.add('on');
  }
  if (state.health <= 0) { state.health = 0; state.downed = true; persist(); triggerEnding('captured'); }
}
/* ---------- Arsenal / tactical / bot-wave helpers ---------- */
function hitMark(head) {
  const el = $('hitmarker'); el.classList.remove('on', 'head'); void el.offsetWidth; el.classList.add('on'); el.classList.toggle('head', !!head);
  audio.playTone(head ? 1450 : 880, 0.06, 'sine', 0.12);
}
function killfeed(html, head) {
  const item = document.createElement('div'); item.className = 'kf-item' + (head ? ' head' : '');
  for (const [txt, bold] of html) { const n = bold ? document.createElement('b') : document.createTextNode(txt); if (bold) n.textContent = txt; item.append(n); }
  $('killfeed').append(item); setTimeout(() => item.remove(), 3500);
  while ($('killfeed').children.length > 5) $('killfeed').firstChild.remove();
}
function onCrewDown(spec, head, how = '') {
  if (how === 'FISTS' && nightmare && nightmare.lycan.on) { how = 'CLAWS'; state.health = Math.min(100, state.health + LDN.LYCAN.killHeal); }
  const pay = Math.round(bounty(spec) * diff(settings).pay); save.afk += pay; state.earned += pay; combatStats.kills++; persist();
  killfeed([['ELIMINATED ', false], [spec.name, true], [`${head ? ' · HEADSHOT' : ''}${how ? ' · ' + how : ''} `, false], [`+${pay} AFK`, true]], head);
}
/** Does a Syndicate shot from a → b get through? Walls, cars, trains and Aegis barricades block it (and the barricade takes the hit). */
function crewLOS(ax, ay, az, bx, by, bz, dmg = 12) {
  if (tactical) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz);
    for (const c of tactical.colliders) {
      const t = rayAABB(ax, ay, az, dx / L, dy / L, dz / L, c.minX, 0, c.minZ, c.maxX, c.maxY, c.maxZ);
      if (t !== null && t < L) { c.onBlock(dmg); combat?.sparksAt(ax + dx / L * t, ay + dy / L * t, az + dz / L * t, 0x3b82f6, 5); return false; }
    }
  }
  return hasLineOfSight(ax, ay, az, bx, by, bz);
}
const _bq = [];
function streetBlocked(x, z) { for (const c of core.spatialIndex.queryRadius(x, z, 1, _bq)) if (x > c.minX - 0.4 && x < c.maxX + 0.4 && z > c.minZ - 0.4 && z < c.maxZ + 0.4 && (c.maxY || 20) > 1.2) return true; return false; }
/** Splash: launcher rounds, frags (damage) and EMP (stun + shield strip). */
function applyBlast(b, emp = false, stun = 0) {
  const fall = (d) => (d >= b.radius ? 0 : 1 - d / b.radius);
  if (combat) {
    combat.lastShotNear = combat.t;
    combat.crew.forEach((c, i) => {
      if (c.down) return; const f = fall(Math.hypot(c.x - b.x, c.z - b.z, c.h * 0.5 - b.y)); if (f <= 0) return;
      if (emp) combat.stun(i, stun, true);
      const spec = combat.damage(i, Math.round(b.damage * f), { x: c.x, y: c.h * 0.6, z: c.z });
      hitMark(false); if (spec) onCrewDown(spec, false, emp ? 'EMP' : 'BLAST');
    });
  }
  for (const q of sentinels) if (fall(Math.hypot(q.x - b.x, q.z - b.z)) > 0) q.stun = Math.max(q.stun, emp ? stun : 3);
  if (howard.active) {
    const d = Math.hypot(howard.x - b.x, howard.z - b.z), f = fall(d);
    if (f > 0) {
      if (emp) { howard.shieldOff = Math.max(howard.shieldOff, stun); audio.shatter(); audio.caption("EMP: Howard's 11500K singularity shield is down.", 2500); }
      else {
        const open = howard.shieldOff > 0, kb = (b.knockbackM || 8) * f * (open ? 1 : SHIELD_KNOCKBACK), st = (b.stunSec || 2) * f * (open ? 1 : SHIELD_STUN);
        howard.x += (howard.x - b.x) / (d || 1) * kb; howard.z += (howard.z - b.z) / (d || 1) * kb; howard.mesh.position.set(howard.x, 0, howard.z);
        howard.stun = Math.max(howard.stun, st);
      }
    }
  }
  if (!emp) {
    police?.crime(2, 0, 'EXPLOSION ON A KC STREET');
    const self = fall(Math.hypot(core.x - b.x, core.z - b.z, core.y - 1 - b.y));
    if (self > 0) hurt(b.damage * self * 0.5, { x: b.x, z: b.z });
    state.stumble = Math.max(state.stumble || 0, 0.25 * Math.max(0.3, 1 - Math.hypot(core.x - b.x, core.z - b.z) / 40));
  }
}
/** Bare fists: O any time on foot, or fire with nothing in your hands (holster with `). */
const FISTS = { reach: 1.9, damage: 24, knockbackM: 0.7, stunSec: 0.7, fists: true };
function punch() {
  if (!running() || state.mode === 'howard' || (vehicles && vehicles.driving)) return;
  if (state.runTime - (state.lastPunch ?? -9) < (nightmare && nightmare.lycan.on ? 0.3 : 0.42)) return;
  state.lastPunch = state.runTime; state.punchSide = !state.punchSide;
  document.body.classList.remove('punch-l', 'punch-r'); void document.body.offsetWidth; document.body.classList.add(state.punchSide ? 'punch-l' : 'punch-r');
  if (nightmare) state.nmSwipe = true;
  if (nightmare && nightmare.lycan.on) { nightmare.swipe(); if (meleeStrike({ ...FISTS, reach: LDN.LYCAN.reach, damage: LDN.LYCAN.damage, knockbackM: 2.4, stunSec: 1.4 })) nightmare.lycan.gain(LDN.LYCAN.hit); return; }
  meleeStrike(FISTS);
}
function meleeStrike(k) {
  if (k.fists) audio.playTone(120, 0.08, 'triangle', 0.07); else { audio.playTone(260, 0.12, 'sawtooth', 0.08); audio.playTone(900, 0.06, 'triangle', 0.05, 0.03); state.bladeBoost = 1.5; }
  let landed = false;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), inFront = (x, z, reach) => { const dx = x - core.x, dz = z - core.z, d = Math.hypot(dx, dz); return d <= reach && (dx * fx + dz * fz) / (d || 1) > 0.45; };
  if (combat) combat.crew.forEach((c, i) => {
    if (c.down || !inFront(c.x, c.z, k.reach)) return;
    if (k.emp) combat.stun(i, k.emp, true);
    const spec = combat.damage(i, k.damage, { x: c.x, y: c.h * 0.7, z: c.z }); hitMark(false); landed = true; if (spec) onCrewDown(spec, false, k.fists ? 'FISTS' : 'BLADE');
  });
  for (const q of sentinels) if (inFront(q.x, q.z, k.reach)) { q.stun = Math.max(q.stun, k.fists ? 1.2 : 3); hitMark(false); landed = true; }
  // People on the sidewalk go down, get back up and run — and somebody calls it in.
  if (traffic) for (const p of traffic.people) if (p.on && !(p.down > 0) && inFront(p.x, p.z, k.reach + 0.2)) {
    traffic.knockDown(p, fx, fz); hitMark(false); landed = true;
    police?.crime(1, 0, k.fists ? 'ASSAULT ON A KC STREET' : 'STABBING ON A KC STREET');
  }
  if (k.fists && landed) audio.thud();
  if (howard.active && inFront(howard.x, howard.z, k.reach + 0.4)) {
    if (k.emp) { howard.shieldOff = Math.max(howard.shieldOff, k.emp); audio.shatter(); }
    const open = howard.shieldOff > 0;
    howard.x += fx * k.knockbackM * (open ? 1 : SHIELD_KNOCKBACK); howard.z += fz * k.knockbackM * (open ? 1 : SHIELD_KNOCKBACK); howard.mesh.position.set(howard.x, 0, howard.z);
    howard.stun = Math.max(howard.stun, (k.emp || k.stunSec) * (open ? 1 : SHIELD_STUN)); audio.thud(); hitMark(false); landed = true;
  }
  return landed;
}
function useTactical(id) {
  if (!running() || !tactical || state.mode === 'howard') return;
  const spec = TACTICAL_CATALOG[id];
  if (!tactical.owned.includes(id)) { state.cooking = false; toast(`${spec.name} isn't unlocked — buy it in the AfroKoin store (B).`); return; }
  if (vehicles && vehicles.driving && id !== 'stim_injector') { toast('Get out of the car first (V).'); state.cooking = false; return; }
  const before = tactical.equipment[id].charges;
  if (id === 'frag_grenade') { state.cooking = false; const sp = core.getHyperTelemetry().biometrics.speedMps; tactical.releaseFrag(camera, new THREE.Vector3(-Math.sin(yaw) * sp, 0, -Math.cos(yaw) * sp)); }
  else if (id === 'emp_pulse') tactical.throwEmp(camera);
  else if (id === 'stim_injector') { const heal = tactical.useStim(); if (heal) { state.health = Math.min(100, state.health + heal); toast('ADRENO-CORE STIM: +55 health, +35% speed for 6 s.'); } }
  else if (id === 'deploy_shield') tactical.deployBarricade(core.x, core.z, core.y - EYE, yaw);
  else if (id === 'recon_dart') tactical.fireDart(camera);
  if (tactical.equipment[id].charges === before) toast(`${spec.name}: recharging (${Math.ceil(spec.cooldown - tactical.equipment[id].recharge)} s).`);
  updateCombatHud(true);
}
let combatHudT = 0;
function updateCombatHud(force = false) {
  if (!force && (combatHudT += 1) % 6) return;
  { const w = $('hud-wanted'), n = police ? police.stars : 0; w.textContent = n ? `${'★'.repeat(n)}${'☆'.repeat(5 - n)}${state.copsSeeYou ? '' : ' SEARCHING'}` : ''; w.className = n ? (state.copsSeeYou ? 'hot' : 'cool') : ''; }
  $('hud-wave').textContent = combat ? combat.wave : 0; $('hud-kills').textContent = combatStats.kills; renderAfk();
  const belt = $('tac-belt'); belt.textContent = '';
  if (tactical) for (const id of TACTICAL_ORDER) {
    if (!tactical.owned.includes(id)) continue;
    const e = tactical.equipment[id], d = document.createElement('div');
    d.className = 'tac-slot' + (e.charges ? '' : ' empty') + (id === 'stim_injector' && tactical.stimLeft > 0 ? ' live' : '');
    const k = document.createElement('span'); k.className = 'k'; k.textContent = `[${e.spec.key}] ${{ frag_grenade: 'FRAG', emp_pulse: 'EMP', stim_injector: 'STIM', deploy_shield: 'WALL', recon_dart: 'DART' }[id]}`;
    const n = document.createElement('span'); n.className = 'n'; n.textContent = e.charges < e.spec.maxCharges ? `${e.charges} · ${Math.ceil(e.spec.cooldown - e.recharge)}s` : String(e.charges);
    d.append(k, n); belt.append(d);
  }
  document.querySelectorAll('#touch .tac-btn').forEach((b) => { b.hidden = !tactical || !tactical.owned.includes(b.dataset.t); });
  const w = armory.equippedWeapon;
  if (state.carHud && vehicles && vehicles.driving) {
    const ch = state.carHud; $('wp-name').textContent = vehicles.stall > 0 ? 'ENGINE DEAD — HOWARD' : vehicles.driving.model ? AERO[vehicles.driving.model].short : vehicles.driving.kind === 'horse' ? "GUARD'S HORSE" : vehicles.driving.kind === 'bike' ? 'STREET BIKE' : 'MUSCLE INTERCEPTOR';
    $('wp-ammo').className = ''; $('wp-ammo').textContent = `${ch.mph} MPH`; const hu = radio.headUnit(); $('wp-atts').textContent = vehicles.driving.kind === 'horse' ? `${ch.gear} · W gallop · S rein back · V dismount` : `GEAR ${ch.gear} · ${ch.rpm} RPM${hu ? ` · ♪ ${hu.freq} ${hu.name}: ${hu.now}` : ''} · [R] radio [ / ] tune`;
    return;
  }
  $('wp-name').textContent = w ? w.name.split(' (')[0].toUpperCase() : 'UNARMED';
  const am = $('wp-ammo'); am.className = '';
  if (!w) am.textContent = '—';
  else if (w.ballistics.melee) am.textContent = 'MELEE';
  else if (armory.reloadTimer > 0) { am.textContent = 'RELOADING…'; am.className = 'reload'; }
  else { am.textContent = `${armory.ammoInMag} / ${armory.magCap} `; const sm = document.createElement('small'); sm.textContent = `| ${armory.rounds(w.id)}`; am.append(sm); }
  if (w && w.arsenal) {
    const f = kitFor(w), names = { optic: 'Y', muzzle: 'U', underbarrel: 'I' };
    $('wp-atts').textContent = Object.keys(w.compat).map((sl) => `${names[sl] ? '[' + names[sl] + '] ' : ''}${ATTACHMENTS[f[sl]].name}`).join(' · ');
  } else $('wp-atts').textContent = w ? 'Factory build' : '1–9, 0 · wheel · ` holster';
}
/* ---------- Gunsmith: GTA-style mod bench ---------- */
const gs = { sel: null, renderer: null, scene: null, cam: null, model: null, raf: 0 };
function openGunsmith() {
  if (state.phase !== 'running') return;
  $('store-modal').classList.add('hidden'); $('pause-modal').classList.add('hidden');
  $('gunsmith').classList.remove('hidden'); state.paused = true; document.exitPointerLock?.();
  gs.sel = gs.sel || (armory.equippedWeapon && armory.equippedWeapon.arsenal ? armory.equippedWeapon.id : ARSENAL_WEAPONS[0].id);
  if (!gs.renderer) {
    gs.renderer = new THREE.WebGLRenderer({ canvas: $('gs-bench'), antialias: true, alpha: true });
    gs.scene = new THREE.Scene(); gs.cam = new THREE.PerspectiveCamera(32, 560 / 300, 0.05, 20); gs.cam.position.set(0.9, 0.35, 1.1); gs.cam.lookAt(0, 0, -0.1);
    gs.scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x202030, 1.6)); const dl = new THREE.DirectionalLight(0xffffff, 2.2); dl.position.set(2, 3, 2); gs.scene.add(dl);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 0.8), new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.8 })); bench.position.y = -0.2; gs.scene.add(bench);
  }
  renderGunsmith();
  const spin = () => { if ($('gunsmith').classList.contains('hidden')) return; if (gs.model) gs.model.rotation.y += 0.008; gs.renderer.render(gs.scene, gs.cam); gs.raf = requestAnimationFrame(spin); };
  cancelAnimationFrame(gs.raf); spin();
}
function closeGunsmith() {
  $('gunsmith').classList.add('hidden'); cancelAnimationFrame(gs.raf);
  if (state.phase === 'running') { state.paused = false; if (!touchInput.active) lockMouse(); }
}
function renderGunsmith() {
  const A = save.armory, w = ARSENAL_WEAPONS.find((x) => x.id === gs.sel), fit = kitFor(w), st = effectiveStats(w, fit), have = A.owned.includes(w.id);
  renderAfk(true);
  const list = $('gs-weapons'); list.textContent = '';
  const h = document.createElement('h4'); h.textContent = 'ARSENAL'; list.append(h);
  for (const x of ARSENAL_WEAPONS) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'gs-btn' + (x.id === gs.sel ? ' sel' : '') + (A.owned.includes(x.id) ? '' : ' locked');
    const n = document.createElement('span'); n.textContent = `[${x.key}] ${x.name}`; const c = document.createElement('span'); c.className = 'c';
    c.textContent = A.owned.includes(x.id) ? (A.equipped === x.id ? 'EQUIPPED' : 'OWNED') : `${x.costAFK} AFK`;
    b.append(n, c); b.addEventListener('click', () => { gs.sel = x.id; renderGunsmith(); }); list.append(b);
  }
  if (gs.model) gs.scene.remove(gs.model);
  gs.model = buildGunModel(w, fit); gs.model.scale.setScalar(w.ballistics.melee ? 2.2 : 1.6); gs.scene.add(gs.model);
  $('gs-title').textContent = `${w.name.toUpperCase()} — ${w.desc}`;
  const b = w.ballistics, rows = [
    ['DAMAGE', st.damage * (b.pellets || 1), 230], ['RANGE', b.melee ? b.reachM : st.rangeM, b.melee ? 600 : 600], ['FIRE RATE', b.fireRateRpm, 1050],
    ['CONTROL', b.melee ? 1 : Math.max(0.05, 1 - (b.recoilPitchRad || 0) * st.recoilMult / 0.1), 1], ['MOBILITY', st.moveMult, 1], ['MAGAZINE', st.magCapacity, 45]];
  const sg = $('gs-stats'); sg.textContent = '';
  for (const [label, v, max] of rows) {
    const l = document.createElement('span'); l.textContent = label; const bar = document.createElement('div'); bar.className = 'gs-bar'; const i = document.createElement('i'); i.style.width = `${Math.min(100, v / max * 100)}%`; bar.append(i);
    const n = document.createElement('span'); n.textContent = label === 'CONTROL' || label === 'MOBILITY' ? `${Math.round(v * 100)}%` : label === 'RANGE' ? `${Math.round(v)} m` : String(Math.round(v));
    sg.append(l, bar, n);
  }
  const eq = $('gs-equip'); eq.disabled = have ? A.equipped === w.id : save.afk < w.costAFK; eq.textContent = have ? (A.equipped === w.id ? 'EQUIPPED' : 'EQUIP') : `BUY (${w.costAFK} AFK)`;
  $('gs-refill').disabled = !have || !MAGS[w.id] || save.afk < 150; $('gs-refill').hidden = !!b.melee;
  const slots = $('gs-slots'); slots.textContent = '';
  for (const [slot, opts] of Object.entries(w.compat)) {
    const sh = document.createElement('h4'); sh.textContent = slot.toUpperCase(); slots.append(sh);
    for (const k of opts) {
      const a = ATTACHMENTS[k], ownedAtt = a.cost === 0 || A.att.owned.includes(k), fitted = fit[slot] === k;
      const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'gs-btn' + (fitted ? ' fit' : '') + (ownedAtt ? '' : ' locked');
      const n = document.createElement('span'); n.textContent = a.name; const c = document.createElement('span'); c.className = 'c'; c.textContent = fitted ? 'FITTED' : ownedAtt ? 'FIT' : `${a.cost} AFK`;
      bt.append(n, c); bt.disabled = fitted || (!ownedAtt && save.afk < a.cost);
      bt.addEventListener('click', () => {
        if (!ownedAtt) { if (save.afk < a.cost) return; save.afk -= a.cost; A.att.owned.push(k); audio.chord(620); }
        (A.att.fit[w.id] ||= {})[slot] = k; persist();
        if (armory.equippedWeapon && armory.equippedWeapon.id === w.id) { const mag = armory.ammoInMag; armory.equipWeapon(w, kitFor(w)); armory.ammoInMag = Math.min(armory.magCap, mag + armory.take(w.id, 0)); }
        renderGunsmith(); updateHUD();
      });
      slots.append(bt);
    }
  }
}
$('gs-close').addEventListener('click', closeGunsmith);
$('btn-open-gunsmith').addEventListener('click', openGunsmith);
$('gs-equip').addEventListener('click', () => {
  const w = ARSENAL_WEAPONS.find((x) => x.id === gs.sel);
  if (save.armory.owned.includes(w.id)) equipWeapon(w.id); else buyArmory(w);
  renderGunsmith();
});
$('gs-refill').addEventListener('click', () => {
  const w = ARSENAL_WEAPONS.find((x) => x.id === gs.sel); if (save.afk < 150 || !MAGS[w.id]) return;
  save.afk -= 150; save.armory.ammo[w.id] = (save.armory.ammo[w.id] || 0) + MAGS[w.id] * 3; persist(); audio.chord(560); renderGunsmith(); updateHUD();
});

function toggleCar() {
  if (!running() || !vehicles || state.mode === 'howard') return;
  if (!vehicles.driving && nightmare && nightmare.lycan.on) { // London: paws can't work a gearstick
    toast('WOLVES CAN\'T DRIVE OR RIDE · turn back first (' + (touchInput.active ? 'WOLF' : 'F') + ')'); audio.caption('No car will take a wolf. Turn back into a man to drive.', 2500); return;
  }
  if (vehicles.driving) {
    const wasHorse = vehicles.driving.kind === 'horse';
    const spot = vehicles.exit((x, z) => !core._hitsHorizontal(x, z, core.y, core.spatialIndex.queryRadius(x, z, 4, [])));
    core.setPosition(spot.x, spot.z); yaw = vehicles.cars.length ? yaw : yaw; document.body.classList.remove('driving'); if (!wasHorse) { vehFX?.detach(); v8.stop(); radio.exitCar(); } state.carHud = null;
    armory.viewModel.visible = true; audio.thud(); return;
  }
  let car = vehicles.nearest(core.x, core.z);
  if (!car && traffic) { // pull a stopped/slow car out of traffic
    const tc = traffic.cars.find((c) => c.on && c.v < 3 && Math.hypot((c.c.minX + c.c.maxX) / 2 - core.x, (c.c.minZ + c.c.maxZ) / 2 - core.z) < 3.6);
    if (tc) {
      const x = (tc.c.minX + tc.c.maxX) / 2, z = (tc.c.minZ + tc.c.maxZ) / 2;
      const cyaw = tc.yaw;
      
      tc.on = false; tc.wait = 30; traffic.setCar(tc, null);
      car = vehicles.add(x, z, cyaw, tc.paint, 'car', null, tc.look); car.stolen = true;
      audio.caption('You pulled the driver out and took the car.', 2500);
      police?.crime(1, police.heat > 0 ? 1 : 0, 'CARJACKING ON A KC STREET');
    }
  }
  if (!car) { audio.caption('Get right up to a car to take it (traffic stops for you).', 2500); return; }
  if (car && !car.stolen) { car.stolen = true; if (Math.random() < 0.5) police?.crime(1, 0, car.kind === 'horse' ? 'A GUARD REPORTED A STOLEN HORSE' : car.kind === 'bike' ? 'A WITNESS REPORTED A STOLEN MOTORCYCLE' : 'A WITNESS REPORTED A STOLEN CAR'); }
  vehicles.enter(car); document.body.classList.add('driving'); state.firing = false; armory.viewModel.visible = false;
  if (car.kind === 'horse') { audio.playTone(180, 0.25, 'triangle', 0.06); audio.caption('MOUNTED — W to gallop · S to rein back · A/D steer · V to dismount.', 4000); return; }
  if (car.kind !== 'bike') vehFX?.attach(car); v8.start(); radio.enterCar(car.mesh); if (radio.power) radio._apply(); ezDJ();
  audio.playTone(90, 0.5, 'sawtooth', 0.08); audio.caption('DRIVING — W/S gas & brake · A/D steer · SPACE handbrake' + (car.model ? ' · SHIFT thrusters' : '') + ' · V to get out. Tasks are done on foot.', 4000);
}
function equipWeapon(id) {
  const item = ALL_WEAPONS.find((i) => i.id === id);
  if (!item || !save.armory.owned.includes(id)) return;
  save.armory.equipped = id; persist(); armory.equipWeapon(item, kitFor(item)); audio.playTone(300, 0.12, 'square', 0.06);
  document.body.classList.toggle('armed', true);
}
function holster() { armory.equipWeapon(null); save.armory.equipped = null; persist(); document.body.classList.remove('armed', 'scoped'); }
function equipByKey(k) { const item = ALL_WEAPONS.find((i) => i.key === k); if (item) equipWeapon(item.id); }
/** Mouse wheel / touch: next owned weapon. */
function cycleWeapon(dir) {
  const own = ALL_WEAPONS.filter((w) => save.armory.owned.includes(w.id)); if (!own.length) return;
  const i = own.findIndex((w) => w.id === save.armory.equipped);
  equipWeapon(own[((i < 0 ? (dir > 0 ? -1 : 0) : i) + dir + own.length) % own.length].id);
}
/** Y / U / I: next owned attachment for a slot on the equipped Arsenal weapon. */
function cycleAttachment(slot) {
  const w = armory.equippedWeapon; if (!w || !w.arsenal || !w.compat[slot]) return;
  const A = save.armory.att, opts = w.compat[slot].filter((k) => ATTACHMENTS[k].cost === 0 || A.owned.includes(k));
  if (opts.length < 2) { toast(`No other ${slot} unlocked for the ${w.name} — buy more in the Gunsmith (N).`); return; }
  const cur = kitFor(w)[slot], next = opts[(opts.indexOf(cur) + 1) % opts.length];
  (A.fit[w.id] ||= {})[slot] = next; persist();
  const mag = armory.ammoInMag; armory.equipWeapon(w, kitFor(w)); armory.ammoInMag = Math.min(armory.magCap, mag + armory.take(w.id, 0));
  toast(`${w.name}: ${ATTACHMENTS[next].name}`); audio.playTone(520, 0.08, 'square', 0.05);
}
function useCloak() {
  if (!running() || !save.armory.owned.includes('kerr_phase_cloak')) return;
  const item = AXIOM_ARMORY_CATALOG.find((i) => i.id === 'kerr_phase_cloak');
  if (armory.activateCloak(item)) { howard.lastKnown = { x: core.x, z: core.z }; audio.playTone(180, 0.6, 'sine', 0.12); audio.caption('KERR PHASE CLOAK: Howard has lost your radar lock for 8 seconds.', 3500); }
  else audio.caption(`Kerr cloak recharging: ${Math.ceil(armory.cloakCooldown)}s.`, 2000);
}
function throwThumper() {
  if (!running() || save.armory.thumper <= 0) return;
  save.armory.thumper--; persist();
  const item = AXIOM_ARMORY_CATALOG.find((i) => i.id === 'seismic_thumper_beacon');
  const x = core.x - Math.sin(yaw) * item.effect.throwM, z = core.z - Math.cos(yaw) * item.effect.throwM;
  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.6, 8), new THREE.MeshStandardMaterial({ color: 0x2b2f38, emissive: 0xf5b942, emissiveIntensity: 1.2, metalness: 0.8, roughness: 0.3 }));
  spike.position.set(x, 0.8, z); spike.rotation.x = Math.PI; scene.add(spike);
  thumpers.push({ mesh: spike, t: item.effect.decoyDurationSec });
  if (howard.active) { howard.divert = { x, z, ghost: true }; howard.divertT = item.effect.decoyDurationSec; }
  audio.thud(); audio.caption('SEISMIC DECOY THUMPER deployed 60 m out — spoofed 11500K signature live for 12 s.', 3500); updateHUD();
}
function buy(item) {
  if (save.afk < item.cost || (item.kind === 'permanent' && owned(item.id))) return;
  save.afk -= item.cost;
  if (item.kind === 'permanent') save.owned[item.id] = true;
  if (item.kind === 'charge') save.jammers++;
  if (item.kind === 'ransom') {
    setSoul('free');
    if (core) core.soulTetherIntegrity = 100;
    audio.shatter(); flash(); audio.speak('Ledger ransom paid. Your soul-key is back in your hands, Runner.'); net.ransom();
  }
  persist(); applyGear(); audio.chord(660); renderStoreUI(); updateHUD();
}
function applyGear() {
  if (!core) return;
  core.sprintMult = 1 + (owned('boots') ? 0.25 : 0);
  core.staminaRegenMult = (owned('stims') ? 2 : 1) * (state.character === 'tasha' && state.inTruth ? 2 : 1);
  const winch = save.armory.owned.includes('grapple_winch_mk2');
  core.grappleRange = winch ? 68 : (CHAR_SPECS[state.character].grappleRange || 42); core.grappleWinch = winch ? 18 : 11;
}

document.querySelectorAll('.char-card').forEach((card) => card.addEventListener('click', () => {
  document.querySelectorAll('.char-card').forEach((c) => { c.classList.remove('selected'); c.setAttribute('aria-checked', 'false'); });
  card.classList.add('selected'); card.setAttribute('aria-checked', 'true');
  state.character = card.dataset.char;
}));
$('btn-play-intro-audio').addEventListener('click', () => { audio.init(); nextOpening(false).then((o) => audio.speak(CITY.story && !state.storyHeard ? (state.storyHeard = true, SCENE_SCRIPTS.intro) : cityText(o.text))); });
$('btn-start').addEventListener('click', () => startRun('runner'));
$('btn-howard').addEventListener('click', () => {
  if (save.afk < 300) { $('load-status').textContent = 'Play-as-Howard costs 300 AFK (demo credits). Run and earn, or use the simulated top-up in the store.'; return; }
  save.afk -= 300; persist(); startRun('howard');
});
$('btn-run-again').addEventListener('click', resetToIntro);
/* Clip theater: full screen on whatever device plays it, letterboxed (object-fit: contain). */
const theater = $('clip-theater'); let clipBlob = null, clipExt = 'mp4', clipUrl = null, idleTimer = 0;
function enterFullscreen(el) {
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (req && !document.fullscreenElement && !document.webkitFullscreenElement) {
    try { const p = req.call(el, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch { /* not allowed here */ }
  }
  // iPhone Safari has no element fullscreen: use the video's native player when the clip is ready.
}
function exitFullscreen() { if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); else if (document.webkitFullscreenElement) document.webkitExitFullscreen?.(); }
function wakeBar() { theater.classList.remove('idle'); clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (!$('clip-video').hidden) theater.classList.add('idle'); }, 2500); }
theater.addEventListener('pointermove', wakeBar); theater.addEventListener('pointerdown', wakeBar);
function clipFileName() { return `truth-ave-clip-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.${clipExt}`; }
$('clip-full').addEventListener('click', () => {
  const v = $('clip-video');
  if (!v.hidden && !theater.requestFullscreen && !theater.webkitRequestFullscreen && v.webkitEnterFullscreen) v.webkitEnterFullscreen();
  else if (document.fullscreenElement || document.webkitFullscreenElement) exitFullscreen(); else enterFullscreen(theater);
});
$('clip-save').addEventListener('click', () => {
  if (!clipUrl) return;
  const a = document.createElement('a'); a.href = clipUrl; a.download = clipFileName(); document.body.append(a); a.click(); a.remove();
});
$('clip-share').addEventListener('click', async () => {
  try { await navigator.share({ files: [new File([clipBlob], clipFileName(), { type: clipBlob.type })], title: cityText('Kansas City: Truth Ave Relay') }); } catch { /* cancelled */ }
});
$('clip-close').addEventListener('click', () => {
  const v = $('clip-video'); v.pause(); v.removeAttribute('src'); v.load(); v.hidden = true;
  if (clipUrl) { URL.revokeObjectURL(clipUrl); clipUrl = null; }
  exitFullscreen(); theater.hidden = true; $('ending-screen').classList.remove('hidden');
});
document.addEventListener('fullscreenchange', () => { $('clip-full').textContent = document.fullscreenElement ? 'EXIT FULL SCREEN' : 'FULL SCREEN'; });

$('btn-clip').addEventListener('click', () => {
  const samples = clip.window(); if (samples.length < 30 || !pickMime()) return;
  window.speechSynthesis?.cancel();
  // Go full screen now, while the tap still counts as a user gesture.
  theater.hidden = false; theater.classList.remove('idle');
  $('clip-video').hidden = true; $('clip-live').hidden = false; $('clip-live').textContent = '';
  for (const id of ['clip-save', 'clip-share', 'clip-close']) $(id).hidden = true;
  $('clip-note').textContent = 'RECORDING YOUR CLIP…';
  enterFullscreen(theater);
  try { screen.orientation?.lock?.('portrait').catch(() => {}); } catch { /* desktop */ }
  $('ending-screen').classList.add('hidden'); $('clip-status').textContent = 'Recording your clip…';
  const prevPhase = state.phase; state.phase = 'replay';
  const runnerMesh = state.mode === 'howard' ? buildHoward() : buildRunner(state.character);
  const title = state.mode === 'howard' ? `HOWARD HUNT · ${state.huntSouls} SOUL${state.huntSouls === 1 ? "" : "S"}` : `${RUNNERS[state.character].name} · ${$('ending-title').textContent}`;
  const wasVisible = howard.mesh.visible;
  $('tv-stage').style.visibility = 'hidden'; // the 9:16 composite is what shows, letterboxed
  clipPlayer = new ClipPlayer(samples, { renderer, scene, camera, runnerMesh, howardMesh: howard.mesh, animateHuman, title,
    onDone: (blob, ext) => {
      clipPlayer = null; state.phase = prevPhase; howard.mesh.visible = wasVisible;
      $('tv-stage').style.visibility = ''; $('clip-live').textContent = '';
      if (!blob) { $('clip-status').textContent = 'The clip could not be recorded in this browser.'; exitFullscreen(); theater.hidden = true; $('ending-screen').classList.remove('hidden'); return; }
      clipBlob = blob; clipExt = ext; if (clipUrl) URL.revokeObjectURL(clipUrl); clipUrl = URL.createObjectURL(blob);
      const v = $('clip-video'); v.src = clipUrl; v.hidden = false; $('clip-live').hidden = true;
      v.play().catch(() => {});
      $('clip-note').textContent = `YOUR CLIP · 9:16 ${ext.toUpperCase()} · ${(blob.size / 1e6).toFixed(1)} MB`;
      $('clip-save').hidden = false; $('clip-close').hidden = false;
      $('clip-share').hidden = !(navigator.canShare && navigator.canShare({ files: [new File([blob], 'clip.' + ext, { type: blob.type })] }));
      $('clip-status').textContent = 'Clip ready — saved to this screen; press SAVE VIDEO to keep it.';
      wakeBar();
    } });
  $('clip-live').append(clipPlayer.out);
});

/* ============================================================================
   7. RUN LIFECYCLE
   ========================================================================== */
const CHAR_SPECS = {
  // Standard PC base: walk 7.5, sprint 13, jump 8.5 — each runner keeps a small edge
  marcus: { sprintSpeed: 14.5, cornerBreak: true, jumpImpulse: 8.6 },
  elena: { sprintSpeed: 12.6, jumpImpulse: 8.3 },
  devon: { sprintSpeed: 13.0, jumpImpulse: 8.8 },
  tasha: { sprintSpeed: 12.8, staminaMax: 140, tetherResist: 0.4 },
};
function radarRange() { return state.character === 'devon' ? 70 : 45; }

function startRun(mode = 'runner') {
  if (mode !== 'howard') mode = 'runner';
  audio.init(); radio.warmUp(); // inside the START click: the browser lets this player make sound later
  window.speechSynthesis?.cancel();
  const spec = CHAR_SPECS[state.character];
  core = new AxiomHyperGeodesicCore({ ...(mode === 'howard' ? { walkSpeed: 8.0, sprintSpeed: 15.0, jumpImpulse: 9.5, staminaMax: 160 } : spec), anchor: CITY.anchor });
  core.tetherRate = 3.0; seals.reset(); core.onBlock = (b) => seals.add(b);
  core.indexWorldColliders(atlas.colliders);
  if (transit) core.dynamic = transit.colliders;
  core.asphaltFriction = atlas.weatherState.surfaceFriction; if (CITY.id === 'kc') core.grip = kcSky.state.ground.grip;
  const h = wpPos(0);
  // [TRUTH-FOCUS 2026-12-30] First-minute fix (Howard): the Task 1 pod is a 1.2 m barrel of a
  // cylinder; spawning dead-centre behind it filled the opening view with the barrel. Spawn
  // offset to the side so the pod sits at the left edge of the frame — visible as the first
  // objective, no longer blocking the street ahead.
  // [RECONCILED 2026-12-30] The fixed +2.2/+7 offset only put the pod ~17° off-axis: at the
  // left edge of a portrait-phone frame, but still centre-mass on a desktop-width frame
  // (live browser check, 20:28 CST). The offset is now sized from the live viewport aspect
  // so the pod lands at ~80% of the half-width in any frame: a wider lateral step plus a
  // small rightward yaw bias on wide frames; on portrait phones it reduces to ~the original
  // offset with a ~5° bias. The street ahead stays centred (bias capped at 0.40 rad).
  const _asp = Math.max(0.4, Math.min(2.4, window.innerWidth / Math.max(1, window.innerHeight)));
  const _halfH = Math.atan(Math.tan(0.6545) * _asp); // pose FOV is 75° vertical (half 37.5°)
  const _lat = Math.min(4.6, Math.tan(Math.min(0.55 * _halfH, 0.55)) * 7.5);
  const _geo = Math.atan2(_lat, 7.5);
  const _yawBias = Math.max(0, Math.min(0.40, 0.80 * _halfH - _geo));
  core.setPosition(h.x + _lat, h.z + 7.5); yaw = -_yawBias; pitch = -0.05;
  Object.assign(state, {
    phase: 'running', paused: false, taskIndex: 0, progress: 0, fragments: 0, truthOpen: false, inTruth: false, truthTraversed: false,
    soulSevered: false, t7Plugged: false, tunerOpen: false, invariants: 0, decoys: 0, anchorUsed: false, runTime: 0, lastTaunt: -99,
    lastZone: '', shatterCd: 0, boundStart: save.soul === 'bound', manifest: '', log: [], earned: 0,
    tunerTarget: Math.round((88.5 + Math.random() * 19) * 10) / 10, tunerFreq: 88.0, shieldUsed: false, coolantActive: false, firing: false,
    mode, huntLeft: 15 * 60, huntSouls: 0, dashCd: 0,
  });
  clip.reset(); nightmare?.reset(); core.baseJump = core.jumpImpulse;
  state.health = 100; state.downed = false; state.lastHurt = -99; state.foodUsed = {}; combat?.reset();
  tactical?.reset(mode === 'runner' ? save.tactical : []); police?.reset(); state.busted = false; state.copsSeeYou = false; combatStats.kills = 0; state.cooking = false; state.bladeBoost = 0; state.fireEdge = false; armory.adsHeld = false;
  $('combat-hud').hidden = mode !== 'runner'; $('killfeed').textContent = '';
  Object.assign(howard, { active: false, stun: 0, divert: null, divertT: 0, phaseCd: 0, dist: Infinity, wakeAt: Infinity, kelvin: 3200, shieldOff: 0, lastKnown: null });
  const cs = ($('runner-name').value || '').trim();
  if (/^[\p{L}\p{N} ._'-]{2,20}$/u.test(cs)) { save.callsign = cs; }
  if (save.armory.equipped && mode === 'runner') equipWeapon(save.armory.equipped); else armory.equipWeapon(null);
  howard.mesh.visible = false;
  lineup.visible = false;
  buildRivals(mode === 'howard' ? null : state.character);
  applyGear();
  save.runs++; persist();
  if (mode === 'howard') {
    core.phaseThrough = true; state.boundStart = false;
    const s7 = wpPos(6); core.setPosition(s7.x + 10, s7.z - 10); yaw = Math.PI;
    podMeshes.forEach((m) => { m.visible = false; }); beam.visible = false;
    document.body.classList.add('as-howard');
  } else if (state.boundStart) { core.soulTetherIntegrity = 50; howard.wakeAt = 8; }
  document.body.dataset.phase = 'running';
  $('intro-screen').classList.add('hidden'); $('ending-screen').classList.add('hidden');
  $('hud').hidden = false; $('center-ui').hidden = false;
  if (coarse || params.has('touch')) { if (!touchInput.active) setupTouch(); } else lockMouse();
  renderTaskUI(); updateHUD();
  // a different dark opening every start — Ezmerelda (Ollama) picks when connected, otherwise the device shuffles
  const runId = (state.runId = (state.runId || 0) + 1);
  nextOpening(mode === 'howard').then((o) => { if (state.runId === runId && state.phase === 'running') { audio.speak(CITY.story && !state.storyHeard ? (state.storyHeard = true, SCENE_SCRIPTS.intro) : cityText(o.text)); logEvent('OPENING', { source: o.source, index: o.index }); } });
  logEvent('RUN_START', { runner: mode === 'howard' ? 'howard' : state.character, bound: state.boundStart });
  net.connect({ rid: save.rid, name: save.callsign || (mode === 'howard' ? 'Howard' : RUNNERS[state.character].name), character: state.character, role: mode, bound: mode === 'runner' && save.soul === 'bound', boundAt: save.boundAt || 0 });
  if (state.boundStart) net.event('sentinel');
  applyArrival();
  if (dropIn && mode !== 'howard') { const d = dropIn; dropIn = null; rideTo(d.lat, d.lon, 'your spot on the map'); }
}

function resetToIntro() {
  window.speechSynthesis?.cancel();
  if (atlas.truthAve.open) closeTruthAve();
  resetPods(); resetSentinels(); nightmare?.reset();
  decoyPickups.forEach((d) => { d.taken = false; d.mesh.visible = true; });
  rivals.forEach((r) => scene.remove(r.mesh)); rivals.length = 0;
  howard.mesh.visible = false; howard.active = false;
  thumpers.forEach((t) => scene.remove(t.mesh)); thumpers.length = 0; state.firing = false; document.body.classList.remove('cloaked', 'as-howard');
  if (state.mode === 'howard') net.disconnect();
  state.mode = 'runner'; if (clipPlayer) clipPlayer = null;
  if (vehicles?.driving) vehicles.exit(() => true); vehFX?.detach(); v8.stop(); radio.exitCar(); state.carHud = null; document.body.classList.remove('driving', 'armed', 'scoped'); armory.viewModel.visible = true; combat?.reset(); tactical?.reset([]); police?.reset();
  $('combat-hud').hidden = true; $('scope').hidden = true; $('gunsmith').classList.add('hidden');
  state.phase = 'intro'; state.paused = false; document.body.dataset.phase = 'intro';
  lineup.visible = true;
  $('ending-screen').classList.add('hidden'); $('hud').hidden = true; $('center-ui').hidden = true; $('tuner').hidden = true; $('touch').hidden = true;
  $('intro-screen').classList.remove('hidden');
  ring.visible = false; singularity.intensity = 0;
  showBoundNote();
  document.exitPointerLock?.();
}
function closeTruthAve() {
  const T = atlas.truthAve; T.open = false; T.group.visible = false; T.wave.visible = false;
  atlas.colliders = atlas.colliders.filter((c) => c.tag !== 'TRUTH_AVE_WALL');
}
function showBoundNote() {
  const n = $('bound-note');
  if (save.soul === 'bound') {
    n.hidden = false;
    n.textContent = "Your soul is BOUND to Howard's ledger. You spawn as a Bound Sentinel: the tether starts half-locked and Howard is awake from the first step. Complete Task 9 (Core Inversion) to break the hash-chain, or pay the Ledger Ransom in the AfroKoin store.";
  } else n.hidden = true;
}

function logEvent(type, data = {}) { state.log.push({ t: +state.runTime.toFixed(2), type, ...data, chain: core ? core.stateChainHash : 0 }); }

async function sha256Hex(text) {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch { // insecure context: FNV-1a fallback, labelled as such
    let h = 0x811c9dc5; for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
    return 'fnv1a-' + h.toString(16).padStart(8, '0');
  }
}

/* ============================================================================
   8. TASKS
   ========================================================================== */
function holdTime(t) {
  let s = t.hold;
  if (t.fastHash && state.character === 'elena') s *= 0.75;
  if (owned('hasher') && t.id === 2) s = 0.05;
  if (owned('hasher') && t.id === 7) s *= 0.5;
  if (state.coolantActive && t.id === 7) s *= 0.5;
  return s;
}
function nearTask(t, i, pose) {
  const p = wpPos(i);
  const horiz = Math.hypot(pose.x - p.x, pose.z - p.z);
  return { horiz, inside: horiz < (t.zoneHold && state.t7Plugged ? t.zoneHold : 3.6) && Math.abs(pose.feetY - p.y) < 1.6 };
}

function updateTasks(dt, pose) {
  const t = TASKS[state.taskIndex];
  const prompt = $('prompt'), prog = $('progress');
  prompt.hidden = true; prog.hidden = true;
  if (!t) return;
  if (t.id === 9 && !state.inTruth) return; // Node Nine only inside the fold
  if (t.horse) return; // a horse task is done mounted: see updateHorseTask
  const { inside } = nearTask(t, state.taskIndex, pose);
  const interact = !!keys.KeyE || touchInput.interact;
  const need = holdTime(t);
  if (t.bell) { updateBell(dt, inside, interact); return; } // London Task 9: climb the tower, then ring the bell
  if (t.tuner) {
    $('tuner').hidden = !(inside && state.tunerOpen);
    if (inside && !state.tunerOpen) { prompt.hidden = false; prompt.textContent = 'PRESS [E] — OPEN THE 18TH & VINE TRANSCEIVER'; if (interact) openTuner(); }
    if (state.tunerOpen && !inside) { state.tunerOpen = false; $('tuner').hidden = true; }
    if (state.tunerOpen) {
      const off = Math.abs(state.tunerFreq - state.tunerTarget), locked = off <= 0.15;
      $('tuner-lock').textContent = locked ? 'SIGNAL LOCK' : off < 1 ? 'CLOSE…' : 'NO LOCK';
      $('tuner-lock').className = locked ? 'cyan' : 'danger';
      if (locked) state.progress += dt / need;
      showProgress(state.progress);
      if (Math.random() < dt * 3) audio.playTone(locked ? 880 : 300 + Math.random() * 900, 0.06, 'sawtooth', locked ? 0.05 : 0.02 * Math.min(1, off));
      if (state.progress >= 1) { state.tunerOpen = false; $('tuner').hidden = true; completeTask(); }
    }
    return;
  }
  if (t.zoneHold) {
    if (!state.t7Plugged) {
      if (inside) { prompt.hidden = false; prompt.textContent = `PRESS [E] — PLUG ${state.fragments}/3 HASH FRAGMENTS INTO THE MASTER RELAY POD`; if (interact) plugMaster(); }
      return;
    }
    if (inside) state.progress += dt / need;
    prompt.hidden = false;
    prompt.textContent = inside ? `HOLD POSITION — 11500K SINGULARITY ${Math.ceil(need * (1 - state.progress))}s` : 'BACK INSIDE THE RING! THE SINGULARITY HOLD IS PAUSED';
    showProgress(state.progress);
    if (state.progress >= 1) completeTask();
    return;
  }
  if (!inside) return;
  prompt.hidden = false;
  if (t.invariants) {
    prompt.textContent = `HOLD [E] — 43/43 INVARIANT VALIDATION · ${state.invariants}/43`;
  } else prompt.textContent = `HOLD [E] — ${t.title.toUpperCase()}`;
  if (interact) {
    state.progress += dt / need;
    if (t.invariants) {
      const n = Math.min(43, Math.floor(state.progress * 43));
      if (n > state.invariants) { state.invariants = n; audio.playTone(500 + n * 12, 0.05, 'square', 0.04); }
    } else if (Math.random() < dt * 6) audio.playTone(420 + state.progress * 500, 0.05, 'triangle', 0.04);
  }
  showProgress(state.progress);
  if (state.progress >= 1) completeTask();
}
/** London Task 9: Elizabeth Tower. Hold E to climb the 334 steps (the camera rises with you), then press E to ring Big Ben nine times. */
const BELL_STEPS = 334, BELL_WORDS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'];
function bellStrike(n) {
  audio.playTone(82.4, 3.4, 'sine', 0.36); audio.playTone(164.8, 2.6, 'sine', 0.18); audio.playTone(247.2, 1.9, 'triangle', 0.08); audio.playTone(329.6, 1.3, 'sine', 0.05);
  flash(n === 8 ? 1 : 0.3); audio.caption(BELL_WORDS[n] + (n === 8 ? '. THE NINE POINTS MEET.' : '.'), n === 8 ? 3500 : 1400);
}
function updateBell(dt, inside, interact) {
  const prompt = $('prompt'), b = state.bell || (state.bell = { steps: 0, ringing: false, rung: 0, t: 0 });
  if (b.ringing) {
    b.t += dt; prompt.hidden = false; prompt.textContent = `BIG BEN · ${Math.min(9, b.rung)}/9`;
    while (b.rung < 9 && b.t >= b.rung * 1.7) { bellStrike(b.rung); b.rung++; }
    if (b.rung >= 9 && b.t > 9 * 1.7 + 1.2) {
      state.bell = null; state.climbLift = 0; state.bellRung = true;
      save.london = { ...(save.london || {}), bell: true, curse: 'broken', rungAt: Date.now() }; persist();
      audio.speak('The ninth stroke is struck. The triangle opens, the six faces fall quiet, and the curse lets go of your name. Walk out of the Fold, wolf. You are only a man.');
      completeTask();
    }
    return;
  }
  if (!inside && b.steps <= 0) { state.climbLift = 0; return; }
  if (inside && b.steps >= BELL_STEPS) {
    prompt.hidden = false; prompt.textContent = 'PRESS [E] — RING BIG BEN'; state.climbLift = 61;
    if (interact) { b.ringing = true; b.t = 0; b.rung = 0; }
    return;
  }
  const before = Math.floor(b.steps / 6);
  if (inside && interact) b.steps = Math.min(BELL_STEPS, b.steps + dt * 26); else b.steps = Math.max(0, b.steps - dt * (inside ? 10 : 30)); // let go and you slide back down
  if (Math.floor(b.steps / 6) > before) audio.playTone(180 + (b.steps % 50), 0.04, 'square', 0.025); // footsteps on stone
  state.climbLift = b.steps / BELL_STEPS * 61;
  prompt.hidden = !inside; prompt.textContent = `HOLD [E] — CLIMB ELIZABETH TOWER · STEP ${Math.floor(b.steps)}/${BELL_STEPS}`;
  showProgress(b.steps / BELL_STEPS);
}
/** London Task 2: walk up to a Life Guard's horse at Horse Guards, press V, and ride 60 m. Runs mounted or on foot. */
function updateHorseTask(dt) {
  const t = TASKS[state.taskIndex]; if (!t || !t.horse || !vehicles) return;
  const prompt = $('prompt'), d = vehicles.driving, w = wpPos(state.taskIndex), near = Math.hypot(core.x - w.x, core.z - w.z);
  if (d && d.kind === 'horse' && d.guard) {
    state.horseM = (state.horseM || 0) + Math.abs(d.v) * dt;
    const left = Math.max(0, Math.ceil(60 - state.horseM));
    prompt.hidden = false; prompt.textContent = left > 0 ? `GALLOP! RIDE THE GUARD'S HORSE CLEAR · ${left} m TO GO` : 'CLEAN GETAWAY';
    showProgress(state.horseM / 60);
    if (state.horseM >= 60) { state.horseM = 0; $('progress').hidden = true; audio.caption("You stole a Life Guard's horse and rode it clear. Whitehall will be talking about this for years.", 4500); completeTask(); }
  } else if (near < 45) {
    prompt.hidden = false; prompt.textContent = (state.horseM || 0) > 0 ? `GET BACK ON A GUARD'S HORSE (V) · ${Math.ceil(60 - state.horseM)} m LEFT` : `STEAL A GUARD'S HORSE · walk up to a horse and press [V]${touchInput.active ? ' (CAR button)' : ''}`;
  }
}
function showProgress(p) { $('progress').hidden = false; $('progress-fill').style.width = Math.min(100, p * 100) + '%'; }
function openTuner() { state.tunerOpen = true; $('tuner').hidden = false; $('tuner-dial').value = Math.round(state.tunerFreq * 10); $('tuner-freq').textContent = state.tunerFreq.toFixed(1); }
function tune(delta) {
  state.tunerFreq = Math.max(88, Math.min(108, Math.round((state.tunerFreq + delta) * 10) / 10));
  $('tuner-dial').value = Math.round(state.tunerFreq * 10); $('tuner-freq').textContent = state.tunerFreq.toFixed(1);
}
$('tuner-dial').addEventListener('input', (e) => { state.tunerFreq = e.target.value / 10; $('tuner-freq').textContent = state.tunerFreq.toFixed(1); });

function plugMaster() {
  state.t7Plugged = true; state.progress = 0;
  if (save.armory.coolant > 0) { save.armory.coolant--; persist(); state.coolantActive = true; audio.caption('LIQUID HELIUM COOLANT: reactor dropped to 3200K — hold time halved.', 4000); }
  ring.visible = true; const p = wpPos(6); ring.position.set(p.x, 0.08, p.z);
  howard.kelvin = 11500; singularity.position.set(p.x, 30, p.z); singularity.intensity = 60;
  audio.chord(330); flash(0.4);
  if (howard.active) { placeHowardAt(110); howard.stun = 0; }
  audio.speak("Fifteen seconds, Runner. I only need eight meters.");
  logEvent('T7_PLUGGED');
}

async function completeTask() {
  const i = state.taskIndex, t = TASKS[i];
  state.progress = 0; state.invariants = 0;
  save.afk += t.reward; state.earned += t.reward; persist();
  const m = podMeshes[i]; m.material.color.setHex(0x22c55e); m.material.emissive.setHex(0x16a34a);
  audio.chord(520 + i * 40);
  if (t.fragment) state.fragments = Math.max(state.fragments, t.fragment);
  logEvent('TASK_DONE', { task: t.id });
  net.event('task', t.id);
  howard.kelvin = t.k; nightmare?.lycan.gain(LDN.LYCAN.stage);
  state.taskIndex++;
  if (t.id === 1) audio.speak(SCENE_SCRIPTS.broadcast);
  if (t.id === 2) awakenHoward();
  if (t.id === 3) { // signal bounce scrambles Howard's first proximity lock
    core.soulTetherIntegrity = 100;
    if (howard.active) { placeHowardAt(140); howard.stun = 2.5; }
    if (atlas.cliffDish) atlas.cliffDish.rotation.z = 0.6;
    audio.caption('SIGNAL BOUNCE: Howard\'s proximity lock scrambled.', 4000);
  }
  if (t.id === 4) audio.caption('CORE COOLED: 6800K SPIN → 3200K.', 4000);
  if (combat && (t.id === 2 || t.id === 4 || t.id === 6)) { const p = wpPos(i); combat.dropPickup(p.x + 2, p.z + 2, 'ammo'); }
  if (t.id === 3) setTimeout(() => audio.caption(cityText('Long run to The Paseo fountain — steal a car (V). Traffic stops for you.'), 5000), 4000);
  if (t.id === 7) { ring.visible = false; singularity.intensity = 25; }
  const beat = CITY.story && CITY.story.beats && CITY.story.beats[t.id];
  if (beat) setTimeout(() => { if (running()) audio.caption(beat, 8000); }, 6500);
  // The estate thread: with the gate manifested, a deed slips out of Howard's ledger — the house outside this city.
  if (t.id === 8 && ESTATE[CITY.id]) {
    const est = ESTATE[CITY.id], owned = (save.estates || []).includes(est.id);
    setTimeout(() => { if (running()) audio.caption(owned ? `A page slips out of Howard's ledger: the deed to ${est.estate}, already in your name. Your jet is waiting on the strip.` : `A page slips out of Howard's ledger: the deed to ${est.estate}, a house on the edge of the city. It could be yours — Blueback Estates, from the pause menu.`, 8000); }, beat ? 15500 : 6500);
  }
  if (t.id === 8) {
    state.manifest = await sha256Hex(JSON.stringify({ runner: state.character, log: state.log, chain: core.stateChainHash }));
    logEvent('MANIFEST_SEALED', { sha256: state.manifest });
    const walls = atlas.openTruthAve(); walls.forEach((c) => core.addCollider(c));
    state.truthOpen = true; podMeshes[8].visible = true;
    core.soulTetherIntegrity = 100; audio.shatter(); flash(0.6); // 43/43 shatters the tether
    singularity.intensity = 0;
    audio.speak(SCENE_SCRIPTS.truthOpen);
  }
  if (t.id === 9) {
    state.soulSevered = true; audio.shatter(); flash(1);
    core.soulTetherIntegrity = 100;
    if (save.soul === 'bound') { setSoul('free'); persist(); }
    audio.speak(SCENE_SCRIPTS.soulSevered);
  }
  renderTaskUI(); updateHUD();
}

/* ============================================================================
   9. HOWARD — PURSUIT AI, SENTINELS, RIVALS, DECOYS
   ========================================================================== */
function placeHowardAt(dist, ahead = false) {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), lat = (Math.random() - 0.5) * 30;
  const sgn = ahead ? 1 : -1;
  howard.x = core.x + fx * dist * sgn - fz * lat; howard.z = core.z + fz * dist * sgn + fx * lat;
  howard.mesh.position.set(howard.x, 0, howard.z);
}
function awakenHoward() {
  if (howard.active) return;
  howard.active = true; howard.mesh.visible = true; howard.phaseCd = 20;
  placeHowardAt(120);
  $('entity-alert').hidden = false; howard.alertUntil = state.runTime + 8;
  flash(0.35);
  setTimeout(() => audio.speak(TAUNTS['INDEPENDENCE AVE'][1]), 4500);
  logEvent('HOWARD_AWAKE');
  net.event('awake');
}
function fireDecoy() {
  if (!running() || state.decoys <= 0 || !howard.active) return;
  state.decoys--;
  const free = rivals.filter((r) => !r.bound);
  let target;
  if (free.length) {
    free.sort((a, b) => Math.hypot(a.x - howard.x, a.z - howard.z) - Math.hypot(b.x - howard.x, b.z - howard.z));
    target = free[0];
    audio.caption(`DECOY TELEMETRY: Howard diverted toward ${RUNNERS[target.id].name}.`, 4500);
  } else {
    target = { x: core.x + Math.sin(yaw) * 140, z: core.z + Math.cos(yaw) * 140, ghost: true };
    audio.caption('DECOY TELEMETRY: Howard chasing a ghost signal behind you.', 4500);
  }
  howard.divert = target; howard.divertT = 9;
  audio.playTone(1200, 0.3, 'square', 0.06); updateHUD();
}
function fireJammer() {
  if (!running() || save.jammers <= 0 || !howard.active) return;
  save.jammers--; persist();
  howard.stun = 6; core.soulTetherIntegrity = 100;
  audio.shatter(); flash(0.5); audio.caption('BLACKBODY SIGNAL DECOY: Howard blinded for 6 seconds. Tether reset.', 4500); net.event('jammed');
  updateHUD();
}

const _near = [];
function hasLineOfSight(ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz);
  if (L < 0.5) return true;
  const list = core.spatialIndex.queryRadius((ax + bx) / 2, (az + bz) / 2, L / 2 + 4, _near);
  for (const c of list.concat(transit ? transit.colliders : [], traffic ? traffic.colliders : [])) {
    const t = rayAABB(ax, ay, az, dx / L, dy / L, dz / L, c.minX, 0, c.minZ, c.maxX, c.maxY || 20, c.maxZ);
    if (t !== null && t < L - 0.5) return false;
  }
  return true;
}

function nearestLiveHoward() {
  let best = null, d0 = Infinity;
  for (const h of net.howards()) { const d = Math.hypot(h.tx - core.x, h.tz - core.z); if (d < d0) { d0 = d; best = h; } }
  return best ? { h: best, d: d0 } : null;
}
function updateHoward(dt, pose) {
  // A live player as Howard: same rules as the city's Howard.
  const live = nearestLiveHoward();
  state.liveHoward = live;
  if (live && live.d < 1.6) {
    if (save.armory.syringe > 0 && !state.shieldUsed) { save.armory.syringe--; persist(); state.shieldUsed = true; core.soulTetherIntegrity = 60; flash(0.6); audio.shatter(); audio.caption('SOUL-ANCHOR INJECTOR: the live Howard could not bind you. Run!', 4000); }
    else { state.capturedBy = live.h.id; triggerEnding('captured'); return; }
  }
  if (!howard.active) {
    if (state.runTime >= howard.wakeAt) { awakenHoward(); placeHowardAt(160); }
    howard.dist = Infinity; return;
  }
  const T = atlas.truthAve;
  let tx = core.x, tz = core.z;
  const pvx = (core.x - (howard.lastPX ?? core.x)) / Math.max(dt, 1e-3), pvz = (core.z - (howard.lastPZ ?? core.z)) / Math.max(dt, 1e-3);
  howard.lastPX = core.x; howard.lastPZ = core.z;
  const dist = Math.hypot(core.x - howard.x, core.z - howard.z);
  // Cut off intersections: aim where the runner will be.
  const lead = Math.min(1.6, dist / 10);
  tx += pvx * lead; tz += pvz * lead;
  if (armory.cloaked && howard.lastKnown && !howard.divert) { tx = howard.lastKnown.x; tz = howard.lastKnown.z; }
  if (howard.divert) {
    howard.divertT -= dt;
    tx = howard.divert.x; tz = howard.divert.z;
    if (howard.divertT <= 0) howard.divert = null;
  }
  let speed = 5.8 + 0.25 * Math.min(8, state.taskIndex);
  if (state.t7Plugged && state.taskIndex === 6) speed = 8.6;     // full pursuit at 11500K
  if (state.inTruth) speed = 8.0;
  if (howard.divert) speed = 9.0;
  if (dist > 70 && !howard.divert) speed *= 1.5;                   // phases through blocks to close the gap
  speed *= diff(settings).howard;                                   // Recruit 0.8× · Runner 1× · Killa 1.15×
  // Fold ahead of the runner when far behind.
  howard.phaseCd -= dt;
  if (dist > 220 && howard.phaseCd <= 0 && !state.inTruth) {
    placeHowardAt(70, true); howard.phaseCd = 28; flash(0.25); audio.thud();
    audio.caption('HOWARD FOLDED THROUGH THE BLOCK AHEAD OF YOU.', 3500);
  }
  if (howard.stun > 0) { howard.stun -= dt; speed = 0; }
  if (howard.shieldOff > 0) howard.shieldOff -= dt;
  const dx = tx - howard.x, dz = tz - howard.z, d = Math.hypot(dx, dz);
  let vx = 0, vz = 0;
  if (d > 0.4 && speed > 0) { vx = dx / d * speed; vz = dz / d * speed; }
  let nx = howard.x + vx * dt, nz = howard.z + vz * dt;
  // Truth Ave: his bound code can't cross the fold for 12 seconds.
  if (T.open && state.inTruth && state.runTime - state.truthEnteredAt < 12) {
    if (Math.abs(nx - T.x) < 7 && nz < T.southZ + 2 && nz > T.northZ - 2) { nx = howard.x; nz = howard.z; vx = vz = 0; }
  }
  howard.vx = vx; howard.vz = vz; howard.x = nx; howard.z = nz;
  howard.mesh.position.set(nx, 0, nz);
  if (Math.hypot(vx, vz) > 0.1) howard.mesh.rotation.y = Math.atan2(vx, vz);
  animateHuman(howard.mesh, dt, Math.hypot(vx, vz) * 1.15, 1);
  howard.dist = Math.hypot(core.x - nx, core.z - nz);

  // Rival caught during a decoy: claimed, converted to a Bound Sentinel.
  if (howard.divert && !howard.divert.ghost && Math.hypot(howard.divert.x - nx, howard.divert.z - nz) < 2) {
    const r = howard.divert; r.bound = true; howard.divert = null;
    const s = buildSentinel(RUNNERS[r.id]); s.position.copy(r.mesh.position); scene.remove(r.mesh); r.mesh = s; scene.add(s);
    audio.caption(`Howard claimed ${RUNNERS[r.id].name}. Another soul on the ledger.`, 5000);
  }
  // Line of sight (every 0.25 s). Breaking it inside the tether shatters the lock.
  howard.losT -= dt; state.shatterCd -= dt;
  if (howard.losT <= 0) {
    howard.losT = 0.25;
    howard.los = hasLineOfSight(core.x, pose.y, core.z, nx, 1.5, nz);
    if (!howard.los && howard.dist < 14 && core.soulTetherIntegrity < 96 && state.shatterCd <= 0) {
      core.soulTetherIntegrity = 100; state.shatterCd = 5; audio.shatter();
      audio.caption('LINE OF SIGHT BROKEN — SOUL-TETHER SHATTERED.', 3000);
    }
  }
  // Capture
  if ((howard.dist < 1.6 && howard.stun <= 0) || core.soulTetherIntegrity <= 0) {
    if (state.character === 'tasha' && !state.anchorUsed) {
      state.anchorUsed = true; core.soulTetherIntegrity = 60; placeHowardAt(40); howard.stun = 3; flash(0.6); audio.shatter();
      audio.speak('Soul Anchor. Tasha pulls herself free of the tether.');
    } else if (save.armory.syringe > 0 && !state.shieldUsed) {
      save.armory.syringe--; persist(); state.shieldUsed = true; core.soulTetherIntegrity = 60; core.stamina = core.staminaMax;
      placeHowardAt(35); howard.stun = 3; flash(0.6); audio.shatter();
      audio.caption('UMBILICAL SOUL-ANCHOR INJECTOR: the tether could not bind you. Run!', 4000);
    } else triggerEnding('captured');
  }
  // Zone taunts
  const zone = TASKS[Math.min(state.taskIndex, 8)].zone;
  if (zone !== state.lastZone || state.runTime - state.lastTaunt > 45) {
    if (state.runTime - state.lastTaunt > 18 && TAUNTS[zone]) {
      const lines = TAUNTS[zone]; audio.speak(lines[Math.floor(Math.random() * lines.length)]);
      state.lastTaunt = state.runTime;
    }
    state.lastZone = zone;
  }
}

const swarm = new ApexSwarmCognition(), swarmNear = [];
function updateSentinels(dt) {
  const hunters = howard.active && !armory.cloaked ? sentinels.filter((q) => q.stun <= 0 && Math.hypot(core.x - q.x, core.z - q.z) < 22) : [];
  const aims = hunters.length ? swarm.aims(hunters, { x: core.x, z: core.z }, dt) : [];
  for (const s of sentinels) {
    const d = Math.hypot(core.x - s.x, core.z - s.z);
    let tx, tz, speed;
    const hi = hunters.indexOf(s);
    if (hi >= 0) { const a = aims[hi]; tx = a.x; tz = a.z; speed = 5.2; }
    else {
      const [ax, az] = s.dir > 0 ? s.route.b : s.route.a; tx = ax; tz = az; speed = 2.2;
      if (Math.hypot(ax - s.x, az - s.z) < 2) s.dir *= -1;
    }
    if (s.stun > 0) { s.stun -= dt; speed = 0; }
    const dx = tx - s.x, dz = tz - s.z, L = Math.hypot(dx, dz) || 1;
    s.x += dx / L * speed * dt; s.z += dz / L * speed * dt;
    if (speed > 0) { SwarmWallCollider.resolve(s, 0.45, core.spatialIndex.queryRadius(s.x, s.z, 4, swarmNear)); }
    s.mesh.position.set(s.x, 0, s.z); s.mesh.rotation.y = Math.atan2(dx, dz);
    animateHuman(s.mesh, dt, speed, 0.4);
    if (howard.active && d < 1.8 && s.stun <= 0 && !armory.cloaked) {
      core.soulTetherIntegrity = Math.max(0, core.soulTetherIntegrity - 30); s.stun = 3;
      audio.thud(); flash(0.25); audio.caption('A BOUND SENTINEL GRABBED YOU — SOUL-TETHER −30%.', 3000);
    }
  }
}
function updateRivals(dt) {
  for (const r of rivals) {
    if (r.bound) { animateHuman(r.mesh, dt, 0, 0.3); continue; }
    const [tx, tz] = r.loop[r.leg], dx = tx - r.x, dz = tz - r.z, L = Math.hypot(dx, dz);
    if (L < 1.5) { r.leg = 1 - r.leg; continue; }
    const flee = state.mode === 'howard' ? Math.hypot(core.x - r.x, core.z - r.z) < 30 : howard.active && Math.hypot(howard.x - r.x, howard.z - r.z) < 30;
    if (flee) { const th = state.mode === 'howard' ? core : howard; const far = Math.hypot(r.loop[0][0] - th.x, r.loop[0][1] - th.z) > Math.hypot(r.loop[1][0] - th.x, r.loop[1][1] - th.z) ? 0 : 1; if (far !== r.leg) { r.leg = far; continue; } }
    const sp = r.speed * (flee ? 1.6 : 1);
    r.x += dx / L * sp * dt; r.z += dz / L * sp * dt;
    r.mesh.position.set(r.x, 0, r.z); r.mesh.rotation.y = Math.atan2(dx, dz);
    animateHuman(r.mesh, dt, sp, flee ? 0.9 : 0.2, { lookBack: flee });
  }
}
function updateDecoyPickups(dt) {
  for (const d of decoyPickups) {
    if (d.taken) continue;
    d.mesh.rotation.y += dt * 2; d.mesh.position.y = 1.4 + Math.sin(state.runTime * 3) * 0.2;
    if (Math.hypot(core.x - d.mesh.position.x, core.z - d.mesh.position.z) < 2.6) {
      d.taken = true; d.mesh.visible = false; state.decoys++; audio.playTone(980, 0.2, 'triangle', 0.08);
      audio.caption('DECOY TELEMETRY BEACON picked up — press ' + (LDN ? 'the comma key' : 'F') + ' to divert Howard onto a rival runner.', 4500);
    }
  }
}

/* Play-as-Howard: a 15-minute hunt through the folded city. */
function updateHuntMode(dt, pose) {
  state.huntLeft -= dt; state.dashCd = Math.max(0, state.dashCd - dt);
  if (keys.KeyF && state.dashCd <= 0) { // 11500K Kerr singularity dash
    state.dashCd = 4; const v = 26; core.vel.x = BigInt(Math.round(-Math.sin(yaw) * v * 2 ** 32)) << 32n; core.vel.z = BigInt(Math.round(-Math.cos(yaw) * v * 2 ** 32)) << 32n;
    flash(0.25); audio.thud();
  }
  for (const r of rivals) {
    if (r.bound) continue;
    if (Math.hypot(r.x - core.x, r.z - core.z) < 1.8) {
      r.bound = true; const s2 = buildSentinel(RUNNERS[r.id]); s2.position.copy(r.mesh.position); scene.remove(r.mesh); r.mesh = s2; scene.add(s2);
      state.huntSouls++; save.afk += 100; state.earned += 100; persist(); audio.chord(220); flash(0.4);
      audio.speak(`${RUNNERS[r.id].name.split(' ')[0]}, you ran well. Now you belong to me.`);
    }
  }
  const prompt = $('prompt'); prompt.hidden = false;
  const left = Math.max(0, state.huntLeft);
  prompt.textContent = `HUNT ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} · SOULS ${state.huntSouls} · DASH ${state.dashCd > 0 ? Math.ceil(state.dashCd) + 's' : 'READY [F]'}`;
  $('progress').hidden = true;
  if (state.huntLeft <= 0) triggerEnding('hunt');
  void pose;
}

/* ============================================================================
   10. TRUTH AVE, ENDINGS
   ========================================================================== */
function updateTruthAve(dt, pose) {
  const T = atlas.truthAve;
  T.node.rotation.y += dt * 2; atlas.mats.truthAveShader.uniforms.uTime.value += dt;
  const u = atlas.mats.truthAveShader.uniforms.uOpen; u.value += ((T.open ? 1 : 0) - u.value) * Math.min(1, dt * 2);
  if (!T.open) return;
  const inside = Math.abs(core.x - T.x) < 5 && core.z < T.southZ && core.z > T.northZ;
  if (inside && !state.inTruth && !state.truthTraversed) {
    state.inTruth = true; state.truthEnteredAt = state.runTime; T.wave.visible = true; applyGear();
    audio.speak(TAUNTS['INSIDE TRUTH AVE'][0]); logEvent('TRUTH_ENTER');
  }
  if (state.inTruth) {
    const since = state.runTime - state.truthEnteredAt;
    const waveZ = T.southZ - Math.max(0, since - 3) * 6.0;
    T.wave.position.z = waveZ;
    const gap = core.z - waveZ;                       // >0 means the wave is north of you: caught
    audio.collapse(Math.max(0, 1 - Math.abs(gap) / 60));
    if (gap > -0.6 && since > 3) { state.inTruth = false; audio.collapse(0); triggerEnding('captured'); return; }
    if (core.z < T.northZ - 1) {
      state.inTruth = false; state.truthTraversed = true; T.wave.visible = false; audio.collapse(0); applyGear();
      audio.caption(state.soulSevered ? 'THROUGH THE FOLD — SLAM THE SAFE HOUSE DOOR AT HOME!' : 'THROUGH THE FOLD — GET HOME. (Your soul-receipt is still on Howard\'s ledger.)', 6000);
      logEvent('TRUTH_EXIT', { severed: state.soulSevered });
    }
  }
  if (state.truthTraversed && atlas.homeDoorPos && Math.hypot(core.x - atlas.homeDoorPos.x, core.z - atlas.homeDoorPos.z) < 2.8) {
    triggerEnding(state.soulSevered ? 'winWithSoul' : 'winWithoutSoul');
  }
  void pose;
}

async function triggerEnding(type) {
  if (state.phase !== 'running') return;
  state.phase = 'ended'; document.body.dataset.phase = 'ended';
  document.exitPointerLock?.();
  $('tuner').hidden = true; $('center-ui').hidden = true;
  logEvent('ENDING', { type });
  const tag = $('ending-tag'), title = $('ending-title'), copy = $('ending-copy');
  let script = '';
  if (type === 'winWithSoul') {
    tag.textContent = '9/9 TASKS COMPLETE // CHAIN OF CUSTODY INTACT'; tag.className = 'mono cyan';
    title.textContent = 'ESCAPED WITH YOUR SOUL'; script = SCENE_SCRIPTS.winWithSoul;
    setSoul('free'); save.escapes++; save.freeEscapes++; audio.thud(); flash(1); net.event('free');
  } else if (type === 'winWithoutSoul') {
    tag.textContent = '8/9 TASKS COMPLETE // SOUL BOUND TO HOWARD'; tag.className = 'mono gold';
    title.textContent = 'ESCAPED — SOUL LEFT BEHIND'; script = SCENE_SCRIPTS.winWithoutSoul;
    setSoul('bound'); save.escapes++; audio.thud(); net.event('escaped');
  } else if (type === 'busted') {
    tag.textContent = 'BUSTED BY KCPD // YOUR SOUL STAYS YOURS'; tag.className = 'mono danger';
    title.textContent = 'BUSTED'; script = 'KCPD has you in cuffs on a Kansas City sidewalk. The run stops here — but Howard did not get you tonight. Your soul is still yours. Lay low next time: break their line of sight, hide at the safe house, or slip into Truth Ave where they cannot follow.';
    audio.thud();
  } else if (type === 'hunt') {
    tag.textContent = 'HOWARD HUNT COMPLETE // SOULS ON THE LEDGER'; tag.className = 'mono singularity';
    title.textContent = `${state.huntSouls} SOUL${state.huntSouls === 1 ? '' : 'S'} TAKEN`; script = SCENE_SCRIPTS.huntEnd;
    document.body.classList.remove('as-howard');
  } else {
    tag.textContent = state.downed ? 'DOWNED BY THE SYNDICATE // HOWARD COLLECTED YOUR SOUL' : 'CAPTURED BY HOWARD // LEDGER SEALED'; tag.className = 'mono danger';
    title.textContent = 'YOU BELONG TO HOWARD FOREVER'; script = SCENE_SCRIPTS.captured;
    setSoul('bound'); flash(1); net.event('claimed', 0, state.capturedBy || undefined);
  }
  if (type === 'winWithSoul' || type === 'winWithoutSoul') { playfab.stat('best_time_' + CITY.id, Math.round(state.runTime * 1000)); playfab.event('run_won', { city: CITY.id, soul: type === 'winWithSoul', seconds: Math.round(state.runTime) }); }
  if (type === 'winWithSoul' || type === 'winWithoutSoul') { save.best = save.best ? Math.min(save.best, state.runTime) : state.runTime; if (CITY.id === 'ldn') save.london = { ...(save.london || {}), best: save.london?.best ? Math.min(save.london.best, state.runTime) : state.runTime }; }
  persist();
  if (nightmare && type === 'winWithSoul') { const n = nightmare.run.done.size; if (nightmare.run.whole) { title.textContent = 'HOME, WHOLE, WITH THE WOLF ON YOUR SIDE'; script += ' ' + CITY.story.winWhole; } tag.textContent += ` // NIGHTMARES ${n}/9`; }
  copy.textContent = (type === 'captured' ? '“' + SCENE_SCRIPTS.capturedLine + '” — Howard\n\n' : '') + script;
  $('ending-stats').textContent = type === 'hunt' ? `FINAL AFROKOIN: ${fmtAfk(save.afk)} AFK (+${fmtAfk(state.earned)} this hunt) | SOULS TAKEN: ${state.huntSouls} | TIME ${fmtTime(state.runTime)}` : `FINAL AFROKOIN: ${fmtAfk(save.afk)} AFK (+${fmtAfk(state.earned)} this run) | TASKS COMPLETED: ${state.taskIndex}/9 | TIME ${fmtTime(state.runTime)} | RUNNER ${RUNNERS[state.character].name}`;
  $('btn-clip').disabled = !pickMime() || clip.n < 30; $('clip-status').textContent = pickMime() ? '' : 'This browser cannot record video clips.';
  core.health = state.health; core.flushBlock(); // the last part-second counts too
  const ticks = core.tick, skipped = core.skippedTicks, movement = await seals.finish();
  const receipt = await sha256Hex(JSON.stringify({ type, runner: state.character, log: state.log, movement: { ...movement, ticks, skipped } }));
  $('ending-receipt').textContent = `RUN RECEIPT (SHA-256): ${receipt} · TRUTH AVE MANIFEST: ${state.manifest || 'NOT SEALED'} · CORE CHAIN 0x${core.stateChainHash.toString(16).padStart(8, '0')} @ TICK ${ticks} · MOVEMENT SEAL: ${movement.seal ? `${movement.seal} (${movement.seals} blocks)` : 'NOT AVAILABLE IN THIS BROWSER'} · SKIPPED STEPS ${skipped}`;
  $('ending-screen').classList.remove('hidden'); $('hud').hidden = true; $('touch').hidden = true;
  audio.updateHowardProximity(Infinity); audio.collapse(0);
  if (type === 'captured') { audio.speak(SCENE_SCRIPTS.capturedLine); setTimeout(() => state.phase === 'ended' && audio.speak(script), 6500); }
  else audio.speak(script);
  $('btn-replay-ending').onclick = () => audio.speak(script);
}

/* ============================================================================
   11. HUD, MINIMAP, EFFECTS
   ========================================================================== */
function fmtTime(s) { const m = Math.floor(s / 60); return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`; }
function renderTaskUI() {
  const list = $('task-list'); list.textContent = '';
  if (state.mode === 'howard') {
    for (const line of ['HOWARD HUNT — you are the Oracle of the Core', 'Catch runners: get within 1.8 m', 'SHIFT sprint · SPACE rooftop leap · F Kerr dash', 'Buildings fold around you', '+100 AFK per soul (demo credits)']) { const d = document.createElement('div'); d.textContent = line; list.append(d); }
    return;
  }
  TASKS.forEach((t, i) => {
    const div = document.createElement('div');
    let cls = i < state.taskIndex ? 'task-done' : i === state.taskIndex ? 'task-active' : '';
    if (i === 8) cls += ' task-soul';
    div.className = cls; div.textContent = `${t.title} (+${t.reward} AFK)`;
    list.append(div);
  });
}
function updateHUD() {
  const t = TASKS[Math.min(state.taskIndex, 8)];
  $('hud-zone').textContent = state.truthTraversed ? 'HOME — SAFE HOUSE DOOR' : t.zone;
  $('hud-kelvin').textContent = state.taskIndex >= 9 ? 'SOUL UNBOUND' : t.kelvin;
  renderAfk();
  $('hud-soul').textContent = (CITY.id === 'ldn' && save.london?.bell ? 'CURSE: BROKEN · ' : '') + (state.soulSevered ? 'SEVERED (FREE)' : save.soul === 'bound' ? 'BOUND TO HOWARD' : (howard.active ? 'TETHERED TO HOWARD' : 'UNSEALED'));
  const gear = STORE_CATALOG.filter((i) => i.kind === 'permanent' && owned(i.id)).map((i) => i.name);
  $('hud-gear').textContent = gear.join(', ') || 'STANDARD DECK';
  $('hud-items').textContent = `DECOY BEACONS ${state.decoys} [${LDN ? ',' : 'F'}] · JAMMERS ${save.jammers} [G]`;
  $('hud-frags').textContent = `${state.fragments}/3`;
  const A = save.armory, w = armory.equippedWeapon;
  const parts = [w ? `${w.name.split(' (')[0]} ${armory.reloadTimer > 0 ? 'RELOADING' : (w.ballistics.melee ? 'MELEE' : armory.ammoInMag + '/' + armory.magCap)}${w.ballistics.melee ? '' : ` · RESERVE ${armory.rounds(w.id)}`}` : 'UNARMED'];
  if (A.medkits) parts.push(`MEDKITS ${A.medkits} [H]`);
  if (A.owned.includes('kerr_phase_cloak')) parts.push(armory.cloaked ? 'CLOAKED' : armory.cloakCooldown > 0 ? `CLOAK ${Math.ceil(armory.cloakCooldown)}s` : 'CLOAK READY [X]');
  if (A.thumper) parts.push(`THUMPERS ${A.thumper} [T]`);
  if (A.syringe) parts.push(`SOUL-SHIELD ${A.syringe}`);
  if (A.coolant) parts.push(`COOLANT ${A.coolant}`);
  if (howard.shieldOff > 0) parts.push('HOWARD SHIELD DOWN');
  $('hud-weapon').textContent = parts.join(' · ');
}
function locationReadout(pose) {
  const point = (atlas.kcMap || atlas.localStreetCount) ? (vehicles?.driving || core) : pose;
  const loc = atlas.getPlayerLocationTelemetry(point.x, point.z);
  atlas.updateStreetSigns(point.x, point.z);
  // Name the place when you are standing in one of the district's lots (the streets there are shared with the shops).
  let nearPoi = null, nearD = 38;
  for (const q of atlas.pois || []) { const d = Math.hypot(q.x - point.x, q.z - point.z); if (d < nearD) { nearD = d; nearPoi = q; } }
  const street = nearPoi && loc.street === 'OFF STREET' ? 'AT ' + nearPoi.name.toUpperCase() : loc.street;
  state.street = loc.street;
  $('kc-address').hidden = !loc.address; $('kc-address').textContent = loc.address ? 'NEAREST ADDRESS · ' + loc.address.toUpperCase() : '';
  $('hud-street').textContent = street;
  const latN = Number(loc.lat), lonN = Number(loc.lon);
  $('hud-gps').textContent = `${Math.abs(latN).toFixed(6)}°${latN >= 0 ? 'N' : 'S'}, ${Math.abs(lonN).toFixed(6)}°${lonN >= 0 ? 'E' : 'W'}`;
  if (atlas.kcMap || atlas.localStreetCount) {
    const crossTxt = loc.cross ? 'NEAREST CROSS ST · ' + loc.cross : nearPoi ? 'NEAR · ' + nearPoi.name.toUpperCase() + ' · ' + Math.round(nearD) + ' m' : '';
    $('kc-cross').hidden = !crossTxt;
    $('kc-cross').textContent = crossTxt;
  }
}
const mapCtx = $('minimap').getContext('2d');
let mapFrame = 0;
function mapHeading() { return (atlas.kcMap || atlas.localStreetCount) && vehicles?.driving ? vehicles.driving.yaw + Math.PI : yaw; }
function drawMinimap(pose) {
  if (++mapFrame % 3) return;
  const c = mapCtx, W = 200, R = 100, scale = 0.25; // 1 px = 4 m
  c.clearRect(0, 0, W, W); c.save();
  c.beginPath(); c.arc(R, R, R, 0, Math.PI * 2); c.clip();
  c.fillStyle = 'rgba(5,6,10,.9)'; c.fillRect(0, 0, W, W);
  c.translate(R, R); c.rotate(mapHeading());
  const point = (atlas.kcMap || atlas.localStreetCount) ? (vehicles?.driving || core) : pose;
  const px = point.x, pz = point.z;
  const toMap = (x, z) => [(x - px) * scale, (z - pz) * scale];
  for (const r of atlas.roadSegments) {
    if (Math.max(r.x1,r.x2) < px-420 || Math.min(r.x1,r.x2) > px+420 ||
        Math.max(r.z1,r.z2) < pz-420 || Math.min(r.z1,r.z2) > pz+420) continue;
    const [ax, az] = toMap(r.x1, r.z1), [bx, bz] = toMap(r.x2, r.z2);
    c.strokeStyle = r.sourceBridge ? '#b1cddd' : r.arterial ? 'rgba(245,185,66,.55)' : 'rgba(148,163,184,.28)'; c.lineWidth = r.sourceBridge || r.arterial ? Math.max(2, r.width * scale) : 1.2;
    c.beginPath(); c.moveTo(ax, az); c.lineTo(bx, bz); c.stroke();
  }
  for (const d of atlas.bridgeDecks || []) {
    if (d.source) continue; // drawn with the road's actual line above
    const [x, z] = toMap(d.minX, d.minZ);
    c.fillStyle = '#b1cddd';
    c.fillRect(x,z,(d.maxX-d.minX)*scale,(d.maxZ-d.minZ)*scale);
  }
  const T = atlas.truthAve;
  if (T.open) { const [ax, az] = toMap(T.x, T.southZ), [bx, bz] = toMap(T.x, T.northZ); c.strokeStyle = '#d8b4fe'; c.lineWidth = 3; c.beginPath(); c.moveTo(ax, az); c.lineTo(bx, bz); c.stroke(); }
  const dot = (x, z, color, rad = 3, clamp = false) => {
    let [mx, mz] = toMap(x, z); const d = Math.hypot(mx, mz);
    if (d > R - 6) { if (!clamp) return; mx = mx / d * (R - 6); mz = mz / d * (R - 6); }
    c.fillStyle = color; c.beginPath(); c.arc(mx, mz, rad, 0, Math.PI * 2); c.fill();
  };
  for (const d of decoyPickups) if (!d.taken) dot(d.mesh.position.x, d.mesh.position.z, '#38e8ff', 2.5);
  for (const r of rivals) dot(r.x, r.z, r.bound ? '#a78bfa' : '#f4f6fb', 2.5);
  for (const s of sentinels) if (Math.hypot(s.x - px, s.z - pz) < 80) dot(s.x, s.z, '#a78bfa', 3);
  waypoints.forEach((w, i) => { if (i >= state.taskIndex && i < 9) dot(w.worldPos.x, w.worldPos.z, '#f5b942', 3); });
  const spearPos = atlas.burningSpear;
  for (const q of atlas.pois || []) if (q.big || Math.hypot(q.x - px, q.z - pz) < 260) dot(q.x, q.z, q.color, q.big ? 6 : 3, !!q.big);
  if (spearPos) {
    const sd = Math.hypot(spearPos.x - px, spearPos.z - pz);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.font = 'bold 10px sans-serif'; c.textAlign = 'center';
    c.fillStyle = '#ff7a2a'; c.fillText('SPEAR ' + (sd > 1000 ? (sd / 1000).toFixed(1) + ' km' : Math.round(sd) + ' m'), R, W - 8); c.restore();
  }
  const tgt = currentTarget();
  if (tgt && state.mode !== 'howard') dot(tgt.x, tgt.z, '#f5b942', 5, true);
  const nm = nightmare && state.mode !== 'howard' && !nightmare.run.active && nightmare.run.next(state.taskIndex); if (nm) dot(nm.x, nm.z, '#c084fc', 5, true);
  if (howard.active && howard.dist < radarRange()) dot(howard.x, howard.z, '#ff3b5c', 5);
  for (const h of net.howards()) if (Math.hypot(h.tx - px, h.tz - pz) < radarRange() || state.mode === 'howard') dot(h.tx, h.tz, '#ff3b5c', 5);
  if (state.mode === 'howard') for (const p of net.remote.values()) if (p.role !== 'howard') dot(p.tx, p.tz, p.b ? '#a78bfa' : '#38e8ff', 3.5);
  if (transit) for (const v of transit.vehicles) dot(v.mesh.position.x, v.mesh.position.z, '#5ef29c', 2.5);
  c.restore();
  c.fillStyle = '#38e8ff'; c.beginPath(); c.moveTo(R, R - 8); c.lineTo(R - 5, R + 6); c.lineTo(R + 5, R + 6); c.closePath(); c.fill();
}
function currentTarget() {
  if (state.truthTraversed) return atlas.homeDoorPos;
  if (state.taskIndex >= 9) return { x: atlas.truthAve.x, z: atlas.truthAve.northZ };
  const p = wpPos(state.taskIndex); return { x: p.x, z: p.z };
}
const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
function updateCompass(pose) {
  const t = currentTarget(); if (!t) return;
  const dx = t.x - pose.x, dz = t.z - pose.z, d = Math.hypot(dx, dz);
  const bearing = Math.atan2(dx, -dz);                     // world bearing, 0 = north (-z)
  const rel = bearing + mapHeading();
  $('compass-arrow').style.transform = `rotate(${rel}rad)`;
  const label = state.truthTraversed ? 'HOME DOOR' : state.taskIndex >= 9 ? 'TRUTH AVE EXIT' : `TASK ${state.taskIndex + 1}`;
  $('compass-text').textContent = `${label} · ${d.toFixed(0)} m ${DIRS[(Math.round(((bearing + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4))) % 8]}`;
}
let flashTimer = 0;
function flash(strength = 1) {
  if (reducedMotion) strength *= 0.4;
  const f = $('flash'); f.style.opacity = String(strength); f.classList.add('on');
  clearTimeout(flashTimer); flashTimer = setTimeout(() => { f.classList.remove('on'); f.style.opacity = ''; }, 60);
}

/** The pursuer the runner core feels: the city's Howard or a live player as Howard, whichever is nearer. */
function pursuer() {
  if (state.mode === 'howard') return { pos: { x: 0, y: 0, z: 1e6 }, active: false };
  const local = { pos: { x: howard.x, y: 0, z: howard.z }, vel: { x: howard.vx, y: 0, z: howard.vz }, kelvin: howard.kelvin, active: howard.active && howard.stun <= 0 && !armory.cloaked };
  const live = state.liveHoward;
  if (live && !armory.cloaked && (!local.active || live.d < Math.hypot(howard.x - core.x, howard.z - core.z))) return { pos: { x: live.h.tx, y: 0, z: live.h.tz }, vel: { x: 0, y: 0, z: 0 }, kelvin: 11500, active: true };
  return local;
}

/* ============================================================================
   12. MAIN LOOP
   ========================================================================== */
const clock = new THREE.Clock();
let introAngle = 0, hudTimer = 0;
const _bg = new THREE.Color();
/* Dynamic resolution (EngineFeelCore): keep frame times smooth by trading a little sharpness under load. */
const DRS = { ema: 1000 / 60, cool: 0, ratio: renderer.getPixelRatio(), min: 0.75, max: Math.min(window.devicePixelRatio || 1, LOW ? 1 : 2) };
function tuneResolution(frameMs) {
  if (frameMs > 100 || state.phase !== 'running') return; // ignore tab-switch spikes and menus
  DRS.ema = DRS.ema * 0.92 + frameMs * 0.08; DRS.cool -= frameMs / 1000; if (DRS.cool > 0) return;
  const target = 1000 / 60;
  let r = DRS.ratio;
  if (DRS.ema > target * 1.18 && r > DRS.min) { r = Math.max(DRS.min, r - 0.1); DRS.cool = 1.5; }
  else if (DRS.ema < target * 0.82 && r < DRS.max) { r = Math.min(DRS.max, r + 0.05); DRS.cool = 2.5; }
  if (r !== DRS.ratio) { DRS.ratio = r; renderer.setPixelRatio(r); if (composer) { composer.setPixelRatio?.(r); composer.setSize(window.innerWidth, window.innerHeight); } }
}
let prospectJob = null, dayJob = null, dayNews = null;
/** The street changes under you while you play: grip for boots and tires, the wet shine, the words on the HUD. Kansas City only. */
function wearWeather(st) {
  if (CITY.id !== 'kc' || !st.weather?.ok && st.ground.kind === 'dry') return;
  const g = st.ground; atlas.setGround(st.kind, g); if (core) core.grip = g.grip; if (vehicles) vehicles.grip = g.grip;
  atlas.mats.asphalt.roughness = 0.88 - g.wet * 0.3; cityLook.setWeather(atlas.weatherState);
  $('hud-weather').dataset.base = `${g.kind.toUpperCase()} · GRIP ${Math.round(g.grip * 100)}%`;
}
/** Today's job, at five real curbs near you. */
function startDay() {
  const seen = new Set(), all = [];
  for (const r of atlas.roadSegments) {
    const L = Math.hypot(r.x2 - r.x1, r.z2 - r.z1); if (L < 14) continue; const nx = -(r.z2 - r.z1) / L, nz = (r.x2 - r.x1) / L, off = (r.width || 9) / 2 + 1.6;
    for (const e of [-off, off]) { const x = (r.x1 + r.x2) / 2 + nx * e, z = (r.z1 + r.z2) / 2 + nz * e, k = `${Math.round(x / 12)},${Math.round(z / 12)}`; if (seen.has(k) || !atlas._clear(x - 1.4, x + 1.4, z - 1.4, z + 1.4)) continue; seen.add(k); all.push({ x, z }); }
  }
  const mark = () => { kcSky.state.extra = dayJob.label; kcSky.refresh(); };
  dayJob = new DayJob(THREE, { scene, job: dayNews.job, spots: pickSpots(all, core, kcDay()), toast, done: (j) => { save.afk += 300; state.earned += 300; persist(); audio.chord(660); toast(`${j.title}: done. +300 AFK. The block noticed.`); } });
  dayJob.mark = mark; mark(); if (!dayJob.finished && dayJob.spots.length) toast(`Today in Kansas City: ${dayNews.job.title}. ${dayNews.job.why}`);
}
const kcSky = createKCSky(THREE, { scene, camera, selfTick: true, mode: 'weather', onChange: (st) => wearWeather(st), ground: CITY.id === 'kc' ? { small: true, kindOf: (o, m) => (o === atlas.groundMesh ? 'open' : m === atlas.mats.asphalt || m === atlas.mats.sidewalk ? 'paved' : 'city'), roots: () => [atlas.worldGroup, atlas.liveCity?.group].filter(Boolean) } : false }); // real Kansas City time and weather (kc-sky.js): Truth Ave keeps its own real sun; this adds the falling rain/snow and the strip
window.__kcSky = kcSky;
window.__ta = { get atlas() { return atlas; }, get core() { return core; }, get waypoints() { return waypoints; } };
function animate() {
  requestAnimationFrame(animate);
  const raw = clock.getDelta(), dt = Math.min(raw, 0.05), t = clock.elapsedTime;
  tuneResolution(raw * 1000);
  if (gamepad.poll(dt) && !running()) padMenus();
  if (state.phase === 'replay' && clipPlayer) { clipPlayer.step(dt); return; }
  podMeshes.forEach((m, i) => { m.rotation.y += dt * (i === 8 ? 3.5 : 1.5); });
  if (transit && !(state.phase === 'running' && state.paused)) transit.update(dt);
  if (state.phase === 'running' && core && !state.paused) { const pp = (vehicles && vehicles.driving) || core; const dn = new Date(); cityLife.update(dt, pp.x, pp.z, dn.getHours(), dn.getDay() === 0 || dn.getDay() === 6); const lf = $('life-line'); if (lf) lf.textContent = cityLife.near ? cityLife.near.text : cityLife.line(); }
  // PROSPECT: a street job from the warehouse on Prospect Ave (Kansas City only)
  if (CITY.id === 'kc' && state.phase === 'running' && core && state.mode !== 'howard') {
    if (dayNews && !dayJob) startDay();
    if (dayJob && !state.paused && !vehicles?.driving) { const n = dayJob.n; dayJob.update(dt, core); if (dayJob.n !== n) dayJob.mark(); }
    if (prospectJob === null) prospectJob = new ProspectMission({ scene, atlas, save, persist, toast, caption: (text, ms) => audio.caption(text, ms), police: () => police });
    if (prospectJob.active && !state.paused) { const d = vehicles && vehicles.driving; prospectJob.update(dt, d ? { x: d.x, z: d.z } : { x: core.x, z: core.z }); }
  }
  if (traffic && !(state.phase === 'running' && state.paused)) {
    const live = state.phase === 'running' && core;
    const px = live ? core.x : camera.position.x, pz = live ? core.z : camera.position.z;
    const threat = state.mode === 'howard' && live ? { x: core.x, z: core.z } : combat && combat.gunfireNear() && live ? { x: core.x, z: core.z } : (vehicles && vehicles.driving && Math.abs(vehicles.driving.v) > 6) ? { x: vehicles.driving.x, z: vehicles.driving.z } : howard.active ? { x: howard.x, z: howard.z } : null;
    const near = traffic.update(dt, px, pz, threat);
    if (live) core.dynamic = (transit ? transit.colliders.concat(near) : near).concat(vehicles ? vehicles.colliders() : [], tactical ? tactical.colliders : [], police ? police.colliders() : []);
    if (vehicles && vehicles.driving && vehicles.driving.kind !== 'horse' && state.phase === 'running') radio.updateInCar(dt, Math.abs(vehicles.driving.v), audio.muted || state.paused || radio.mutedInCar);
    else radio.update(dt, traffic.nearestRadio(px, pz), audio.muted || state.paused || state.phase !== 'running');
    $('car-radio').classList.toggle('on', radio.visible);
    $('car-radio').classList.toggle('tap', radio.blocked && radio.on);
    if (radio.fellBack && !state.radioNoted) { state.radioNoted = true; toast(`Car radio: YouTube won't play these songs outside YouTube — playing ${radio.deck.hasFiles ? 'your files' : 'the built-in KC beat'}. Load your own MP3s in the pause menu (P).`); }
  }
  if (atlas.liveCity && core && state.phase === 'running') {
    const p = vehicles?.driving || core; atlas.liveCity.update(p.x, p.z); liveFurniture.update(p.x, p.z); livePeople.update(dt, p.x, p.z); liveSigns.update(dt, p.x, p.z); liveHonk.update(dt, p.x, p.z);
    const g = atlas.groundMesh; if (Math.hypot(p.x - g.position.x, p.z - g.position.z) > 900) g.position.set(Math.round(p.x / 100) * 100, 0, Math.round(p.z / 100) * 100);
  }
  if (atlas.liveCity?.real) {
    if (state.phase !== 'running') atlas.liveCity.update(camera.position.x, camera.position.z);
    const near = howard.active ? Math.max(0, 1 - howard.dist / 85) : 0, want = reducedMotion ? 0 : Math.max(near, state.inTruth ? 0.8 : 0); BEND.amount.value += (want - BEND.amount.value) * Math.min(1, dt * 1.5); BEND.time.value += dt; // the real city bends when he is near
  }
  if (atlas.fountainWater) atlas.fountainWater.material.emissiveIntensity = 0.5 + Math.sin(t * 2) * 0.15;

  if (state.phase === 'intro' || state.phase === 'loading') {
    if (waypoints.length) {
      const h = wpPos(0); if (!(['kc','ldn'].includes(CITY.id) && reducedMotion)) introAngle += dt * 0.12;
      const sw = Math.sin(introAngle) * 0.9;
      camera.position.set(h.x + Math.sin(sw) * 9, 2.6, h.z + 8 + Math.cos(sw) * 9);
      // [RECONCILED 2026-12-30] The old lookAt put wp0 — and the Task 1 pod on it — dead
      // centre of the opening frame (introAngle starts at 0, pod on the view axis in front
      // of the Safe House). Aim 4.5 m east of the lineup point instead: the pod now stays
      // left of centre through the whole orbit swing, never dead centre.
      camera.lookAt(h.x + 4.5, 1.4, h.z + 8);
      lineup.children.forEach((m, i) => animateHuman(m, dt, 0, 0.1 * i));
      if (lineup.userData.howard) tickHoward(lineup.userData.howard, t, blackbodyRGB(11500), 0.6);
      lantern.position.set(h.x, 6, h.z + 8);
    }
  } else if (state.phase === 'running' && !state.paused && core) {
    state.runTime += dt;
    core.yaw = yaw; core.pitch = pitch;
    const arrows = !state.tunerOpen; // arrow keys tune the dish while the tuner is open
    const forward = pad.x || pad.y ? pad.y : touchInput.active ? touchInput.y : (keys.KeyW || (arrows && keys.ArrowUp) ? 1 : 0) - (keys.KeyS || (arrows && keys.ArrowDown) ? 1 : 0);
    const right = pad.x || pad.y ? pad.x : touchInput.active ? touchInput.x : (keys.KeyD || (arrows && keys.ArrowRight) ? 1 : 0) - (keys.KeyA || (arrows && keys.ArrowLeft) ? 1 : 0);
    const driving = vehicles && vehicles.driving; vehicles?.idle(dt); storeClerk?.update(dt, { x: core.x, z: core.z, dx: -Math.sin(yaw), dz: -Math.cos(yaw) }, howard.active || state.mode === 'howard');
    if (driving) {
      const T = atlas.truthAve, extra = T.open ? [{ minX: T.x - 5.6, maxX: T.x + 5.6, minZ: T.northZ - 2, maxZ: T.southZ + 2, maxY: 8 }] : [];
      vehicles.drive(dt, { throttle: forward, steer: right, handbrake: !!keys.Space, boost: !!(keys.ShiftLeft || keys.ShiftRight) || touchInput.sprint }, core.spatialIndex, (traffic ? traffic.colliders : []).concat(transit ? transit.colliders : [], extra, police ? police.colliders() : []), Math.min(howard.active ? howard.dist : Infinity, state.liveHoward ? state.liveHoward.d : Infinity));
      if (vehicles.lastImpact > 12) { hurt(Math.min(30, (vehicles.lastImpact - 12) * 2)); audio.thud(); }
      if (vehicles.lastImpact > 8 && police && police.units.some((u) => Math.hypot(u.x - driving.x, u.z - driving.z) < 5.5)) police.crime(1, 1, 'RAMMED A KCPD CRUISER');
      state.lastImpactShown = vehicles.lastImpact > 12 ? 1 : 0; vehicles.lastImpact = 0;
      if (vehicles.stall > 0 && !state.stallNoted) { state.stallNoted = true; audio.caption("HOWARD'S 11500K FIELD KILLED YOUR ENGINE — get out and run (V).", 3500); }
      if (vehicles.stall <= 0) state.stallNoted = false;
      core.setPosition(driving.x, driving.z);
      state.carHud = driving.kind === 'horse' ? { mph: Math.round(Math.abs(driving.v) * 2.237), gear: gaitName(driving.v), rpm: '' } : v8.update(dt, state.runTime, driving.phys, vehicles.stall > 0, audio.muted || state.paused);
      // Ezmerelda: route to the current task, watch the police
      ez.show(true);
      if (state.mode !== 'howard' && waypoints[state.taskIndex]) { const w = wpPos(state.taskIndex), tk = TASKS[Math.min(state.taskIndex, 8)]; ez.route({ x: w.x, z: w.z, label: cityText(tk.zone).toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase()) }); }
      ez.city({ dt, x: driving.x, z: driving.z, heading: driving.yaw, speed: Math.abs(driving.v || 0), street: streetAt, police: police ? police.units.map((u) => ({ x: u.x, z: u.z })) : [], heat: police ? police.stars : 0, howardNear: vehicles.stall > 0, crashed: (state.lastImpactShown || 0) > 0 });
    } else ez.show(false);
    core.health = state.health; core.skip(raw - dt);
    const tel = driving ? core.getHyperTelemetry() : core.step(dt, {
      forward, right,
      sprint: !!(keys.ShiftLeft || keys.ShiftRight) || touchInput.sprint,
      jumpPressed: jumpEdge, jumpHeld: !!keys.Space,
      crouch: !!(keys.KeyC || keys.ControlLeft), slide: false, grappleHeld: grappleMouse || !!keys.KeyQ || touchInput.grapple,
    }, pursuer());
    jumpEdge = false;
    const pose = tel.pose;
    // Hard landing off Cliff Drive ledges: a stumble dip.
    if (core.lastLanding > 0) { state.stumble = Math.min(0.35, core.lastLanding * 0.02); core.lastLanding = 0; audio.thud(); }
    state.stumble = Math.max(0, (state.stumble || 0) - dt * 1.2);
    if (driving) { // chase camera behind the stolen car (mouse swings it around)
      const look = driving.yaw + Math.PI + (yaw - Math.round(yaw / (Math.PI * 2)) * Math.PI * 2) * 0;
      const ang = driving.yaw + Math.PI + state.camSwing, dist = 7 + Math.abs(driving.v) * 0.08;
      const tx = driving.x + Math.sin(ang) * dist, tz = driving.z + Math.cos(ang) * dist;
      camera.position.lerp(new THREE.Vector3(tx, 2.9 + Math.abs(driving.v) * 0.02, tz), Math.min(1, dt * 6));
      camera.lookAt(driving.x + Math.sin(driving.yaw) * 4, 1.2, driving.z + Math.cos(driving.yaw) * 4);
      void look;
      const f = 70 + Math.min(14, Math.abs(driving.v) * 0.4); if (Math.abs(camera.fov - f) > 0.05) { camera.fov += (f - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
    } else {
      camera.position.set(pose.x, pose.y - state.stumble + (state.climbLift || 0), pose.z); // the tower climb lifts the view
      camera.rotation.set(pose.pitch - state.stumble * 0.5, pose.yaw, pose.roll);
      // ADS zoom: blend the runner FOV toward the optic's zoom
      const zf = armory.stats ? armory.stats.zoomFov : 62, tf = pose.fov + (nightmare && nightmare.lycan.on && !reducedMotion ? LDN.LYCAN.fov : 0) + (zf - pose.fov) * armory.ads;
      if (Math.abs(camera.fov - tf) > 0.05) { camera.fov += (tf - camera.fov) * Math.min(1, dt * 10); camera.updateProjectionMatrix(); }
    }
    lantern.position.set(pose.x, pose.y + 2.5, pose.z);

    clip.push(dt, { x: core.x, y: core.y, z: core.z, yaw, sp: tel.biometrics.speedMps, st: tel.biometrics.stamina / tel.biometrics.staminaMax * 100, tt: tel.biometrics.soulTether,
      ha: howard.active, hx: howard.x, hz: howard.z, hd: howard.active ? howard.dist : 999, task: state.taskIndex, chain: tel.receipt.chainHashHex, street: (state.street || 'KANSAS CITY') });
    if (state.mode === 'howard') {
      updateHuntMode(dt, pose); updateSentinels(dt); updateRivals(dt);
      net.update(t, dt, { x: core.x, y: core.y, z: core.z, yaw, s: tel.biometrics.speedMps, k: 0, b: false });
      $('stamina-fill').style.width = (tel.biometrics.stamina / tel.biometrics.staminaMax * 100) + '%';
      $('stamina-val').textContent = Math.round(tel.biometrics.stamina / tel.biometrics.staminaMax * 100) + '%';
      hudTimer -= dt;
      if (hudTimer <= 0) { hudTimer = 0.2; locationReadout(pose); $('hud-zone').textContent = 'HOWARD HUNT'; $('hud-howard-dist').textContent = 'YOU ARE HOWARD'; }
      drawMinimap(pose);
      draw(); return;
    }
    updateHoward(dt, pose);
    if (state.phase !== 'running') { draw(); return; }
    updateSentinels(dt); updateRivals(dt); updateDecoyPickups(dt);
    if (driving) {
      $('prompt').hidden = true; $('progress').hidden = true;
      const t = TASKS[state.taskIndex];
      if (t && !t.horse && Math.hypot(core.x - wpPos(state.taskIndex).x, core.z - wpPos(state.taskIndex).z) < 25) { $('prompt').hidden = false; $('prompt').textContent = 'GET OUT [V] — TASKS ARE DONE ON FOOT'; }
    } else updateTasks(dt, pose);
    updateHorseTask(dt);
    if (nightmare) { updateNightmare(dt, !!driving); if (state.phase !== 'running') { draw(); return; } }
    updateTruthAve(dt, pose);
    if (state.phase !== 'running') { draw(); return; }
    {
      const scoped = !driving && armory.ads > 0.75 && armory.stats && armory.stats.scope;
      $('scope').hidden = !scoped; document.body.classList.toggle('scoped', !!scoped);
      armory.viewModel.visible = !scoped && !driving;
      document.body.classList.toggle('armed', !!armory.equippedWeapon && !driving);
      const gap = Math.round((4 + Math.min(18, tel.biometrics.speedMps * 1.4)) * (1 - armory.ads * 0.65));
      $('crosshair').style.setProperty('--gap', `${gap}px`);
      updateCombatHud();
    }

    // St. Louis food spots heal once per run: sliders, a St. Paul sandwich, T-ravs, provel pizza, a pork steak, custard.
    if (stlSet && core && state.mode !== 'howard') for (const f of stlSet.food) {
      if (state.foodUsed[f.name] || Math.hypot(core.x - f.x, core.z - f.z) > f.r) continue;
      if (state.health >= 100) { if (state.runTime - (state.foodNote || -99) > 20) { state.foodNote = state.runTime; toast(`${f.name}: you're full. Come back hurt.`); } continue; }
      state.foodUsed[f.name] = true;
      state.health = Math.min(100, state.health + f.heal); audio.chord(540); toast(`${f.name}: ${f.eat} — +${f.heal} health.`); updateHUD();
    }
    // The shops: gas, corner store, liquor (a divorce lawyer upstairs), the GLP-1 clinic. Howard is the only employee.
    if (stlSet?.shops && core) for (const f of stlSet.shops) { if (state.foodUsed['shop:' + f.name] || Math.hypot(core.x - f.x, core.z - f.z) > f.r) continue; state.foodUsed['shop:' + f.name] = true; toast(`${f.name} · HOWARD: ${f.howard} (E to go in)`); }
    // Every shop and food spot can be entered on foot: E at the door. The run waits while you're inside.
    { const e = !!keys.KeyE || touchInput.interact, edgeE = e && !state.doorPrev; state.doorPrev = e;
      if (edgeE && stlSet && core && !driving) { const all = [...(stlSet.shops || []), ...(stlSet.food || [])], f = all.find((q) => Math.hypot(core.x - q.x, core.z - q.z) < q.r + 2);
        if (f) { state.paused = true; document.exitPointerLock?.(); openInside({ kind: f.kind === 'wok' ? 'chinese' : f.howard ? f.kind : f.kind === 'donut' ? 'donut' : 'food', name: f.name, sub: f.sub, upstairs: f.upstairs, howard: f.howard || `${f.eat[0].toUpperCase() + f.eat.slice(1)}, coming up. I cook it, I serve it, I wash the plate.`, items: f.eat ? [[f.eat, 0]] : null },
          { onExit: () => { state.paused = false; if (state.phase === 'running' && !touchInput.active) lockMouse(); } }); } } }
    // Street combat: Syndicate crews, pickups, health
    if (combat) {
      const cr = combat.update(dt, { px: core.x, py: pose.y, pz: core.z, yaw: driving ? driving.yaw + Math.PI : yaw, speed: tel.biometrics.speedMps + (driving ? Math.abs(driving.v) : 0), inCar: !!driving,
        los: crewLOS, blocked: streetBlocked, active: state.mode === 'runner' && (howard.active || state.taskIndex >= 2), safe: Math.hypot(core.x - wpPos(0).x, core.z - wpPos(0).z) < 60 || state.inTruth || !!(nightmare && nightmare.run.active) });
      for (const hh of cr.hits) hurt((driving ? hh.damage * 0.5 : hh.damage) * diff(settings).dmg, hh.from);
      if (cr.wave) for (const c of combat.crew) if (!c.diffScaled) { c.diffScaled = true; combat.setHp(c, Math.round(c.hp * diff(settings).hp), Math.round(c.maxHp * diff(settings).hp)); }
      if (cr.wave) audio.caption(`SYNDICATE WAVE ${combat.wave}: ${cr.wave.length} shooters on the block — ${[...new Set(cr.wave)].map((k) => ({ enforcer: 'Enforcers', breacher: 'Shock Breachers', marksman: 'a Marksman', juggernaut: 'an Aegis Juggernaut' })[k]).join(', ')}. Find cover.`, 4500);
      if (state.phase !== 'running') { draw(); return; }
      for (const k of cr.pickups) {
        if (k === 'ammo') { addAmmo(1); audio.playTone(700, 0.12, 'square', 0.05); toast('AMMO CRATE: +1 magazine for every gun you own.'); }
        else if (state.health < 100) { state.health = Math.min(100, state.health + (state.character === 'tasha' ? 50 : 35)); audio.chord(500); toast('MEDKIT: health restored.'); }
        else { save.armory.medkits = (save.armory.medkits || 0) + 1; persist(); toast('MEDKIT stowed — press H when you need it.'); }
      }
      if (state.runTime - state.lastHurt > 6 && state.health < 60) state.health = Math.min(60, state.health + 3 * dt);
    }

    // Armory: fire, ballistics, hits on Howard and sentinels
    armory.feetY = core.y - EYE;
    if (state.fireEdge && !armory.equippedWeapon && !driving) punch();
    if ((state.firing || state.fireEdge) && armory.equippedWeapon && !driving) {
      const kick = armory.fire(!!state.fireEdge, tel.biometrics.speedMps / core.sprintSpeed);
      if (kick && kick.dry) { state.firing = false; audio.playTone(1800, 0.03, 'square', 0.03); audio.caption('Out of ammo — grab a crate, buy an Ammo Bundle (B) or refill in the Gunsmith (N).', 2000); }
      else if (kick && kick.melee) meleeStrike(kick);
      else if (kick) {
        pitch = Math.min(1.35, pitch + kick.pitch); yaw += kick.yaw;
        const w = armory.equippedWeapon, silent = !!(armory.stats && armory.stats.silent) || w.id === 'axiom_pdw_762';
        audio.gunshot(0, GUN_SOUND[w.id] || 'rifle', 0, silent); if (w.id !== 'plasma_launcher' && Math.random() < 0.6) audio.tink();
        if (combat && !silent) combat.lastShotNear = combat.t; // pedestrians duck
        if (police && !silent) {
          if (state.copsSeeYou) police.crime(2, 0, 'SHOTS FIRED IN FRONT OF OFFICERS');
          else if (traffic && traffic.people.some((pp) => pp.on && Math.hypot(pp.x - core.x, pp.z - core.z) < 45)) police.crime(1, 0, 'SHOTS FIRED — 911 CALLS');
        }
      }
    }
    state.fireEdge = false;
    vehFX?.update(dt, state.runTime, camera);
    // Thermal optic: crews glow through smoke and walls while you're aimed in
    if (combat && armory.stats && armory.stats.thermal && armory.ads > 0.6) combat.markNear(core.x, core.z, 140, 0.15);
    // Tactical loadout: grenades, EMP, stim, barricades, recon darts
    if (tactical) {
      if (tactical.cookedOff) { tactical.cookedOff = false; if (state.cooking) useTactical('frag_grenade'); }
      for (const e of tactical.update(dt, { spatialIndex: core.spatialIndex, feetY: () => 0 })) {
        if (e.type === 'scan') { const n = combat ? combat.markNear(e.x, e.z, e.radius, 1.6) : 0; if (n) audio.playTone(2200, 0.04, 'sine', 0.04); }
        else applyBlast(e, e.type === 'emp', e.stun);
      }
      state.bladeBoost = Math.max(0, (state.bladeBoost || 0) - dt);
      core.speedBuff = Math.max(tactical.speedMult, state.bladeBoost > 0 ? 1.15 : 1) * (armory.stats ? armory.stats.moveMult : 1);
    }
    if (nightmare) { const w = nightmare.lycan.on; if (w) core.speedBuff *= LDN.LYCAN.speed; core.jumpImpulse = core.baseJump * (w ? LDN.LYCAN.jump : 1); }
    // KCPD: wanted level, cruisers, officers, tasers, busts
    if (police && state.mode === 'runner') {
      const pr = police.update(dt, { px: core.x, pz: core.z, yaw, speed: tel.biometrics.speedMps, inCar: !!driving, carSpeed: driving ? Math.abs(driving.v) : 0,
        blocked: streetBlocked, los: hasLineOfSight, hidden: state.inTruth || !!(nightmare && nightmare.run.active), safe: Math.hypot(core.x - wpPos(0).x, core.z - wpPos(0).z) < 60 });
      state.copsSeeYou = pr.seen;
      if (pr.raised) { toast(`WANTED ${'★'.repeat(police.stars)}${'☆'.repeat(5 - police.stars)} — ${police.lastCrime}. Break line of sight to lose them; officers can't be shot.`); audio.playTone(880, 0.12, 'square', 0.06); }
      if (pr.tased) { flash(0.5); audio.caption('TASED — you can barely move. Get away from the officers!', 1800); }
      if (police.tased > 0) core.speedBuff *= 0.15;
      if (police.bust > 0.05) { $('prompt').hidden = false; $('prompt').textContent = `GETTING CUFFED ${Math.round(police.bust * 100)}% — MOVE!`; }
      if (pr.busted) { state.busted = true; triggerEnding('busted'); draw(); return; }
    }
    const crewT = combat ? combat.targets() : [];
    const hits = armory.update(dt, tel.biometrics.speedMps, howard.active ? howard.mesh : null, core.spatialIndex, sentinels.map((q) => ({ x: q.x, z: q.z, alive: true })).concat(crewT));
    for (const h of hits) {
      if (h.target === 'howard') {
        if (h.strips) { howard.shieldOff = h.strips; audio.shatter(); audio.caption('COIL LANCE: Howard\'s 11500K singularity shield stripped for 4.5 s.', 3000); }
        const open = howard.shieldOff > 0;
        const kb = h.knockbackM * (open ? 1 : SHIELD_KNOCKBACK), st = h.stunSec * (open ? 1 : SHIELD_STUN);
        howard.x += h.dir.x * kb; howard.z += h.dir.z * kb; howard.mesh.position.set(howard.x, 0, howard.z);
        howard.stun = Math.max(howard.stun, st); audio.thud();
      } else if (h.target === 'person') {
        if (h.index < sentinels.length) { sentinels[h.index].stun = Math.max(sentinels[h.index].stun, h.stunSec); hitMark(false); }
        else if (combat) { hitMark(h.head); const spec = combat.damage(h.index - sentinels.length, h.damage, h.point, h.head); if (spec) onCrewDown(spec, h.head); }
      } else if (h.target === 'splash') {
        tactical?._shockwave(new THREE.Vector3(h.x, h.y, h.z), h.radius, 0xff2a55, 0.35); audio.explosion();
        applyBlast(h);
      }
    }
    document.body.classList.toggle('cloaked', armory.cloaked);
    for (let i = thumpers.length - 1; i >= 0; i--) { thumpers[i].t -= dt; thumpers[i].mesh.rotation.y += dt * 6; if (thumpers[i].t <= 0) { scene.remove(thumpers[i].mesh); thumpers.splice(i, 1); } }

    // Live grid + co-op soul rescue
    chat.update(dt);
    net.update(t, dt, { x: core.x, y: core.y, z: core.z, yaw, s: tel.biometrics.speedMps, k: state.taskIndex, b: save.soul === 'bound' && !state.soulSevered });
    const ePressed = (!!keys.KeyE || touchInput.interact) && !state.ePrev; state.ePrev = !!keys.KeyE || touchInput.interact;
    if (save.soul !== 'bound' && $('prompt').hidden) {
      const cap = net.nearestBound(core.x, core.z);
      if (cap) { $('prompt').hidden = false; $('prompt').textContent = `PRESS [E] — BREAK ${cap.name.toUpperCase()}'S HASH-CHAIN (CO-OP SOUL RESCUE)`; if (ePressed) net.rescue(cap.id); }
    }

    // The Burning Spear tunnel door (same spot in every city's entertainment district)
    if (atlas.burningSpear && $('prompt').hidden && Math.hypot(core.x - atlas.burningSpear.x, core.z - atlas.burningSpear.z) < 4.5) {
      $('prompt').hidden = false; $('prompt').textContent = 'PRESS [E] — ENTER THE CAVE — THE UNDERGROUND BELOW THE BURNING SPEAR';
      if (ePressed) location.href = '/underground?city=' + encodeURIComponent(CITY.id);
    }

    // The Blueback Casino door (every city): walk in and play every Blueback game.
    if (atlas.casinoDoor && $('prompt').hidden && Math.hypot(core.x - atlas.casinoDoor.x, core.z - atlas.casinoDoor.z) < 4.5) {
      $('prompt').hidden = false; $('prompt').textContent = 'PRESS [E] — ENTER THE BLUEBACK CASINO · ALL GAMES';
      if (ePressed) location.href = '/casino-floor/index.html';
    }

    // Active-task beacon
    const tgt = currentTarget();
    if (tgt) {
      const bd = Math.hypot(pose.x - tgt.x, pose.z - tgt.z);
      beam.visible = bd > 10; beam.position.set(tgt.x, 70, tgt.z);
      beam.material.opacity = Math.min(0.22, (bd - 10) / 60 * 0.22);
      const rgb = blackbodyRGB(TASKS[Math.min(state.taskIndex, 8)].k); beam.material.color.setRGB(rgb.r, rgb.g, rgb.b);
    }
    // Howard visuals: blackbody halo, aura, flickering streetlights, UV-white sky, glitch, chains
    if (howard.active) {
      const rgb = blackbodyRGB(howard.kelvin), heat = Math.max(0, Math.min(1, 1 - howard.dist / 40));
      tickHoward(howard.mesh, t, rgb, 0.35 + heat * 0.65);
      atlas.flickerLamps(howard.x, howard.z, true, t);
      const uv = Math.max(0, 1 - howard.dist / 45) * 0.55 + (state.t7Plugged && state.taskIndex === 6 ? 0.18 : 0);
      uvAmt = Math.min(0.75, uv);
      const g = howard.dist < 8 ? (1 - howard.dist / 8) * (reducedMotion ? 0.35 : 0.85) : 0;
      const gl = $('glitch'); gl.style.opacity = String(g);
      if (g > 0 && !reducedMotion) gl.style.transform = `translate(${(Math.random() - 0.5) * 12 * g}px, ${(Math.random() - 0.5) * 8 * g}px)`;
      if (howard.dist < 8) {
        chains.visible = true;
        const a = chainGeo.attributes.position, hx = howard.x, hz = howard.z;
        for (let i = 0; i < 12; i++) {
          const f0 = i / 12, f1 = (i + 1) / 12, w = Math.sin(t * 9 + i) * 0.25;
          a.setXYZ(i * 2, hx + (pose.x - hx) * f0 + w, 1.6 + (pose.y - 0.6 - 1.6) * f0, hz + (pose.z - hz) * f0);
          a.setXYZ(i * 2 + 1, hx + (pose.x - hx) * f1 - w, 1.6 + (pose.y - 0.6 - 1.6) * f1, hz + (pose.z - hz) * f1);
        }
        a.needsUpdate = true;
      } else chains.visible = false;
      $('entity-alert').hidden = !(state.runTime < (howard.alertUntil || 0) || howard.dist < 20);
    } else { $('glitch').style.opacity = '0'; chains.visible = false; uvAmt = 0; }
    // Grapple cable
    const b = tel.biometrics;
    if (b.grappleActive && b.grappleAnchor) {
      grappleLine.visible = true;
      const a = grappleLine.geometry.attributes.position;
      a.setXYZ(0, pose.x + Math.cos(pose.yaw) * 0.35, pose.y - 0.25, pose.z - Math.sin(pose.yaw) * 0.35);
      a.setXYZ(1, b.grappleAnchor.x, b.grappleAnchor.y, b.grappleAnchor.z); a.needsUpdate = true;
    } else grappleLine.visible = false;

    audio.updateHowardProximity(Math.min(howard.active ? howard.dist : Infinity, state.liveHoward ? state.liveHoward.d : Infinity), tel.relativity.dopplerShift, state.character === 'devon' ? 90 : 65);

    // Bars every frame, text every 0.2 s
    const lock = 100 - b.soulTether;
    $('stamina-fill').style.width = (b.stamina / b.staminaMax * 100) + '%';
    $('stamina-val').textContent = Math.round(b.stamina / b.staminaMax * 100) + '%';
    $('howard-fill').style.width = lock + '%';
    $('howard-val').textContent = Math.round(lock) + '%';
    $('health-fill').style.width = state.health + '%'; $('health-val').textContent = Math.round(state.health) + (save.armory.armor > 0 ? ` · ARMOR ${Math.round(save.armory.armor)}` : '');
    hudTimer -= dt;
    if (hudTimer <= 0) {
      hudTimer = 0.2;
      locationReadout(pose);
      let hd = howard.active ? `${howard.dist.toFixed(1)} m` : 'DORMANT';
      if (state.liveHoward) hd += ` · LIVE HOWARD ${state.liveHoward.d.toFixed(0)} m`;
      if (howard.active && state.character === 'devon' && !howard.los && howard.dist < 60) hd += ' · SUB-BASS: BEHIND WALL';
      if (howard.stun > 0) hd += ' · BLINDED';
      if (howard.divert) hd += ' · DIVERTED';
      $('hud-howard-dist').textContent = hd;
      $('hud-chain').textContent = tel.receipt.chainHashHex; $('hud-tick').textContent = tel.receipt.tick; $('hud-skipped').textContent = tel.receipt.skipped; $('hud-seals').textContent = seals.failed ? 'OFF' : seals.count;
      $('hud-dilation').textContent = tel.relativity.timeDilation.toFixed(3);
      updateHUD(); updateCompass(pose);
    }
    drawMinimap(pose);
  }
  if (state.phase !== 'running') uvAmt = 0;
  scene.fog.color.copy(cityLook.frame(camera, uvAmt));
  if (kcSkyline) kcSkyline.tick(camera, scene.fog.color, 1 - WINDOW_LIGHTS.value * 0.8);
  if (stlSet) stlSet.tick(camera, scene.fog.color, WINDOW_LIGHTS.value);
  londonEnvironment?.tick(camera, WINDOW_LIGHTS.value);
  warderVoice?.tick(); talkTick?.(); tubeTick?.();
  draw();
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight); composer?.setSize(window.innerWidth, window.innerHeight);
});

/* ============================================================================
   13. BOOT: MAP KANSAS CITY, THEN OPEN THE INTRO
   ========================================================================== */
/** Light the city for the real sun over Kansas City right now: night, golden hour or day. */
function applyLight(force, date = window.__bbTime ? new Date(window.__bbTime) : new Date()) {
  const phase = cityLook.updateSun(date, force), rain = cityLook.raining;
  const day = cityLook.uniforms.uDay.value, gold = cityLook.uniforms.uGold.value;
  hemi.intensity = 0.55 + 0.55 * day + 0.25 * gold;
  hemi.color.setRGB(0.54 + 0.1 * day, 0.7, 0.97); hemi.groundColor.setRGB(0.23 + 0.06 * gold, 0.2, 0.17);
  moon.intensity = phase === 'night' ? 0.55 : 0;
  WINDOW_LIGHTS.value = phase === 'night' ? 1 : phase === 'golden' ? 0.55 : 0.12;
  renderer.toneMappingExposure = phase === 'day' ? 1.0 : 1.1;
  scene.fog.density = (phase === 'day' ? 0.0032 : phase === 'golden' ? 0.0036 : 0.0052) * (rain ? 1.5 : 1);
  lantern.intensity = phase === 'night' ? 2.2 : 0.6;
  state.lightPhase = phase;
  const hw = $('hud-weather'); if (hw && hw.dataset.base) hw.textContent = `${hw.dataset.base} · ${phase.toUpperCase()} (KC SUN)`;
}
/* [TRUTH-FOCUS 2026-12-30] KC-3D look pass, bounded to the opening corner: dress the
   streets around Waypoint 0 (the Safe House) in the living city's own visual language —
   Kansas City street-name blades (the kc-3d.js label technique: dark-green blade, white
   capitals, thin pole) naming the two real streets that meet at the corner, read from the
   atlas's own road data at runtime (no invented names), plus the Safe House's name on the
   nearest building face. Dressing only: same renderer, same gameplay paths, fail-soft. */
function kcBladeTexture(text) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#14532d'; g.fillRect(0, 0, 512, 64);
  g.strokeStyle = '#f8fafc'; g.lineWidth = 4; g.strokeRect(4, 4, 504, 56);
  g.fillStyle = '#f8fafc'; g.font = '700 34px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(text).toUpperCase().slice(0, 26), 256, 34);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
function dressOpeningCorner() {
  try {
    if (CITY.id !== 'kc' || !atlas.roadSegments || !atlas.roadSegments.length) return;
    const h = wpPos(0);
    const distToSeg = (s) => {
      const dx = s.x2 - s.x1, dz = s.z2 - s.z1, L2 = dx * dx + dz * dz || 1;
      let t = ((h.x - s.x1) * dx + (h.z - s.z1) * dz) / L2; t = Math.max(0, Math.min(1, t));
      return Math.hypot(h.x - (s.x1 + t * dx), h.z - (s.z1 + t * dz));
    };
    const names = [];
    for (const s of atlas.roadSegments.slice().sort((a, b) => distToSeg(a) - distToSeg(b))) {
      if (s.streetName && !names.includes(s.streetName)) names.push(s.streetName);
      if (names.length >= 2) break;
    }
    if (!names.length) return;
    const grp = new THREE.Group();
    const px = h.x - 4.5, pz = h.z - 6;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.4, 8), new THREE.MeshStandardMaterial({ color: 0x2b3442, roughness: 0.6, metalness: 0.6 }));
    pole.position.set(px, 1.7, pz); grp.add(pole);
    names.forEach((n, i) => {
      const blade = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.34), new THREE.MeshBasicMaterial({ map: kcBladeTexture(n), side: THREE.DoubleSide }));
      blade.position.set(px, 3.15 - i * 0.42, pz); blade.rotation.y = i * Math.PI / 2; grp.add(blade);
    });
    scene.add(grp);
    if (core) core.addCollider({ minX: px - 0.2, maxX: px + 0.2, minZ: pz - 0.2, maxZ: pz + 0.2, maxY: 3.4, tag: 'SIGN_POLE' });
    // The Safe House names itself: gold on ink, on the nearest real building face.
    let best = null, bestD = 40;
    for (const c of atlas.colliders || []) {
      if (!c || (c.maxY || 0) < 4 || (c.maxX - c.minX) < 5 || (c.maxZ - c.minZ) < 1) continue;
      const cx = (c.minX + c.maxX) / 2, cz = (c.minZ + c.maxZ) / 2, d = Math.hypot(cx - h.x, cz - h.z);
      if (d < bestD) { bestD = d; best = c; }
    }
    if (best) {
      const c2 = document.createElement('canvas'); c2.width = 1024; c2.height = 128;
      const g2 = c2.getContext('2d');
      g2.fillStyle = '#0b0e14'; g2.fillRect(0, 0, 1024, 128);
      g2.strokeStyle = '#f5b942'; g2.lineWidth = 6; g2.strokeRect(6, 6, 1012, 116);
      g2.fillStyle = '#f5b942'; g2.font = '700 56px system-ui, sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
      g2.fillText(CITY.labels.home, 512, 66);
      const tex = new THREE.CanvasTexture(c2); tex.anisotropy = 4;
      const w = Math.min(best.maxX - best.minX, 14);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 8), new THREE.MeshBasicMaterial({ map: tex }));
      const cx = (best.minX + best.maxX) / 2, cz = (best.minZ + best.maxZ) / 2;
      const faceSouth = Math.abs(h.z - best.maxZ) <= Math.abs(h.z - best.minZ);
      sign.position.set(cx, Math.min((best.maxY || 8) - 1.2, 6.5), faceSouth ? best.maxZ + 0.06 : best.minZ - 0.06);
      if (!faceSouth) sign.rotation.y = Math.PI;
      scene.add(sign);
    }
  } catch { /* dressing is decoration: never let it break the boot */ }
}

async function boot() {
  howard.mesh = castShadows(buildHoward()); howard.mesh.visible = false; scene.add(howard.mesh);
  animate();
  const status = (s) => { $('load-status').textContent = s; };
  const live = params.get('osm') !== '0';
  if (CITY.id === 'kc') {
    const { makeKCMap } = await import('./kc-streets.js');
    atlas.kcMap = makeKCMap(atlas.geo);
    $('kc-source').hidden = false;
    startLiveCity();
  }
  // The wave strip leads the centre column (the werewolf layout moves its own). Keep the controller drawer in charge of phones.
  if (!CITY.werewolf && !document.body.classList.contains('ph-on')) {
    document.querySelector('.center-top').prepend($('combat-top'));
  }
  if (CITY.set) stlSet = buildCitySet(atlas, CITY.set); // the Arch, Old Courthouse, Busch, City Hall, Union Station, food spots
  const lots = CITY.kit && kitOn('storefronts') ? reserveStorefronts(atlas) : []; // 18th & Vine row + Independence Ave markets keep their lots
  const [city, weather] = await Promise.all([
    atlas.buildKansasCity(live, status),
    atlas.syncLiveKCMOWeather(),
  ]);
  waypoints = city.waypoints; baseColliders = city.colliders.slice();
  if (atlas.kcMap && kitOn('fountain')) {
    const fountain = wpPos(3);
    paseoFountain(scene, fountain.x, fountain.z, 6, atlas.fountainParts).catch(() => {});
  }
  storefronts = placeStorefronts(atlas, scene, lots, (c) => { if (core) core.addCollider(c); }); if (storefronts.length) storeClerk = new StoreClerk(scene, storefronts, { build: buildHoward, say: (t) => audio.caption(t, 4200) });
  // Task 8's pod stands in the mouth between the two storefronts, just south of the arch.
  waypoints[7].worldPos = { x: atlas.truthAve.x, z: atlas.truthAve.southZ + 4 };
  waypoints[8].worldPos = { x: atlas.truthAve.x, z: waypoints[8].worldPos.z };
  dressOpeningCorner(); // [TRUTH-FOCUS] KC street blades + Safe House sign at the opening corner (KC only, fail-soft)
  if (LDN) {
    nightmare = new LDN.NightmareWorld({ scene, camera, atlas, still: reducedMotion }); nightmare.prewarm(renderer);
    const add = (t, label) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.t = t; b.textContent = label; document.querySelector('.touch-buttons').prepend(b); }; add('howl', 'HOWL'); add('wolf', 'WOLF');
  }
  // Realistic city: textured asphalt (wetter when it rains in KC), real sun, shadows, bloom.
  const asphalt = createAsphaltTextures(weather.isRaining);
  Object.assign(atlas.mats.asphalt, { map: asphalt.map, roughnessMap: asphalt.roughnessMap, roughness: weather.isRaining ? 0.75 : 0.88 });
  atlas.mats.asphalt.color.setHex(0xffffff); atlas.mats.asphalt.needsUpdate = true;
  // Truth Ave v2 kit surfaces, world-space so they tile true to scale: wet asphalt streets, concrete sidewalks,
  // red brick / limestone / dark brick buildings. The lit-window shader still runs on top of the brick.
  if (kitOn('pbr')) {
    worldPBR(atlas.mats.asphalt, 'wet_asphalt', { tile: 4, normal: 0.8, ao: 0.5 });
    worldPBR(atlas.mats.sidewalk, 'sidewalk', { tile: 2, tint: 0xb8bcc4 });
    worldPBR(atlas.mats.brickBuilding, 'brick_red', { tile: 2.4, tint: 0xd8c8bc, metalness: 0.05 });
    worldPBR(atlas.mats.limestoneBuilding, 'limestone', { tile: 2.4, tint: 0xd8d2c6, metalness: 0.05 });
    worldPBR(atlas.mats.glassTower, 'dark_brick', { tile: 2.4, metalness: 0.1 });
  }
  cityLook.setWeather(weather); if (CITY.id === 'kc') { wearWeather(kcSky.state); fetchToday().then((d) => { if (d) { dayNews = d; $('btn-start').parentElement.after(todayCard(d)); } }); }
  applyLight(true); setInterval(() => applyLight(false), 30000);
  if (!LOW) {
    atlas.worldGroup.traverse((o) => { if (o.isMesh || o.isInstancedMesh) { const m = o.material; o.receiveShadow = true; if (m !== atlas.mats.asphalt && m !== atlas.mats.sidewalk && m !== atlas.mats.parkGrass && m !== atlas.mats.laneMarking && m !== atlas.mats.laneWhite && !(m && m.isShaderMaterial)) o.castShadow = true; } });
    try {
      const fx = await import('./postfx.js');
      composer = new fx.EffectComposer(renderer);
      composer.addPass(new fx.RenderPass(scene, camera));
      composer.addPass(new fx.UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.32, 0.5, 0.9));
      composer.addPass(new fx.OutputPass());
    } catch { composer = null; }
  }
  if (atlas.liveCity) Object.assign(atlas.liveCity.materials, { road: atlas.mats.asphalt, walk: atlas.mats.sidewalk, line: atlas.mats.laneMarking, brick: atlas.mats.brickBuilding, stone: atlas.mats.limestoneBuilding, glass: atlas.mats.glassTower });
  if (atlas.liveCity) for (const k of ['siding', 'roof', 'trim', 'flat', 'brick', 'stone']) bend(atlas.liveCity.materials[k], BEND);
  buildPods(); buildDecoys(); buildSentinels(); buildLineup();
  // Campaign billboards and screens beside the main streets, where nothing else stands (bb-campaign.js).
  place(scene, camera, roadside(atlas.roadSegments.filter((r) => r.arterial && !r.live), { every: LOW ? 260 : 170, max: LOW ? 14 : 36, off: 7, w: 7.5, up: 5.4, far: LOW ? 260 : 420,
    clear: (x, z, h) => atlas._clear(x - h, x + h, z - h, z + h) && !atlas._onRoad(x - 1, x + 1, z - 1, z + 1) && !atlas.colliders.some((c) => x + h > c.minX && x - h < c.maxX && z + h > c.minZ && z - h < c.maxZ) }));
  transit = new TransitSystem(scene, atlas.kcMap?.lanes);
  traffic = new CityTraffic(scene, atlas.roadSegments, { low: LOW, audio, lanes: atlas.kcMap?.lanes });
  combat = new StreetCombat(scene, { audio, low: LOW });
  tactical = new TacticalSystem(scene, { audio });
  police = new PoliceSystem(scene, { audio, low: LOW });
  vehFX = new VehicleFX(scene, LOW);
  vehicles = new VehicleSystem(scene);
  if (CITY.id === 'ldn' && waypoints[1]) { // the Life Guard's horses stand beside the Horse Guards waypoint, ready to be stolen (V)
    const hw = wpPos(1); HORSE_COLORS.forEach((c, k) => { const h = vehicles.add(hw.x - 5, hw.z + (k - 1) * 4.2, Math.PI / 2 + (k - 1) * 0.25, c, 'horse'); h.guard = true; });
  }
  radio.setLinks([...(CITY.radio || DEFAULT_CAR_RADIO), ...(save.radioLinks || [])]);
  $('radio-links').value = (save.radioLinks || []).join('\n');
  if (live) atlas.loadBusinesses(LOW ? 90 : 240).then((n) => { if (n) { $('osm-credit').hidden = false; toast(`${n} real Kansas City businesses on the map (OpenStreetMap).`); } }).catch(() => {});
  state.phase = 'intro';
  const capeTownLocal = CITY.id === 'cpt' && atlas.localStreetCount;
  if (atlas.osmStatus === 'live' || atlas.londonStreetCount || capeTownLocal) $('osm-credit').hidden = false;
  if (capeTownLocal) {
    $('kc-credit').textContent = 'Local streets · © OpenStreetMap contributors. Simplified arterials remain approximate. Weather · Open-Meteo.';
  } else if (atlas.localStreetCount && CITY.id !== 'ldn') {
    const year = CITY.id === 'anc' ? 2026 : 2025;
    const osm = CITY.id === 'stl' || CITY.id === 'jc' ? ' and © OpenStreetMap contributors' : '';
    $('kc-credit').textContent = 'Local streets · US Census TIGER/Line ' + year + osm + '. Simplified arterials remain approximate. Live buildings and businesses · © OpenStreetMap contributors. Weather · Open-Meteo.';
  }
  const src = atlas.kcMap
    ? 'US Census TIGER/Line 2025 · ' + atlas.kcMap.count + ' streets · ' + (atlas.osmStatus === 'houses' ? 'FEMA/ORNL houses at DOT addresses' : atlas.osmStatus === 'live' ? 'OpenStreetMap buildings' : atlas.osmStatus === 'federal' ? 'FEMA/ORNL buildings' : 'simulated buildings')
    : atlas.localStreetCount ? ((CITY.id === 'ldn' || capeTownLocal) ? 'locally bundled OpenStreetMap streets' : CITY.id === 'stl' ? 'local TIGER/Line and OpenStreetMap streets' : 'local US Census TIGER/Line streets') + ' · approximate arterials · ' + (atlas.osmStatus === 'houses' ? 'FEMA/ORNL houses at DOT addresses' : atlas.osmStatus === 'live' ? 'OpenStreetMap buildings' : 'simulated buildings')
    : atlas.osmStatus === 'live' ? `live OpenStreetMap (${atlas.osmCount} buildings)` : 'offline KC block grid (OpenStreetMap unreachable)';
  const sunNote = { day: 'daylight', golden: 'golden hour', night: 'night' }[state.lightPhase] || '';
  const lying = CITY.id === 'kc' && kcSky.state.weather?.ok && kcSky.state.ground.kind;
  const wx = lying && lying !== 'dry' ? ({ wet: 'wet streets, longer slides', slush: 'slush, longer slides', snow: 'snow on the ground, longer slides', ice: 'ice on the ground, hold on' })[lying] : weather.source === 'live' ? (weather.isRaining ? 'RAIN — wet asphalt, longer slides' : 'dry') : 'weather offline';
  status(`Kansas City mapped from ${src} · live KC weather: ${wx} · KC sun right now: ${sunNote}.`);
  if (CITY.id !== 'kc' || !kcSky.state.weather?.ok) $('hud-weather').dataset.base = weather.source === 'live' ? `${weather.isRaining ? 'RAIN' : 'DRY'} · FRICTION ${weather.surfaceFriction}` : 'OFFLINE'; else wearWeather(kcSky.state);
  $('hud-weather').textContent = `${$('hud-weather').dataset.base} · ${String(state.lightPhase || '').toUpperCase()} (KC SUN)`;
  $('runner-name').value = save.callsign || '';
  $('runner-name').placeholder = 'KC_Runner_' + String(Math.floor(Math.random() * 90) + 10);
  const btn = $('btn-start'); btn.disabled = false; btn.textContent = 'ENTER KCMO GRID (AUDIO + 3D)';
  showBoundNote();
  // On for every London player (Howard, Dec 21: "push them to the live game"). ?london-assets=0 turns it off; phones get the light tier.
  if (LONDON_ASSET_PREVIEW) {
    import('./london-environment.js').then(({ installLondonEnvironment }) =>
      installLondonEnvironment(atlas, { low: LOW || coarse, wet: weather.isRaining })
    ).then(kit => { londonEnvironment = kit; }).catch(err => console.warn('[London environment] Base scene retained:', err.message));
  }
  void baseColliders;
}
boot().catch((err) => {
  console.error(err);
  $('load-status').textContent = 'The 3D engine could not start on this device: ' + (err?.message || err);
});

// Exposed for tests and the console.
// Voices that live in the street: Warders growl a warning from where they stand, and landmarks tell you about themselves as you pass.
// Procedural formant voice (no audio files), HRTF-panned from the speaker's position, subtitles locked to the audio clock.
const WARDER_LINES = ['Halt. Back from the wall, sir.', 'Stand clear of the Tower. Orders of the Crown.', 'That is a very large dog, sir. And it is not on a lead.', 'The ravens do not like you. Neither do I.'];
var warderVoice = {
  kit: null, anchor: null, last: -99, t0: performance.now(),
  ensure() {
    if (this.kit) return this.kit; if (!audio.ctx) return null;
    const synth = new ProceduralVocalSynth(audio.ctx), emit = new SpatialVocalEmitter(audio.ctx, synth.analyser, { refDistance: 2.5, maxDistance: 50, reverbWet: 0.3, decaySeconds: 1.6 });
    const hud = new SubtitleSyncHUD(audio.ctx, document.body), zones = new ProximityDialogueManager(synth, hud, emit);
    if (CITY.id === 'ldn') { // what each landmark says as you pass it (true facts; each repeats at most every two minutes)
      const Z = (i, speaker, lines, radius = 16) => zones.registerZone({ id: 'ldn-' + i, speaker, anchor: wpPos(i).clone ? wpPos(i).clone() : new THREE.Vector3(wpPos(i).x, 1.5, wpPos(i).z), radius, voiceProfile: VOICE_PROFILES.MYSTIC_NARRATOR, priority: DIALOGUE_PRIORITY.AMBIENT, cooldownSeconds: 120, lines });
      Z(0, 'COVENT GARDEN', ['Covent Garden. A market, a very old piazza, and street performers who will absolutely ask for money.']);
      Z(2, 'THE LONDON EYE', ['The London Eye. Opened for the millennium. One slow turn takes about thirty minutes.']);
      Z(5, 'THE TOWER', ['The Tower of London. Begun after ten sixty six. Six ravens at least, or the kingdom falls.']);
      Z(6, 'TOWER BRIDGE', ['Tower Bridge. The one that opens. London Bridge is the plain one, and it is not falling down.']);
      Z(8, 'ELIZABETH TOWER', ['Elizabeth Tower. Three hundred and thirty four steps. The bell inside is Big Ben, and it has struck since eighteen fifty nine.'], 20);
    }
    return (this.kit = { synth, emit, hud, zones });
  },
  speak(n) {
    const w = stlSet?.warders?.[n]; const k = this.ensure(); if (!w || !k || audio.muted || !audio.voiceOn || audio.chatLevel === 0) return;
    const now = performance.now() / 1000; if (now - this.last < 6) return; this.last = now;
    try {
      if (k.synth.isSpeaking) { k.synth.stop(); k.hud.clear(); }
      const line = WARDER_LINES[Math.floor(Math.random() * WARDER_LINES.length)];
      this.anchor = w.core.rig.head || w.g;
      const tm = k.synth.speakPhrase(line, VOICE_PROFILES.MYSTIC_NARRATOR); k.hud.schedulePhrase('YEOMAN WARDER', line, tm.startTime, tm.wordStep, 1.5);
    } catch (e) { this.anchor = null; }
  },
  tick() {
    const k = this.kit || (audio.ctx && (audio.chatLevel ?? 2) > 0 && CITY.id === 'ldn' && running() ? this.ensure() : null); if (!k) return;
    const nowMs = performance.now(), dt = Math.min(0.1, (nowMs - this.t0) / 1000); this.t0 = nowMs;
    if ((audio.chatLevel ?? 2) > 0 && !audio.chatBusy && running()) k.zones.update(dt, camera.position);
    k.hud.update();
    if (k.synth.isSpeaking) k.emit.update((this.anchor && k.zones.activeId == null ? this.anchor : k.zones.activeAnchor) || this.anchor || camera, camera, false); else this.anchor = null;
  },
};
window.addEventListener('warder-warn', (e) => warderVoice.speak(e.detail?.n));

// Talk back: hold Tab (or the on-screen button) to speak, tap Tab to type. The mic is open only while held.
const talk = { conv: null, down: 0, key: false };
$('btn-report').addEventListener('click', () => openReport({ game: CITY.game || 'Truth Ave', about: 'a problem or an AI reply', lines: talk.conv?.aiLines || [] }));
if (STORE) { // same game, minus the YouTube songs and the doors into the casino
  for (const e of document.querySelectorAll('.web-only')) e.remove();
  $('radio-links').hidden = $('btn-radio-save').hidden = true;
}
const talkConv = () => talk.conv || (talk.conv = traffic && CITY.chatter ? new StreetConversation({ audio, traffic, city: CITY, toast }) : null);
function talkUi(mode, src) {
  const hud = $('talk-hud'); hud.hidden = mode === 'idle' && !src;
  $('talk-state').textContent = mode === 'listening' ? '\u25CF LISTENING' : mode === 'thinking' ? '\u2026 THINKING' : '';
  if (mode === 'idle') $('talk-level').style.transform = 'scaleX(0)';
  $('talk-src').textContent = src || ''; if (src && mode === 'idle') setTimeout(() => { if ($('talk-src').textContent === src) { $('talk-src').textContent = ''; hud.hidden = !talk.conv?.holding; } }, 5000);
}
const talkPos = () => [camera.position.x, camera.position.z];
function talkOpenBox() { const f = $('talk-form'); f.hidden = false; $('talk-text').value = ''; $('talk-text').focus(); }
function talkDown(at) { const c = talkConv(); if (!c || !c.enabled || talk.down) return; talk.down = at || 1; c.holdStart(talkUi); } // `at` = the event's own timestamp, so a slow frame can't turn a tap into a hold
function talkUp(at) { const c = talk.conv; if (!c || !talk.down) return; const held = (at || 1e9) - talk.down; talk.down = 0; if (held < 250) { c.cancel(); talkUi('idle'); talkOpenBox(); } else c.holdEnd(...talkPos(), talkUi); }
window.addEventListener('keydown', (e) => { if (e.code === 'Tab' && CITY.chatter && running()) { e.preventDefault(); if (!e.repeat) talkDown(e.timeStamp); } });
window.addEventListener('keyup', (e) => { if (e.code === 'Tab') { e.preventDefault(); talkUp(e.timeStamp); } });
$('talk-text').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.code === 'Escape') { $('talk-form').hidden = true; $('talk-text').blur(); } });
$('talk-text').addEventListener('keyup', (e) => e.stopPropagation());
$('talk-form').addEventListener('submit', (e) => { e.preventDefault(); const t = $('talk-text').value; $('talk-form').hidden = true; $('talk-text').blur(); const c = talkConv(); if (c) c.say(t, { loud: 0.4, high: 0.5, voiced: false }, ...talkPos(), talkUi); });
{ const b = $('talk-btn'); if (CITY.chatter) { b.hidden = false; b.textContent = window.matchMedia('(pointer: coarse)').matches ? 'HOLD TO TALK' : 'TALK [HOLD TAB]'; b.addEventListener('pointerdown', (e) => { e.preventDefault(); talkDown(e.timeStamp); }); b.addEventListener('pointerup', (e) => talkUp(e.timeStamp)); b.addEventListener('pointerleave', (e) => talkUp(e.timeStamp)); } }
/** London Tube shortcut: hold E at a roundel to ride to another station you have already reached in the story. */
var tubeTick = (() => {
  let hold = 0, last = performance.now(), cool = 0, hint = 0;
  return () => {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    const st = stlSet?.tubes; if (!st || !running() || state.inTruth || state.mode === 'howard' || vehicles?.driving) { hold = 0; return; }
    cool -= dt; hint -= dt;
    const here = st.find((s) => Math.hypot(s.x - core.x, s.z - core.z) < 4.5); if (!here || cool > 0 || nightmare?.run.active) { hold = 0; return; }
    const open = st.filter((s) => s !== here && state.taskIndex >= s.unlock);
    if (!open.length) { if (hint <= 0) { hint = 12; audio.caption(`${here.name}. Nowhere to ride yet. Reach another station's stage first.`, 4000); } hold = 0; return; }
    const dest = open.reduce((a, b) => (Math.hypot(b.x - here.x, b.z - here.z) > Math.hypot(a.x - here.x, a.z - here.z) ? b : a));
    if (hint <= 0) { hint = 12; audio.caption(`${here.name}. Hold [E] to ride to ${dest.name}.`, 4000); }
    if (!keys.KeyE) { hold = 0; return; }
    hold += dt; if (hold < 1.0) return;
    hold = 0; cool = 6; flash(1); core.setPosition(dest.x + 3, dest.z + 3); audio.thud(); audio.caption(`Mind the gap. ${dest.name}.`, 3500); logEvent('TUBE_RIDE', { from: here.name, to: dest.name });
  };
})();
var talkTick = () => { const c = talk.conv; if (c?.holding) $('talk-level').style.transform = 'scaleX(' + Math.min(1, c.mic.level * 9).toFixed(2) + ')'; };
window.TruthAve = { city: CITY.id, get honk() { return liveHonk; }, get talk() { return talk; }, get tubes() { return stlSet?.tubes; }, get nightmare() { return nightmare; }, shiftWolf, howl, ezDJ, arrival, get people() { return livePeople; }, get clerk() { return storeClerk; }, get vehicles() { return vehicles; }, hitTheHighway, currentRide, get atlas() { return atlas; }, get stl() { return stlSet; }, get skyline() { return kcSkyline; }, get storefronts() { return storefronts; }, look(y, p) { yaw = y; pitch = p; }, get police() { return police; }, wpPos, hasLineOfSight, findItem, buyTactical, openGunsmith, closeGunsmith, streetBlocked, onCrewDown, useTactical, get tactical() { return tactical; }, get combat() { return combat; }, get vehicles() { return vehicles; }, hurt, toggleCar, addAmmo, get traffic() { return traffic; }, radio, cityLook, applyLight, get composer() { return composer; }, state, howard, clip, rivals, sentinels, get transit() { return transit; }, get clipPlayer() { return clipPlayer; }, TASKS, STORE_CATALOG, armory, net, AXIOM_ARMORY_CATALOG, buyArmory, equipWeapon, throwThumper, useCloak, get core() { return core; }, atlas, scene, camera, save, completeTask, triggerEnding, startRun, resetToIntro, renderer };
