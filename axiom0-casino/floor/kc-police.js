/**
 * KC-3D LAW ENFORCEMENT ENGINE — THE WORLD SIDE.
 *
 * Howard's engine (kc-law-enforcement-engine.js) is the system core: detection,
 * warnings, scaled tickets, fleeing escalation, court rulings, the driving record.
 * This module is everything the engine needs from the world, fed per frame:
 *
 *   JURISDICTION POLYGONS — world-metre boxes built from the same lat/lon boundaries
 *     as the map's own city partition (kc-grid.js cityAt): Chicago, Tulsa, Oklahoma
 *     City, St. Louis, Kansas City (split around the Wichita box, which has no
 *     jurisdiction in the law table and so falls to the corridor default, exactly as
 *     the engine's resolveJurisdiction falls back to 'corridor_hp').
 *   PATROL UNITS — marked units (motor-pool 'police', the roster's vehicleId carried
 *     as each unit's label) driving the Census streets like the traffic, on every
 *     served road class in every city; hasPatrolNearby = a unit within sight range.
 *   ROAD CLASS — from the map's street under the player: cls 1 → 'highway',
 *     arterial → 'arterial', else 'local'.
 *   SIGNAL NODES — the traffic signals the map actually builds (kc-traffic.js):
 *     crossing one on its red phase emits nodeViolation 'signal'. The map builds no
 *     stop-sign objects, so 'stop' is never emitted — nothing is faked.
 *
 * The stop itself: when the engine raises pursuitActive, the nearest unit lights up
 * and works in behind the player; the engine ends the stop when the player stops,
 * and its citation is handed to the page's officer panel. [BUILD-COMPLETED] One
 * world-side addition the kit leaves open: if every unit is left more than 600 m
 * behind for 12 s, the stop is abandoned (no citation) — outrunning the stop stays
 * possible, as the original order required; the engine's math is untouched.
 *
 * Officers, laws, fines and court are NOT here: kc-police-roster.js (Howard's edit
 * file), kc-municipal-laws.js, kc-law-enforcement-engine.js.
 */
import * as THREE from './three.module.js';
import { Pool, sizeOf } from './motor-pool.js';
import { nextStreets, speedOf, green } from './kc-traffic.js';
import { createEnforcementState, tickEnforcement, loadDrivingRecord, saveDrivingRecord, payTicket, resolveInCourt, pickOfficer } from './kc-law-enforcement-engine.js';
import { MUNICIPAL_LAWS, getEffectiveSpeedLimit } from './kc-municipal-laws.js';
import { POLICE_ROSTER, TACTICAL_SUPPORT_PROFILES } from './kc-police-roster.js';
import { TacticalAudioEngine } from './kc-tactical-audio.js';
import { buildSupportAttributes } from './kc-tactical-support.js';
import { createOfficerRigAttributes, stepOfficerMovement, OFFICER_STATES } from './kc-officer-rig.js';
import { resolveOfficerCue } from './kc-cue-rig-bridge.js';

export const MPH_PER_MS = 2.237;
const SIGHT = 130;              // m — patrol sight range for hasPatrolNearby
const MAX_UNITS = 8;
const UNIT_PAINT = 0x0d0f14;
const CREDITS_KEY = 'kc3d-play-credits-v1';
const CITY_ANCHORS = { kansas_city: [39.0997, -94.5786], st_louis: [38.6270, -90.1994], chicago: [41.8781, -87.6298], oklahoma_city: [35.4676, -97.5164], tulsa: [36.1540, -95.9928] };

/** Jurisdiction polygons in world metres, from lat/lon boxes (first match wins,
 *  mirroring cityAt's precedence; no match → the engine's 'corridor_hp' default). */
export function buildPolygons(toMeters) {
  const box = (id, latA, latB, lonA, lonB) => {
    const p = toMeters(latA, lonA), q = toMeters(latB, lonB);
    return { id, minX: Math.min(p.x, q.x), maxX: Math.max(p.x, q.x), minZ: Math.min(p.z, q.z), maxZ: Math.max(p.z, q.z) };
  };
  return [
    box('chicago', 41.3, 44.5, -88.1, -84.5),
    box('tulsa', 35.85, 36.5, -96.45, -95.5),
    box('oklahoma_city', 34.9, 35.85, -104, -96.95),
    box('st_louis', 35.9, 40.0, -90.75, -84.5),
    box('kansas_city', 38.05, 44.5, -104, -94.344),   // north of the Wichita box
    box('kansas_city', 33.0, 38.05, -96.9, -94.344),   // east of the Wichita box
    box('kansas_city', 33.0, 37.3, -104, -97.75),     // south-west of the Wichita box
    box('kansas_city', 37.3, 38.05, -104, -97.75),    // west of the Wichita box
  ];
}

export class Police {
  /**
   * scene; ground(x,z); traffic (streets/lights/time); toMeters(lat,lon) → {x,z};
   * toLatLon(x,z) → {lat, lon};
   * hooks: { say(text), onBanner(text), onPullOver(officer), onCitation(citation), onEscaped() }
   */
  constructor(scene, { ground, traffic, toMeters, toLatLon, hooks = {} }) {
    Object.assign(this, { ground, traffic, toMeters, toLatLon, hooks });
    this.group = new THREE.Group(); scene.add(this.group);
    this.pool = new Pool(this.group, 'police', MAX_UNITS, { detail: true, shadows: true });
    this.half = sizeOf('police').L / 2;
    this.polygons = buildPolygons(toMeters);
    this.anchorPts = Object.fromEntries(Object.entries(CITY_ANCHORS).map(([k, [la, lo]]) => [k, toMeters(la, lo)]));
    this.state = createEnforcementState();
    this.units = [];
    this.stopUnit = null;
    this.time = 0; this.scanT = 0; this.feedT = 0;
    this.roadClass = 'local'; this.rural = false;
    this.cornerCooldown = new Map();
    this.lostT = 0; this.wasPursuit = false; this.lastCitation = null; this.lastBanner = '';
    this.painted = new Set();
    /* tactical audio (Howard's wiring spec §4): lock tone + squelch on jurisdiction
       change, distance-attenuated siren per pursuit frame, mute follows master sound */
    this.audio = new TacticalAudioEngine();
    this.fleeMirror = 0; this.lastJurisdiction = this.state.jurisdictionId;
    if (typeof window !== 'undefined') {
      const unlock = () => { this.audio.init(); if (this.audio.ctx?.state === 'suspended') this.audio.ctx.resume(); };
      window.addEventListener('pointerdown', unlock, { once: true });
      window.addEventListener('keydown', unlock, { once: true });
    }
    /* the play-credit purse the court's payTicket spends from (house starting balance 1,000) */
    this.balance = (() => { try { const v = Number(localStorage.getItem(CREDITS_KEY)); return Number.isFinite(v) && v >= 0 ? v : 1000; } catch { return 1000; } })();
  }

  get record() { return loadDrivingRecord(); }
  get jurisdictionId() { return this.state.jurisdictionId; }
  get law() { return MUNICIPAL_LAWS[this.state.jurisdictionId] || MUNICIPAL_LAWS.corridor_hp; }
  get limit() { return getEffectiveSpeedLimit(this.state.jurisdictionId, this.roadClass, this.rural); }
  get pursuitActive() { return this.state.pursuitActive; }

  spendCredits = (amount) => {
    if (this.balance < amount) return false;
    this.balance -= amount;
    try { localStorage.setItem(CREDITS_KEY, String(this.balance)); } catch { /* in-memory */ }
    return true;
  };
  pay(id) { return payTicket(id, this.spendCredits); }
  court(id, plea) { return resolveInCourt(id, plea); }

  /* ---------------- patrol units ---------------- */

  spawnUnit(x, z) {
    const streets = this.traffic.streets || [];
    const near = streets.filter((s) => s.pts.length > 1 && s.pts.some((p) => { const d = Math.hypot(p.x - x, p.z - z); return d > 55 && d < 250; }));
    if (!near.length) return null;
    const s = near[Math.floor(Math.random() * near.length)], pts = Math.random() < 0.5 ? s.pts : [...s.pts].reverse();
    const i = Math.floor(Math.random() * (pts.length - 1));
    const u = { pts, i, t: Math.random() * 4, street: s, v: speedOf(s) * 0.7, x: pts[i].x, z: pts[i].z, yaw: 0, mode: 'patrol', jurisdictionId: 'kansas_city', vehicleId: 'patrol_sedan_kcpd', seed: Math.random() * 997, rolled: 0 };
    this.units.push(u); return u;
  }

  stepUnit(u, dt, targetSpeed, toward = null) {
    u.v += Math.max(-9 * dt, Math.min(3.2 * dt, targetSpeed - u.v));
    let go = u.v * dt; u.rolled = go;
    for (let guard = 0; go > 0 && guard < 8; guard++) {
      const a = u.pts[u.i], b = u.pts[u.i + 1]; if (!a || !b) break;
      const L = Math.hypot(b.x - a.x, b.z - a.z);
      if (u.t + go < L) { u.t += go; go = 0; }
      else {
        go -= L - u.t; u.i++; u.t = 0;
        if (u.i >= u.pts.length - 1 && !this.turnUnit(u, toward)) { u.pts = [...u.pts].reverse(); u.i = 0; u.t = 0; }
      }
    }
    const a = u.pts[u.i], b = u.pts[u.i + 1]; if (!a || !b) return;
    const L = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / L, uz = (b.z - a.z) / L, lane = u.street.width / 4;
    u.x = a.x + ux * u.t - uz * lane; u.z = a.z + uz * u.t + ux * lane;
    const yaw = Math.atan2(ux, uz); let d = yaw - u.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    u.yaw += d * Math.min(1, dt * 6);
  }

  turnUnit(u, toward) {
    const p = u.pts[u.pts.length - 1];
    let opts = nextStreets(this.traffic.streets, p, u.street);
    if (!opts.length) return false;
    if (toward) {
      let best = null, bd = Infinity;
      for (const o of opts) { const q = o.pts[o.pts.length - 1], d = Math.hypot(q.x - toward.x, q.z - toward.z); if (d < bd) { bd = d; best = o; } }
      if (best && Math.random() < 0.8) opts = [best];
    }
    const o = opts[Math.floor(Math.random() * opts.length)];
    u.pts = o.pts; u.street = o.street; u.i = 0; u.t = 0; return true;
  }

  steerUnit(u, dt, tx, tz) {
    const dx = tx - u.x, dz = tz - u.z, dist = Math.hypot(dx, dz);
    const target = Math.atan2(dx, dz); let d = target - u.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    u.yaw += Math.max(-2.2 * dt, Math.min(2.2 * dt, d));
    const want = dist > 14 ? 17 : dist > 4 ? Math.max(2, dist * 0.9) : 0;
    u.v += Math.max(-10 * dt, Math.min(3.5 * dt, want - u.v));
    u.x += Math.sin(u.yaw) * u.v * dt; u.z += Math.cos(u.yaw) * u.v * dt; u.rolled = u.v * dt;
    return dist;
  }

  nearestUnit(x, z, maxD) {
    let best = null, bd = maxD;
    for (const u of this.units) { const d = Math.hypot(u.x - x, u.z - z); if (d < bd) { bd = d; best = u; } }
    return best;
  }

  /** The officer waves you on: called when the citation panel closes. */
  releaseStop() { if (this.stopUnit) { this.stopUnit.mode = 'patrol'; this.stopUnit = null; } }

  /* ---------------- per-frame ---------------- */

  /** ctx: { driving, player: {x, z, v, yaw}, streetName } — player.v is m/s. */
  update(dt, ctx) {
    this.time += dt;
    const P = ctx.player, speedMph = Math.abs(P.v || 0) * MPH_PER_MS;

    /* patrol strength near the player, on all roads */
    this.units = this.units.filter((u) => u === this.stopUnit || Math.hypot(u.x - P.x, u.z - P.z) < 460);
    if (this.units.length < 5 && this.time % 1 < dt) this.spawnUnit(P.x, P.z);
    for (const u of this.units) {
      const jid = this.jurisdictionOf(u.x, u.z);
      if (jid !== u.jurisdictionId) { u.jurisdictionId = jid; u.vehicleId = (POLICE_ROSTER[jid] || POLICE_ROSTER.corridor_hp).vehicleId; }
    }

    /* the frame the engine eats */
    this.feedT -= dt;
    if (this.feedT <= 0) {
      this.feedT = 0.35;
      let street = null, bd = 42;
      for (const s of this.traffic.streets || []) for (const p of s.pts) { const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < bd) { bd = d; street = s; } }
      this.roadClass = !street ? 'local' : street.cls === 1 ? 'highway' : street.arterial ? 'arterial' : 'local';
      this.postedStreet = street; // the Living Code (piece 6): the posted segment the citation resolver reads
      let nd = Infinity;
      for (const a of Object.values(this.anchorPts)) nd = Math.min(nd, Math.hypot(a.x - P.x, a.z - P.z));
      this.rural = nd > 20000;
    }
    const nodeViolation = ctx.driving ? this.signalCheck(ctx, speedMph) : null;
    const hasPatrolNearby = !!this.stopUnit || !!this.nearestUnit(P.x, P.z, SIGHT);

    if (ctx.driving) {
      const prevJurisdiction = this.state.jurisdictionId;
      tickEnforcement(this.state, {
        dt, x: P.x, z: P.z, speedMph, roadClass: this.roadClass, isRuralCorridor: this.rural,
        hasPatrolNearby, nodeViolation, polygons: this.polygons, now: Date.now(),
        postedLimit: this.postedStreet ? Math.round(speedOf(this.postedStreet) * 2.237) : null,
      });
      /* §4: on jurisdiction change — lock tone + radio squelch for the new profile */
      if (this.state.jurisdictionId !== prevJurisdiction) {
        const prof = TACTICAL_SUPPORT_PROFILES[this.state.jurisdictionId] || TACTICAL_SUPPORT_PROFILES.corridor_hp;
        this.audio.playJurisdictionLock(prof.audioProfile);
        this.audio.playRadioSquelch(prof.audioProfile.squelchTailMs);
      }
      if (this.state.pursuitActive && speedMph >= 3) this.fleeMirror += dt;
      /* jurisdiction banner (the engine throttles changes itself) */
      if (this.state.bannerText && this.state.bannerText !== this.lastBanner) {
        this.lastBanner = this.state.bannerText;
        this.hooks.onBanner?.(this.state.bannerText);
      }
      /* a stop begins: light up the nearest unit, speak the pull-over line */
      if (this.state.pursuitActive && !this.wasPursuit) {
        this.stopUnit = this.nearestUnit(P.x, P.z, 700) || this.spawnUnit(P.x, P.z);
        if (this.stopUnit) this.stopUnit.mode = 'engage';
        const officer = pickOfficer(this.state.jurisdictionId);
        this.engagedOfficer = officer;
        this.rig = { attrs: createOfficerRigAttributes(this.state.jurisdictionId, officer), state: OFFICER_STATES.PATROL_CRUISE, stateTimer: 0, targetSpeedMps: 0, animClip: null };
        const prof = TACTICAL_SUPPORT_PROFILES[this.state.jurisdictionId] || TACTICAL_SUPPORT_PROFILES.corridor_hp;
        this.audio.playOfficerCue(resolveOfficerCue(officer, 'pullOver', prof.audioProfile), prof.audioProfile);
        this.hooks.onPullOver?.(officer);
        this.hooks.say?.(officer.voiceLines.pullOver);
      }
      /* the stop ends in a citation: siren drops BEFORE the panel opens (§4), the
         support attributes ride on the citation payload into COURT and RECORD */
      if (this.state.activeCitation && this.state.activeCitation !== this.lastCitation) {
        this.lastCitation = this.state.activeCitation;
        const citation = this.state.activeCitation;
        const prof = TACTICAL_SUPPORT_PROFILES[citation.jurisdictionId] || TACTICAL_SUPPORT_PROFILES.corridor_hp;
        this.audio.setPursuitSiren(false, 0, prof.audioProfile);
        citation.support = buildSupportAttributes(citation.jurisdictionId, this.fleeMirror, prof);
        const rec = loadDrivingRecord();
        const stored = rec.docket.find((t) => t.id === citation.id) || rec.history.find((t) => t.id === citation.id);
        if (stored) { stored.support = citation.support; saveDrivingRecord(rec); }
        this.fleeMirror = 0;
        if (this.stopUnit) this.stopUnit.mode = 'stopped';
        const phase = citation.type === 'WARNING' ? 'warning' : (citation.fleeEscalated ? 'fleeEnd' : 'ticket');
        this.audio.playOfficerCue(resolveOfficerCue(citation.officer, phase, prof.audioProfile), prof.audioProfile);
        if (this.rig) stepOfficerMovement(this.rig, { dt: 0, playerSpeedMph: 0, distanceToPlayerMeters: 0, pursuitActive: false, citationIssued: true });
        this.hooks.onCitation?.(citation);
        this.hooks.say?.(citation.voiceLine);
      }
      /* [BUILD-COMPLETED] outrun the stop: every unit left far behind, held — abandoned */
      if (this.state.pursuitActive) {
        const anyNear = this.units.some((u) => Math.hypot(u.x - P.x, u.z - P.z) < 600);
        if (!anyNear) { this.lostT += dt; if (this.lostT > 12) { this.state.pursuitActive = false; this.state.pendingViolation = null; this.state.fleeSeconds = 0; this.state.speedingTimer = 0; this.releaseStop(); this.lostT = 0; this.hooks.onEscaped?.(); this.hooks.say?.('You lost them. No citation — this time.'); } }
        else this.lostT = 0;
      }
    }
    this.wasPursuit = this.state.pursuitActive;

    /* §4: the siren follows the pursuit every frame, attenuated by the nearest
       unit's distance; the tactical mute follows the game's master sound switch */
    {
      const prof = TACTICAL_SUPPORT_PROFILES[this.state.jurisdictionId] || TACTICAL_SUPPORT_PROFILES.corridor_hp;
      if (typeof this.hooks.isMasterMuted === 'function') this.audio.setMuted(!!this.hooks.isMasterMuted());
      const nearU = this.stopUnit || this.nearestUnit(P.x, P.z, 1000);
      const nearM = nearU ? Math.hypot(nearU.x - P.x, nearU.z - P.z) : 110;
      this.audio.setPursuitSiren(!!(ctx.driving && this.state.pursuitActive), nearM, prof.audioProfile);
      if (!this.state.pursuitActive && !this.stopUnit) this.fleeMirror = 0;
    }

    /* drive + draw */
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
    let n = 0;
    for (const u of this.units) {
      if (n >= MAX_UNITS) break;
      if (u.mode === 'patrol') this.stepUnit(u, dt, speedOf(u.street) * 0.92, null);
      else if (u.mode === 'engage') { const d = Math.hypot(u.x - P.x, u.z - P.z); if (u === this.stopUnit && this.rig) stepOfficerMovement(this.rig, { dt, playerSpeedMph: speedMph, distanceToPlayerMeters: d, pursuitActive: this.state.pursuitActive, citationIssued: false }); if (d > 75) this.stepUnit(u, dt, 30, P); else this.steerUnit(u, dt, P.x - Math.sin(P.yaw) * 8.5, P.z - Math.cos(P.yaw) * 8.5); }
      else if (u.mode === 'stopped') this.steerUnit(u, dt, P.x - Math.sin(P.yaw) * 8.5, P.z - Math.cos(P.yaw) * 8.5);
      const g = this.ground(u.x, u.z); if (g === null) continue;
      const was = u.v;
      Q.setFromAxisAngle(Y, u.yaw); M.compose(V.set(u.x, g, u.z), Q, S);
      const lit = u === this.stopUnit && (this.state.pursuitActive || u.mode === 'stopped');
      const phase = Math.floor(this.time * 2.6 + n) % 2;
      this.pool.put(n, M, { go: u.rolled || 0, brake: u.v < was - 0.05 || u.v < 0.3 ? 1.4 : 0, red: lit ? (phase ? 1.6 : 0) : 0, blue: lit ? (phase ? 0 : 1.6) : 0 });
      if (!this.painted.has(n)) { this.pool.paint(n, UNIT_PAINT); this.painted.add(n); }
      n++;
    }
    this.pool.done(n);
  }

  jurisdictionOf(x, z) {
    for (const p of this.polygons) if (x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ) return p.id;
    return 'corridor_hp';
  }

  /** 'signal' when the player crosses a signal corner on its red phase (25 s per-corner cooldown). */
  signalCheck(ctx, speedMph) {
    this.scanT -= 0.016;
    if (this.scanT > 0 || speedMph < 9 || !ctx.streetName) return null;
    this.scanT = 0.25;
    const P = ctx.player;
    for (const L of this.traffic.lights || []) {
      if (Math.hypot(L.x - P.x, L.z - P.z) > 9) continue;
      if (!L.names.includes(ctx.streetName)) continue;
      const last = this.cornerCooldown.get(L) || -1e9;
      if (this.time - last < 25) continue;
      const ph = ((this.traffic.time % 30) + 30) % 30, idx = L.names.indexOf(ctx.streetName);
      const red = idx === 0 ? ph >= 15 : ph < 13;
      if (!red || green(L, ctx.streetName, this.traffic.time)) continue;
      this.cornerCooldown.set(L, this.time);
      return 'signal';
    }
    return null;
  }
}
