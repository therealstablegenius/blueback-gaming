/**
 * Kansas City in 3D — the real city as a map you can orbit, fly and walk. Same squares as Truth Ave (kc-live.js), with
 * real hills (USGS 3DEP via AWS Terrain Tiles) and USGS aerial photos on the ground. Click a building for its address.
 */
import * as THREE from './three.module.js';
import { workZoneLayer } from './mo-work-zones.js';
import { CivicMap } from './kc-civic.js';
import { cropRect, loadRelief } from './nasa-regional.js';
import { fetchToday, todayCard } from './kc-today.js';
import { createKCSky, skyLook, WX_LABEL } from './kc-sky.js'; // live KC weather instrument (Open-Meteo via kc-sky.js) — wired by the weather block below
import { makeGeodesic } from './truth-ave-core.js';
import { TERRAIN_URL, decodeTerrarium } from './geo-terrain.js';
import { IMAGERY_URL } from './geo-tiles.js';
import { StreetPeople } from './kc-people.js';
import { Dash } from './kc-dash.js';
import { Traffic } from './kc-traffic.js';
import { Police } from './kc-police.js';
import { TruthLogisticsLayer } from './kc-truth-logistics.js'; // Truth Logistics in the living world (Howard, 2026-12-28): fleet, depots, freight board, career ladder
import { createMarinasDesk } from './kc-marinas-desk.js'; // Blueback Marinas launch desk (connection pass, 2026-12-29)
import { fileOffenseCopy } from './kc-offense-copy.js'; // bodycam -> court + the member's offense copy (connection pass, 2026-12-29)
import { createLivingCodePanel } from './kc-living-code.js'; // The Living Code library (connection pass, 2026-12-29)
import { createOnTheBeat } from './kc-on-the-beat.js'; // ON THE BEAT + Career Ladder + Dispatch Callouts (Premium Feature Agent, 2026-12-29)
import { EnforcementUI } from './kc-enforcement-ui.js';
import { KCAirNPCs } from './kc-air-npcs.js';
import { ObservedAirView, AirportTrafficView } from './kmkc-air-view.js';
import { KmkcScenarioLayer } from './kmkc-scenarios.js'; // SimKit fictional ATC + walkaround scenario layer
import { KC3DSimKit, mountStandingPanel } from './kc3d-simkit.js'; // SimKit labs in the city: standing, citizenry, tunnels
import { KCRailView } from './kc-rail-view.js';
import { Railroad } from './kc-railroad.js'; // drivable trains on the real FRA track, with a live rail map
import { TransportAudio } from './transport-audio.js';
import { connectPublicSafetyPanel } from './public-safety-manager.js';
import { KMKC, airportScenery } from './kmkc-airport.js';
import { SoulsView } from './kc-souls-view.js';
import { Drive, GARAGE } from './kc-drive.js';
import { ShopsView, assignShops } from './kc-shops.js';
import { openInside, Inside } from './bb-interior.js';
import { openDock, Dock } from './bb-fishing.js';
import { cameraPanel, reply as camReply } from './bb-camera.js';
import { npcVision } from './bb-npc-vision.js';
import { ROUTINES } from './kc-home.js';
import { soul, whereNow } from './kc-souls.js';
import {connectLivingCity} from './kc-living-view.js';
import { buildCraft, DuctedCraft } from './aero-vehicles.js';
import { KernelTrack } from './kc-flight.js';
import { AerospaceTelemetryHUD } from './aerospace-hud.js';
import { BRIDGE_SLOTS } from './aerospace-bridge-slots.js';
import { GRID, tileSW, area, nearestOnStreets, waterAt, STL_DISTRICTS, CORRIDOR_TOWNS, CHI_DISTRICTS, I55_TOWNS, OKC_DISTRICTS, WICHITA_DISTRICTS, TULSA_DISTRICTS, I35_TOWNS, I44_TOWNS, US66_STOPS, cityAt } from './kc-grid.js';
import { buildWorldSets } from './kc-stl-landmarks.js';
import { buildExpansionSets } from './kc-expansion-landmarks.js';
import { buildUs66Sets } from './kc-us66-landmarks.js';
import { buildHowidianChurch, HOWIDIAN_CHURCH } from './kc-howidian-church.js';
import { CHARTER_SUBTITLE, CHARTER_BLOCKS, CHARTER_FOOTER } from './kc-howidian-charter.js';
import { companyAirportScenery, airportByCity, airportByField } from './howard-rice-aerospace.js'; // Howard Rice Aerospace in the living world (Howard, 2026-12-28)
import { buildFlightSchoolHangar, FLIGHT_SCHOOL_HANGARS } from './flight-school-hangar.js'; // the school's hangars, one per city
import { AerospaceBookingService } from './aerospace-booking-rental.js'; // the school desk: booking & rental, play credits only
import { SCHOOL_ENTRY, planBookingActivation, planRentalSelection } from './flight-school-menu-entry.js';
import { FlightSchoolLogbook } from './flight-school-logbook.js'; // one book across all four schools
import { AircraftMemory, PERSONAL_PRICES } from './flight-school-aircraft.js'; // aircraft that remember + personal aircraft
import { lessonBoard, instructorFor, circuitFor, INSTRUCTORS, PREFLIGHT_TEACHING } from './flight-school-lesson.js';
import { playNarration as fsNarrate } from './flight-school-narration.js'; // Flight School narration (connection pass, 2026-12-29): Ziggy's recorded voice for the desk beats
import { buildPrecinctHQ, PRECINCT_HQ } from './kc-precinct-hq.js';
import { groundResponse } from './kc-terrain-physics.js';
import { newBalloon, stepBalloon } from './kc-balloon.js';
import { newBoat, stepBoat } from './kc-boat.js';
import { ROUTES, TRIP_VEHICLES, vehicleByKey, routeByKey, oneWayRoute, routeMileAt, formatMiles, newTrailer, stepTrailer, kingpinOf, SEMI, newHover, stepHover } from './kc-trip-routes.js';
import { US66_ROUTES, US66_KS_ROUTE, us66RouteByKey } from './kc-us66-trip.js';
import { CitySigns } from './kc-signs.js';
import { RoofPhotos, photoOf, ROOF_CREDIT } from './kc-roofs.js';
import { RealCity } from './kc-real.js';
import { HomeSigns } from './homes-signs.js';
import { HomePhotos } from './homes-photos.js';
import { openTour } from './homes-tour.js';
import { commutePanel } from './homes-commute.js';
import { homesList, homeSheet, sheet } from './homes-list.js';
import { money, place, loadHomes } from './homes-core.js';
import { DistrictPanel } from './kc-third.js';
import { Player } from './bb-player.js';
import { Tour } from './kc-tour.js';
import { HonkCorner } from './kc-honk.js';
import { CityHallBillboard, CITY_HALL } from './kc3d/city-hall-billboard.js';
import { WorldMapBillboard, WORLD_MAP } from './kc3d/world-map-billboard.js';
import { mapMaterials, mapSurfaceUV, createSurfaceLOD } from './kc-map-materials.js';
import { LiveCity, StreetFurniture, kcMaterials, DISTRICTS, findPlace, tileAt, onGrid, KC_CREDIT } from './kc-live.js';

const $ = (id) => document.getElementById(id), params = new URLSearchParams(location.search);
/* Feature isolation (Howard's order, 2026-12-28 prevention build — "be sure to not let it
   happen again"): optional feature blocks (the company scenery, the Flight School hangars
   and desk, the Companies / Trip / Members panels, the Charter text, the SimKit panel) run
   through safeFeature(). An error inside one is logged, recorded on window.__kcFeatureErrors
   and reported to the boot watchdog — and the block is skipped. It can NEVER again kill
   top-level module evaluation the way the Flight School desk's undeclared `body` did on
   2026-12-28 (ReferenceError after Places built, before window.KC3D / go() / the frame
   loop: black viewport, status stuck on "Loading 18th & Vine…"). Core city code — grid,
   tiles, souls, traffic, districts, drive/fly, the boot call, the frame loop — is
   deliberately NOT wrapped: core failures must stay loud and fail the pre-deploy boot
   gate (kc3d-prevention-2026-12-28/boot_gate.py, wired into the deployer). */
const kcFeatureErrors = [];
function safeFeature(name, fn) { try { return fn(); } catch (e) { kcFeatureErrors.push(name + ': ' + ((e && e.message) || e)); console.error('[kc-3d] optional feature failed, city continues:', name, e); if (window.__kcFeatureFail) window.__kcFeatureFail(name, e); } }
window.__kcFeatureErrors = kcFeatureErrors;
const touch = matchMedia('(pointer: coarse)').matches, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const geo = makeGeodesic(), BASE = 225; // metres above sea level at y = 0, about the Missouri River
// Use the existing disposable capability probe before choosing the renderer's AA and tile budget.
function qualityProbe() {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) { $('say').textContent = 'This browser can\u2019t show 3D right now. Turn on hardware acceleration in its settings, or try another browser.'; throw Error('no WebGL2 here'); }
  try {
    const ext=gl.getExtension('WEBGL_debug_renderer_info');
    const name=gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)||'';
    return /swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render/i.test(name);
  } finally { gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
const software=qualityProbe(), LOW=params.get('quality')==='low'||touch||(params.get('quality')!=='high'&&software);
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: !LOW, logarithmicDepthBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, LOW ? 1.25 : 1.75)); renderer.toneMapping = THREE.ACESFilmicToneMapping;
// [BUILD-COMPLETED 2026-12-31 — RENDER QUALITY TIERS (Howard: "4k tier",
//  approved follow-on to Africa's live 4K tier; mirrors Africa's hardened
//  applyRenderQuality math): 'standard' is the shipped behavior exactly
//  (pixel-ratio cap LOW ? 1.25 : 1.75, and it stays the default); 'high'
//  raises the cap to min(devicePixelRatio, 2.5); '4k' honors
//  devicePixelRatio and hard-caps the drawing buffer at 3840x2160 on both
//  axes — supersample up toward 4K, never past it. On phone-class
//  viewports (<=640 CSS px, Africa's breakpoint) the 4K option is disabled
//  in the control and falls back to the Standard caps, so the phone
//  default and phone experience are unchanged. Rendering resolution only:
//  no gameplay, vehicle, map, or module behavior changes.]
let kcRenderQuality = 'standard';
function kcStdCap() { return LOW ? 1.25 : 1.75; }
function applyRenderQuality(q) {
  kcRenderQuality = q;
  const dpr = window.devicePixelRatio || 1;
  const iw = Math.max(1, window.innerWidth), ih = Math.max(1, window.innerHeight);
  let pr = Math.min(dpr, kcStdCap());
  if (q === 'high') pr = Math.min(dpr, 2.5);
  if (q === '4k') {
    if (iw <= 640) { pr = Math.min(dpr, kcStdCap()); }
    else {
      const capW = 3840 / iw, capH = 2160 / ih;
      const target = Math.max(dpr, Math.min(capW, capH));
      pr = Math.min(target, capW, capH, 3);
    }
  }
  renderer.setPixelRatio(Math.max(1, pr));
  renderer.setSize(iw, ih, false);
}
safeFeature('Render quality control', () => {
  const host = document.querySelector('#tools .kc-view') || $('tools');
  if (!host) return;
  const sel = document.createElement('select');
  sel.id = 'kc-quality';
  sel.setAttribute('aria-label', 'Render quality');
  sel.title = 'Render quality — 4K targets a 3840x2160 frame on desktop and TV screens';
  for (const [v, t] of [['standard', 'Standard'], ['high', 'High'], ['4k', '4K']]) { const o = document.createElement('option'); o.value = v; o.textContent = t; sel.appendChild(o); }
  sel.value = kcRenderQuality;
  if (Math.max(1, window.innerWidth) <= 640) { const o4 = sel.querySelector('option[value="4k"]'); if (o4) o4.disabled = true; }
  sel.style.cssText = 'font:inherit;min-height:44px;background:#141b29;color:#e8ecf4;border:1px solid #343d4d;border-radius:8px;padding:6px 8px;';
  sel.addEventListener('change', () => applyRenderQuality(sel.value));
  host.appendChild(sel);
});
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, 0.3, 9000); camera.rotation.order = 'YXZ';
scene.fog = new THREE.Fog(0xffffff, 500, 1500); scene.background = new THREE.Color();
const hemi = new THREE.HemisphereLight(0xffffff, 0x4c4a42, 1), sun = new THREE.DirectionalLight(0xffffff, 2); scene.add(hemi, sun, sun.target);
const night = { value: 0 };
if (!LOW) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = c.bottom = -420; c.right = c.top = 420; c.near = 10; c.far = 2200; sun.shadow.normalBias = 0.5; sun.shadow.bias = -0.0004; }
const TIMES = [['Day', 0xa9c4dc, 0xffffff, 2.6, 1.5, [500, 800, 350], 0], ['Golden hour', 0xe0b48c, 0xffc98f, 2.7, 1.1, [-750, 260, 260], 0.35], ['Dusk', 0x4b4a68, 0xe08a6a, 0.9, 0.8, [-800, 120, 200], 0.9], ['Night', 0x0a1020, 0x8fa8d8, 0.4, 0.42, [-300, 700, -300], 1]];
// Procedural horizon-to-zenith atmosphere (not a captured HDRI or GI solution).
const zenith = [0x477bb1, 0x7589ad, 0x253654, 0x050b20], skies = [];
function skyTexture(i, horizon) {
  if (skies[i]) return skies[i];
  const w = 256, h = 128, data = new Uint8Array(w*h*4), a = new THREE.Color(horizon), b = new THREE.Color(zenith[i]), c = new THREE.Color();
  for (let y = 0; y < h; y++) {
    const u = (y + 0.5) / h, v = Math.sin((u - .5) * Math.PI);
    c.copy(a).lerp(b, Math.pow(Math.max(0,v),.55));
    if (v < 0) c.multiplyScalar(1 + v*.28);
    for (let x = 0; x < w; x++) data.set([Math.round(c.r*255),Math.round(c.g*255),Math.round(c.b*255),255],(y*w+x)*4);
  }
  const t = new THREE.DataTexture(data,w,h); t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.NoColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return skies[i] = t;
}
let time = 0;
let kcWxFog = 1, kcWxReapply = () => {}; // live-weather hooks: fog-reach factor + light re-apply, assigned by the weather block below (defaults = no weather effect)
function setTime(i) { time = i % TIMES.length; const [name, sky, light, power, fill, at, n] = TIMES[time]; $('time').textContent = name; $('time').setAttribute('aria-label', 'Time of day: ' + name + '. Change time'); if (LOW) scene.background.set(sky); else scene.background = skyTexture(time, sky); scene.fog.color.set(sky); sun.color.set(light); sun.intensity = power; hemi.color.set([0xe4efff, 0xd8dff0, 0x99adc8, 0x7e96bf][time]); hemi.intensity = fill; sun.userData.at = at; night.value = n; kcWxReapply(); }
setTime(0);
$('radar').hidden = LOW;

/* ---------------- live Kansas City weather (Howard's order, 2026-12-31: "fix the weather") ----------------
   Instrument: Open-Meteo current conditions for downtown KCMO (39.0997, -94.5786), keyless,
   through the house module kc-sky.js — the same instrument Truth Ave and the I-70 games already
   run on (it tries the site's own /api/kc-today reading first, then Open-Meteo direct; readings
   are cached 10 minutes and refreshed on that cadence). Before this block the living city had
   NO weather at all: a fixed fog and the four hand-picked time-of-day presets above.
   What the feed drives: the condition (WMO weather code -> clear / partly / cloudy / fog / rain /
   snow / storm, the game's own states in kc-sky's weatherKind), the precipitation and storm
   lightning (kc-sky in 'weather' mode — the city keeps its own sky and sun), the gloom on the
   sun and fill lights, the fog reach (kcWxFog, multiplied into the frame loop's ring-based fog),
   and the weather line in the #where status panel. What it never drives: the time of day — the
   feed's is_day is read by the instrument but deliberately not applied here; the Day / Golden
   hour / Dusk / Night selector stays in charge of the clock. Failure honesty: any fetch or
   payload failure leaves every factor at its default (the city's prior behavior, exactly) and
   the panel says "weather unavailable" — weather is never made up. The whole block sits behind
   safeFeature: it can fail without the city noticing. */
let kcSky = null;
safeFeature('Live KC weather', () => {
  const wxEl = document.createElement('span');
  wxEl.id = 'wx'; wxEl.style.color = '#b8c2d1'; wxEl.textContent = 'KCMO · weather pending';
  $('where').appendChild(wxEl);
  const applyWx = (state) => {
    const w = state && state.weather;
    if (!w || !w.ok) { kcWxFog = 1; wxEl.textContent = 'KCMO · weather unavailable'; return; }
    const L = skyLook(1, state.kind); // daylight fixed at 1: only the weather gloom and fog reach are borrowed, never the clock
    const gloom = (1 - L.sun) / 0.85;
    kcWxFog = Math.max(0.08, Math.min(1, L.fogFar / 900));
    const preset = TIMES[time]; sun.intensity = preset[3] * L.sun; hemi.intensity = preset[4] * (1 - gloom * 0.4);
    wxEl.textContent = `KCMO · ${w.tempF}°F · ${WX_LABEL[state.kind] || state.kind}`;
  };
  kcWxReapply = () => { if (kcSky) applyWx(kcSky.state); };
  kcSky = createKCSky(THREE, { scene, sun, hemi, mode: 'weather', chip: false, ground: false, onChange: applyWx });
});

/* ---------------- hills and aerial photos ---------------- */
const merc = (lat, lon, z) => { const n = 2 ** z, r = lat * Math.PI / 180; return { x: (lon + 180) / 360 * n, y: (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n }; };
const picture = (url) => new Promise((ok) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.decoding = 'async'; const t = setTimeout(() => ok(null), 12000); i.onload = () => { clearTimeout(t); ok(i); }; i.onerror = () => { clearTimeout(t); ok(null); }; i.src = url; });
const dem = new Map(), Z = 14; let flatGround = false;
function demTile(x, y) {
  const k = x + ',' + y; if (dem.has(k)) return dem.get(k);
  const p = picture(TERRAIN_URL.replace('{z}', Z).replace('{x}', x).replace('{y}', y)).then((img) => { if (!img) return null; try { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, 256, 256).data, h = new Float32Array(65536); for (let i = 0; i < 65536; i++) h[i] = decodeTerrarium(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); return h; } catch { return null; } });
  dem.set(k, p); return p;
}
const N = 30, UP = new Float32Array((N + 1) ** 2 * 3).map((_, i) => (i % 3 === 1 ? 1 : 0));
let photos = true, nasaMode = false;
// A home for sale wears the wall and roof colors from its own front photo. The map waits for the listings two seconds at most, once.
const dressed = Promise.race([loadHomes().then((f) => f.homes.filter((h) => !h.approx && h.look)), new Promise((ok) => setTimeout(() => ok(null), 2000))]);
async function dress(tile) {
  const list = await dressed || (await Promise.race([loadHomes(), null]))?.homes.filter((h) => !h.approx && h.look); if (!list) return;
  for (const h of list) { const t = tileAt(h.lat, h.lon); if (t.c !== tile.c || t.r !== tile.r) continue; const p = geo.toMeters(h.lat, h.lon), b = buildingAt(tile.buildings, p.x, p.z); if (b) { b.look = { wall: h.look[0], roof: h.look[1] }; if (!b.h && h.floors) b.h = h.floors * 3; } }
}
async function prepare(tile) {
  await dress(tile);
  const sw = tileSW(tile.c, tile.r), a = merc(sw.lat + GRID.dLat, sw.lon, Z), b = merc(sw.lat, sw.lon + GRID.dLon, Z), need = new Map();
  for (let x = Math.floor(a.x); x <= Math.floor(b.x + 0.01); x++) for (let y = Math.floor(a.y); y <= Math.floor(b.y + 0.01); y++) need.set(x + ',' + y, await demTile(x, y));
  const px = (X, Y) => { const h = need.get(Math.floor(X / 256) + ',' + Math.floor(Y / 256)); return h ? h[(Y & 255) * 256 + (X & 255)] : null; };
  const at = (lat, lon) => { const m = merc(lat, lon, Z), X = m.x * 256 - 0.5, Y = m.y * 256 - 0.5, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, q = [px(i, j), px(i + 1, j), px(i, j + 1), px(i + 1, j + 1)], ok = q.find((n) => n !== null); if (ok === undefined) return null; const [p, r, s, t] = q.map((n) => n ?? ok); return (p * (1 - u) + r * u) * (1 - v) + (s * (1 - u) + t * u) * v; };
  const H = new Float32Array((N + 1) ** 2), pos = [], uv = [], idx = []; let got = false;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const lat = sw.lat + GRID.dLat * j / N, lon = sw.lon + GRID.dLon * i / N, h = at(lat, lon); if (h !== null) got = true; const y = H[j * (N + 1) + i] = h === null ? 45 : h - BASE, p = geo.toMeters(lat, lon); pos.push(p.x - tile.origin.x, y, p.z - tile.origin.z); uv.push(i / N, j / N); }
  if (!got) flatGround = true;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * (N + 1) + i; idx.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1); }
  const p0 = geo.toMeters(sw.lat, sw.lon), p1 = geo.toMeters(sw.lat + GRID.dLat, sw.lon + GRID.dLon);
  tile.height = (x, z) => { const u = Math.max(0, Math.min(N - 1e-6, (x - p0.x) / (p1.x - p0.x) * N)), v = Math.max(0, Math.min(N - 1e-6, (z - p0.z) / (p1.z - p0.z) * N)), i = Math.floor(u), j = Math.floor(v), k = j * (N + 1) + i, f = u - i, g = v - j; return f + g < 1 ? H[k] + f * (H[k + 1] - H[k]) + g * (H[k + N + 1] - H[k]) : H[k + N + 2] + (1 - f) * (H[k + N + 1] - H[k + N + 2]) + (1 - g) * (H[k + 1] - H[k + N + 2]); }; // the same triangles we draw
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: 0x5f6b4e, roughness: 1 }); tile.ground = new THREE.Mesh(g, mat); tile.ground.receiveShadow = !LOW; tile.ground.userData = { own: true, ground: true, sw };
  if(nasaMode) nasaDrape(tile.ground);
  drape(tile.ground, sw); // the photo arrives when it arrives
  // Water (Howard, 2026-12-27: "travel all waterways"): the tile's Census hydrography floated
  // at the level the terrain gives it. Areal outlines are true widths; named streams are
  // ribbons at the map's stated widths. A stream whose middle sits inside an areal outline
  // is the same water twice — the outline wins. Levels land on the features for the boat.
  tile.waterMesh = null;
  if ((tile.water?.length || tile.streams?.length) && tile.height) {
    const grp = new THREE.Group(), wm = new THREE.MeshStandardMaterial({ color: 0x2e5f7a, roughness: 0.3, metalness: 0.05, transparent: true, opacity: 0.93 });
    const levelAt = (pts) => { let lo = Infinity; for (const p of pts) { const h = tile.height(p.x, p.z); if (h !== null && h < lo) lo = h; } return lo === Infinity ? null : lo + 0.25; };
    for (const w of tile.water || []) {
      const y = levelAt(w.pts); if (y === null || w.pts.length < 3) continue; w.level = y;
      const shape = w.pts.map((p) => new THREE.Vector2(p.x - tile.origin.x, p.z - tile.origin.z)), faces = THREE.ShapeUtils.triangulateShape(shape, []), pos = [];
      for (const p of shape) pos.push(p.x, y, p.y);
      const idx = []; for (const f of faces) idx.push(f[0], f[1], f[2]);
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setIndex(idx); gg.computeVertexNormals();
      const m = new THREE.Mesh(gg, wm); m.renderOrder = 1; grp.add(m);
    }
    for (const s of tile.streams || []) {
      const mid = s.pts[Math.floor(s.pts.length / 2)], hit = mid && waterAt(tile, mid.x, mid.z);
      if (hit && hit.width === undefined) continue; // an areal outline already draws this water
      const pos = [], idx = [];
      s.pts.forEach((p, i) => {
        const q = s.pts[Math.min(i + 1, s.pts.length - 1)], o = s.pts[Math.max(i - 1, 0)], dx = q.x - o.x, dz = q.z - o.z, L = Math.hypot(dx, dz) || 1, nx = -dz / L * s.width / 2, nz = dx / L * s.width / 2, h = tile.height(p.x, p.z);
        const y = (h === null ? (s.level ?? 0) : h) + 0.25; if (i === Math.floor(s.pts.length / 2)) s.level = y;
        pos.push(p.x - tile.origin.x - nx, y, p.z - tile.origin.z - nz, p.x - tile.origin.x + nx, y, p.z - tile.origin.z + nz);
        if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
      });
      if (s.level === null || s.level === undefined) continue;
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setIndex(idx); gg.computeVertexNormals();
      const m = new THREE.Mesh(gg, wm); m.renderOrder = 1; grp.add(m);
    }
    if (grp.children.length) tile.waterMesh = grp;
  }
}
// The photo service has nothing past zoom 16, so every quality level asks for 16.
async function drape(ground, sw) {
  const z = 16, S = LOW ? 512 : 1024, a = merc(sw.lat + GRID.dLat, sw.lon, z), b = merc(sw.lat, sw.lon + GRID.dLon, z), c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), jobs = []; let any = 0;
  for (let x = Math.floor(a.x); x <= Math.floor(b.x); x++) for (let y = Math.floor(a.y); y <= Math.floor(b.y); y++) jobs.push(picture(IMAGERY_URL.replace('{z}', z).replace('{y}', y).replace('{x}', x)).then((img) => { if (!img) return; any++; const kx = S / (b.x - a.x), ky = S / (b.y - a.y); g.drawImage(img, (x - a.x) * kx, (y - a.y) * ky, kx + 0.7, ky + 0.7); }));
  await Promise.all(jobs); if (ground.userData.disposed || any < jobs.length) return; // a photo with holes is worse than plain ground
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; ground.userData.photo = t; shade(ground);
}
async function nasaDrape(ground) {
  const u=ground.userData;if(u.disposed||u.nasa||u.nasaPending)return;
  const {lat,lon}=u.sw, rect=cropRect(lat,lon,lat+GRID.dLat,lon+GRID.dLon);if(!rect)return;
  u.nasaPending=true;const img=await loadRelief();u.nasaPending=false;if(!img||u.disposed)return;
  const c=document.createElement('canvas');c.width=c.height=64;c.getContext('2d').drawImage(img,...rect,0,0,64,64);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;u.nasa=t;shade(ground);
}
function shade(ground) { const m=ground.material,u=ground.userData; m.map=(nasaMode&&u.nasa)||(photos&&(u.sharp||u.photo))||null; m.color.set(m.map?0xffffff:0x5f6b4e);m.needsUpdate=true; }
function setNasa(on) { nasaMode=on;if(on)looks('drawn');scene.traverse(o=>{if(o.userData.ground){shade(o);if(on)nasaDrape(o);}});$('credit').textContent=KC_CREDIT+' · Hills and aerial photos: USGS.'+(on?' NASA regional historical texture: coarse reference, not street imagery.':' Roofs, porches, colors and street widths are ours.');return on; }

/* ---------------- city ---------------- */
const materials = mapMaterials(kcMaterials(night, { line: new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.8 }) }), { low: LOW, anisotropy: renderer.capabilities.getMaxAnisotropy() }); for (const k of ['road', 'walk', 'line', 'white']) { materials[k].polygonOffset = true; materials[k].polygonOffsetFactor = materials[k].polygonOffsetUnits = k === 'road' ? -2 : k === 'walk' ? -1 : -4; }
const city = new LiveCity(scene, geo, { materials, ring: LOW ? 2 : 3, prepare, shadows: !LOW, detail: true, step: 14, lift: 0.22, surfaceUV: (l, k, o) => materials[k].map ? mapSurfaceUV(l, k, o) : null, mapFoliage: LOW ? 1 : 2 });
const ground = (x, z) => { const t = city.tileOf(x, z), e = city.live.get(t.c + ',' + t.r); return e?.tile.height ? e.tile.height(x, z) : null; };
/** The water under a point: { level, name } or null. Boats float on exactly this. */
const waterSurfaceAt = (x, z) => { const t = city.tileOf(x, z), e = city.live.get(t.c + ',' + t.r); if (!e) return null; const w = waterAt(e.tile, x, z); return w && w.level !== null && w.level !== undefined ? { level: w.level, name: w.name } : null; };
/** The nearest launchable water to a point: a spot inside a drawn water feature, on a loaded tile. */
function findWater(x, z) {
  let best = null;
  for (const t of city.near(x, z, 1200)) for (const w of [...(t.water || []), ...(t.streams || [])]) {
    if (w.level === null || w.level === undefined || !w.pts.length) continue;
    const cx = w.pts.reduce((a, p) => a + p.x, 0) / w.pts.length, cz = w.pts.reduce((a, p) => a + p.z, 0) / w.pts.length;
    const tries = [[cx, cz], ...w.pts.map((p) => [p.x + (cx - p.x) * 0.3, p.z + (cz - p.z) * 0.3])];
    for (const [px, pz] of tries) { if (waterAt(t, px, pz) !== w) continue; const d = Math.hypot(px - x, pz - z); if (!best || d < best.d) best = { x: px, z: pz, level: w.level, name: w.name, d }; break; }
  }
  return best;
}
// Real roofs and sharp ground from the state's six-inch aerial photos, on the squares around you. Off until someone asks for it on a building's card.
const roofs = new RoofPhotos(city, { ring: 1, size: LOW ? 1000 : 2000, anisotropy: renderer.capabilities.getMaxAnisotropy(), calm: still, corners: (t) => { const s = tileSW(t.c, t.r); return { sw: geo.toMeters(s.lat, s.lon), ne: geo.toMeters(s.lat + GRID.dLat, s.lon + GRID.dLon) }; },
  onGround: (g, tex) => { if (!g) return; g.userData.sharp = tex; shade(g); } }); roofs.show(false);
const setSurfaceLOD = createSurfaceLOD(materials);
function updateSurfaceLOD() {
  // Tiles are about 435 × 445 m here; conservative half-span keeps detail
  // on the near side of neighbouring tiles. Hysteresis avoids edge thrashing.
  const above = Math.max(0, camera.position.y - (ground(camera.position.x, camera.position.z) ?? cam.y));
  const range = LOW ? 100 : 180;
  for (const {tile,group} of city.live.values()) {
    if (!group) continue;
    const dx = Math.max(0, Math.abs(camera.position.x-tile.origin.x)-230);
    const dz = Math.max(0, Math.abs(camera.position.z-tile.origin.z)-230);
    const near = Math.hypot(dx,dz,above) < range + (group.userData.surfaceDetail ? 35 : 0);
    setSurfaceLOD(group, near);
  }
}

const furniture = new StreetFurniture(scene, city, { corners: LOW ? 4 : 8, numbers: LOW ? 10 : 26, height: (x, z) => ground(x, z) ?? 0 });

const people = new StreetPeople(scene, city, { max: LOW ? 70 : 260, reach: LOW ? 100 : 170, height: (x, z) => ground(x, z) ?? cam.y, step: 0.21 });
const dash = new Dash(scene, city, { ground: (x, z) => ground(x, z), say: (t) => say(t) });
const airNPC = new KCAirNPCs(scene, geo.toMeters(DISTRICTS[0].lat, DISTRICTS[0].lon), {low: LOW});
const airport = airportScenery(scene, geo, BASE);
// Howard Rice Aerospace (Howard, 2026-12-28: the Flight School, updated and moved into the living
// world): the company layer at all four fields — KMKC keeps kmkc-airport's runways and gains only
// the company layer; the other three fields take the full field — and the school's own hangar at
// each field, the school's single home in that city: desk, boards, and the apron the classes fly from.
safeFeature('Howard Rice Aerospace company scenery', () => { for (const ap of [airportByField('KMKC'), airportByField('KCPS'), airportByField('KPWK'), airportByField('KPWA')]) companyAirportScenery(scene, geo, BASE, ap, { fullField: ap.field.id !== 'KMKC' }); });
const fsAircraft = new AircraftMemory();
const flightSchoolSets = { colliders: [] };
const flightSchoolHangars = {};
safeFeature('Flight School hangars', () => { for (const cityId of ['kcmo', 'stl', 'chicago', 'okc']) {
  const ap = airportByCity(cityId);
  const board = lessonBoard(ap, circuitFor(cityId), instructorFor(cityId), 'calm');
  const fleet = fsAircraft.fleetBoard(cityId);
  const h = buildFlightSchoolHangar(scene, geo, ap, { base: BASE,
    parked: fleet.filter((f) => f.flyable).slice(0, 4).map((f) => ({ tail: f.tail })),
    boards: { lessonLines: board.lines.slice(1), fleetLines: fleet.map((f) => `${f.tail} ${f.make} ${f.model} — ${f.hours} h${f.flyable ? '' : ' · GAP (named, not flown)'}`), tierLines: ['First Circuit → Cross-City → Night → Weather', 'Sign-offs live in the student logbook at the desk.'] } });
  flightSchoolHangars[cityId] = h; flightSchoolSets.colliders.push(...h.colliders);
} });
const airportTraffic = new AirportTrafficView(scene,geo,BASE,{onPhase:phase=>{
  const b=$('kmkc-demo-btn');b.textContent='SIM airport · '+phase.toLowerCase().replaceAll('_',' ');
  b.title='Fictional airport traffic: '+phase;
}});
const kmkcScenarios = new KmkcScenarioLayer();
const simkit = new KC3DSimKit(); // barbershop, works yard, rec swim, courthouse — one citizenry, one standing
mountStandingPanel($('simkit-panel'), simkit);
safeFeature('SimKit standing panel', () => { const b = $('simkit-btn'); if (b) b.addEventListener('click', () => { const p = $('simkit-panel'); const opening = p.hidden; p.hidden = !opening; b.setAttribute('aria-pressed', String(opening)); }); });
function setAirportTraffic(on){
  airportTraffic.setEnabled(on);
  if(on) { kmkcScenarios.focusAtc(0); simkit.ambience.next(); } // open the fictional tower frequency on its first scenario; the ambience breathes beside the deck
  const b=$('kmkc-demo-btn');b.setAttribute('aria-pressed',String(on));b.textContent=on?'SIM airport · ready':'SIM airport traffic';
}
const transportAudio=new TransportAudio({onStatus:t=>{$('transport-sound-btn').title=t;$('transport-sound-btn').textContent=t;}});
const statusButton=(id,base)=>(t)=>{const b=$(id);b.title=t;b.textContent=t==='Observed traffic off'||t==='Rail off'?base:t;b.setAttribute('aria-label',base+' — '+t);};
const observedAir = new ObservedAirView(scene,geo,BASE,{low:LOW,onStatus:statusButton('observed-air-btn','Observed aircraft')});
const observedRail = new KCRailView(scene,geo,ground,{low:LOW,onStatus:statusButton('observed-rail-btn','Observed streetcars')});
const traffic = new Traffic(scene, city, { max: LOW ? 16 : 40, reach: LOW ? 180 : 260, height: (x, z) => ground(x, z), night, fleet: () => dash.society?.citizens.filter((c) => c.at === 'fleet').length || 0 });
const shops = new ShopsView(scene, city, { ground: (x, z) => ground(x, z) });
const souls = new SoulsView(scene, city, { ground: (x, z) => ground(x, z), say: (t) => say(t), goTo: (lat, lon, label) => go(lat, lon, label), low: LOW, enter: (id) => enterHome(id) });
const signs = new CitySigns(scene, city, { ground: (x, z) => ground(x, z), camera, low: LOW });
// Homes for sale (tools/homes): a yard sign out front, a price tag from above, and the whole list by address.
const homes = new HomeSigns(scene, { geo, ground: (x, z) => ground(x, z), max: LOW ? 8 : 16, when: new Promise((ok) => { const up = () => (city.live.size ? ok() : setTimeout(up, 400)); up(); }), road: (x, z) => { const n = nearestOnStreets(city.near(x, z, 90).flatMap((t) => t.streets.filter((s) => s.cls <= 3)), x, z); return n && { x: n.x, z: n.z, d: n.d, width: n.street.width }; } });
/** The building a listing stands on: the one its point is in, or the one whose walls come within 9 m of it. */
function buildingAt(all, x, z) { const on = all.find((b) => holds(b.pts, x, z)); if (on) return on; let best = null, bd = 9; for (const b of all) { if (Math.abs(b.pts[0].x - x) > 120 || Math.abs(b.pts[0].z - z) > 120) continue; const c = centre(b), d = Math.min(Math.hypot(c.x - x, c.z - z), ...b.pts.map((p) => Math.hypot(p.x - x, p.z - z))); if (d < bd) { bd = d; best = b; } } return best; }
const homeBuilding = (h) => buildingAt(city.near(h.x, h.z, 40).flatMap((t) => t.buildings), h.x, h.z);
// The front photo of a home for sale settles on its real house as you come up to it.
const homePhotos = new HomePhotos(scene, { signs: homes, camera, building: homeBuilding, road: homes.road, ground: (x, z) => ground(x, z), night, calm: still, max: LOW ? 2 : 4, offset: (b) => (b.kind === 1 ? 2 : 0.35) });
let homesPanel = null, homeView = null; // homeView: turn to the front of this house once its photo is placed
function showHomes(on = $('homes-panel').hidden) { $('homes-panel').hidden = !on; $('homes-btn').setAttribute('aria-pressed', on); if (on) { dash.toggle(false); souls.toggle(false); third.show(false); player.show(false); tour.show(false); $('card').hidden = true; homesPanel?.refresh(); } }
function goHome(h) { if (cam.mode === 'ride' || cam.mode === 'drive') setMode('orbit'); if (innerWidth <= 720) showHomes(false); if (cam.mode === 'orbit') { cam.dist = 150; cam.pitch = 0.7; } homePhotos.show(h); homeView = h.photos.length ? h : null; go(h.lat, h.lon, h.address + ' \u00b7 ' + money(h.price)); }
homes.ready.then((feed) => {
  if (!feed.homes.length) return; $('homes-btn').hidden = false; const top = document.createElement('div'), title = document.createElement('h2'), shut = document.createElement('button'), body = document.createElement('div');
  top.className = 'homes-top'; title.textContent = 'Homes for sale'; shut.type = 'button'; shut.textContent = 'Close'; shut.addEventListener('click', () => showHomes(false)); top.append(title, shut); $('homes-panel').append(top, body);
  homesPanel = homesList(body, feed, { go: goHome, inside: (h) => walkInside(h), from: () => geo.toLatLon(cam.x, cam.z) }); $('homes-btn').addEventListener('click', () => showHomes());
  for (const id of ['dash-btn', 'souls-btn', 'third-btn', 'tour-btn', 'music-btn']) $(id).addEventListener('click', () => showHomes(false));
  const mine = feed.homes.find((h) => h.id === params.get('home')); if (mine) { goHome(mine); if (params.get('inside') === '1' && mine.rooms.length) walkInside(mine); } else if (params.get('tab') === 'homes') showHomes(true);
});
const honk = new HonkCorner(scene, camera, { canvas: renderer.domElement, geo, near: (x, z, r) => city.near(x, z, r), ground: (x, z) => ground(x, z), signs });
const third = new DistrictPanel(document.getElementById('third'), { scene, geo, ground: (x, z) => ground(x, z), go: (lat, lon, label) => {if(cam.mode==='ride'||cam.mode==='drive')setMode('orbit');return go(lat, lon, label);}, low: LOW, where: () => geo.toLatLon(cam.x, cam.z), base: () => cam.y });
const player = new Player(document.getElementById('player'));
const hallNav = document.createElement('button'), hallPlay = document.createElement('button'), hallSound = document.createElement('button');
for (const b of [hallNav,hallPlay,hallSound]) b.type='button';
hallNav.textContent='City Hall video';hallNav.id='city-hall-video-btn';
hallPlay.id='city-hall-play';hallPlay.hidden=true;
hallSound.id='city-hall-sound';hallSound.hidden=true;
$('places').append(hallNav,hallPlay,hallSound);
const hall = new CityHallBillboard(scene,{geo,city,ground,camera,calm:still,playButton:hallPlay,soundButton:hallSound});
hallNav.hidden=!hall.enabled;
const mapNav = document.createElement('button'), mapPlay = document.createElement('button'), mapLink = document.createElement('a');
mapNav.type=mapPlay.type='button';mapNav.textContent=WORLD_MAP.name;mapNav.id='world-map-btn';mapPlay.id='world-map-play';mapPlay.hidden=true;
mapLink.id='world-map-link';mapLink.target='_blank';mapLink.rel='noopener noreferrer';mapLink.hidden=true;
$('places').append(mapNav,mapLink,mapPlay);
const worldMap = new WorldMapBillboard(scene,{geo,city,ground,camera,calm:still,signs,navButton:mapNav,playButton:mapPlay,linkButton:mapLink});
let focusMap=false;
mapNav.addEventListener('click',()=>{ if(!worldMap.enabled)return; setMode('orbit');focusHall=false;focusMap=true;go(WORLD_MAP.lat,WORLD_MAP.lon,WORLD_MAP.name); });
let focusHall=false;
hallNav.addEventListener('click',()=>{
  if(!hall.enabled)return;
  setMode('orbit');focusMap=false;focusHall=true;go(CITY_HALL.lat,CITY_HALL.lon,CITY_HALL.name);
});

const worldSets = buildWorldSets(scene, geo, { shadows: !LOW }); // St. Louis + corridor set pieces: Arch, Old Courthouse, Busch, Union Station, the bridge, Mizzou Columns
const expansionSets = buildExpansionSets(scene, geo, { shadows: !LOW }); // Chicago + Oklahoma set pieces: Willis Tower, the Hancock, Devon Tower, the Keeper, the Driller and the rest
const us66Sets = buildUs66Sets(scene, geo, { shadows: !LOW });
const howidianChurch = buildHowidianChurch(scene, geo, { shadows: !LOW }); // Branch Howidian Church (Howard, 2026-12-28): his sanctuary module seated at E 18th & Prospect, charter at the lectern // Route 66 set pieces: the Santa Monica Pier and its End of the Trail sign, Cadillac Ranch, the Blue Swallow, the Blue Hole, San Felipe de Neri, the Wigwam teepees, Flagstaff's depot, Kingman's Powerhouse and locomotive
const precinctHQ = buildPrecinctHQ(scene, geo, { shadows: !LOW }); // KCPD Headquarters (Howard, 2026-12-28): the precinct HQ at Locust & E 12th — ON THE BEAT dispatch origin, the Chief's office over the door
const truthLogistics = new TruthLogisticsLayer(scene, { ground: (x, z) => ground(x, z), toMeters: (lat, lon) => geo.toMeters(lat, lon), toLatLon: (x, z) => geo.toLatLon(x, z), say: (t) => say(t), go: (lat, lon, label) => go(lat, lon, label), switchVehicle: (k) => switchVehicle(k), openDesk: () => { const d = $('companies'); if (!d.open) { clearInput(); d.showModal(); } } });
truthLogistics.buildDesk(document.querySelector('[data-truth-desk]'));
const blocked = (x, z, R) => { for (const t of city.near(x, z, 30)) for (const c of t.colliders || []) { const qx = Math.max(c.minX, Math.min(x, c.maxX)), qz = Math.max(c.minZ, Math.min(z, c.maxZ)); if (Math.hypot(x - qx, z - qz) < R) return true; } for (const c of [...worldSets.colliders, ...expansionSets.colliders, ...us66Sets.colliders, ...howidianChurch.colliders, ...precinctHQ.colliders, ...flightSchoolSets.colliders, ...truthLogistics.colliders]) { const qx = Math.max(c.minX, Math.min(x, c.maxX)), qz = Math.max(c.minZ, Math.min(z, c.maxZ)); if (Math.hypot(x - qx, z - qz) < R) return true; } return false; };
const drive = new Drive(scene, { ground: (x, z) => ground(x, z), blocked, cars: () => traffic.cars, surface: (x, z, spec) => groundResponse(city, x, z, spec) });
/* ---------------- Law Enforcement Engine (Howard, 2026-12-28) ----------------
   Engine core: kc-law-enforcement-engine.js · world side: kc-police.js ·
   officers: kc-police-roster.js (Howard's edit file) · laws: kc-municipal-laws.js.
   The combined MEMBERS / RECORD / COURT drawer (kc-enforcement-ui.js) is fed by
   the same MEMBERS set as the Members tab — one members surface, two doors. */
let hudStreet = '';
const drawerMembers = () => MEMBERS.map((m) => ({ name: m.name, role: m.tier }));
const enforcementUI = new EnforcementUI({
  onCitationClosed: () => police.releaseStop(),
  onOpenCourt: () => enforcementUI.openDrawer(police.record, drawerMembers()),
  onPay: (id) => { const r = police.pay(id); say(r.ok ? `Ticket ${id} paid — ${r.ticket.fine} play credits. Balance ${police.balance} cr.` : `Payment refused: ${r.reason}.`); enforcementUI.refreshDrawer(police.record, drawerMembers()); },
  onCourtAction: (id, plea) => { const r = police.court(id, plea); if (r.ok) say(r.ticket.status === 'DISMISSED' ? `Court: ${id} dismissed.` : `Court: ${id} — ${r.ticket.status.toLowerCase()}, fine now ${r.ticket.fine} play credits.`); else say(`Court: ${r.reason}.`); enforcementUI.refreshDrawer(police.record, drawerMembers()); },
});
let masterMuted = (() => { try { return JSON.parse(localStorage.getItem('bb-sexchun8-v1') || '{}').on === false; } catch { return false; } })();
addEventListener('blueback-radio-power', (e) => { masterMuted = !e.detail?.on; });
const police = new Police(scene, { ground: (x, z) => ground(x, z), traffic, toMeters: (lat, lon) => geo.toMeters(lat, lon), toLatLon: (x, z) => geo.toLatLon(x, z), hooks: {
  say: (t) => say(t),
  isMasterMuted: () => masterMuted,
  onBanner: (t) => enforcementUI.showBanner(t),
  onPullOver: (officer) => enforcementUI.showPullOver(officer),
  onCitation: (c) => { enforcementUI.hidePullOver(); enforcementUI.showCitation(c); try { fileOffenseCopy(c); } catch { /* the offense copy never gates a citation */ } },
  onEscaped: () => enforcementUI.hidePullOver(),
} });
$('record-btn').addEventListener('click', () => { clearInput(); enforcementUI.openDrawer(police.record, drawerMembers()); });
/* ---------------- Blueback Marinas desk (connection pass, 2026-12-29) ----------------
   The marinas' service front: pick a riverfront, travel, launch on arrival. */
const marinasDesk = createMarinasDesk({ go: (lat, lon, label) => go(lat, lon, label), setMode: (m) => setMode(m), say: (t) => say(t), playerLatLon: () => geo.toLatLon(cam.x, cam.z) });
/* ---------------- The Living Code (connection pass, 2026-12-29) ----------------
   The instituted KCMO Code, readable at the Clerk's counter in City Hall. */
const livingCodePanel = createLivingCodePanel({ member: () => { try { const port = window.BBMemberIdentity && window.BBMemberIdentity.portraitFor ? window.BBMemberIdentity.portraitFor('card') : null; return port && port.memberId ? { displayName: port.displayName, tier: 'BETA' } : null; } catch { return null; } } });
/* ---------------- ON THE BEAT (Premium Feature Agent, 2026-12-29) ----------------
   Howard's Assignment #1 + the queued Career Ladder and Dispatch Callouts,
   as three MEMBERS offerings. Guarded by safeFeature like every optional
   feature since the 2026-12-28 prevention build: a failure here can never
   kill the city. Play credits only; free-roam driving is never gated. */
let onTheBeat = null;
safeFeature('ON THE BEAT patrol game', () => {
  onTheBeat = createOnTheBeat({
    police,
    say: (t) => say(t),
    player: () => drive.state,
    driving: () => cam.mode === 'drive',
    trafficCars: () => traffic.cars,
    jurisdictionOf: (x, z) => police.jurisdictionOf(x, z),
    grantCredits: (n) => { police.balance += n; try { localStorage.setItem('kc3d-play-credits-v1', String(police.balance)); } catch { /* in-memory */ } },
    beginUnit: (roster) => { drive.useSpec({ name: roster.vehicleId, kind: 'suv', color: 0x14181f, accel: 6, top: 36, steer: 0.5 }); if (cam.mode === 'drive') drive.enter(drive.state.x, drive.state.z, drive.state.yaw); },
    endUnit: () => { drive.useSpec(null); if (cam.mode === 'drive') drive.enter(drive.state.x, drive.state.z, drive.state.yaw); },
    goToJurisdiction: (jid) => { const a = police.anchorPts[jid]; if (a) { const ll = geo.toLatLon(a.x, a.z); go(ll.lat, ll.lon, jid).then(() => { if (cam.mode !== 'drive') setMode('drive'); }); } },
  });
});

const cam = { mode: 'orbit', x: 0, z: 0, y: 45, dist: 420, yaw: 0.5, pitch: 0.75, px: 0, py: 120, pz: 0, vy: 0 };
// The Apex 300: Fly mode pilots it from behind. It lands on streets, yards and roofs, and buildings stop it.
const ship = buildCraft(), craft = new DuctedCraft().withTrack(new KernelTrack({ mass: 1450, msl0: BASE })), look = { yaw: 0, pitch: 0 }; // flies on the aerospace kernel (kc-flight.js)
 ship.visible = false; scene.add(ship); if (!LOW) ship.traverse((o) => { if (o.isMesh) o.castShadow = !o.material.transparent; });
// The balloon (Howard, 2026-12-27: "Add hot air balloon as transportation next to fly"):
// striped envelope, wicker basket, a burner flame that shows while Space is held.
const balloonMesh = (() => {
  const g = new THREE.Group(), c = document.createElement('canvas'); c.width = 512; c.height = 256; const x2 = c.getContext('2d'), cols = ['#b3392e', '#f2f0e6', '#274b73', '#f2f0e6', '#d9a441', '#f2f0e6'];
  for (let i = 0; i < 12; i++) { x2.fillStyle = cols[i % cols.length]; x2.fillRect(Math.floor(i * 512 / 12), 0, Math.ceil(512 / 12) + 1, 256); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const env = new THREE.Mesh(new THREE.SphereGeometry(10.5, 28, 20), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 })); env.scale.set(1, 1.12, 1); env.position.y = 14.5; env.castShadow = !LOW; g.add(env);
  const basket = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.7, 2.4), new THREE.MeshStandardMaterial({ color: 0x8a6b42, roughness: 0.95 })); basket.position.y = 0.85; g.add(basket);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.7, 10), new THREE.MeshStandardMaterial({ color: 0xff7b2f, emissive: 0xff5a00, emissiveIntensity: 2.4, transparent: true, opacity: 0.9 })); flame.position.y = 3.6; flame.visible = false; flame.name = 'flame'; g.add(flame);
  const lineMat = new THREE.LineBasicMaterial({ color: 0x22242a });
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(sx * 0.95, 1.7, sz * 0.95), new THREE.Vector3(sx * 3.6, 6.4, sz * 3.6)]), lineMat));
  return g;
})();
balloonMesh.visible = false; scene.add(balloonMesh);
let balloon = null, balloonWasLanded = true;
// The rental runabout for the waterways (Howard, 2026-12-27: boat rental, all waterways).
const boatMesh = (() => {
  const g = new THREE.Group(), hullM = new THREE.MeshStandardMaterial({ color: 0xf2f0e6, roughness: 0.45 }), goldM = new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.5 }), darkM = new THREE.MeshStandardMaterial({ color: 0x1c2733, roughness: 0.3, metalness: 0.3 });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.8, 5.4), hullM); hull.position.y = 0.42; g.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.32, 2.3, 4), hullM); bow.rotation.set(Math.PI / 2, Math.PI / 4, 0); bow.scale.set(1, 1, 0.36); bow.position.set(0, 0.42, 3.75); g.add(bow);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.18, 5.44), goldM); stripe.position.y = 0.68; g.add(stripe);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.62, 1.7), darkM); cabin.position.set(0, 1.05, -0.5); g.add(cabin);
  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 0.35), darkM); motor.position.set(0, 0.75, -2.85); g.add(motor);
  g.traverse((o) => { if (o.isMesh) o.castShadow = !LOW; });
  return g;
})();
boatMesh.visible = false; scene.add(boatMesh);
let boat = null, boatWasBeached = false;
// The hovercraft (Howard, 2026-12-27: one of the trip rides): a skirted hull, a cabin
// and a lift fan. It rides the surface the boat floats on and the ground the cars
// drive on, and crosses between them — see stepHover in kc-trip-routes.js.
const hoverMesh = (() => {
  const g = new THREE.Group(), hullM = new THREE.MeshStandardMaterial({ color: 0x274b73, roughness: 0.5 }), skirtM = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.95 }), goldM = new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.5 }), darkM = new THREE.MeshStandardMaterial({ color: 0x1c2733, roughness: 0.3, metalness: 0.3 }), chromeM = new THREE.MeshStandardMaterial({ color: 0xb9c2cc, roughness: 0.3, metalness: 0.7 });
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.6, 7.0), skirtM); skirt.position.y = 0.3; g.add(skirt);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.65, 6.2), hullM); hull.position.y = 0.92; g.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.62, 2.2, 4), hullM); bow.rotation.set(Math.PI / 2, Math.PI / 4, 0); bow.scale.set(1, 1, 0.4); bow.position.set(0, 0.92, 4.0); g.add(bow);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.34, 0.16, 6.24), goldM); stripe.position.y = 1.12; g.add(stripe);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 2.2), darkM); cabin.position.set(0, 1.65, -0.3); g.add(cabin);
  const duct = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.62, 18, 1, true), darkM); duct.position.set(0, 1.8, -2.5); g.add(duct);
  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.1, 12), chromeM); fan.position.set(0, 1.8, -2.5); fan.name = 'fan'; g.add(fan);
  for (const sx of [-1, 1]) { const rud = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.5), darkM); rud.position.set(sx * 0.55, 1.65, -3.2); g.add(rud); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = !LOW; });
  return g;
})();
hoverMesh.visible = false; scene.add(hoverMesh);
let hover = null, hoverWasBumped = false;
const hoverSurface = (x, z) => { const w = waterSurfaceAt(x, z); if (w) return { y: w.level, kind: 'water' }; const g = ground(x, z); return g === null ? null : { y: g, kind: 'land' }; };
// The 18-wheeler's two pieces. The tractor is built per Drive entry (spec.build);
// the trailer is one mesh of its own, swung on the kingpin by stepTrailer.
function buildSemiTractor() {
  const g = new THREE.Group(), blue = new THREE.MeshStandardMaterial({ color: 0x1f4e79, roughness: 0.35, metalness: 0.3 }), dark = new THREE.MeshStandardMaterial({ color: 0x14181f, roughness: 0.6 }), chrome = new THREE.MeshStandardMaterial({ color: 0xb9c2cc, roughness: 0.25, metalness: 0.8 }), glass = new THREE.MeshStandardMaterial({ color: 0x0d1420, roughness: 0.12, metalness: 0.5 }), tyre = new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.95 });
  const box = (w, h, d, x, y, z, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = !LOW; g.add(q); return q; };
  box(2.0, 0.5, 8.8, 0, 0.85, -0.5, dark);          // chassis, reaching back to the fifth wheel
  box(2.3, 1.05, 2.3, 0, 1.2, 2.7, blue);           // hood
  box(2.34, 0.5, 0.3, 0, 0.75, 3.95, chrome);       // bumper
  box(2.45, 1.75, 1.8, 0, 1.95, 0.55, blue);        // cab
  box(2.3, 0.75, 1.5, 0, 2.35, 0.55, glass);        // windshield band
  box(2.4, 1.9, 1.6, 0, 2.0, -1.35, blue);          // sleeper
  box(2.5, 0.12, 1.1, 0, 1.02, -4.55, dark);        // fifth-wheel plate
  for (const sx of [-1, 1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.6, 8), chrome); st.position.set(sx * 1.18, 2.4, -0.6); st.castShadow = !LOW; g.add(st); }
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.9, 12), chrome); tank.rotation.x = Math.PI / 2; tank.position.set(-1.05, 0.72, 0.4); g.add(tank);
  const wheel = (x, z) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.42, 14), tyre); w.rotation.z = Math.PI / 2; w.position.set(x, 0.52, z); w.castShadow = !LOW; g.add(w); };
  for (const sx of [-1.02, 1.02]) { wheel(sx, 2.95); wheel(sx, -2.7); wheel(sx, -3.85); }
  return g;
}
const trailerMesh = (() => {
  const g = new THREE.Group(), white = new THREE.MeshStandardMaterial({ color: 0xf2f0e6, roughness: 0.5 }), goldM = new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.5 }), dark = new THREE.MeshStandardMaterial({ color: 0x14181f, roughness: 0.6 }), tyre = new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.95 }), red = new THREE.MeshStandardMaterial({ color: 0xa31616, roughness: 0.4 });
  const box = (w, h, d, x, y, z, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = !LOW; g.add(q); return q; };
  const mid = -(SEMI.trailerLen / 2) + 1.1; // the box overhangs the kingpin a step forward, like a real 53-footer
  box(2.59, 2.85, SEMI.trailerLen, 0, 2.5, mid, white);
  box(2.61, 0.3, SEMI.trailerLen, 0, 1.45, mid, goldM);
  const wheel = (x, z) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.42, 14), tyre); w.rotation.z = Math.PI / 2; w.position.set(x, 0.52, z); w.castShadow = !LOW; g.add(w); };
  for (const sx of [-1.05, 1.05]) { wheel(sx, -SEMI.trailerAxleBack - 0.7); wheel(sx, -SEMI.trailerAxleBack + 0.7); box(0.18, 1.0, 0.18, sx * 0.85, 0.5, -2.4, dark); }
  for (const sx of [-1, 1]) box(0.3, 0.18, 0.06, sx * 1.0, 1.1, -SEMI.trailerLen + 1.08, red);
  return g;
})();
trailerMesh.visible = false; scene.add(trailerMesh);
let trailer = null, semiFolded = false, semiWarnAt = 0;
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Semis belong on the big roads: on a local or service street (class 4–5) the rig is
// capped to a crawl and the driver is told, once in a while, to ease back. Nothing
// crashes and nothing is walled off — a nudge, in the corridor package's spirit.
function semiRoadCheck(st, now) {
  const streets = city.near(st.x, st.z, 70).flatMap((t) => t.streets);
  if (!streets.length) return;
  const n = nearestOnStreets(streets, st.x, st.z);
  if (!n || n.d > n.street.width / 2 + 1.5 || n.street.cls < 4) return;
  if (st.v > 11) drive.state.v = 11;
  if (now - semiWarnAt > 20000) { semiWarnAt = now; say('This street is no road for an 18-wheeler — it belongs on interstates and highways. Ease back to the big road; the gold route keeps you legal.'); }
}
/* ---------------- directional trips: routes drawn on the map, ridden in the chosen vehicle ---------------- */
let tripRoute = null, tripVehicle = TRIP_VEHICLES[0], tripPts = [], tripGeo = null, routeGroup = null, tripHint = 0, tripMile = 0, tripNode = 0, tripDone = false, tripStop = 0;
const specFor = (v) => (v.key === 'semi' ? { ...v, build: buildSemiTractor } : v);
function buildRouteView(route) {
  routeGroup = new THREE.Group();
  tripPts = route.spine.map((p) => { const m = geo.toMeters(p.lat, p.lon); return { x: m.x, z: m.z, mile: p.mile }; });
  const n = tripPts.length;
  tripGeo = new THREE.BufferGeometry();
  tripGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3));
  tripGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3));
  const idx = [];
  for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  tripGeo.setIndex(idx);
  const mesh = new THREE.Mesh(tripGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, fog: false, depthWrite: false, side: THREE.DoubleSide }));
  mesh.renderOrder = 4; mesh.frustumCulled = false;
  routeGroup.add(mesh);
  for (const node of route.nodes) {
    const p = geo.toMeters(node.lat, node.lon), y = (ground(p.x, p.z) ?? cam.y) + 14;
    const pin = new THREE.Mesh(new THREE.OctahedronGeometry(6), new THREE.MeshBasicMaterial({ color: 0xf5b942, fog: false }));
    pin.position.set(p.x, y, p.z); pin.renderOrder = 5; routeGroup.add(pin);
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, sizeAttenuation: false, fog: false })); s.scale.set(0.3, 0.075, 1); s.renderOrder = 10; s.position.set(p.x, y + 16, p.z);
    const x2 = c.getContext('2d'); x2.font = '650 44px system-ui, sans-serif'; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.lineWidth = 10; x2.lineJoin = 'round'; x2.strokeStyle = 'rgba(11,15,24,.92)';
    const label = node.atMile ? `${node.name} · ${formatMiles(node.atMile)} mi` : `${node.name} · start`;
    x2.strokeText(label, 256, 64, 500); x2.fillStyle = '#fff'; x2.fillText(label, 256, 64, 500); t.needsUpdate = true;
    routeGroup.add(s);
  }
  scene.add(routeGroup);
  layoutRoute(true);
}
function layoutRoute(colorsToo) {
  if (!tripGeo) return;
  const pos = tripGeo.attributes.position.array;
  let lastY = null;
  for (let i = 0; i < tripPts.length; i++) {
    const p = tripPts[i], q = tripPts[Math.min(i + 1, tripPts.length - 1)], o = tripPts[Math.max(i - 1, 0)];
    let dx = q.x - o.x, dz = q.z - o.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const g = ground(p.x, p.z); if (g !== null) lastY = g;
    const y = (lastY ?? cam.y) + 1.6;
    pos[i * 6] = p.x - dz * 4; pos[i * 6 + 1] = y; pos[i * 6 + 2] = p.z + dx * 4;
    pos[i * 6 + 3] = p.x + dz * 4; pos[i * 6 + 4] = y; pos[i * 6 + 5] = p.z - dx * 4;
  }
  tripGeo.attributes.position.needsUpdate = true;
  if (colorsToo) paintRouteColors();
}
function paintRouteColors() {
  if (!tripGeo) return;
  const col = tripGeo.attributes.color.array;
  for (let i = 0; i < tripPts.length; i++) {
    const c = tripPts[i].mile <= tripMile ? [0.38, 0.46, 0.6] : [1.0, 0.71, 0.24]; // driven slate, ahead gold
    col.set([...c, ...c], i * 6);
  }
  tripGeo.attributes.color.needsUpdate = true;
}
function refreshRouteHeights() { // the ribbon settles onto real ground as tiles stream in around the driver
  if (!tripGeo) return;
  const pos = tripGeo.attributes.position.array;
  for (let i = 0; i < tripPts.length; i++) {
    const p = tripPts[i];
    if (Math.abs(p.x - cam.x) > 2500 || Math.abs(p.z - cam.z) > 2500) continue;
    const g = ground(p.x, p.z); if (g === null) continue;
    pos[i * 6 + 1] = g + 1.6; pos[i * 6 + 4] = g + 1.6;
  }
  tripGeo.attributes.position.needsUpdate = true;
}
function updateTripProgress() {
  if (!tripRoute) return;
  const ll = geo.toLatLon(cam.x, cam.z), p = routeMileAt(tripRoute, ll.lat, ll.lon, tripHint);
  if (p.distM < 2500) {
    tripHint = p.index;
    if (p.mile > tripMile) { tripMile = p.mile; paintRouteColors(); }
    while (tripNode < tripRoute.nodes.length - 1 && tripRoute.nodes[tripNode + 1].atMile <= tripMile + 0.25) {
      tripNode++;
      const node = tripRoute.nodes[tripNode];
      if (tripNode === tripRoute.nodes.length - 1) { if (!tripDone) { tripDone = true; say(tripRoute.endLine || `${tripRoute.name} — complete: ${formatMiles(tripRoute.totalMiles)} miles. The gold line stays drawn until you end the trip in the Trip menu.`); } }
      else { const next = tripRoute.legs[tripNode]; say(`${node.name} — leg ${tripNode} of ${tripRoute.legs.length} done. Next: ${next.roads} to ${next.to.name}, ${formatMiles(next.miles)} mi.`); }
    }
    if (tripRoute.stops) { // a route with town stops (Route 66) names every town it reaches, not just its leg ends — a town that ends a leg already got the leg's own word
      while (tripStop < tripRoute.stops.length - 1 && tripRoute.stops[tripStop + 1].atMile <= tripMile + 0.25) {
        tripStop++;
        const s = tripRoute.stops[tripStop];
        if (tripStop < tripRoute.stops.length - 1 && Math.abs(s.atMile - tripRoute.nodes[tripNode].atMile) > 0.01) say(`Route 66 · ${s.name}, ${s.state} — mile ${formatMiles(tripMile)} of ${formatMiles(tripRoute.totalMiles)}.`);
      }
    }
    refreshRouteHeights();
  }
  if (cam.mode === 'drive' || cam.mode === 'hover') {
    const legI = Math.min(tripNode, tripRoute.legs.length - 1), leg = tripRoute.legs[legI], remain = Math.max(0, tripRoute.nodes[legI + 1].atMile - tripMile);
    $('flight').hidden = false;
    const nextStop = tripRoute.stops && tripRoute.stops[tripStop + 1], lastStop = tripRoute.stops && tripRoute.stops[tripRoute.stops.length - 1];
    $('flight').textContent = `${tripRoute.name.split(' — ')[0]} · leg ${legI + 1} of ${tripRoute.legs.length} · ${formatMiles(remain)} mi to ${leg.to.name} · ${tripVehicle.name}` + (nextStop ? ` · ${nextStop.name} in ${formatMiles(Math.max(0, nextStop.atMile - tripMile))} mi · ${formatMiles(Math.max(0, tripRoute.totalMiles - tripMile))} mi to ${lastStop.name}` : '');
  }
}
function enterTripVehicle() {
  if (tripVehicle.hover) { if (cam.mode !== 'hover') setMode('hover'); return; }
  drive.useSpec(specFor(tripVehicle));
  $('garage').textContent = tripVehicle.name;
  if (cam.mode === 'drive') drive.enter(drive.state.x, drive.state.z, drive.state.yaw);
  else setMode('drive');
}
function switchVehicle(key) {
  tripVehicle = vehicleByKey(key);
  for (const b of document.querySelectorAll('[data-trip-vehicles] button')) b.setAttribute('aria-pressed', String(b.dataset.key === tripVehicle.key));
  renderTripPanel();
  if (cam.mode === 'hover' && !tripVehicle.hover) { // a road vehicle needs a road under it
    const n = nearestOnStreets(city.near(cam.px, cam.pz, 300).flatMap((t) => t.streets.filter((q) => q.cls <= 5)), cam.px, cam.pz);
    if (!n) { say(`The ${tripVehicle.name} is picked, but there's no road under the hovercraft here — ride to shore or a street first, then switch.`); return; }
  }
  if (tripRoute || cam.mode === 'drive' || cam.mode === 'hover') { enterTripVehicle(); say(`Switched to the ${tripVehicle.name} — right where you are. ${tripVehicle.controls}.`); }
  else say(`Your ride for the next trip: the ${tripVehicle.name} — ${tripVehicle.sub}.`);
}
function startRoute(route) {
  if (!route) return;
  endRoute(true);
  tripRoute = route; tripHint = 0; tripMile = 0; tripNode = 0; tripDone = false; tripStop = 0;
  buildRouteView(route);
  renderTripPanel();
  go(route.start.lat, route.start.lon, route.start.label).then(() => {
    enterTripVehicle();
    say(`${route.name} — ${formatMiles(route.totalMiles)} mi, drawn on the map in gold. You're in the ${tripVehicle.name}: ${tripVehicle.controls}.`);
  });
}
function endRoute(silent = false) {
  if (routeGroup) { scene.remove(routeGroup); routeGroup.traverse((o) => { o.geometry?.dispose?.(); if (o.material) { o.material.map?.dispose?.(); o.material.dispose?.(); } }); routeGroup = null; }
  tripRoute = null; tripGeo = null; tripPts = [];
  if (cam.mode === 'drive') $('flight').hidden = true;
  renderTripPanel();
  if (!silent) say('Trip cleared — the gold line is off the map.');
}
function renderTripPanel() {
  const sec = $('trip').querySelector('[data-trip-active]');
  if (!sec) return;
  if (!tripRoute) { sec.hidden = true; sec.replaceChildren(); return; }
  sec.hidden = false;
  const h = document.createElement('h3'); h.textContent = 'On the road — ' + tripRoute.name;
  const ul = document.createElement('ul');
  for (const l of tripRoute.legs) { const li = document.createElement('li'); li.textContent = `${l.from.name} → ${l.to.name} · ${l.roads} · ${l.miles.toFixed(1)} mi`; ul.append(li); }
  const total = document.createElement('p'); total.className = 'trip-total'; total.textContent = `Total ${tripRoute.totalMiles.toFixed(1)} mi`;
  const ride = document.createElement('p'); ride.textContent = `Riding: ${tripVehicle.name} — ${tripVehicle.sub}. ${tripVehicle.controls}.`;
  const sw = document.createElement('div'); sw.className = 'sites';
  for (const v of TRIP_VEHICLES) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Switch to ' + v.name; b.addEventListener('click', () => switchVehicle(v.key)); sw.append(b); }
  const end = document.createElement('div'); end.className = 'sites';
  const eb = document.createElement('button'); eb.type = 'button'; eb.textContent = 'End trip — clear the route'; eb.addEventListener('click', () => endRoute());
  end.append(eb);
  sec.replaceChildren(h, ul, total, ride, sw, end);
}
let floorY = 0;
const solids = (x, z, r) => city.near(x, z, r).flatMap((t) => t.colliders || []).filter((c) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r);
const landing = (x, z) => { let g = ground(x, z); if (g === null) g = floorY; for (const c of solids(x, z, 0.5)) if (c.maxY <= craft.y + 1.2) g = Math.max(g, c.maxY); return g; }; // street, or the roof under you
const wall = (x, y, z) => solids(x, z, 1.9).some((c) => y - 0.9 < c.maxY - 0.4 && y > (c.minY ?? 0) - 2);
const tour = new Tour(document.getElementById('tour'), { scene, camera, cam, geo, city, low: LOW, drive, garage: GARAGE, ground: (x, z) => ground(x, z), wall: (x, y, z) => wall(x, y, z), craft: () => craft, say: (t) => say(t), setMode: (m) => setMode(m), go: (lat, lon, label) => go(lat, lon, label), onMap: (x, z) => { const g = geo.toLatLon(x, z), t = tileAt(g.lat, g.lon); return onGrid(t.c, t.r); } });
function board(x, z, yaw, up) { floorY = ground(x, z) ?? cam.y; Object.assign(craft, new DuctedCraft(x, floorY + up, z, yaw)); craft.track.place(craft.x, craft.y, craft.z, 0, 0, 0, Math.PI - yaw); craft.landed = false; look.yaw = 0; look.pitch = 0; }
const names = Array.from({ length: LOW ? 9 : 16 }, () => { const c = document.createElement('canvas'); c.width = 512; c.height = 72; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, sizeAttenuation: false, fog: false })); s.scale.set(0.21, 0.0295, 1); s.renderOrder = 9; s.visible = false; scene.add(s); return { c, t, s, text: '' }; });
function streetNames() {
  const on = cam.mode !== 'walk' && cam.dist < 1100, x = cam.x, z = cam.z, best = new Map();
  if (on) for (const t of city.near(x, z, Math.min(420, cam.dist * 0.8))) for (const s of t.streets) if (s.cls <= 3) { const n = nearestOnStreets([s], x, z), o = best.get(s.name); if (n && n.d < cam.dist * 0.75 && (!o || n.d < o.d)) best.set(s.name, { ...n, big: s.arterial }); }
  const used = [], list = [];
  for (const [text, n] of [...best].sort((a, b) => b[1].big - a[1].big || a[1].d - b[1].d)) { // slide along the street until the label has room
    for (const k of [0, 60, -60, 120, -120]) { const q = { x: n.x + n.dx * k * cam.dist / 420, z: n.z + n.dz * k * cam.dist / 420 }; if (used.every((u) => Math.abs(u.x - q.x) + Math.abs(u.z - q.z) * 2 > cam.dist * 0.24)) { used.push(q); list.push({ text, ...q }); break; } }
    if (list.length === names.length) break;
  }
  names.forEach((p, i) => { const n = list[i]; p.s.visible = !!n; if (!n) return; p.s.position.set(n.x, (ground(n.x, n.z) ?? cam.y) + 9, n.z); if (p.text === n.text) return; p.text = n.text; const c = p.c.getContext('2d'); c.clearRect(0, 0, 512, 72); c.font = '650 40px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 9; c.lineJoin = 'round'; c.strokeStyle = 'rgba(11,15,24,.92)'; c.strokeText(n.text, 256, 38, 490); c.fillStyle = '#fff'; c.fillText(n.text, 256, 38, 490); p.t.needsUpdate = true; });
}

/* ---------------- the Railroad (kc-railroad.js) ----------------
   Loads nothing until someone opens it. Track settles on the same terrain tiles the ground uses. */
async function railHeights(arc) {
  const spots = Array.from({ length: arc.n + 1 }, (_, i) => { const g = geo.toLatLon(arc.X[i], arc.Z[i]), m = merc(g.lat, g.lon, Z); return { k: Math.floor(m.x) + ',' + Math.floor(m.y), i: (Math.floor(m.y * 256) & 255) * 256 + (Math.floor(m.x * 256) & 255) }; }), got = new Map();
  await Promise.all([...new Set(spots.map((s) => s.k))].map(async (k) => got.set(k, await demTile(...k.split(',').map(Number))))); let last = null;
  return Float64Array.from(spots, (s) => { const h = got.get(s.k); if (h) last = h[s.i] - BASE; return h ? last : last ?? 45; });
}
let railroad = null;
safeFeature('Railroad', () => {
  railroad = new Railroad(scene, { geo, camera, low: LOW, ground: (x, z) => ground(x, z), heights: railHeights, say: (t) => say(t), weather: () => (kcSky?.state?.weather?.ok && kcSky.state.kind) || 'clear', dusk: () => TIMES[time][6],
    goTo: (s) => { if (cam.mode !== 'orbit') setMode('orbit'); return go(s.lat, s.lon, s.name); },
    enter: () => { setMode('rail'); cam.yaw = 0; cam.pitch = 0; },
    leave: (p) => { if (cam.mode !== 'rail') return; if (p) { cam.px = cam.x = p.x; cam.pz = cam.z = p.z; } setMode('orbit'); } });
  railroad.where = () => ({ x: cam.x, z: cam.z }); railroad.onLook = () => { cam.yaw = 0; cam.pitch = 0; };
  railroad.onOpen = (on) => { $('railroad-btn').setAttribute('aria-pressed', String(on)); if (on) { clearInput(); $('card').hidden = true; } };
  $('railroad-btn').addEventListener('click', () => railroad.open());
  // Train keys come first while driving, so E brakes instead of opening a door and digits never jump across the city.
  addEventListener('keydown', (e) => { if (cam.mode !== 'rail' || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey || e.code === 'Tab' || e.code === 'Enter') return; if (e.code === 'Space' && e.target.tagName === 'BUTTON') return; e.stopImmediatePropagation(); if (e.repeat ? /^(Key[WSE]|Arrow(Up|Down))$/.test(e.code) && railroad.key(e.code) : railroad.key(e.code)) e.preventDefault(); }, true);
  addEventListener('keyup', (e) => { if (e.code === 'Space') railroad?.horn(false); if (/^Arrow(Up|Down)$/.test(e.code) && railroad) railroad.stride = 0; }); addEventListener('blur', () => { if (railroad) { railroad.horn(false); railroad.stride = 0; } }); document.addEventListener('visibilitychange', () => { if (!railroad) return; if (document.hidden) railroad.sound.stop(); else if (railroad.riding) railroad.sound.start(); });
});
/** The train's turn in the frame. A fault puts the railroad away; the city carries on. */
function railStep(dt, x, z) { if (!railroad?.active) return; try { railroad.update(dt, x, z, cam.mode); } catch (e) { const r = railroad; railroad = null; kcFeatureErrors.push('Railroad frame: ' + (e?.message || e)); console.error('[kc-3d] railroad stopped, city continues', e); r.group.visible = false; r.hud.hidden = r.more.hidden = r.map.hidden = r.panel.hidden = true; if (r.cab) r.cab.visible = false; r.sound.stop(); document.body.classList.remove('rr-on', 'rr-map'); if (cam.mode === 'rail') setMode('orbit'); say('The railroad had a problem and closed. The city is fine.'); } }

/* ---------------- getting around ---------------- */
const V3 = new THREE.Vector3(), keys = new Set(), touchKeys = new Map(), pressed = k => { if (keys.has(k)) return true; for (const code of touchKeys.values()) if (code === k) return true; return false; }, say = (t) => { $('say').textContent = t; };
function setMode(m) {
  if (m === cam.mode && m !== 'ride') return; const from = cam.mode; cam.mode = m; if (from === 'rail' && railroad?.riding) railroad.exit(); if (m !== 'ride') { tour.leave(true); if (from === 'ride') cam.pitch = 0; } touchKeys.clear();
  for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === m);
  city.setRing(m === 'fly' ? (LOW ? 3 : 4) : (LOW ? 2 : 3)); // Perf pass 2026-12-28 (ported to flight build in the 2026-12-28 boot repair): Fly streams a wider window than the ground modes, so its look-ahead fits inside it.
  if (m === 'orbit') { drive.leave(); cam.x = cam.px; cam.z = cam.pz; cam.dist = 260; cam.pitch = 0.75; }
  else {
    if (from === 'orbit') { cam.px = cam.x; cam.pz = cam.z; }
    if (m === 'drive') { const n = nearestOnStreets(city.near(cam.px, cam.pz, 300).flatMap((t) => t.streets.filter((q) => q.cls <= 5)), cam.px, cam.pz); const x = n ? n.x - n.dz * n.street.width / 4 : cam.px, z = n ? n.z + n.dx * n.street.width / 4 : cam.pz; drive.enter(x, z, n ? Math.atan2(n.dx, n.dz) : cam.yaw + Math.PI); say(`Driving ${drive.spec.mine && !drive.spec.small ? '' : 'the '}${drive.spec.name}. ${drive.spec.controls || 'W/S gas and brake, A/D steer, Space hand brake.'}`); } // every road class the map serves (1–5: interstates to service roads) starts a drive — Howard's all-roads rule, 2026-12-27; driving itself was never class-locked
    else drive.leave();
    if (m === 'walk') { const n = nearestOnStreets(city.near(cam.px, cam.pz, 250).flatMap((t) => t.streets.filter((s) => s.cls === 3)), cam.px, cam.pz); if (n) { cam.px = n.x; cam.pz = n.z; if (from === 'orbit') cam.yaw = Math.atan2(-n.dx, -n.dz); } cam.pitch = 0; cam.vy = 0; cam.py = (ground(cam.px, cam.pz) ?? cam.y) + 1.75; }
    else if (m === 'fly') { cam.pitch = -0.3; board(cam.px, cam.pz, cam.yaw + Math.PI, from === 'walk' ? 30 : 110); }
    else if (m === 'balloon') { balloon = newBalloon(cam.px, cam.pz); balloonWasLanded = true; say('Balloon — hold Space to fire the burner and climb, C to vent and come down. The wind does the driving; altitude is your steering, the higher layers run faster and veer. Land on open ground or a flat roof.'); }
    else if (m === 'boat') {
      const spot = findWater(cam.px, cam.pz);
      if (!spot) { say('No water in sight yet — boats launch on the rivers and lakes. The Missouri River runs past River Market; the Mississippi is at St. Louis.'); return setMode('orbit'); }
      boat = newBoat(spot.x, spot.z, spot.level, cam.yaw + Math.PI); boatWasBeached = false; cam.px = spot.x; cam.pz = spot.z;
      say(`On the ${spot.name || 'water'} — W/S throttle, A/D rudder. Shores stop the boat; bridge decks pass overhead.`);
    }
    else if (m === 'hover') {
      const s = hoverSurface(cam.px, cam.pz);
      if (!s) { say('No ground or water loaded here yet — a hovercraft launches where the map is in. Try any street or the riverfront.'); return setMode('orbit'); }
      hover = newHover(cam.px, cam.pz, cam.yaw + Math.PI); hoverWasBumped = false;
      say('Hovercraft — W/S throttle, A/D rudder. It rides its cushion over land and water alike: shores are a doorway, not a wall. Buildings still stop it.');
    }
  }
  $('paraglider-btn').setAttribute('aria-pressed',String(m==='ride'&&tour.mode==='glide')); ship.visible = m === 'fly'; balloonMesh.visible = m === 'balloon'; boatMesh.visible = m === 'boat'; hoverMesh.visible = m === 'hover'; if (m !== 'drive') trailerMesh.visible = false; $('flight').hidden = !['fly', 'balloon', 'boat', 'hover'].includes(m) && !(tripRoute && m === 'drive'); for (const b of document.querySelectorAll('#pad [data-for]')) b.hidden = !b.dataset.for.split(' ').includes(m);
  const action = document.querySelector('#pad [data-k=Space]');
  action.textContent = m === 'drive' ? 'BRAKE' : m === 'walk' ? 'JUMP' : m === 'balloon' ? 'BURN' : m === 'ride' && tour.mode === 'glide' ? 'MOTOR' : 'UP';
  action.setAttribute('aria-label', m === 'drive' ? 'Hand brake' : m === 'walk' ? 'Jump' : m === 'balloon' ? 'Fire the burner' : m === 'ride' && tour.mode === 'glide' ? 'Paraglider motor' : 'Up');
  const speed = document.querySelector('#pad [data-k=ShiftLeft]'); speed.textContent = m === 'walk' ? 'RUN' : 'JET'; speed.setAttribute('aria-label', m === 'walk' ? 'Run' : 'Jets');
  const wing = m === 'ride' && tour.mode === 'glide'; if (wing) for (const b of document.querySelectorAll('#pad [data-for]')) b.hidden = !/fly/.test(b.dataset.for) || b.dataset.k === 'ShiftLeft'; $('pad').hidden = !(LOW && m !== 'orbit' && (m !== 'ride' || wing));
  $('keys').textContent = m === 'ride' ? (tour.mode === 'glide' ? 'A/D turn · Space motor · W speed bar · C brakes · drag to look around' : 'Drag to look around · Get off whenever you like') : m === 'drive' ? 'W/S gas and brake · A/D steer · Space hand brake · tap the car name for another car' : m === 'orbit' ? 'Drag to move · scroll to zoom · right-drag to turn · click a building' : m === 'fly' ? 'W/S thrust · A/D turn · Q/E slide · Space up · C down and land · Shift jets (300 mph) · drag to look around' : m === 'balloon' ? 'Hold Space to burn and climb · C to vent and descend · the wind drives — change altitude to change direction' : m === 'boat' ? 'W/S throttle · A/D rudder · shores beach the boat — S reverses off' : m === 'hover' ? 'W/S throttle · A/D rudder · rides over land and water — buildings still stop it' : 'WASD to walk · drag to look · Shift to run · Space to jump';
}
async function go(lat, lon, label) {
  const t = tileAt(lat, lon); if (!onGrid(t.c, t.r)) return say('That is outside the map.');
  const before = geo.toLatLon(cam.x, cam.z); if (cityAt(before.lat, before.lon) !== cityAt(lat, lon) && cam.mode !== 'orbit') setMode('orbit'); // a jump between cities starts from the air, never mid-drive
  say('Loading ' + label + '…'); $('card').hidden = true; const p = geo.toMeters(lat, lon);
  cam.x = cam.px = p.x; cam.z = cam.pz = p.z; if (cam.mode === 'orbit') cam.dist = Math.min(cam.dist, 420); city.at = null;
  const tile = await city.store.load(t.c, t.r); if (!tile) return say(label + ' did not load. Check your connection and try again.');
  const next = new URL(location.href); next.searchParams.set('at', lat.toFixed(5) + ',' + lon.toFixed(5)); history.replaceState(null, '', next.pathname + next.search + next.hash);
  const wait = () => { const y = ground(p.x, p.z); if (y === null) return cam.x === p.x || cam.px === p.x ? setTimeout(wait, 120) : 0; cam.y = y; if (cam.mode === 'walk') cam.py = y + 1.75; else if (cam.mode === 'fly') board(p.x, p.z, craft.yaw, 90); else if (cam.mode === 'balloon') balloon = newBalloon(p.x, p.z); else if (cam.mode === 'boat') { const spot = findWater(p.x, p.z); if (spot) { boat = newBoat(spot.x, spot.z, spot.level, boat ? boat.yaw : 0); cam.px = spot.x; cam.pz = spot.z; } else setMode('orbit'); } else if (cam.mode === 'hover') { const s = hoverSurface(p.x, p.z); if (s) { hover = newHover(p.x, p.z, hover ? hover.yaw : 0); cam.px = p.x; cam.pz = p.z; } else setMode('orbit'); } say(label + (flatGround ? ' · hills unavailable right now' : '') + (tile.missing.length ? ' · no ' + tile.missing.join(' or ') + ' right now' : '')); }; wait();
}
/* ---------------- Desk spawn (Howard, 2026-12-29 17:45 CST) ----------------
   "After member makes selection spawn them to the desk not in the air - the
   experience should take them to their requested adventure directly and it
   should be ready to go." + "When they get there immediately grant access
   to the feature." A member selection lands the player GROUNDED, on foot,
   a few metres in front of the service point and facing it; the feature is
   live on arrival - no intermediate gate, unlock, queue or confirmation. */
function spawnAtDesk(lat, lon, label) {
  const d = geo.toMeters(lat, lon);
  const sx = d.x, sz = d.z + 8;
  const s = geo.toLatLon(sx, sz);
  const face = () => { cam.yaw = Math.atan2(-(d.x - sx), -(d.z - sz)); };
  go(s.lat, s.lon, label).then(() => { if (cam.mode !== 'walk') setMode('walk'); face(); }).catch(() => {});
  if (cam.mode === 'walk') face();
}
for (const [i, d] of [...DISTRICTS, ...CORRIDOR_TOWNS, ...STL_DISTRICTS, ...I55_TOWNS, ...CHI_DISTRICTS, ...I35_TOWNS, ...WICHITA_DISTRICTS, ...OKC_DISTRICTS, ...I44_TOWNS, ...TULSA_DISTRICTS, ...US66_STOPS].entries()) { const b = document.createElement('button'); b.textContent = d.name; b.addEventListener('click', () => go(d.lat, d.lon, d.name)); b.dataset.i = i; $('places').append(b); }
{ const b = document.createElement('button'); b.textContent = HOWIDIAN_CHURCH.name; b.addEventListener('click', () => go(HOWIDIAN_CHURCH.lat, HOWIDIAN_CHURCH.lon, HOWIDIAN_CHURCH.name)); $('places').append(b); } // Branch Howidian Church (Howard, 2026-12-28): the sanctuary joins Places beside the districts
for (const h of Object.values(FLIGHT_SCHOOL_HANGARS)) { const b = document.createElement('button'); b.textContent = h.name; b.addEventListener('click', () => go(h.lat, h.lon, h.name)); $('places').append(b); } // Flight School hangars (Howard, 2026-12-28): each city's school home joins Places
{ const b = document.createElement('button'); b.textContent = PRECINCT_HQ.name; b.addEventListener('click', () => go(PRECINCT_HQ.lat, PRECINCT_HQ.lon, PRECINCT_HQ.name)); $('places').append(b); } // KCPD Headquarters (Howard, 2026-12-28): the HQ joins Places beside the church
// Companies (Howard, 2026-12-27): "Both these go in the same menu." The living map's two companies —
// Truth Logistics (trucking) and Howard Rice Aerospace (flight school) — share the one Companies
// dialog; neither gets a menu of its own. Anchors are the company builds' own placement records
// (truth-logistics-data.js hub anchors; howard-rice-aerospace.js field anchors), all on the map
// since the Chicago/Oklahoma extension. When their layers land, their surfaces hang off this
// same menu.
const COMPANIES = [
  { name: 'Truth Logistics', desk: '[data-truth-desk]', blurb: 'Trucking — 200 Freightliners in Truth livery (singles, doubles and triples) running I-35, I-70, I-55 and I-44 between the four terminals.', sites: [
    { label: 'HQ — Oklahoma City', go: 'Truth Logistics HQ — Oklahoma City', lat: 35.4089, lon: -97.46649 },
    { label: 'Kansas City hub — Fairfax', go: 'Truth Logistics — Kansas City hub', lat: 39.14911, lon: -94.60868 },
    { label: 'St. Louis hub — Earth City', go: 'Truth Logistics — St. Louis hub', lat: 38.77830, lon: -90.47853 },
    { label: 'Chicago hub — Joliet', go: 'Truth Logistics — Chicago hub', lat: 41.4910, lon: -88.1527 } ] },
  { name: 'Howard Rice Aerospace', desk: '#fs-desk-heading', blurb: 'Flight school — hands-on pilot lessons on the Discovery Flight stack, with instructor citizens at every field.', sites: [
    { label: 'KMKC — Wheeler Downtown, Kansas City', go: 'Howard Rice Aerospace — KMKC Wheeler Downtown', lat: 39.1232, lon: -94.5928 },
    { label: 'KCPS — St. Louis Downtown (Cahokia)', go: 'Howard Rice Aerospace — KCPS St. Louis Downtown', lat: 38.5706, lon: -90.1017 },
    { label: 'KPWK — Chicago Executive (Wheeling)', go: 'Howard Rice Aerospace — KPWK Chicago Executive', lat: 42.1142, lon: -87.9015 },
    { label: 'KPWA — Wiley Post, Oklahoma City', go: 'Howard Rice Aerospace — KPWA Wiley Post', lat: 35.5344, lon: -97.6472 } ] },
];
safeFeature('Companies menu', () => {
  const body = $('companies').querySelector('[data-companies-body]');
  for (const co of COMPANIES) {
    const h = document.createElement('h3'); h.textContent = co.name;
    const p = document.createElement('p'); p.textContent = co.blurb;
    const sites = document.createElement('div'); sites.className = 'sites';
    for (const s of co.sites) { const b = document.createElement('button'); b.type = 'button'; b.textContent = s.label; b.addEventListener('click', () => { $('companies').close(); spawnAtDesk(s.lat, s.lon, s.go); const d = $('companies'); if (!d.open) { clearInput(); d.showModal(); } const tgt = co.desk ? document.querySelector(co.desk) : null; if (tgt) tgt.scrollIntoView({ block: 'start' }); }); sites.append(b); }
    body.append(h, p, sites);
  }
});
// The Flight School desk (Howard, 2026-12-28): the school's own entry in this same menu — no forked
// school anywhere. The desk is the booking module's service on the player's local profile (play
// credits only), the logbook is the student's ONE book across all four schools, and the doors all
// route to the hangar: booking activation travels to the booking's own field and its hangar, where
// the instructor waits; the hands-on lesson itself flies on the Discovery Flight surface.
safeFeature('Flight School desk', () => {
  const body = $('companies').querySelector('[data-companies-body]');
  const hraDesk = new AerospaceBookingService();
  const fsLogbook = new FlightSchoolLogbook();
  const PLAYER = 'local-player';
  const h = document.createElement('h3'); h.id = 'fs-desk-heading'; h.textContent = SCHOOL_ENTRY.name + ' — ' + SCHOOL_ENTRY.operator;
  const p = document.createElement('p'); p.textContent = SCHOOL_ENTRY.blurb + ' ' + SCHOOL_ENTRY.facts.join(' · ');
  body.append(h, p);
  // Connection pass (2026-12-29): choose your instructor + the narrated preflight
  // briefing, at the desk. The voice is Ziggy's recorded narration
  // (flight-school-narration.js, clips under narration/flight-school/); every call
  // is guarded - a missing clip can never break the desk.
  const narrate = (id) => { try { fsNarrate(id); } catch { /* voice is garnish, never a gate */ } };
  const bench = document.createElement('div'); bench.className = 'sites';
  const benchHead = document.createElement('button'); benchHead.type = 'button'; benchHead.textContent = 'Choose your instructor — hear how it works';
  benchHead.addEventListener('click', () => narrate('fs-choose'));
  bench.append(benchHead);
  const greetLine = document.createElement('p');
  const chosenKey = 'bb_flight_school_instructor_v1';
  let chosenIns = null; try { chosenIns = localStorage.getItem(chosenKey); } catch { /* private mode */ }
  for (const cityId of ['kcmo', 'stl', 'chicago', 'okc']) {
    const ins = INSTRUCTORS[cityId]; if (!ins) continue;
    const b = document.createElement('button'); b.type = 'button';
    b.textContent = ins.name + ' — ' + ins.title + (chosenIns === cityId ? ' · your instructor' : '');
    b.addEventListener('click', () => { try { localStorage.setItem(chosenKey, cityId); } catch { /* private mode */ } greetLine.textContent = ins.greeting; narrate('fs-meet-' + cityId); });
    bench.append(b);
  }
  body.append(bench, greetLine);
  const FS_STATIONS = { 'prop': 'Propeller', 'cowl': 'Cowl & engine', 'wing-l': 'Left wing', 'tire': 'Tire', 'sump': 'Fuel sump', 'tail': 'Tail & rudder', 'runup-mags': 'Runup — magnetos', 'controls-free': 'Controls free & correct' };
  const brief = document.createElement('div'); brief.className = 'sites';
  const briefHead = document.createElement('button'); briefHead.type = 'button'; briefHead.textContent = 'Preflight briefing — the walk-around, told as stories';
  const briefList = document.createElement('div'); briefList.hidden = true;
  briefHead.addEventListener('click', () => { briefList.hidden = !briefList.hidden; });
  for (const t2 of PREFLIGHT_TEACHING) {
    const row = document.createElement('div'); row.className = 'sites';
    const story = document.createElement('button'); story.type = 'button'; story.textContent = (FS_STATIONS[t2.id] || t2.id) + ' — the story';
    story.addEventListener('click', () => narrate('fs-teach-' + t2.id));
    const short = document.createElement('button'); short.type = 'button'; short.textContent = (FS_STATIONS[t2.id] || t2.id) + ' — short version';
    short.addEventListener('click', () => narrate('fs-teach-' + t2.id + '-short'));
    row.append(story, short); briefList.append(row);
  }
  brief.append(briefHead, briefList);
  body.append(brief);
  const out = document.createElement('div'); out.className = 'sites';
  const line = (t) => { out.replaceChildren(); const d = document.createElement('p'); d.textContent = t; out.append(d); };
  const bookAt = (ap) => {
    try {
      const today = new Date().toISOString().slice(0, 10);
      let slot = hraDesk.slotsFor(ap.field.id, today).find((s) => !s.past && s.seatsLeft > 0);
      let date = today;
      if (!slot) { date = new Date(Date.now() + 86400000).toISOString().slice(0, 10); slot = hraDesk.slotsFor(ap.field.id, date).find((s) => s.seatsLeft > 0); }
      if (!slot) return line('No instructor free at ' + ap.field.id + ' today or tomorrow — the board is honest, try again later.');
      const b = hraDesk.bookLesson({ playerId: PLAYER, fieldId: ap.field.id, model: '172 Skyhawk', date, time: slot.time });
      line(`Booked: ${b.tail} at ${ap.field.id}, ${date} ${slot.time} — ${b.cost} play credits. Balance ${hraDesk.profile(PLAYER).credits}. Fly it from My flights & logbook.`);
    } catch (e) { line(e.message); }
  };
  const rentAt = (ap) => {
    try {
      const r = hraDesk.rentPlane({ playerId: PLAYER, fieldId: ap.field.id, model: '172 Skyhawk', hours: 2 });
      const plan = planRentalSelection(r);
      $('companies').close(); go(plan.travel.lat, plan.travel.lon, plan.travel.label);
      say(plan.launch.experience + ' — ' + r.tail + ' is yours for 2 hours. All airspace is open to it; return at any company field.');
    } catch (e) { line(e.message); }
  };
  const myFlights = () => {
    out.replaceChildren();
    const prof = hraDesk.profile(PLAYER), sum = fsLogbook.summary(PLAYER);
    if (sum.signOffs > 0 && !myFlights._signoffNarrated) { myFlights._signoffNarrated = true; narrate('fs-signoff'); }
    try {
      const port = window.BBMemberIdentity && window.BBMemberIdentity.portraitFor ? window.BBMemberIdentity.portraitFor('pilot') : null;
      if (port && port.hasPhoto) {
        const img = document.createElement('img'); img.src = port.photoDataUrl; img.alt = port.label || 'Pilot portrait';
        img.style.cssText = 'width:64px;height:64px;object-fit:cover;border-radius:50%;border:2px solid #c9a227;';
        const cap = document.createElement('p'); cap.textContent = (port.displayName || 'Member pilot') + ' — your face on the logbook, the way it rides your pilot logbook card.';
        out.append(img, cap);
      }
    } catch { /* identity is garnish, never a gate */ }
    const head = document.createElement('p');
    head.textContent = `Play credits: ${prof.credits} · Logbook: ${sum.lessonsFlown} lessons, ${sum.signOffs} sign-offs, ${sum.hours} h · Tiers: ${sum.tiers.map((t) => t.name).join(', ') || 'none yet'} · Open classes: ${sum.unlockedClasses.join(', ')}`;
    out.append(head);
    for (const b of prof.bookings.filter((x) => x.status === 'booked')) {
      const row = document.createElement('div'); row.className = 'sites';
      const fly = document.createElement('button'); fly.type = 'button'; fly.textContent = `Fly — lesson at ${b.field}, ${b.date} ${b.time}, ${b.tail}`;
      fly.addEventListener('click', () => { const plan = planBookingActivation(b); $('companies').close(); spawnAtDesk(plan.travel.lat, plan.travel.lon, plan.travel.label); say('Your lesson at ' + plan.travel.field + ' — ' + b.tail + ', instructor waiting at the hangar. The hands-on lesson flies on the Discovery Flight surface.'); narrate('fs-takeoff'); });
      const cancel = document.createElement('button'); cancel.type = 'button'; cancel.textContent = 'Cancel — full refund';
      cancel.addEventListener('click', () => { try { hraDesk.cancelBooking(PLAYER, b.id); myFlights(); } catch (e) { line(e.message); } });
      row.append(fly, cancel); out.append(row);
    }
    for (const r of prof.rentals.filter((x) => x.status === 'rented')) {
      const row = document.createElement('div'); row.className = 'sites';
      const ret = document.createElement('button'); ret.type = 'button'; ret.textContent = `Return ${r.tail} (${r.field})`;
      ret.addEventListener('click', () => { try { hraDesk.returnRental(PLAYER, r.id); myFlights(); } catch (e) { line(e.message); } });
      row.append(ret); out.append(row);
    }
    const mine = fsAircraft.personalFor(PLAYER);
    const ph = document.createElement('p');
    ph.textContent = mine.length ? 'Your aircraft: ' + mine.map((m) => `${m.tail} ${m.make} ${m.model} at ${m.homeCityId.toUpperCase()} — ${m.board.hours} h, ${m.board.openSquawks.length} open write-ups`).join(' · ') : 'Personal aircraft: none yet. Lessons fly school aircraft until the relevant tier is signed off; after sign-off you may take lessons in your own plane. Practice and cross-city flights in your own plane are yours from the day you own her.';
    out.append(ph);
    const buy = document.createElement('button'); buy.type = 'button'; buy.textContent = `Keep a Cessna 172 Skyhawk at your home hangar — ${PERSONAL_PRICES['172 Skyhawk']} play credits (placeholder price, Howard's pricing pass)`;
    buy.addEventListener('click', () => {
      try {
        hraDesk.chargePlayCredits(PLAYER, PERSONAL_PRICES['172 Skyhawk'], 'keeping a personal 172 at the school');
        try { const rec = fsAircraft.acquirePersonal({ ownerId: PLAYER, model: '172 Skyhawk', homeCityId: 'kcmo' }); line(rec.tail + ' is yours — tied down at the KMKC school hangar, on the personal-aircraft board, with her own hours and write-ups.'); }
        catch (e) { hraDesk.grantPlayCredits(PLAYER, PERSONAL_PRICES['172 Skyhawk']); line(e.message); }
      } catch (e) { line(e.message); }
    });
    out.append(buy);
    // The sign-off send door (premium exchange): the flight's replay ref goes
    // to a member's phone/email. Sends stay queued-gated - the Azure delivery
    // gate is unchanged; the exchange says so honestly on the result line.
    try {
      const BBX = window.BBExchange;
      const ex = BBX && BBX.exchange ? BBX.exchange() : null;
      if (ex && sum.lessonsFlown > 0) {
        const last = fsLogbook.book(PLAYER).lessons.slice(-1)[0];
        const wrap = document.createElement('div');
        wrap.innerHTML = BBX.buildSendFormHTML({ gameId: 'flight-school', kind: 'flight' });
        const form = wrap.querySelector('form');
        if (form) {
          BBX.bindSendForm(form, ex, { replayRef: 'replay://fs/' + (last ? String(last.at || '') + '-' + String(last.field || '') : 'lesson'), onResult: (r) => { const st = (r && r.status) || (r && r.package && r.package.status) || ''; if (st === 'held-gate') line('Your flight is saved in the exchange outbox — delivery opens when the Azure transport is authorized. Nothing is lost.'); else if (st) line('Send recorded: ' + st + ' — simulation transport; real delivery waits on the Azure authorization.'); } });
          out.append(wrap);
          if (!myFlights._sendNarrated) { myFlights._sendNarrated = true; narrate('fs-send'); }
        }
      }
      if (ex && ex.inbox) {
        const msgs = ex.inbox('flight-school') || [];
        if (msgs.length) {
          const ih = document.createElement('p'); ih.textContent = 'Word back about your flight:';
          out.append(ih);
          for (const m of msgs.slice(-3).reverse()) { const mp = document.createElement('p'); mp.textContent = (m.from || 'The school') + ' — ' + (m.body || ''); out.append(mp); }
        }
      }
    } catch { /* the exchange is garnish, never a gate */ }
  };
  for (const ap of [airportByField('KMKC'), airportByField('KCPS'), airportByField('KPWK'), airportByField('KPWA')]) {
    const row = document.createElement('div'); row.className = 'sites';
    const goB = document.createElement('button'); goB.type = 'button'; goB.textContent = `Hangar — ${ap.field.id} ${ap.field.name}`;
    goB.addEventListener('click', () => { const rec = FLIGHT_SCHOOL_HANGARS[ap.cityId]; $('companies').close(); spawnAtDesk(rec.lat, rec.lon, rec.name); narrate('fs-meet-' + ap.cityId); });
    const bookB = document.createElement('button'); bookB.type = 'button'; bookB.textContent = `Book a lesson — ${ap.field.id}`; bookB.addEventListener('click', () => bookAt(ap));
    const rentB = document.createElement('button'); rentB.type = 'button'; rentB.textContent = `Rent a plane — ${ap.field.id}`; rentB.addEventListener('click', () => rentAt(ap));
    row.append(goB, bookB, rentB); body.append(row);
  }
  const mine = document.createElement('button'); mine.type = 'button'; mine.textContent = 'My flights & logbook';
  mine.addEventListener('click', myFlights);
  const row = document.createElement('div'); row.className = 'sites'; row.append(mine); body.append(row, out);
});
// Trips (Howard, 2026-12-27): "Put in a button to select Oklahoma Chicago St. Louis —
// always start from Kansas City." Kansas City is the fixed origin of every one-way
// trip; the button names the destination. Picking one puts you at City Hall, Kansas
// City, with the corridor named — the driving is the game's own (the corridors are
// real, ridden both ways in the tests), and Places keeps its jump for anyone who
// wants it. Road miles are the frozen route modules' own: I-55 St. Louis→Chicago
// 303.01, I-35 Kansas City→Oklahoma City 359.32, the I-70 corridor ~250.
// Directional routes (Howard, later the same day): "Add a button for stl to kc add
// a button for kc to stl to Chicago to Oklahoma and then to Kansas City map the
// route with selected cars vans motorcycles 18 wheeler hovercraft for the trip."
// The route buttons below draw the route on the map (kc-trip-routes.js assembles
// it from the same frozen modules) and start you at the route's first city in the
// vehicle picked above them; the one-way trips now ride the same rails.
const KC_HOME = { lat: 39.0998, lon: -94.5783, label: 'Kansas City · City Hall — trip start' };
const TRIPS = [
  { key: 'STL', name: 'St. Louis', road: 'I-70 east', miles: '≈250 mi', lat: 38.6332, lon: -90.1994 },
  { key: 'CHI', name: 'Chicago', road: 'I-70 east to St. Louis, then I-55 north', miles: '≈553 mi', lat: 41.8781, lon: -87.6298 },
  { key: 'OKC', name: 'Oklahoma City', road: 'I-35 south through Wichita', miles: '≈359 mi', lat: 35.4676, lon: -97.5164 },
];
let tripTarget = null;
safeFeature('Trip panel', () => {
  const vehicles = $('trip').querySelector('[data-trip-vehicles]');
  for (const v of TRIP_VEHICLES) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.key = v.key; b.textContent = `${v.name} — ${v.sub}`;
    b.setAttribute('aria-pressed', String(v.key === tripVehicle.key));
    b.addEventListener('click', () => switchVehicle(v.key));
    vehicles.append(b);
  }
  const body = $('trip').querySelector('[data-trip-body]');
  for (const t of TRIPS) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = `${t.name} — ${t.road} · ${t.miles}`;
    b.addEventListener('click', () => { $('trip').close(); tripTarget = t; startRoute(oneWayRoute(t.key)); });
    body.append(b);
  }
  const routes = $('trip').querySelector('[data-trip-routes]');
  for (const r of ROUTES) {
    const b = document.createElement('button'); b.type = 'button';
    b.textContent = r.key === 'stl-kc' ? `St. Louis → Kansas City — I-70 west · ${formatMiles(r.totalMiles)} mi` : `Grand Circuit — KC → St. Louis → Chicago → Oklahoma City → Kansas City · ${formatMiles(r.totalMiles)} mi`;
    b.addEventListener('click', () => { $('trip').close(); tripTarget = null; startRoute(r); });
    routes.append(b);
  }
  // Route 66 (Howard, 2026-12-28): "Create a Route 66 end to end driving experience
  // leaving from Chicago leaving from stl leaving from Kansas City." Three starts on
  // the one road, assembled in kc-us66-trip.js on this same machinery — the vehicle
  // picked above is the vehicle the Mother Road is driven in. The framing copy says
  // what is true: the miles are the modern shadow's, and Kansas City joins at Joplin.
  const r66h = document.createElement('h3'); r66h.textContent = 'Route 66 — the Mother Road, end to end';
  const r66p = document.createElement('p');
  r66p.textContent = 'Chicago to the Santa Monica Pier: 2,186 miles as the roads run today — I-55, I-44, I-40, I-15 and I-10, the drivable shadow of the Mother Road. The historic road ran about 2,448 miles in its day, and where it leaves the interstate the map says so. Every town on the road is a stop; the pier and its End of the Trail sign are the finish. Kansas City is not a Route 66 town — its run drives I-49 south and joins the Mother Road at Joplin.';
  const r66 = document.createElement('div'); r66.className = 'sites';
  for (const r of US66_ROUTES) {
    const b = document.createElement('button'); b.type = 'button';
    b.textContent = r.key === 'us66-kc' ? `Route 66 from Kansas City — joins the road at Joplin · ${formatMiles(r.totalMiles)} mi` : `Route 66 from ${r.startName} · ${formatMiles(r.totalMiles)} mi`;
    b.addEventListener('click', () => { $('trip').close(); tripTarget = null; startRoute(r); });
    r66.append(b);
  }
  const kb = document.createElement('button'); kb.type = 'button'; kb.textContent = `The Kansas segment — Joplin → Galena → Baxter Springs → Miami · ${formatMiles(US66_KS_ROUTE.totalMiles)} mi`;
  kb.addEventListener('click', () => { $('trip').close(); tripTarget = null; startRoute(US66_KS_ROUTE); });
  r66.append(kb);
  routes.after(r66h, r66p, r66);
  renderTripPanel();
});
// Members (Howard, 2026-12-28): "in living city put all premium members only
// features in one tab." Every premium feature of the living city gathers in
// this one dialog. Each entry jumps to the feature's own existing surface —
// the mapped routes start through startRoute, the rides are picked through
// the Trip picker's own switchVehicle, the balloon and the boat through
// setMode, Flight School through the Companies menu, the History Tour
// through the tour itself. Nothing is forked, and in beta nothing is
// locked: paid memberships are not on sale yet, so every entry below is
// open to all players, labeled as such in the dialog. The free tier — the
// whole city, the regular trips and rides, the church — is untouched.
const openTripOnRoute = (match) => { // the concierge's pre-set: the Trip selector, opened on one route button
  const d = $('trip'); if (d.open) return; clearInput(); renderTripPanel(); d.showModal();
  const b = [...d.querySelectorAll('[data-trip-routes] button')].find((x) => x.textContent.startsWith(match));
  if (b) { b.classList.add('concierge-pick'); b.scrollIntoView({ block: 'nearest' }); b.focus({ preventScroll: true }); }
};
const MEMBERS = [
  { name: 'Grand Circuit', sub: 'Kansas City → St. Louis → Chicago → Oklahoma City → Kansas City, drawn on the map in gold', tier: 'SEASON PASS', run: () => startRoute(routeByKey('grand-circuit')) },
  { name: 'Route 66 — end to end', sub: 'Chicago to the Santa Monica Pier — every town on the road is a stop', tier: 'SEASON PASS', run: () => startRoute(us66RouteByKey('us66-chicago')) },
  { name: 'History Tour', sub: "Tour the city's history with Howard", tier: 'SEASON PASS', run: () => tour.show() },
  { name: '18-Wheeler', sub: 'a Class 8 tractor and a 53 ft trailer, picked in the Trip selector', tier: 'VIP', run: () => switchVehicle('semi') },
  { name: 'Hovercraft', sub: 'rides its cushion over land and water alike, picked in the Trip selector', tier: 'VIP', run: () => switchVehicle('hovercraft') },
  { name: 'VIP Concierge Routes', sub: 'the Trip selector, opened with the Grand Circuit picked out for you', tier: 'VIP', run: () => openTripOnRoute('Grand Circuit') },
  { name: 'Hot-air balloon', sub: 'burner and vent — the wind does the driving, altitude is the steering', tier: 'SUPPORTER', run: () => setMode('balloon') },
  { name: 'Boat — the Blueback Marinas desk', sub: 'launches on the rivers and lakes — the Missouri at River Market, the Mississippi at St. Louis', tier: 'SUPPORTER', run: () => marinasDesk.open() },
  { name: 'Flight School & plane rental', sub: 'Howard Rice Aerospace — lessons and rentals at four fields, in the Companies menu', tier: 'SUPPORTER', run: () => { let cityId = 'kcmo'; try { cityId = localStorage.getItem('bb_flight_school_instructor_v1') || 'kcmo'; } catch { /* private mode */ } const rec = FLIGHT_SCHOOL_HANGARS[cityId] || FLIGHT_SCHOOL_HANGARS.kcmo; const here = geo.toLatLon(cam.x, cam.z); const near = Math.abs(here.lat - rec.lat) < 0.002 && Math.abs(here.lon - rec.lon) < 0.002; if (!near) spawnAtDesk(rec.lat, rec.lon, rec.name); const d = $('companies'); if (!d.open) { clearInput(); d.showModal(); } const hd = document.getElementById('fs-desk-heading'); if (hd) hd.scrollIntoView({ block: 'start' }); try { fsNarrate(near ? 'fs-welcome' : 'fs-meet-' + cityId); } catch { /* narration never breaks the door */ } } },
];
safeFeature('ON THE BEAT members entries', () => {
  if (!onTheBeat) return;
  MEMBERS.unshift(
    { name: 'ON THE BEAT — Patrol the Living City', sub: 'work a patrol shift in your roster unit: lightbar stops, house-engine citations, shift pay in play credits', tier: 'VIP', run: () => { spawnAtDesk(PRECINCT_HQ.lat, PRECINCT_HQ.lon, PRECINCT_HQ.name); onTheBeat.openPanel('shift'); } },
    { name: 'Career Ladder — ON THE BEAT', sub: 'Rookie to Sergeant: XP, rank pay and jurisdiction unlocks — gates shifts only, the map stays free', tier: 'VIP', run: () => { spawnAtDesk(PRECINCT_HQ.lat, PRECINCT_HQ.lon, PRECINCT_HQ.name); onTheBeat.openPanel('career'); } },
    { name: 'Dispatch Callouts', sub: 'live calls on the net: named citizens, response windows, in-jurisdiction bonuses', tier: 'SEASON PASS', run: () => { spawnAtDesk(PRECINCT_HQ.lat, PRECINCT_HQ.lon, PRECINCT_HQ.name); onTheBeat.openPanel('dispatch'); } },
  );
});
safeFeature('The Living Code members entry', () => {
  MEMBERS.unshift(
    { name: 'The Living Code', sub: 'the Living City\'s governing law — the KCMO Code of Ordinances, instituted: chapters, situations, your Citizen\'s Copy, your citations explained', tier: 'SUPPORTER', run: () => { spawnAtDesk(KC_HOME.lat, KC_HOME.lon, 'Kansas City · City Hall — the Clerk\'s counter'); livingCodePanel.open(); } },
  );
});
safeFeature('Members panel', () => {
  const body = $('members').querySelector('[data-members-body]');
  const list = document.createElement('div'); list.className = 'sites';
  for (const m of MEMBERS) {
    const b = document.createElement('button'); b.type = 'button';
    const name = document.createElement('span'); name.className = 'member-name'; name.textContent = m.name;
    const sub = document.createElement('span'); sub.className = 'member-sub'; sub.textContent = m.sub;
    const badge = document.createElement('span'); badge.className = 'tier-badge tier-' + m.tier.toLowerCase().replace(' ', '-'); badge.textContent = m.tier;
    b.append(name, sub, badge);
    b.addEventListener('click', () => { $('members').close(); m.run(); });
    list.append(b);
  }
  body.append(list);
});
$('find').addEventListener('submit', async (e) => {
  e.preventDefault(); const q = e.target.q.value.trim(); if (!q) return; $('found').hidden = true; say('Looking up ' + q + '…');
  try { const loc = geo.toLatLon(cam.x, cam.z); const CITY_SUFFIX = { STL: 'St. Louis, MO', CHI: 'Chicago, IL', OKC: 'Oklahoma City, OK', TULSA: 'Tulsa, OK', WICHITA: 'Wichita, KS' }; const suffix = CITY_SUFFIX[cityAt(loc.lat, loc.lon)]; const hits = await findPlace(suffix && !q.includes(',') ? q + ', ' + suffix : q); if (!hits.length) return say('No match. Try a street number and name, or a corner like 39th & Main.'); if (hits.length === 1) { await go(hits[0].lat, hits[0].lon, hits[0].label); return; }
    $('found').replaceChildren(...hits.map((h) => { const b = document.createElement('button'); b.textContent = h.label; b.addEventListener('click', () => { $('found').hidden = true; go(h.lat, h.lon, h.label); }); return b; })); $('found').hidden = false; say('Pick one:'); } catch (err) { say(err.message); }
});
for (const b of document.querySelectorAll('[data-mode]')) b.addEventListener('click', (e) => { setMode(b.dataset.mode); if(e.detail) $('view').focus({preventScroll:true}); });
// Keyboard traversal must reveal the focused action inside the horizontal strip.
document.querySelector('.kc-actions').addEventListener('focusin', (e) => { if (e.target.tagName === 'BUTTON') e.target.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
$('time').addEventListener('click', () => setTime(time + 1));
$('dash-btn').addEventListener('click', () => dash.toggle());
// The 3rd District tab, the music player, Dash and People share the same corner: opening one closes the others.
$('third-btn').addEventListener('click', () => { third.show(); if (third.open) { dash.toggle(false); souls.toggle(false); player.show(false); } });
$('tour-btn').addEventListener('click', () => tour.show()); tour.onShow = (on) => { $('tour-btn').setAttribute('aria-pressed', on); if (on) { dash.toggle(false); souls.toggle(false); third.show(false); player.show(false); $('card').hidden = true; } }; tour.onCount = (n) => { $('tour-btn').textContent = n > 1 ? `History Tour \u00b7 ${n} here` : 'History Tour'; }; tour.duck = (on) => { if (player.on) player.cmd('setVolume', [on ? Math.round(player.volume * 0.25) : player.volume]); }; tour.onCar = () => { $('garage').textContent = GARAGE[drive.pick].name; };
$('third-btn').addEventListener('click', () => { if (third.open) tour.show(false); }); $('music-btn').addEventListener('click', () => { if (!$('player').hidden) tour.show(false); });
$('music-btn').addEventListener('click', () => { player.show(); if (!$('player').hidden) { dash.toggle(false); souls.toggle(false); third.show(false); } });
player.onShow = (on) => $('music-btn').setAttribute('aria-pressed', on); player.onState = (p) => { $('music-btn').textContent = p.on ? '\u266a Music' : 'Music'; }; third.onShow = (on) => $('third-btn').setAttribute('aria-pressed', on);
for (const id of ['dash-btn', 'souls-btn']) $(id).addEventListener('click', () => { third.show(false); player.show(false); tour.show(false); });
$('sim-air-btn').addEventListener('click', () => {
  if(!airNPC.enabled){observedAir.setEnabled(false);setAirportTraffic(false);$('observed-air-btn').setAttribute('aria-pressed','false');}
  airNPC.setEnabled(!airNPC.enabled);
  $('sim-air-btn').setAttribute('aria-pressed', String(airNPC.enabled));
  say(airNPC.enabled ? 'Fictional aircraft simulation · Map and Fly modes only · not real flight tracking.' : 'Fictional aircraft simulation off.');
});
$('observed-air-btn').addEventListener('click',()=>{
  const on=!observedAir.enabled;if(on){airNPC.setEnabled(false);setAirportTraffic(false);$('sim-air-btn').setAttribute('aria-pressed','false');}
  observedAir.setEnabled(on);$('observed-air-btn').setAttribute('aria-pressed',String(on));
  say(on?'Observed civil aircraft · requires a licensed feed · Map and Fly only.':'Observed air traffic off.');
});
$('observed-rail-btn').addEventListener('click',()=>{const on=!observedRail.enabled;observedRail.setEnabled(on);$('observed-rail-btn').setAttribute('aria-pressed',String(on));say(on?'Public streetcar locations · feed status on button.':'Observed rail off.');});
$('transport-sound-btn').addEventListener('click',async()=>{const on=await transportAudio.toggle();$('transport-sound-btn').setAttribute('aria-pressed',String(on));});
const callManager=connectPublicSafetyPanel($('public-safety'),$('public-safety-btn'),{clock:()=>souls.world.minute,onOpen:()=>{clearInput();transportAudio.stopAll();},onClose:()=>clearInput()});
const livingCity=connectLivingCity($('living-city'),$('living-city-btn'),{clock:()=>souls.world.minute,storefronts:()=>shops.all(),onOpen:()=>{clearInput();transportAudio.stopAll();},onClose:()=>clearInput()});
$('kmkc-atc-btn').addEventListener('click',()=>{window.open('https://www.liveatc.net/search/?icao=KMKC','_blank','noopener,noreferrer');});
function focusAirportTraffic(){
  if(cam.mode!=='orbit')setMode('orbit');
  const {a,b}=airportTraffic.runway,spot=geo.toLatLon(a.x+(b.x-a.x)*.20,a.z+(b.z-a.z)*.20);
  go(spot.lat,spot.lon,'Wheeler Field · fictional SIM airport traffic');
  cam.dist=580;cam.pitch=.57;cam.yaw=Math.atan2(b.x-a.x,-(b.z-a.z))+Math.PI/2;
}
function startAirportTraffic(){
  observedAir.setEnabled(false);$('observed-air-btn').setAttribute('aria-pressed','false');
  airNPC.setEnabled(false);$('sim-air-btn').setAttribute('aria-pressed','false');
  setAirportTraffic(true);focusAirportTraffic();
}
$('kmkc-btn').addEventListener('click',()=>{
  if(observedAir.enabled){if(cam.mode!=='orbit')setMode('orbit');go(KMKC.lat,KMKC.lon,'Wheeler Field · observed aircraft');}
  else startAirportTraffic();
});
$('kmkc-demo-btn').addEventListener('click',()=>{if(airportTraffic.enabled){setAirportTraffic(false);say('Fictional airport traffic off.');}else startAirportTraffic();});
// Public FlightAware page stays on the provider's site, not embedded, proxied or scraped.
// Desktop browsers may open a separate window for side-by-side viewing; mobile may open a tab.
$('kmkc-flightaware-btn').addEventListener('click',()=>{window.open('https://www.flightaware.com/live/airport/KMKC','_blank','noopener,noreferrer,width=950,height=760');});
$('garage').addEventListener('click', () => { drive.choose(drive.pick + 1); $('garage').textContent = GARAGE[drive.pick].name; if (cam.mode !== 'drive') setMode('drive'); else say(`Driving ${GARAGE[drive.pick].mine && !GARAGE[drive.pick].small ? '' : 'the '}${GARAGE[drive.pick].name}. W/S gas and brake, A/D steer, Space hand brake.`); });
$('bike-btn').addEventListener('click', () => { const bikes = GARAGE.map((c, i) => (c.bike ? i : -1)).filter((i) => i >= 0), on = cam.mode === 'drive' ? bikes.indexOf(drive.pick) : -1; drive.choose(bikes[(on + 1) % bikes.length]); $('garage').textContent = GARAGE[drive.pick].name; if (cam.mode !== 'drive') setMode('drive'); else say(`Riding the ${GARAGE[drive.pick].name}. W/S gas and brake, A/D steer, Space hand brake.`); });
$('souls-btn').addEventListener('click', () => { souls.toggle(); if (souls.open) dash.toggle(false); });
$('dash-btn').addEventListener('click', () => { if (dash.open) souls.toggle(false); });
const cam2 = cameraPanel({ target: () => (souls.sel !== null ? { id: souls.sel, name: soul(souls.sel).name } : null),
  share: (id, words, keep) => { if (keep) souls.world.remember(id, 'camera', 'Saw through the visitor\u2019s camera: ' + words + '.'); if (souls.sel === id) { souls.chat.push({ from: 'them', text: camReply(soul(id).name, words), scripted: true }); souls.render(); } },
  forget: () => souls.world.forgetCamera() });
$('cam-btn').addEventListener('click', () => cam2.open());
const FEEL = { greeting: 'waves', engaged: 'listens', curious: 'leans in', wary: 'steps back', startled: 'jumps', farewell: 'waves goodbye', bored: 'sighs', idle: 'settles' };
const vision = npcVision({ say, nearest: () => souls.near.map((e) => e.s.id), look: (id, turn) => { (souls.gaze ||= new Map()).set(id, turn ? -turn[0] * 0.6 : 0); }, act: (id, r) => {
  if (r.sync) return; // a page joining late just learns where everyone stands
  const name = soul(id).name; if (!souls.open) souls.sel = id; // the gold halo shows who is reacting
  if (r.line) { say(`${name} ${FEEL[r.state]}: \u201c${r.line}\u201d (NPC Vision)`); if (souls.sel === id && souls.open) { souls.chat.push({ from: 'them', text: r.line + ' (NPC Vision)', scripted: true }); souls.render(); } }
} });
$('npcv-btn').addEventListener('click', () => { const on = vision.toggle(); $('npcv-btn').setAttribute('aria-pressed', on); if (!on) souls.gaze?.clear(); });
// BIG BLUE (2026-12-31, Howard: "Big blue will replace the map fishing sim"): the Fish button
// now opens Big Blue, the map's fishing sim. Guarded dynamic load behind safeFeature, so a
// missing dock module can never kill the city; bb-fishing.js itself stays in the build and
// on window.KC3D below - only this entry point moved.
safeFeature('Big Blue fishing dock', () => { $('fish-btn').addEventListener('click', async () => { try { const bb = await import('./kc-bigblue-dock.js'); bb.openBigBlue({ say }); } catch (err) { say('The Big Blue dock could not open just now.'); } }); });
// VISIPHONE (2026-12-31, Howard: "We will add visiphone to games" / "Add a
// tab for it in map" / "Go live"): a Visiphone tab in the actions bar opens
// the Blueback Visiphone dock - the house video phone framed over the city.
// The button is built here because the page ships at live bytes with only
// its build token moved (new chrome rides in this file, like the render
// quality control). Guarded dynamic load behind safeFeature, so a missing
// dock module can never kill the city; the city waits while you talk - the
// two suspend checks read the dock dialog's .open, as they do for Big Blue.
safeFeature('Visiphone tab', () => { const bar = document.querySelector('.kc-actions'); if (!bar) return; const btn = document.createElement('button'); btn.id = 'visiphone-btn'; btn.type = 'button'; btn.textContent = 'Visiphone'; btn.setAttribute('aria-haspopup', 'dialog'); btn.title = 'Blueback Visiphone - the video phone'; const membersBtn = $('members-btn'); if (membersBtn && membersBtn.parentElement === bar) membersBtn.insertAdjacentElement('afterend', btn); else bar.append(btn); btn.addEventListener('click', async () => { if ($('visiphone-dock')?.open) return; clearInput(); try { const vp = await import('./kc-visiphone-dock.js'); vp.openVisiphone({ say }); } catch (err) { say('The Visiphone could not open just now.'); } }); });
$('in-btn').addEventListener('click', () => (cam.mode === 'orbit' ? say('Walk or drive up to a building first, or tap a building and press Go inside.') : enterNear()));
$('photo').addEventListener('click', () => { if(nasaMode){setNasa(false);civic.terrain.setAttribute('aria-pressed','false');photos=true;}else photos = !photos; $('photo').setAttribute('aria-pressed', photos); scene.traverse((o) => { if (o.userData.ground) shade(o); }); if (!photos) looks('drawn'); });
const workZones = workZoneLayer(THREE, scene, { geo, ground });
const civic = new CivicMap($('civic-map'), {where:()=>geo.toLatLon(cam.x,cam.z),toggleTerrain:()=>setNasa(!nasaMode)});
$('civic-map').querySelector('.civic-controls').append(workZones.control);
$('civic-btn').addEventListener('click',()=>{clearInput();civic.show();});
$('civic-map').addEventListener('close',()=>clearInput());
$('paraglider-btn').addEventListener('click',()=>{ clearInput(); if(cam.mode==='ride'&&tour.mode==='glide'){tour.off();return;} tour.leave(true);tour.lift();tour.show(false);say('Paraglider · A/D turn, W speed bar, Space motor, C brakes.'); });
$('city-news-btn').addEventListener('click', async () => {
  const dialog = $('city-news'), content = $('city-news-content');
  if (dialog.open) return;
  clearInput(); content.textContent = 'Loading city reports…'; dialog.showModal();
  const reading = await fetchToday();
  if (dialog.open) content.replaceChildren(todayCard(reading, { showJob: false }));
});
$('city-news').addEventListener('close', () => clearInput());
$('companies-btn').addEventListener('click', () => { const d = $('companies'); if (d.open) return; clearInput(); d.showModal(); });
$('companies').addEventListener('close', () => clearInput());
$('trip-btn').addEventListener('click', () => { const d = $('trip'); if (d.open) return; clearInput(); renderTripPanel(); d.showModal(); });
$('trip').addEventListener('close', () => clearInput());
$('members-btn').addEventListener('click', () => { const d = $('members'); if (d.open) return; clearInput(); d.showModal(); });
$('members').addEventListener('close', () => clearInput());
// Branch Howidian Church (Howard, 2026-12-28): the Charter at the lectern —
// the full text, his words verbatim, served from kc-howidian-charter.js into
// the charter dialog; the zone banner and the read prompt are driven from
// the HUD tick below off the church module's world-space zone/door tests.
let churchIn = false, churchNear = false;
safeFeature('Howidian Charter text', () => { const body = $('howidian-charter-body'); const sub = document.createElement('p'); sub.className = 'charter-sub'; sub.textContent = CHARTER_SUBTITLE; body.append(sub); for (const b of CHARTER_BLOCKS) { if (b.h) { const h = document.createElement('h3'); h.textContent = b.h; body.append(h); } for (const p of b.p || []) { const e = document.createElement('p'); e.textContent = p; body.append(e); } } const f = document.createElement('p'); f.className = 'charter-foot'; f.textContent = CHARTER_FOOTER; body.append(f); });
const openCharter = () => { const d = $('howidian-charter'); if (d.open) return; clearInput(); d.showModal(); };
$('church-read').addEventListener('click', openCharter);
$('howidian-charter').addEventListener('close', () => clearInput());
$('card-x').addEventListener('click', () => { $('card').hidden = true; });
$('credit').textContent = KC_CREDIT + ' · Hills and photos: USGS. Roofs, porches, colors and street widths are ours.';
addEventListener('keydown', (e) => { if ($('howidian-charter').open || $('living-city').open || $('public-safety').open || $('city-news').open || $('companies').open || $('trip').open || $('officer-panel')?.open || $('member-record-drawer')?.open || $('members').open || Inside.active || $('civic-map').open || Dock.active || $('bigblue-dock')?.open || $('visiphone-dock')?.open || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return; if (e.target.closest?.('.kc-actions') && /^(ArrowLeft|ArrowRight)$/.test(e.code)) return; if (e.code === 'Space' && e.target.tagName === 'BUTTON') return; if (e.code === 'KeyE' && cam.mode !== 'orbit') { if (churchNear) openCharter(); else enterNear(); return; } keys.add(e.code); if (e.code === 'KeyF') setMode(cam.mode === 'fly' ? 'orbit' : 'fly'); if (e.code === 'KeyT') setTime(time + 1); const n = /^Digit([1-9])$/.exec(e.code); if (n) { const d = DISTRICTS[n[1] - 1]; go(d.lat, d.lon, d.name); } if (e.code === 'Space' && e.target.tagName !== 'BUTTON') e.preventDefault(); });
addEventListener('keyup', (e) => keys.delete(e.code));
const clearInput = () => { keys.clear(); touchKeys.clear(); };
addEventListener('blur', clearInput); document.addEventListener('visibilitychange', () => { if (document.hidden) {clearInput();transportAudio.stopAll();} });
for (const b of document.querySelectorAll('[data-k]')) {
  b.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.preventDefault(); b.setPointerCapture(e.pointerId); touchKeys.set(e.pointerId, b.dataset.k); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, (e) => touchKeys.delete(e.pointerId));
}
const V = $('view'), fingers = new Map(); let moved = 0;
V.addEventListener('contextmenu', (e) => e.preventDefault());
V.addEventListener('pointerdown', (e) => { V.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); if (fingers.size === 1) moved = 0; document.activeElement?.blur?.(); });
V.addEventListener('pointermove', (e) => {
  const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; moved += Math.abs(dx) + Math.abs(dy);
  if (cam.mode === 'fly') { look.yaw -= dx * 0.005; look.pitch = Math.max(-0.5, Math.min(1.1, look.pitch + dy * 0.004)); look.t = performance.now(); }
  else if (cam.mode !== 'orbit') { cam.yaw -= dx * 0.004; cam.pitch = Math.max(-1.5, Math.min(1.5, cam.pitch - dy * 0.004)); }
  else if (fingers.size === 2) { const o = [...fingers].find(([id]) => id !== e.pointerId)[1], was = Math.hypot(f.x - o.x, f.y - o.y), is = Math.hypot(e.clientX - o.x, e.clientY - o.y); if (was > 10 && is > 10) zoom(was / is); cam.yaw -= (Math.atan2(e.clientY - o.y, e.clientX - o.x) - Math.atan2(f.y - o.y, f.x - o.x)); cam.pitch = Math.max(0.12, Math.min(1.5, cam.pitch + dy * 0.0025)); }
  else if (f.b === 2 || e.shiftKey) { cam.yaw -= dx * 0.005; cam.pitch = Math.max(0.12, Math.min(1.5, cam.pitch + dy * 0.005)); }
  else { const k = cam.dist * 1.04 / innerHeight, s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), fy = dy * k / Math.max(0.35, Math.sin(cam.pitch)); cam.x -= dx * k * c + fy * s; cam.z -= -dx * k * s + fy * c; }
  f.x = e.clientX; f.y = e.clientY;
});
for (const n of ['pointerup', 'pointercancel']) V.addEventListener(n, (e) => { const one = fingers.size === 1; fingers.delete(e.pointerId); if (n === 'pointerup' && one && moved < 6 && e.button === 0) pick(e.clientX, e.clientY); });
const zoom = (k) => { cam.dist = Math.max(22, Math.min(1500, cam.dist * k)); };
V.addEventListener('wheel', (e) => { e.preventDefault(); if (cam.mode === 'orbit') zoom(Math.exp(e.deltaY * (e.deltaMode ? 0.03 : 0.0012))); }, { passive: false });
/* ——— Every building can be entered ——— */
const inBtn = document.createElement('button'); inBtn.id = 'card-in'; inBtn.className = 'main'; inBtn.textContent = 'Go inside'; inBtn.hidden = true; $('drop').before(inBtn);
const centre = (b) => ({ x: b.pts.reduce((a, v) => a + v.x, 0) / b.pts.length, z: b.pts.reduce((a, v) => a + v.z, 0) / b.pts.length });
/** The building you're standing next to (within 10 m of its walls), entered. */
function enterNear() {
  const x = cam.mode === 'fly' ? craft.x : cam.px, z = cam.mode === 'fly' ? craft.z : cam.pz; let best = null, bd = 12;
  for (const t of city.near(x, z, 40)) for (const b of t.buildings) { for (const p of b.pts) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = b; } } }
  if (!best) return say('Walk up to a building and press E to go in.'); enter(best);
}
function enterHome(id) {
  const h = souls.homeOf(id); if (!h) { souls.visit(id); return say('Their block is loading. Open them again when it has, and go inside.'); }
  let best = null, bd = 30; for (const t of city.near(h.home.x, h.home.z, 40)) for (const b of t.buildings) if (b.kind <= 2) { const c = centre(b), d = Math.hypot(c.x - h.home.x, c.z - h.home.z); if (d < bd) { bd = d; best = b; } }
  if (best) enter(best); else say('No house found at their address yet.');
}
const saleAt = (b, c) => homes.near(c.x, c.z, 60).filter((h) => (b ? homeBuilding(h) === b : Math.hypot(h.x - c.x, h.z - c.z) < 9)); // apartments can have several
function walkInside(h) { openTour(h, { onExit: () => say('Back outside ' + h.address + '.') }); }
function enter(b) {
  const c = centre(b), sale = saleAt(b, c), open = sale.find((h) => h.rooms.length && h === homePhotos.picked?.home) || sale.find((h) => h.rooms.length); if (open) return walkInside(open);
  if (sale.length && b.kind <= 2) return openInside({ kind: 'home', name: sale[0].address, sub: 'a made-up room: this listing has no indoor photos' }, { onExit: () => say('Back outside.') });
  const tile = city.near(c.x, c.z, 1).find((t) => t.buildings.includes(b)), shop = tile && assignShops(tile).find((s) => s.pts === b.pts);
  if (shop) return openInside({ ...shop }, { onExit: () => say(`You stepped out of ${shop.name}.`) });
  const where = city.addresses(c.x, c.z, 40)[0];
  if (b.kind <= 2) {
    const p = souls.people(c.x, c.z, 60).map((q) => ({ q, d: Math.hypot(q.home.x - c.x, q.home.z - c.z) })).filter((v) => v.d < 30).sort((a, v) => a.d - v.d)[0]?.q;
    const label = where ? where.street.replace(/^\d+\s*/, '') : 'this block', W = souls.world;
    if (!p) return openInside({ kind: 'home', name: 'A house on ' + label, sub: 'nobody from the 50,000 lives here' }, { onExit: () => say('Back outside.') });
    const s = soul(p.id), info = () => { const h = W.home(p.id), now = whereNow(s, W.hour, W.day), here = now === 'home' || now === 'asleep'; return { here, doing: here ? (ROUTINES[h.routine]?.label || 'home').toLowerCase() : now, at: ROUTINES[h.routine]?.at || 'sofa' }; };
    const b0 = { kind: 'home', name: `${s.name}\u2019s home`, sub: p.home.block, resident: { name: s.name, look: s.look, ...info() } };
    return openInside(b0, { use: (st) => {
      if (!ROUTINES[st.do]) return null; const r = st.do === 'budget' && souls.world.home(p.id) && Math.random() < 0.5 ? 'hobby' : st.do, out = W.suggest(p.id, r);
      return out.ok ? `You suggested: ${ROUTINES[r].label.toLowerCase()}. ${out.text}` : out.why;
    }, onExit: () => { souls.select(p.id); say(`You left ${s.name}\u2019s home.`); } });
  }
  return openInside({ kind: 'other', name: (where ? where.text : USE[b.kind] || 'Building'), sub: USE[b.kind] }, { onExit: () => say('Back outside.') });
}
const ray = new THREE.Raycaster(), USE = ['', 'House', 'Apartments or multi-family', 'Business', 'Industrial', 'Public or other'];
const holds = (p, x, z) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i].z > z) !== (p[j].z > z) && x < (p[j].x - p[i].x) * (z - p[i].z) / (p[j].z - p[i].z) + p[i].x) on = !on; return on; };
function pick(px, py) {
  ray.setFromCamera(new THREE.Vector2(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2), camera); if (dash.pick(ray) || souls.pick(ray)) return; const h = ray.intersectObject(city.group, true)[0]; if (!h) return;
  const n = h.face.normal, q = { x: h.point.x - n.x * 0.4, z: h.point.z - n.z * 0.4 }, tiles = city.near(q.x, q.z, 60), b = tiles.flatMap((t) => t.buildings).find((v) => holds(v.pts, q.x, q.z));
  let c = q; if (b) c = { x: b.pts.reduce((a, v) => a + v.x, 0) / b.pts.length, z: b.pts.reduce((a, v) => a + v.z, 0) / b.pts.length };
  const near = city.addresses(c.x, c.z, 60), a = (b && near.find((v) => holds(b.pts, v.x, v.z))) || near[0], g = geo.toLatLon(q.x, q.z), spot = city.locate(q.x, q.z);
  $('card-title').textContent = a ? (a.d < 25 ? '' : 'Near ') + a.text : spot.street === 'OFF STREET' ? 'No address on file here' : 'On ' + (tiles.flatMap((t) => t.streets).find((s) => s.name.toUpperCase() === spot.street)?.name || 'this street');
  $('card-text').textContent = a?.zip ? 'ZIP ' + a.zip : 'Kansas City'; const building = b ? [['Building', USE[b.kind]], ['Height', b.h ? Math.round(b.h * 3.281) + ' ft' : 'Not measured'], ['Footprint', Math.round(Math.abs(area(b.pts)) * 10.764).toLocaleString() + ' sq ft']] : [['Location', 'Street level']];
  if (!flatGround) { // the 3DEP ground this map already stands on: rise over 40 m, both ways, so it needs no new request
    const y = ground(c.x, c.z), [n, e, w, u] = [[0, -20], [20, 0], [-20, 0], [0, 20]].map(([i, j]) => ground(c.x + i, c.z + j));
    if (y !== null) building.push(['Ground elevation', Math.round((y + BASE) * 3.281).toLocaleString() + ' ft']); if ([n, e, w, u].every((v) => v !== null)) { const k = Math.round(Math.hypot(e - w, u - n) / 40 * 100); building.push(['Ground slope', (k < 1 ? 'Level' : 'About ' + k + '%')]); }
  }
  const sale = saleAt(b, c);
  $('card-sale').replaceChildren(...sale.slice(0, 6).flatMap((h) => { const p = document.createElement('p'); p.className = 'sheet-tag'; p.textContent = 'For sale'; const n = document.createElement('p'); n.className = 'sheet-place'; n.textContent = [h.address, place(h)].filter(Boolean).join(', '); return [p, n, homeSheet(h, (i) => homePhotos.show(h, i)), commutePanel(h)]; }), sheet({ lines: building }), ...(b ? [photoChoices(c)] : [])); if (sale.length) { homePhotos.show(sale[0]); $('homes-panel').hidden || homesPanel?.mark(sale[0].id); }
  inBtn.textContent = sale.some((h) => h.rooms.length) ? '3D tour' : 'Go inside'; inBtn.hidden = !b; inBtn.onclick = () => { $('card').hidden = true; enter(b); };
  $('drop').href = '/truth-ave?at=' + g.lat.toFixed(6) + ',' + g.lon.toFixed(6); $('card').hidden = false;
}

/* ---------------- real photos, only when someone asks for them on a building's card ---------------- */
const backBtn = $('real'), googleLine = $('google'); let look3 = 'drawn', drawnCredit = '';
const real = new RealCity({ scene, camera, renderer, geo, base: BASE, low: LOW, keep: () => [hemi, sun, sun.target, homes.group, ship, drive.car, ...names.map((n) => n.s)], onChange: (state) => {
  googleLine.hidden = state !== 'on';
  if (state === 'on') { $('credit').textContent = 'Signs, street names and house details are ours, from public records and listings.'; say('Real houses in 3D, from Google. Tap one for its address.'); }
  else if (state === 'failed') { looks('drawn'); say('Google\u2019s 3D photos are not available right now, so this is our own map.'); }
} });
/** 'drawn' is the map as it always opens. 'roofs' lays the state's aerial photos on it. 'google' shows Google's photographed city instead. */
function looks(to) {
  if (to === look3) return; if (look3 === 'drawn') drawnCredit = $('credit').textContent; look3 = to; $('credit').textContent = to === 'roofs' ? drawnCredit + ' ' + ROOF_CREDIT + '.' : drawnCredit;
  if (to !== 'drawn') { if (nasaMode) { setNasa(false); civic.terrain.setAttribute('aria-pressed', 'false'); } photos = true; $('photo').setAttribute('aria-pressed', 'true'); scene.traverse((o) => { if (o.userData.ground) shade(o); }); }
  roofs.show(to === 'roofs'); if (to === 'google') { say('Loading Google\u2019s 3D photos\u2026'); real.start(); } else real.stop();
  backBtn.hidden = to === 'drawn'; $('photo').hidden = to === 'google';
}
backBtn.addEventListener('click', () => { looks('drawn'); say('Back to our map.'); });
/** The extra choices on a building's card: a photograph of the place from above, and the two photo views of the map. */
function photoChoices(at) {
  const box = document.createElement('div'), title = document.createElement('h4'), row = document.createElement('div'), out = document.createElement('div'), here = geo.toLatLon(at.x, at.z); box.className = 'card-photos'; title.textContent = 'Real photos'; row.className = 'card-photos-row'; out.setAttribute('aria-live', 'polite');
  const add = (text, on) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.addEventListener('click', () => on(b)); row.append(b); return b; };
  add('From above', async (b) => {
    b.disabled = true; out.textContent = 'Loading the photo\u2026';
    try { const c = await photoOf(here.lat, here.lon), f = document.createElement('figure'), n = document.createElement('figcaption'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Aerial photo of ' + $('card-title').textContent); n.textContent = ROOF_CREDIT.replace('Close-up aerial photos', 'Aerial photo') + '. North is up.'; f.append(c, n); out.replaceChildren(f); }
    catch { out.textContent = 'No aerial photo here right now.'; b.disabled = false; }
  });
  add('On the map', () => { looks('roofs'); say('Real aerial photos on the roofs and ground.'); if (innerWidth <= 720) $('card').hidden = true; });
  if (real.key) add('Whole house in 3D', () => { looks('google'); if (innerWidth <= 720) $('card').hidden = true; });
  box.append(title, row, out); return box;
}

/* ---------------- frame ---------------- */
const radar = $('radar').getContext('2d');
function drawRadar(x, z, yaw) {
  const c = radar, R = 160, k = 0.42; c.clearRect(0, 0, 320, 320); c.save(); c.beginPath(); c.arc(R, R, R - 2, 0, 7); c.clip(); c.translate(R, R); c.rotate(yaw);
  for (const t of city.near(x, z, 380)) { c.fillStyle = '#3c4658'; for (const b of t.buildings) { if (Math.abs(b.pts[0].x - x) > 420 || Math.abs(b.pts[0].z - z) > 420) continue; c.beginPath(); b.pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo']((p.x - x) * k, (p.z - z) * k)); c.fill(); }
    for (const s of t.streets) { c.strokeStyle = s.arterial ? '#f5b942' : '#8995a8'; c.lineWidth = s.arterial ? 4 : 1.6; c.beginPath(); s.pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo']((p.x - x) * k, (p.z - z) * k)); c.stroke(); } }
  c.fillStyle = '#7ee2a8'; for (const h of homes.near(x, z, 380)) { c.beginPath(); c.arc((h.x - x) * k, (h.z - z) * k, 6, 0, 7); c.fill(); }
  c.restore(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(R, R - 13); c.lineTo(R + 9, R + 10); c.lineTo(R, R + 5); c.lineTo(R - 9, R + 10); c.fill();
  c.fillStyle = '#fff'; c.font = '700 22px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', R + Math.sin(yaw) * (R - 18), R - Math.cos(yaw) * (R - 18));
}
let last = performance.now(), hud = 0, ambDt = 0, ambFlip = false, railAt = null;
function frame(now) {
  if ($('howidian-charter').open || $('officer-panel')?.open || $('member-record-drawer')?.open || $('public-safety').open || $('city-news').open || Inside.active || $('civic-map').open || Dock.active || $('bigblue-dock')?.open || $('visiphone-dock')?.open) { hall.suspend(); worldMap.suspend(); aeroHud(true); last = now; clearInput(); requestAnimationFrame(frame); return; } // inside a building: the city waits
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  let ridden = null; const f = (pressed('KeyW') || pressed('ArrowUp') ? 1 : 0) - (pressed('KeyS') || pressed('ArrowDown') ? 1 : 0), s = (pressed('KeyD') || pressed('ArrowRight') ? 1 : 0) - (pressed('KeyA') || pressed('ArrowLeft') ? 1 : 0), fast = pressed('ShiftLeft') || pressed('ShiftRight'), sn = Math.sin(cam.yaw), cs = Math.cos(cam.yaw);
  if (cam.mode === 'orbit') {
    const v = cam.dist * dt * (fast ? 1.6 : 0.8); cam.x += (-sn * f + cs * s) * v; cam.z += (-cs * f - sn * s) * v;
    const g = ground(cam.x, cam.z); if (g !== null) cam.y += (g - cam.y) * (still ? 1 : Math.min(1, dt * 5));
    camera.position.set(cam.x + sn * Math.cos(cam.pitch) * cam.dist, cam.y + Math.sin(cam.pitch) * cam.dist, cam.z + cs * Math.cos(cam.pitch) * cam.dist);
    const under = ground(camera.position.x, camera.position.z); if (under !== null) camera.position.y = Math.max(camera.position.y, under + 3);
    camera.lookAt(cam.x, cam.y + 4, cam.z);
  } else {
    if (cam.mode === 'drive') {
      const d = drive.update(dt, { ahead: f, turn: -s, brake: pressed('Space') }); cam.px = d.x; cam.pz = d.z;
      const t = tileAt(...Object.values(geo.toLatLon(d.x, d.z)).slice(0, 2)); if (!onGrid(t.c, t.r)) { d.v = 0; say('That is the edge of the Missouri map.'); }
      const yaw = d.yaw + Math.PI + look.yaw, g = ground(d.x, d.z) ?? cam.py, want = V3.set(d.x + Math.sin(yaw) * 9, g + 3.6, d.z + Math.cos(yaw) * 9), low = ground(want.x, want.z); if (low !== null) want.y = Math.max(want.y, low + 1.5);
      camera.position.lerp(want, Math.min(1, dt * 6)); camera.lookAt(d.x, g + 1.4, d.z); cam.x = d.x; cam.z = d.z; cam.yaw = yaw; cam.py = g + 1.75;
      if (drive.spec.semi) { // the trailer swings on its kingpin behind the tractor Drive is moving
        trailer = stepTrailer(trailer || newTrailer(d.yaw), d, dt);
        if (trailer.jackknifed) { drive.state.v = 0; trailer = { ...trailer, yaw: trailer.yaw + wrapAngle(d.yaw - trailer.yaw) * Math.min(1, dt * 0.9) }; if (!semiFolded) { semiFolded = true; say('The trailer folded too far — a jackknife. The rig stops; it straightens as you ease forward gently.'); } }
        else semiFolded = false;
        const kp = kingpinOf(d);
        trailerMesh.position.set(kp.x, ground(kp.x, kp.z) ?? g, kp.z); trailerMesh.rotation.y = trailer.yaw; trailerMesh.visible = true;
        semiRoadCheck(d, now);
      } else trailerMesh.visible = false;
    }
    else if (cam.mode === 'ride') { ridden = tour.ride(dt, { ahead: f, turn: -s, up: pressed('Space'), brake: pressed('KeyC') }); }
    else if (cam.mode === 'fly') {
      const g = ground(craft.x, craft.z), up = (pressed('Space') ? 1 : 0) - (pressed('KeyC') ? 1 : 0); if (g !== null) floorY = g;
      craft.step(dt, { ahead: f, turn: -s, side: (pressed('KeyE') ? 1 : 0) - (pressed('KeyQ') ? 1 : 0), up: up > 0 && craft.y > floorY + 900 ? 0 : up, jets: fast }, landing, wall);
      const t = tileAt(...Object.values(geo.toLatLon(craft.x, craft.z)).slice(0, 2)); if (!onGrid(t.c, t.r)) { craft.x = cam.px; craft.z = cam.pz; craft.vx *= -0.3; craft.vz *= -0.3; say('That is the edge of the Missouri map.'); }
      ship.userData.aero.update(dt, craft); if (!fingers.size && now - (look.t || 0) > 1200) { look.yaw *= 1 - Math.min(1, dt * 2); look.pitch *= 1 - Math.min(1, dt * 2); }
      cam.px = craft.x; cam.pz = craft.z; cam.yaw = craft.yaw + Math.PI + look.yaw;
      const p = 0.24 + look.pitch, d = 13 + craft.speed * 0.045, k = Math.cos(p) * d, want = V3.set(craft.x + Math.sin(cam.yaw) * k, craft.y + 1.6 + Math.sin(p) * d, craft.z + Math.cos(cam.yaw) * k), low = ground(want.x, want.z); if (low !== null) want.y = Math.max(want.y, low + 1);
      camera.position.copy(want); camera.lookAt(craft.x, craft.y + 2, craft.z); cam.x = craft.x; cam.z = craft.z; cam.py = want.y;
    }
    else if (cam.mode === 'balloon' && balloon) {
      const g = ground(balloon.x, balloon.z);
      if (g !== null) {
        const wasLanded = balloon.landed;
        balloon = stepBalloon(balloon, { burn: pressed('Space'), vent: pressed('KeyC') }, dt, souls.world.minute, g);
        if (!onGrid(...Object.values(city.tileOf(balloon.x, balloon.z)))) { balloon.x = cam.px; balloon.z = cam.pz; balloon.vx *= -0.3; balloon.vz *= -0.3; say('That is the edge of the map — the wind turns you back.'); }
        balloonMesh.position.set(balloon.x, g + balloon.alt, balloon.z);
        balloonMesh.traverse((o) => { if (o.name === 'flame') o.visible = pressed('Space') && !balloon.landed; });
        if (balloon.landed && !wasLanded) say('Down. The balloon rests here — hold Space to burn and lift off again.');
        cam.px = balloon.x; cam.pz = balloon.z; cam.x = balloon.x; cam.z = balloon.z; cam.py = g + balloon.alt;
        const yaw = cam.yaw + look.yaw, want = V3.set(balloon.x + Math.sin(yaw) * 30, g + balloon.alt + 7, balloon.z + Math.cos(yaw) * 30), low = ground(want.x, want.z); if (low !== null) want.y = Math.max(want.y, low + 1.5);
        camera.position.lerp(want, Math.min(1, dt * 4)); camera.lookAt(balloon.x, g + balloon.alt + 5, balloon.z);
      }
    }
    else if (cam.mode === 'boat' && boat) {
      boat = stepBoat(boat, { ahead: f, turn: -s }, dt, (x, z) => { const w = waterSurfaceAt(x, z); return w ? w.level : null; });
      if (boat.beached && !boatWasBeached) say('Aground on the shore — S reverses you off.');
      boatWasBeached = boat.beached;
      boatMesh.position.set(boat.x, boat.level + 0.1 + Math.sin(now / 700) * 0.05, boat.z); boatMesh.rotation.set(0, boat.yaw, 0);
      cam.px = boat.x; cam.pz = boat.z; cam.x = boat.x; cam.z = boat.z;
      const yaw = boat.yaw + Math.PI + look.yaw, want = V3.set(boat.x + Math.sin(yaw) * 11, boat.level + 4.2, boat.z + Math.cos(yaw) * 11), low = ground(want.x, want.z); if (low !== null) want.y = Math.max(want.y, low + 1.2);
      camera.position.lerp(want, Math.min(1, dt * 5)); camera.lookAt(boat.x, boat.level + 1, boat.z); cam.yaw = yaw; cam.py = boat.level + 1.75;
    }
    else if (cam.mode === 'hover' && hover) {
      hover = stepHover(hover, { ahead: f, turn: -s }, dt, hoverSurface, (x, z) => blocked(x, z, 1.7));
      if (hover.bumped && !hoverWasBumped) say('The skirt catches on a building — ease around it, or back off with S.');
      hoverWasBumped = hover.bumped;
      const y = hover.y ?? ground(hover.x, hover.z) ?? cam.py - 1.75;
      hoverMesh.position.set(hover.x, y + 0.12 + Math.sin(now / 600) * 0.05, hover.z); hoverMesh.rotation.set(0, hover.yaw, Math.sin(now / 900) * 0.01);
      const fan = hoverMesh.getObjectByName('fan'); if (fan) fan.rotation.y += dt * (4 + Math.abs(hover.v) * 1.5);
      cam.px = hover.x; cam.pz = hover.z; cam.x = hover.x; cam.z = hover.z;
      const yaw = hover.yaw + Math.PI + look.yaw, want = V3.set(hover.x + Math.sin(yaw) * 12, y + 4.6, hover.z + Math.cos(yaw) * 12), low = ground(want.x, want.z); if (low !== null) want.y = Math.max(want.y, low + 1.2);
      camera.position.lerp(want, Math.min(1, dt * 5)); camera.lookAt(hover.x, y + 1.2, hover.z); cam.yaw = yaw; cam.py = y + 1.75;
    }
    else {
      const L = Math.hypot(f, s) || 1, v = (fast ? 9 : 3.6) * dt / L * groundResponse(city, cam.px, cam.pz, { small: true }).top; let x = cam.px + (-sn * f + cs * s) * v, z = cam.pz + (-cs * f - sn * s) * v; const R = 0.45; // soft ground slows the walk too — same terrain physics, every mode
      for (const t of city.near(x, z, 30)) for (const c of t.colliders || []) { const qx = Math.max(c.minX, Math.min(x, c.maxX)), qz = Math.max(c.minZ, Math.min(z, c.maxZ)), ex = x - qx, ez = z - qz, d = Math.hypot(ex, ez); if (d < R) { if (d > 1e-4) { x += ex / d * (R - d); z += ez / d * (R - d); } else { x = cam.px; z = cam.pz; } } }
      cam.px = x; cam.pz = z; const g = (ground(x, z) ?? cam.py - 1.75) + 1.75; if (pressed('Space') && cam.py <= g + 0.02) cam.vy = 4.6; cam.vy -= 14 * dt; cam.py += cam.vy * dt; if (cam.py <= g || (cam.vy <= 0 && cam.py - g < 0.35)) { cam.py = g; cam.vy = 0; }
    }
    if (cam.mode === 'rail') { railStep(dt, cam.x, cam.z); const r = cam.mode === 'rail' && railroad?.aim(dt, { yaw: cam.yaw, pitch: cam.pitch }); if (r) { cam.px = cam.x = r.x; cam.pz = cam.z = r.z; cam.y = r.y; cam.py = r.y + 1.75; railAt = r; ridden = { yaw: r.yaw + Math.PI }; } else if (cam.mode === 'rail') { const g = ground(cam.x, cam.z) ?? cam.y; camera.position.set(cam.x, g + 90, cam.z + 140); camera.lookAt(cam.x, g, cam.z); } }
    if (cam.mode === 'walk') { camera.position.set(cam.px, cam.py, cam.pz); camera.rotation.set(cam.pitch, cam.yaw, 0); cam.x = cam.px; cam.z = cam.pz; }
  }
  const x = cam.x, z = cam.z;
  // Perf pass 2026-12-28 (ported to flight build in the 2026-12-28 boot repair): stream toward where the player is HEADING.
  let lx = x, lz = z;
  if (cam.mode === 'drive') { const L = Math.max(-450, Math.min(450, drive.state.v * 7)); lx = x + Math.sin(drive.state.yaw) * L; lz = z + Math.cos(drive.state.yaw) * L; }
  else if (cam.mode === 'fly' && !craft.landed) { const L = Math.min(1100, craft.speed * 8); lx = x + Math.sin(craft.yaw) * L; lz = z + Math.cos(craft.yaw) * L; }
  else if (cam.mode === 'boat' && boat) { const L = Math.max(-220, Math.min(220, boat.v * 6)); lx = x + Math.sin(boat.yaw) * L; lz = z + Math.cos(boat.yaw) * L; }
  else if (cam.mode === 'hover' && hover) { const L = Math.max(-260, Math.min(260, hover.v * 6)); lx = x + Math.sin(hover.yaw) * L; lz = z + Math.cos(hover.yaw) * L; }
  else if (cam.mode === 'balloon' && balloon) { const vx = balloon.vx || 0, vz = balloon.vz || 0, sp = Math.hypot(vx, vz); if (sp > 0.5) { const L = Math.min(250, sp * 8); lx = x + vx / sp * L; lz = z + vz / sp * L; } }
  else if (cam.mode === 'rail' && railAt) { const L = Math.max(-450, Math.min(450, railAt.v * 9)); lx = x + Math.sin(railAt.yaw) * L; lz = z + Math.cos(railAt.yaw) * L; }
  if (cam.mode !== 'rail') railStep(dt, x, z);
  city.update(lx, lz); updateSurfaceLOD(); roofs.update(dt, x, z, cam.mode === 'orbit' && cam.dist > 900);
  hall.update(dt,x,z);
  howidianChurch.update(now / 1000, churchIn ? 0.85 : 0.25);
  for (const h of Object.values(flightSchoolHangars)) h.update(0.016, {}); // Flight School hangars: windsock + fuel truck (the host passes its wind into update() when it has one)
  precinctHQ.update(now / 1000); // KCPD Headquarters: blue strips + sally beacons pulse // Branch Howidian Church: mural shimmer + beacon pulse, brighter inside the sanctuary
  if(focusMap&&(!worldMap.enabled||Math.hypot(x-worldMap.anchor.x,z-worldMap.anchor.z)>220))focusMap=false;
  if(focusMap&&worldMap.spot&&cam.mode==='orbit'){
    const p=worldMap.spot;focusMap=false;cam.x=cam.px=p.x;cam.z=cam.pz=p.z;cam.y=p.y;cam.yaw=p.yaw;cam.pitch=.12;cam.dist=innerWidth<innerHeight?20:13;
    say('World map screen, near the Central Library.');
  }
  if(focusHall&&Math.hypot(x-hall.anchor.x,z-hall.anchor.z)>220)focusHall=false;
  if(focusHall&&hall.spot&&cam.mode==='orbit'){
    const p=hall.spot;focusHall=false;cam.x=cam.px=p.x;cam.z=cam.pz=p.z;cam.y=p.y;cam.yaw=p.yaw;cam.pitch=.12;cam.dist=18;
    say('City Hall video · use the video controls to play or hear it.');
  }

  const me = cam.mode === 'ride' ? { x: cam.px, z: cam.pz, low: false } : cam.mode === 'walk' || cam.mode === 'drive' || cam.mode === 'boat' || cam.mode === 'hover' ? { x: cam.px, z: cam.pz, low: true } : cam.mode === 'balloon' && balloon ? { x: balloon.x, z: balloon.z, low: balloon.alt < 18 } : cam.mode === 'fly' ? { x: craft.x, z: craft.z, low: craft.y - floorY < 18 } : { x: cam.x, z: cam.z, low: false };
  airNPC.update(dt, cam.mode === 'orbit' || cam.mode === 'fly');
  airportTraffic.update(dt,cam.mode==='orbit'||cam.mode==='fly',camera);
  observedAir.update(cam.mode==='orbit'||cam.mode==='fly'); observedRail.update(); transportAudio.update(camera,observedAir,observedRail);
  dash.update(dt, me); ambDt += dt; if ((ambFlip = !ambFlip)) { const adt = Math.min(0.1, ambDt); ambDt = 0; souls.update(adt, me); shops.update(adt, me); } callManager.tick(dt); traffic.setSafetyAssignments(callManager.activeVehicles()); traffic.group.visible = cam.mode !== 'orbit' || cam.dist < 600; if (traffic.group.visible) traffic.update(dt, me);
  police.update(dt, { driving: cam.mode === 'drive', player: drive.state, streetName: hudStreet });
  truthLogistics.update(dt, { x: cam.x, z: cam.z, mode: cam.mode, player: drive.state });
  if (onTheBeat) onTheBeat.tick(dt); // ON THE BEAT shift loop (self-guarding: a tick error stands the game down, never the city)
  if (kcSky) kcSky.update(dt, camera); // live KC weather: precipitation + lightning follow the camera (guarded block above; null if it failed)
  homes.update(dt, x, z, cam.mode === 'orbit' || cam.mode === 'fly', cam.mode === 'orbit' ? Math.max(260, cam.dist * 0.8) : 260); homePhotos.update(dt, x, z);
  if (homeView) { const s = homePhotos.slots.find((q) => q.home === homeView && q.pose); if (cam.mode !== 'orbit' || fingers.size || Math.hypot(homeView.x - x, homeView.z - z) > 60) homeView = null; else if (s) { cam.yaw = s.pose.yaw; cam.pitch = 0.3; cam.dist = Math.max(34, s.pose.w * 2.6); homeView = null; } }
  people.mesh.visible = cam.mode !== 'orbit' || cam.dist < 320; if (people.mesh.visible) people.update(dt, x, z);
  tour.update(dt, { x: me.x, z: me.z, y: cam.mode === 'orbit' ? cam.y : cam.py }, ridden ? ridden.yaw : cam.yaw);   signs.group.visible = cam.mode !== 'orbit' || cam.dist < 900; if (signs.group.visible) signs.update(dt, x, z); worldMap.update(dt, x, z); honk.update(dt, x, z); third.update(dt);
  const reach = (city.ring + 0.5) * 435; scene.fog.near = reach * 0.62 * kcWxFog + (cam.mode === 'orbit' ? cam.dist * 0.7 : 0); scene.fog.far = reach * 1.02 * kcWxFog + (cam.mode === 'orbit' ? cam.dist * 0.7 : 0); // kcWxFog: live-weather fog reach (1 = the city's own clear-day reach)
  const y = ground(x, z) ?? cam.y, [ax, ay, az] = sun.userData.at, gx = Math.round(x / 8) * 8, gz = Math.round(z / 8) * 8; sun.target.position.set(gx, y, gz); sun.position.set(gx + ax, y + ay, gz + az);
  if (now - hud > 220) { hud = now;
    worldSets.seat((sx, sz) => ground(sx, sz)); expansionSets.seat((sx, sz) => ground(sx, sz)); us66Sets.seat((sx, sz) => ground(sx, sz)); howidianChurch.seat((sx, sz) => ground(sx, sz)); precinctHQ.seat((sx, sz) => ground(sx, sz)); // set pieces settle onto the real ground as their tiles stream in
    { const px = cam.mode === 'fly' ? craft.x : cam.px, pz = cam.mode === 'fly' ? craft.z : cam.pz, inZ = howidianChurch.zoneAt(px, pz), nearD = inZ || howidianChurch.doorAt(px, pz);
      if (inZ !== churchIn) { churchIn = inZ; const zb = $('zone-banner'); zb.hidden = !inZ; if (inZ) zb.textContent = 'BRANCH HOWIDIAN CHURCH — SANCTUARY ACTIVE'; }
      if (nearD !== churchNear) { churchNear = nearD; $('church-read').hidden = !nearD; } }
    workZones.update({ x, z, hide:real.active || cam.mode === 'fly' });
    furniture.update(x, z, cam.mode !== 'walk'); streetNames(); furniture.group.visible = cam.mode !== 'orbit' || cam.dist < 190;
    if (real.active) { real.mark(); googleLine.lastElementChild.textContent = real.words(); googleLine.style.bottom = innerHeight - $('tools').getBoundingClientRect().top + 8 + 'px'; } // clear of the buttons, on any screen
    const w = city.locate(x, z), g = geo.toLatLon(x, z); hudStreet = w.street; if (cam.mode === 'fly') $('flight').textContent = craft.landed ? 'Landed · Space to lift off' : `${Math.round(craft.speed * 2.237)} mph · ${Math.max(0, Math.round((craft.y - floorY) * 3.281)).toLocaleString()} ft up${craft.jets ? ' · jets' : ''}`; if (cam.mode === 'balloon' && balloon) $('flight').textContent = balloon.landed ? 'Balloon · on the ground — hold Space to burn and lift' : `Balloon · ${Math.round(balloon.alt).toLocaleString()} m up · wind ${balloon.wind ? balloon.wind.speed.toFixed(1) : '—'} m/s — climb or sink to steer`; if (cam.mode === 'boat' && boat) $('flight').textContent = boat.beached ? 'Boat · aground — S reverses off the shore' : `Boat · ${Math.abs(boat.v * 2.237).toFixed(0)} mph`; if (cam.mode === 'hover' && hover && !tripRoute) $('flight').textContent = hover.held ? 'Hovercraft · holding at the edge of the loaded map' : `Hovercraft · ${Math.abs(hover.v * 2.237).toFixed(0)} mph · over ${hover.kind === 'water' ? 'water' : 'land'}`; updateTripProgress(); $('street').textContent = w.street === 'OFF STREET' ? 'Off street' : w.street; $('cross').textContent = w.cross && 'Next corner: ' + w.cross; $('address').textContent = w.address && 'Near ' + w.address; $('gps').textContent = `${g.lat.toFixed(5)}, ${g.lon.toFixed(5)} · ${Math.round((y + BASE) * 3.281).toLocaleString()} ft`; if (!LOW) drawRadar(x, z, ridden ? ridden.yaw : cam.yaw); third.locate(g.lat, g.lon); const pj = $('jurisdiction'); if (pj) pj.textContent = `${police.law.jurisdiction} — ${police.law.department} · limit ${police.limit}${police.pursuitActive ? ' · STOP IN PROGRESS' : ''} · ${police.record.points} pts on record`; }
  const fov = cam.mode === 'fly' && !still ? 55 + craft.speed * 0.13 : 55; if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
  if (camera.aspect !== innerWidth / innerHeight || renderer.domElement.width !== Math.floor(innerWidth * renderer.getPixelRatio())) { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight, false); }
  real.update(dt, x, z);
  aeroHud();
  if (!window.KC3D.hold) renderer.render(scene, camera);
  window.__kcLive = true; // boot watchdog (kc-3d.html): the city has rendered a frame
  requestAnimationFrame(frame);
}
/* Glass-cockpit telemetry from the aerospace kernel in Fly mode and under the paraglider: attitude, speed and Mach, altitude above sea level, heading, the state hash. */
const telemetry = { hud: null, snap: new Float64Array(BRIDGE_SLOTS) };
function aeroHud(off) {
  const track = off ? null : cam.mode === 'fly' ? craft.track : cam.mode === 'ride' && tour.mode === 'glide' ? tour.airTrack : null;
  if (!track) { if (telemetry.hud) telemetry.hud.canvas.style.display = 'none'; return; }
  if (!telemetry.hud) { telemetry.hud = new AerospaceTelemetryHUD(document.body); telemetry.hud.canvas.style.zIndex = 'auto'; V.after(telemetry.hud.canvas); } // right over the 3D view, under every panel, button and toast
  telemetry.hud.canvas.style.display = ''; telemetry.hud.render(track.snapshot(telemetry.snap));
}
window.KC3D = { get railroad() { return railroad; }, real, roofs, looks, get look() { return look3; }, homes, homePhotos, showHomes, hall, worldMap, honk, tour, signs, third, player, vision, cam2, openDock, Dock, shops, enter, enterNear, Inside, dash, traffic, airNPC, airportTraffic, observedAir, observedRail, airport, transportAudio, callManager, livingCity, souls, drive, people, craft, ship, city, cam, camera, go, setMode, setTime, scene, renderer, ground, pick, kmkcScenarios, simkit, citizens: simkit.citizens, tunnels: simkit.tunnels, goTunnel: (id) => simkit.goTunnel(id), kmkcAmbience: simkit.ambience, worldSets, get balloon() { return balloon; }, get boat() { return boat; }, waterSurfaceAt, get trip() { return tripTarget; }, trips: TRIPS, kcHome: KC_HOME, get hover() { return hover; }, get tripRoute() { return tripRoute; }, get tripVehicle() { return tripVehicle; }, tripVehicles: TRIP_VEHICLES, tripRoutes: ROUTES, startRoute: (key) => startRoute(routeByKey(key)), switchVehicle, endTrip: () => endRoute(), us66Sets, us66Routes: US66_ROUTES, us66KansasSegment: US66_KS_ROUTE, startUs66: (key) => startRoute(us66RouteByKey(key)), hold: false };
const m = /^(-?\d+\.\d+),(-?\d+\.\d+)$/.exec(params.get('at') || '');
if(hall.enabled&&params.get('tab')==='city-hall-video')hallNav.click(); else if(worldMap.enabled&&params.get('tab')==='world-map')mapNav.click(); else if (m && onGrid(tileAt(+m[1], +m[2]).c, tileAt(+m[1], +m[2]).r)) go(+m[1], +m[2], 'Your spot'); else go(DISTRICTS[0].lat, DISTRICTS[0].lon, DISTRICTS[0].name);
if(params.get('tab')==='civic')$('civic-btn').click(); if (params.get('tab') === '3rd-district') $('third-btn').click(); if (params.get('tab') === 'tour') $('tour-btn').click();
requestAnimationFrame(frame);
