/**
 * KC-3D — Truth Logistics in the living world [BUILD-COMPLETED, 2026-12-28].
 *
 * The world side of the Truth Logistics package (floor/truth-logistics/):
 * Howard's fleet sim, hubs, rental desk, rig visuals and signage
 * rotation, plus his approved 2026-12-28 upgrades — depots as working
 * places on a 24-hour clock, the freight board, trucks that remember,
 * the driver career ladder, personal rigs with lease-back, and Truth
 * rigs under the Law Enforcement Engine.
 *
 * Pattern follows kc-police.js (the Law Enforcement Engine's world
 * side): constructed by kc-3d.js with {ground, toMeters, toLatLon,
 * say, go, switchVehicle, openDesk} hooks, stepped from the frame
 * loop, and its terminal colliders join blocked() beside the church's.
 *
 * TWO CLOCKS, deliberately: the COMPANY runs at x60 (fleet dispatch,
 * board aging, lease-back — a line-haul day passes in minutes on the
 * wall), while the PLAYER's rentals and contracts run on real time,
 * because the player drives real miles. The seam is the freight
 * board's pay-lock at accept: the rate you took is the rate you're
 * paid. Depot shift changes read the real America/Chicago clock —
 * the yard crews work the player's actual day.
 *
 * Enforcement honesty: fleet units never speed by construction (the
 * sim caps them under the limit, like the street traffic), so the
 * Law Enforcement Engine reaches Truth rigs the way it reaches real
 * carriers — ROADSIDE INSPECTIONS. An undisclosed roadside squawk
 * (truth-trucks-memory.js) can draw a stop; outcomes are priced by
 * the engine's own evaluateViolation (first offense warns, repeats
 * multiply, court window applies) against a per-unit COMPANY record,
 * and land in the company safety record (truth-career.js) whose
 * pattern feed the Chief's queue reads. The player's own rented rig
 * is the exception: the player is a real driver in this world, so a
 * player inspection stop commits through the engine's real path —
 * loadDrivingRecord + commitCitation — onto the player's own docket.
 */
import * as THREE from './three.module.js';
import { createFleet, stepFleet, fleetCounts, trailerOffsetsM, STATE, FLEET_SIZE } from './truth-logistics/truth-fleet.js';
import { HUBS, HUB_ORDER, ROUTES } from './truth-logistics/truth-logistics-data.js';
import { hubFacility, yardSlot } from './truth-logistics/truth-hubs.js';
import { buildTruthCombination } from './truth-logistics/truth-rig-visual.js';
import { TruthRentalService } from './truth-logistics/truth-rental.js';
import { FreightBoard, payoutFor } from './truth-logistics/truth-freight-board.js';
import { newUnitMemory, accrue, rollSquawks, inspect, service, roadsideExposure, memoryLine, INSPECTION_ITEMS } from './truth-logistics/truth-trucks-memory.js';
import { newDriverProfile, recordDelivery, recordInspection, canHaul, rankOf, driverBoard, newSafetyRecord, recordSafety, safetyLine, chiefQueueFeed } from './truth-logistics/truth-career.js';
import { PersonalRigs } from './truth-logistics/truth-personal-rigs.js';
import { depotShiftAt, dwellRate, shiftChanges, clockLine } from './truth-logistics/truth-depot-clock.js';
import { unitWorldPosition, fleetRouteLenM } from './truth-logistics/truth-world-paths.js';
import { evaluateViolation, loadDrivingRecord, commitCitation } from './kc-law-enforcement-engine.js';

const TIME_SCALE = 60;               // company clock: 1 real second = 1 company minute
const PLAYER_ID = 'player';
const store = (key, fallback) => {
  try { const raw = localStorage.getItem(key); if (raw) return JSON.parse(raw); } catch { /* memory only */ }
  return fallback;
};
const save = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* memory only */ } };

export class TruthLogisticsLayer {
  constructor(scene, { ground, toMeters, toLatLon, say, go, switchVehicle, openDesk } = {}) {
    this.scene = scene;
    this.ground = ground; this.toMeters = toMeters; this.toLatLon = toLatLon;
    this.say = say || (() => {}); this.go = go || (() => {}); this.switchVehicle = switchVehicle || (() => {});
    this.openDesk = openDesk || (() => {});
    this.t0 = Date.now();
    this.companyNow = () => this.t0 + (Date.now() - this.t0) * TIME_SCALE;

    this.sim = createFleet();
    this.rental = new TruthRentalService({ sim: this.sim });
    this.board = new FreightBoard({ now: this.companyNow });
    this.rigs = new PersonalRigs({ now: this.companyNow });
    this.career = store('truth-driver-v1', null) || newDriverProfile(PLAYER_ID);
    this.safety = store('truth-safety-v1', null) || newSafetyRecord();
    this.memories = new Map();       // unit id -> trucks-memory record (fleet + rented)
    this.unitRecords = new Map();    // unit id -> company driving record {warnings, tickets}
    this.prevState = new Uint8Array(FLEET_SIZE);
    this.prevRoute = new Int16Array(FLEET_SIZE);
    this.contract = null;            // player haul in progress
    this.lastShift = depotShiftAt(new Date()).shift;
    this.lastBoardTick = 0;
    this.lastBridgeRoll = 0;
    this.officeLatch = null;
    this.colliders = [];
    this._buildFacilities();
    this._buildPools();
    this.board.tick();
  }

  memoryOf(unit) {
    if (!this.memories.has(unit)) this.memories.set(unit, newUnitMemory(unit));
    return this.memories.get(unit);
  }
  recordOf(unit) {
    if (!this.unitRecords.has(unit)) this.unitRecords.set(unit, { warnings: 0, tickets: 0 });
    return this.unitRecords.get(unit);
  }
  hubWorld(hubId) { const h = HUBS[hubId]; return this.toMeters(h.lat, h.lon); }

  /* ---------------- facilities: depots as working places ---------- */
  _buildFacilities() {
    this.facilities = {};
    const asphalt = new THREE.MeshStandardMaterial({ color: 0x17181c, roughness: 0.95 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x101014, roughness: 0.7, metalness: 0.2 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xc99700, roughness: 0.4, metalness: 0.6 });
    for (const hubId of HUB_ORDER) {
      const f = hubFacility(hubId);
      const c = this.hubWorld(hubId);
      const g = new THREE.Group();
      const y = this.ground(c.x, c.z) || 0;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(f.collider.maxX - f.collider.minX, 0.12, f.collider.maxZ - f.collider.minZ), asphalt);
      slab.position.set(c.x, y + 0.02, c.z); g.add(slab);
      // terminal along the yard's north edge, dock doors on its south face
      const t = f.terminal, tz = c.z + f.collider.minZ + t.dM / 2;
      const term = new THREE.Mesh(new THREE.BoxGeometry(t.wM, t.hM, t.dM), wallMat);
      term.position.set(c.x, y + t.hM / 2, tz); g.add(term);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(t.wM, 0.5, 0.15), goldMat);
      stripe.position.set(c.x, y + t.hM - 1.2, tz + t.dM / 2 + 0.08); g.add(stripe);
      const doorMat = new THREE.MeshStandardMaterial({ color: 0x2c2f36, roughness: 0.6, metalness: 0.5 });
      const doors = Math.min(t.dockDoors, 24);
      for (let i = 0; i < doors; i++) {
        const door = new THREE.Mesh(new THREE.BoxGeometry(3, 3.4, 0.12), doorMat);
        door.position.set(c.x - t.wM / 2 + 2 + i * ((t.wM - 4) / doors), y + 1.7, tz + t.dM / 2 + 0.06); g.add(door);
      }
      // the name over the doors, in the fleet's own lettering
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 96;
      const ctx = cv.getContext('2d'); ctx.fillStyle = '#101014'; ctx.fillRect(0, 0, 1024, 96);
      ctx.fillStyle = '#d8b13a'; ctx.font = 'bold 64px Arial, sans-serif'; ctx.textBaseline = 'middle';
      ctx.fillText(t.signText, 24, 50);
      const signTex = new THREE.CanvasTexture(cv); signTex.colorSpace = THREE.SRGBColorSpace;
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(46, t.wM * 0.5), 4.3), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 }));
      sign.position.set(c.x, y + t.hM - 3.4, tz + t.dM / 2 + 0.12); g.add(sign);
      // dispatch office: a small lit block at the yard's south-east —
      // the walk-up window (tweak 1: the board is a place first)
      const office = new THREE.Mesh(new THREE.BoxGeometry(9, 3.4, 6), new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.8 }));
      const ox = c.x + f.collider.maxX - 12, oz = c.z + f.collider.maxZ - 10;
      office.position.set(ox, y + 1.7, oz); g.add(office);
      // the dispatch window itself: lit amber, the board's physical home
      const win = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.6), new THREE.MeshStandardMaterial({ color: 0xffca7a, emissive: 0x8a5a10, roughness: 0.3 }));
      win.position.set(ox, y + 1.9, oz + 3.02); g.add(win);
      this.scene.add(g);
      this.colliders.push({ minX: c.x - t.wM / 2, maxX: c.x + t.wM / 2, minZ: tz - t.dM / 2, maxZ: tz + t.dM / 2 });
      this.facilities[hubId] = { group: g, office: { x: ox, z: oz }, anchorWorld: c, facility: f };
    }
  }

  /** The walk-up dispatch office: hub id when (x,z) is at its window. */
  officeNear(x, z) {
    for (const hubId of HUB_ORDER) { const o = this.facilities[hubId].office; if (Math.hypot(x - o.x, z - o.z) < 26) return hubId; }
    return null;
  }

  /* ---------------- rig pools ------------------------------------- */
  _buildPools() {
    const mk = (config, n) => Array.from({ length: n }, () => {
      const grp = buildTruthCombination(config, { makeCanvas: (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; } });
      const parts = { root: grp, tractor: grp.children[0], trailers: grp.userData.trailers, dollies: grp.userData.dollies, config };
      for (const t of parts.trailers) grp.remove(t);
      for (const d of parts.dollies) grp.remove(d);
      this.scene.add(grp); for (const t of parts.trailers) this.scene.add(t); for (const d of parts.dollies) this.scene.add(d);
      parts.hide = () => { grp.visible = false; for (const t of parts.trailers) t.visible = false; for (const d of parts.dollies) d.visible = false; };
      parts.hide();
      return parts;
    });
    this.roadPool = [...mk('single', 8), ...mk('double', 5), ...mk('triple', 5)];
    this.yardPool = [...mk('single', 6), ...mk('double', 4), ...mk('triple', 4)];
  }
  _placeRig(parts, routeId, dir, sM) {
    const lenM = fleetRouteLenM(routeId);
    const at = (s) => { const p = unitWorldPosition(routeId, dir, s, lenM); const w = this.toMeters(p.lat, p.lon); return { ...w, lat: p.lat, lon: p.lon }; };
    const a = at(sM), b = at(sM + dir * 12);
    const yaw = Math.atan2(b.x - a.x, b.z - a.z);
    parts.root.position.set(a.x, (this.ground(a.x, a.z) || 0) + 0.05, a.z); parts.root.rotation.y = yaw; parts.root.visible = true;
    const offs = trailerOffsetsM(parts.config);
    parts.trailers.forEach((t, k) => {
      const s2 = sM - dir * offs[k];
      const p = at(s2), q = at(s2 + dir * 12);
      t.position.set(p.x, (this.ground(p.x, p.z) || 0) + 0.05, p.z); t.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); t.visible = true;
    });
    parts.dollies.forEach((d, k) => {
      const s2 = sM - dir * (offs[k] + offs[k + 1]) / 2;
      const p = at(s2); d.position.set(p.x, (this.ground(p.x, p.z) || 0) + 0.05, p.z); d.rotation.y = yaw; d.visible = true;
    });
  }

  /* ---------------- frame update ---------------------------------- */
  update(dt, view = {}) {
    // fleet stepping on the company clock, with the pre-dawn wave
    // burning AT_HUB dwell faster (tweak 1: the yard empties early)
    const rate = dwellRate(new Date());
    let simDt = dt * TIME_SCALE, guard = 0;
    while (simDt > 0 && guard++ < 240) {
      const step = Math.min(simDt, 1);
      if (rate > 1) for (let i = 0; i < FLEET_SIZE; i++) if (this.sim.state[i] === STATE.AT_HUB) this.sim.dwell[i] = Math.max(0, this.sim.dwell[i] - step * (rate - 1));
      stepFleet(this.sim, step);
      simDt -= step;
    }
    this._onArrivals();
    // shift change: announce + the desk clock line moves
    const changes = shiftChanges(new Date(Date.now() - dt * 1000), new Date());
    if (changes.length) { this.lastShift = depotShiftAt(new Date()).shift; this.say(changes[0] === 'day-crew-on' ? 'Truth Logistics: the day crew takes the yard. Night tractors park; the board turns over.' : 'Truth Logistics: the night crew hooks and rolls. Day tractors come home to the yard.'); }
    // freight board tick (company-hourly)
    if (Date.now() - this.lastBoardTick > 60000) { this.lastBoardTick = Date.now(); this.board.tick(); }
    // roadside-inspection bridge for the fleet (see header)
    if (Date.now() - this.lastBridgeRoll > 45000) { this.lastBridgeRoll = Date.now(); this._bridgeRoll(); }
    this._renderRigs(view);
    this._contractTick(view);
    // walk-up dispatch office prompt, latched per approach
    const near = view.x !== undefined ? this.officeNear(view.x, view.z) : null;
    if (near && this.officeLatch !== near) { this.officeLatch = near; this.say(`Truth Logistics dispatch — ${HUBS[near].role}. The freight board is on the office wall: Companies menu, Truth Logistics desk.`); }
    if (!near) this.officeLatch = null;
    if (this.deskEl && Date.now() - (this._deskAt || 0) > 4000) { this._deskAt = Date.now(); this.renderDesk(); }
  }

  _onArrivals() {
    for (let i = 0; i < FLEET_SIZE; i++) {
      const was = this.prevState[i], now = this.sim.state[i];
      if (was === STATE.ON_ROAD && now === STATE.AT_HUB) {
        const route = ROUTES[this.prevRoute[i]];
        if (route) { const mem = this.memoryOf(this.sim.roster[i].unit); accrue(mem, route.lengthMi); rollSquawks(mem); }
      }
      this.prevState[i] = now; this.prevRoute[i] = this.sim.route[i];
    }
  }

  /* ------- Law Enforcement Engine bridge: roadside inspections ----- */
  _bridgeRoll() {
    for (let i = 0; i < FLEET_SIZE; i++) {
      if (this.sim.state[i] !== STATE.ON_ROAD) continue;
      const unit = this.sim.roster[i].unit, mem = this.memoryOf(unit);
      const exposure = roadsideExposure(mem);
      if (!exposure.length) continue;
      if (Math.random() > 0.35) continue;
      const rec = this.recordOf(unit);
      const citation = evaluateViolation({ jurisdictionId: 'corridor_hp', violationType: 'signal', record: rec });
      const hub = HUB_ORDER[this.sim.hub[i]] || 'kc';
      if (citation.type === 'WARNING') { rec.warnings++; recordSafety(this.safety, hub, 'stop', unit + ' warned at a roadside inspection'); this.say(`Roadside inspection: ${unit} warned by Trooper Hale's patrol — ${exposure[0].text}. The shop will hear about it.`); }
      else { rec.tickets++; recordSafety(this.safety, hub, 'stop'); recordSafety(this.safety, hub, 'citation', unit + ' equipment citation ' + citation.id); recordSafety(this.safety, hub, 'inspection-fail', exposure[0].text); this.say(`Roadside inspection: ${unit} failed on a ${exposure[0].system} fault nobody caught at the yard — company citation ${citation.id}, ${citation.fine} play credits, on the company's paper.`); }
      for (const sq of exposure) sq.found = true;   // the trooper found them; now they're known
      save('truth-safety-v1', this.safety);
    }
  }

  /** The player's own inspection stop — the engine's real path. */
  playerInspectionStop(mem) {
    const exposure = roadsideExposure(mem);
    if (!exposure.length) return null;
    const record = loadDrivingRecord();
    const citation = evaluateViolation({ jurisdictionId: 'corridor_hp', violationType: 'signal', record });
    commitCitation(citation);
    for (const sq of exposure) sq.found = true;
    return citation;
  }

  /* ---------------- rendering: road + yard ------------------------- */
  _renderRigs(view) {
    const cx = view.x ?? 0, cz = view.z ?? 0;
    const road = [];
    for (let i = 0; i < FLEET_SIZE; i++) {
      if (this.sim.state[i] !== STATE.ON_ROAD) continue;
      const route = ROUTES[this.sim.route[i]]; if (!route) continue;
      const p = unitWorldPosition(route.id, this.sim.dir[i], this.sim.s[i], fleetRouteLenM(route.id));
      const w = this.toMeters(p.lat, p.lon);
      road.push({ i, route, d: Math.hypot(w.x - cx, w.z - cz) });
    }
    road.sort((a, b) => a.d - b.d);
    const byCfg = { single: [], double: [], triple: [] };
    for (const parts of this.roadPool) parts.hide(), byCfg[parts.config].push(parts);
    for (const r of road) {
      if (r.d > 2600) break;
      const cfg = this.sim.roster[r.i].config, parts = byCfg[cfg].shift();
      if (!parts) continue;
      this._placeRig(parts, r.route.id, this.sim.dir[r.i], this.sim.s[r.i]);
    }
    // yard: parked rigs at the hub nearest the camera
    let nearHub = null, nd = Infinity;
    for (const hubId of HUB_ORDER) { const w = this.facilities[hubId].anchorWorld, d = Math.hypot(w.x - cx, w.z - cz); if (d < nd) { nd = d; nearHub = hubId; } }
    const yardByCfg = { single: [], double: [], triple: [] };
    for (const parts of this.yardPool) parts.hide(), yardByCfg[parts.config].push(parts);
    if (nearHub && nd < 1600) {
      const hi = HUB_ORDER.indexOf(nearHub), c = this.facilities[nearHub].anchorWorld;
      let slot = 0;
      for (let i = 0; i < FLEET_SIZE && slot < 14; i++) {
        if (this.sim.state[i] !== STATE.AT_HUB || this.sim.hub[i] !== hi) continue;
        const cfg = this.sim.roster[i].config, parts = yardByCfg[cfg].shift(); if (!parts) continue;
        const s = yardSlot(nearHub, slot++);
        parts.root.position.set(c.x + s.x, (this.ground(c.x + s.x, c.z + s.z) || 0) + 0.05, c.z + s.z);
        parts.root.rotation.y = (s.headingDeg * Math.PI) / 180; parts.root.visible = true;
        const offs = trailerOffsetsM(cfg);
        parts.trailers.forEach((t, k) => { const back = offs[k]; t.position.set(c.x + s.x - Math.sin(parts.root.rotation.y) * back, parts.root.position.y, c.z + s.z - Math.cos(parts.root.rotation.y) * back); t.rotation.y = parts.root.rotation.y; t.visible = true; });
      }
    }
  }

  /* ---------------- the player contract ---------------------------- */
  beginContract(loadId) {
    if (this.contract) { this.say('You are already under a load. Finish it or release it at the desk.'); return; }
    let load;
    try { load = this.board.accept(loadId, { by: PLAYER_ID, canHaul: (c) => canHaul(this.career, c) }); }
    catch (e) { this.say('Dispatch: ' + e.message); return; }
    this.contract = { load, stage: 'to-pickup', inspected: false, midRolled: false };
    const h = HUBS[load.from];
    this.say(`Load ${load.id} is yours: ${load.cargo}, ${h.role} to ${HUBS[load.to].role}, ${load.payLocked} play credits on delivery. Get to the ${h.city} yard.`);
    this.go(h.lat, h.lon, 'Truth Logistics — ' + h.role);
  }
  releaseContract() {
    if (!this.contract) return;
    this.board.release(this.contract.load.id);
    if (this.contract.rentalId) { try { this.rental.returnTruck(PLAYER_ID, this.contract.rentalId); } catch { /* already settled */ } }
    this.contract = null;
    this.say('Load released back to the board.');
  }
  _contractTick(view) {
    const c = this.contract; if (!c || view.x === undefined) return;
    const here = this.toLatLon(view.x, view.z);
    const nearHub = (hubId, m) => Math.abs(here.lat - HUBS[hubId].lat) * 110540 < m && Math.abs(here.lon - HUBS[hubId].lon) * 111320 * Math.cos((here.lat * Math.PI) / 180) < m;
    if (c.stage === 'to-pickup' && nearHub(c.load.from, 220)) {
      // rent the truck out of the origin hub's staged fleet, then pre-trip
      try {
        const rental = this.rental.rentTruck({ playerId: PLAYER_ID, hubId: c.load.from, config: c.load.config, hours: 8 });
        c.rentalId = rental.id; c.unit = rental.unit;
        c.stage = 'pre-trip';
        this.say(`${rental.unit} is spotted for you at ${HUBS[c.load.from].role}. Walk the pre-trip at the desk — or roll without it and take your chances with the corridor patrol.`);
        this.openDesk();
      } catch (e) { this.say('The yard cannot spot your truck: ' + e.message); this.board.release(c.load.id); this.contract = null; }
      return;
    }
    if (c.stage === 'rolling') {
      const total = fleetRouteLenM(c.load.routeId);
      if (!c.midRolled) {
        // mid-route: the corridor patrol rolls on undisclosed squawks
        const mem = this.memoryOf(c.unit);
        if (roadsideExposure(mem).length && Math.random() < 0.5) {
          const citation = this.playerInspectionStop(mem);
          recordSafety(this.safety, c.load.from, 'stop'); recordSafety(this.safety, c.load.from, 'inspection-fail', 'player rig, undisclosed squawk');
          save('truth-safety-v1', this.safety);
          if (citation) this.say(`Roadside inspection. The trooper found what the walk-around would have: citation ${citation.id} is on YOUR docket now — ${citation.fine} play credits, court date set. The load still rolls.`);
          c.clean = false;
        }
        c.midRolled = true;
      }
      if (nearHub(c.load.to, 220)) this._deliver();
    }
  }
  completePreTrip(itemsChecked) {
    const c = this.contract; if (!c || c.stage !== 'pre-trip') return;
    const mem = this.memoryOf(c.unit);
    const report = inspect(mem, itemsChecked);
    const xp = recordInspection(this.career, { found: report.found.length, clean: report.clean });
    if (report.found.length) { for (const sq of report.found) recordSafety(this.safety, c.load.from, 'squawk-found', sq.text); this.say(`Pre-trip caught ${report.found.length} squawk${report.found.length === 1 ? '' : 's'}: ${report.found.map((s) => s.text).join('; ')}. The shop clears them before you roll — and the company pays you a ${report.bonus}-credit clean-inspection bonus for catching them yourself.`); const svc = service(mem); void svc; }
    else this.say(report.clean ? `Full walk-around, nothing to find. Verified clean — ${report.bonus}-credit bonus, and the corridor has nothing on this truck.` : 'Partial check noted. What you did not look at, the road may.');
    if (report.bonus) this._credit(report.bonus);
    c.inspected = true; c.clean = true;
    save('truth-driver-v1', this.career); save('truth-safety-v1', this.safety);
    this._rollOut();
  }
  rollWithoutInspection() {
    const c = this.contract; if (!c || c.stage !== 'pre-trip') return;
    c.inspected = false; c.clean = true;
    this.say('Rolling without a walk-around. The truck keeps its secrets; the corridor patrol charges for them.');
    this._rollOut();
  }
  _rollOut() {
    const c = this.contract;
    c.stage = 'rolling';
    this.switchVehicle('semi');
    this.say(`${c.unit} is yours: ${c.load.cargo} for ${HUBS[c.load.to].role}, ${HUBS[c.load.to].city}. Drive it there — all roads, your pace, your record.`);
  }
  _deliver() {
    const c = this.contract;
    const done = this.board.complete(c.load.id);
    this._credit(done.payout);
    const clean = c.clean !== false;
    const fleetRoute = ROUTES.find((r) => r.id === c.load.routeId);
    const rec = recordDelivery(this.career, { route: c.load.routeId, dir: fleetRoute && fleetRoute.from === c.load.from ? 1 : -1, config: c.load.config, clean, pay: done.payout });
    if (clean) recordSafety(this.safety, c.load.to, 'clean-delivery', c.load.id);
    try { this.rental.returnTruck(PLAYER_ID, c.rentalId); } catch { /* settled */ }
    const mem = this.memoryOf(c.unit); accrue(mem, ROUTES.find((r) => r.id === c.load.routeId)?.lengthMi || 0); rollSquawks(mem);
    save('truth-driver-v1', this.career); save('truth-safety-v1', this.safety);
    this.say(`Delivered. ${done.payout} play credits on ${c.load.id}. ${rankOf(this.career).label}, ${this.career.xp} XP${rec.events.length ? ' — ' + rec.events.join(', ') : ''}. The board remembers; so does the truck.`);
    this.contract = null;
  }
  _credit(amount) {
    // settlement seam: payouts land in the same local profile ledger
    // the rental desk debits (truth-rental.js's store)
    const p = this.rental._profile(PLAYER_ID); p.credits += amount; this.rental._save();
  }

  /* ---------------- the desk (Companies dialog surface) ------------ */
  buildDesk(el) { this.deskEl = el; this.renderDesk(); }
  renderDesk() {
    const el = this.deskEl; if (!el) return;
    el.textContent = '';
    const h = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
    el.append(h('h3', 'Truth Logistics — dispatch desk'));
    el.append(h('p', clockLine(new Date()) + ' · ' + (() => { const c = fleetCounts(this.sim); return `${c.onRoad} rigs rolling, ${c.atHub} on yards`; })()));
    // freight board
    el.append(h('h4', 'Freight board'));
    const list = h('div');
    for (const load of this.board.openLoads().slice(0, 6)) {
      const row = h('p', `${load.id} · ${HUBS[load.from].city.split(',')[0]} -> ${HUBS[load.to].city.split(',')[0]} · ${load.config} · ${load.cargo} · ${load.payNow} cr${load.pastWindow ? ' · PAST WINDOW — pays more, may cancel' : ''}${load.emergency ? ' · EMERGENCY' : ''}`);
      const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Take this load';
      b.addEventListener('click', () => this.beginContract(load.id));
      row.append(' ', b); list.append(row);
    }
    el.append(list);
    if (this.contract) {
      const c = this.contract;
      el.append(h('p', `Under load ${c.load.id}: ${c.load.cargo} — ${c.stage === 'pre-trip' ? 'pre-trip at the desk' : c.stage === 'to-pickup' ? 'get to the origin yard' : 'rolling to ' + HUBS[c.load.to].city}`));
      const rel = document.createElement('button'); rel.type = 'button'; rel.textContent = 'Release this load'; rel.addEventListener('click', () => this.releaseContract()); el.append(rel);
      if (c.stage === 'pre-trip') {
        const box = h('div');
        box.append(h('p', 'Pre-trip walk-around — check what you check:'));
        const boxes = {};
        for (const item of INSPECTION_ITEMS) { const lab = document.createElement('label'); const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = true; boxes[item.id] = cb; lab.append(cb, ' ' + item.label); box.append(lab, document.createElement('br')); }
        const done = document.createElement('button'); done.type = 'button'; done.textContent = 'Complete pre-trip';
        done.addEventListener('click', () => this.completePreTrip(Object.keys(boxes).filter((k) => boxes[k].checked)));
        const skip = document.createElement('button'); skip.type = 'button'; skip.textContent = 'Roll without inspection';
        skip.addEventListener('click', () => this.rollWithoutInspection());
        box.append(done, ' ', skip); el.append(box);
      }
    }
    // driver board
    el.append(h('h4', 'Driver board'));
    el.append(h('p', `You: ${rankOf(this.career).label} · ${this.career.xp} XP · endorsements: ${this.career.endorsements.join(', ') || 'none yet'} · clean deliveries ${this.career.cleanDeliveries}`));
    for (const d of driverBoard(this.sim.roster, 4)) el.append(h('p', `${d.name} — ${d.rank} · ${d.cleanDeliveries} clean`));
    el.append(h('p', 'Company safety: ' + safetyLine(this.safety.company)));
    const feed = chiefQueueFeed(this.safety);
    if (feed.length) el.append(h('p', 'With the Chief’s review queue: ' + feed.map((f) => f.note).join(' ')));
    // rental + personal rigs, one line each (full flows ride the same desk)
    const av = this.rental.availability('kc');
    el.append(h('p', `Kansas City yard rental — staged now: ${Object.entries(av.configs).map(([k, v]) => `${v.label} ${v.staged} @ ${v.ratePerHour} cr/h`).join(' · ')} (Rent a Truck, in this menu)`));
    const mine = this.rigs.rigsOf(PLAYER_ID);
    el.append(h('p', mine.length ? 'Your rigs: ' + mine.map((r) => `${r.id} ${r.label} at ${HUBS[r.homeHub].city.split(',')[0]} — ${r.status} · ${memoryLine(r.memory)}`).join(' | ') : 'No personal rig yet — the desk sells tractors in play credits (placeholder prices, Howard’s pricing pass pending).'));
  }
}
