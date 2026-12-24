// ============================================================================
// IN THE MARGIN — Skills Plus: the RAIDER and BLADE disciplines (game code).
// Howard's directive (2026-12-23): two more player-skill disciplines, modeled
// on the two screen archetypes he named as his reference (his reference is
// recorded in the design docs / BUILD-REPORT addendum — the disciplines
// themselves are ORIGINAL mechanics with original names; no franchise
// characters, names, or assets appear anywhere in this game).
//
// HOW THIS EXTENDS (never forks) HOWARD'S SKILLS MODULE:
// MandingoPlayerSkills keeps its state as one wholesale-serialized object in
// its own store (mandingo_expedition_skills_v1) and its awardXP(branchKey, n)
// engine is generic over branch keys. This companion therefore:
//   1. registers two new branch records (raider, blade) into skills.state —
//      they persist through the module's OWN _saveState(), same store, same
//      key, no second store, no fork;
//   2. earns XP exclusively through skills.awardXP(), so level thresholds
//      (level × 100), the tier cap (4), toasts, chimes and saves are the
//      module's own behavior, identical to the original four disciplines;
//   3. computes its own passive modifiers in the same shape as
//      getModifiers(), merged by the expedition wiring where a live system
//      reads them. Vendor module internals are NOT modified.
//
// XP COMES FROM ACTUAL PLAY (the skills module's earn-from-play design):
// grapples and piton work, glides, swims, beacon captures, hard landings,
// night travel, and time survived inside a predator's ground.
//
// TWO SMALL GAME-SIDE RULES live here (game code, flagged in BUILD-REPORT):
// hard landings cost stamina (scaled by RAIDER fall grace), and swimming
// costs a trickle of stamina (scaled by RAIDER breath). Both exist so the
// passives have something real to act on; neither touches vendor code.
//
// STATUS: game code. NOT run-tested — pending Howard's run approval.
// ============================================================================
import * as THREE from "./three.module.js";
import { ARMORY } from "./armory.js";

export const RAIDER = "raider";
export const BLADE = "blade";

const BRANCHES = {
  raider: { xp: 0, level: 1, name: "Raider & Reliccraft" },
  blade:  { xp: 0, level: 1, name: "Blade — Night Hunter's Craft" },
};

export class MandingoSkillsPlus {
  constructor(skills) {
    this.skills = skills;
    // register the two branches in the module's own state/store
    let added = false;
    for (const [key, def] of Object.entries(BRANCHES)) {
      if (!skills.state[key]) { skills.state[key] = { ...def }; added = true; }
    }
    if (added) skills._saveState();

    this.cooldowns = { relicSense: 0, bladeEscape: 0, thrownBlade: 0 };
    this.relicPing = null;    // {x, z, expiresAt} for the minimap
    this.trackedPredator = null; // {x, z, expiresAt, kind}
    this._acc = { grapple: 0, glide: 0, swim: 0, nightBlade: 0, nightRaider: 0, serpent: 0, sense: 0 };
    this._wasGrounded = true;
    this._lastPos = null;
  }

  level(key) { return this.skills.state[key] ? this.skills.state[key].level : 1; }

  getModifiers() {
    const r = this.level(RAIDER), b = this.level(BLADE);
    const edge = ARMORY.tacticalBlade.edges.carbon_edge;
    return {
      // RAIDER — acrobatics, relics, water
      fallImpactMult: [1.0, 1.0, 0.7, 0.45, 0.25][r],       // hard-landing stamina cost
      swimStaminaMult: [1.0, 1.0, 0.8, 0.6, 0.45][r],      // swim exertion drain
      diveBreathMult: [1.0, 1.0, 1.0, 1.5, 2.2][r],         // plunge-pool breath (Build 2 hook)
      hasRelicSense: r >= 2,                                 // active [Q]
      catalogScanMult: [1.0, 1.0, 1.25, 1.5, 2.0][r],      // field-catalog speed (Build 2 hook)
      trapSenseRadius: [0, 0, 0, 12, 22][r],                // ruin/cave traps (Build 2 hook)
      // BLADE — swordsmanship, evasion, the night
      meleeReach: [2.6, 2.6, 3.1, 3.6, 4.2][b],            // armory Tactical Blade reach, grown
      bladeDamageMult: edge && b >= 3 ? edge.damageMult : 1.0, // Carbon Edge at Tier 3+
      hasBladeEscape: b >= 2,                                // active [B]
      escapeCooldownMult: [1.0, 1.0, 0.7, 0.5, 0.3][b],    // constriction escape recovery
      predatorSenseRadius: [30, 30, 55, 75, 90][b],         // detection ring (HUD + minimap)
      thrownBladeRange: [0, 0, 0, 18, 26][b],               // active [N] — tracking throw
      nightStalk: b >= 4,                                    // sense radius ×2 at night
    };
  }

  // ---- XP event hooks (called from the expedition wiring) -------------------
  onGrappleFire() {
    if (this._acc.grapple > 0) return;
    this._acc.grapple = 1.5;
    this.skills.awardXP(RAIDER, 2);
  }
  onPitonToggle(on) { if (on) this.skills.awardXP(RAIDER, 2); }
  onBeaconCapture() { this.skills.awardXP(RAIDER, 40); this.skills.awardXP(BLADE, 10); }
  onGlideTick(dt) {
    this._acc.glide += dt;
    if (this._acc.glide >= 5) { this._acc.glide = 0; this.skills.awardXP(RAIDER, 3); }
  }
  onBladeEscapeUsed() { this.skills.awardXP(BLADE, 15); }

  // Per-frame accrual: swimming, night travel, predator ground.
  // ctx: {swimming, hour (0-23), moving (bool), nearestPredatorDist}
  update(dt, player, ctx) {
    for (const k of Object.keys(this.cooldowns)) this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
    for (const k of ["grapple"]) this._acc[k] = Math.max(0, this._acc[k] - dt);

    // hard-landing rule (game-side): landing out of a fast fall costs stamina,
    // RAIDER fall grace scales the cost down. Fall speed is tracked while
    // airborne because the solver zeroes vel.y on the landing frame itself.
    const mods = this.getModifiers();
    if (!player.grounded) {
      this._fallSpeed = Math.min(this._fallSpeed || 0, player.vel.y || 0);
    } else if (!this._wasGrounded) {
      const impact = -(this._fallSpeed || 0);
      this._fallSpeed = 0;
      if (impact > 20) {
        const cost = (impact - 20) * 0.9 * mods.fallImpactMult;
        player.stamina = Math.max(0, player.stamina - cost);
        this.skills.awardXP(RAIDER, 4);
      }
    }
    this._wasGrounded = player.grounded;

    if (ctx.swimming) {
      // swim exertion (game-side trickle), eased by RAIDER tiers
      player.stamina = Math.max(0, player.stamina - 1.0 * mods.swimStaminaMult * dt);
      this._acc.swim += dt;
      if (this._acc.swim >= 6) { this._acc.swim = 0; this.skills.awardXP(RAIDER, 3); }
    }

    const isNight = ctx.hour >= 19 || ctx.hour < 5;
    if (this._lastPos && ctx.moving) {
      const d = Math.hypot(player.pos.x - this._lastPos.x, player.pos.z - this._lastPos.z);
      if (isNight) {
        this._acc.nightBlade += d;
        this._acc.nightRaider += d;
        if (this._acc.nightBlade >= 25) { this._acc.nightBlade = 0; this.skills.awardXP(BLADE, 2); }
        if (this._acc.nightRaider >= 50) { this._acc.nightRaider = 0; this.skills.awardXP(RAIDER, 1); }
      }
    }
    this._lastPos = { x: player.pos.x, z: player.pos.z };

    // predator ground: surviving inside a serpent's 24 m is BLADE schooling
    if (ctx.nearestPredatorDist !== null && ctx.nearestPredatorDist < 24) {
      this._acc.serpent += dt;
      if (this._acc.serpent >= 8) { this._acc.serpent = 0; this.skills.awardXP(BLADE, 4); }
    } else {
      this._acc.serpent = Math.max(0, this._acc.serpent - dt);
    }
    // detection accrual: a sensed predator teaches the hunter
    const senseR = mods.predatorSenseRadius * (isNight && mods.nightStalk ? 2 : 1);
    if (ctx.nearestPredatorDist !== null && ctx.nearestPredatorDist < senseR) {
      this._acc.sense += dt;
      if (this._acc.sense >= 10) { this._acc.sense = 0; this.skills.awardXP(BLADE, 2); }
    }
    this._isNight = isNight;
    this._senseRadius = senseR;
  }

  // ---- actives ----------------------------------------------------------------
  // [Q] Relic Sense (RAIDER Tier 2+): ping the nearest point of interest on
  // the minimap. targetsFn() -> [{x, z, label}] candidates (villages,
  // unvisited beacons, the Mansion stair). Returns the chosen target or null.
  triggerRelicSense(player, targetsFn) {
    const mods = this.getModifiers();
    if (!mods.hasRelicSense || this.cooldowns.relicSense > 0) return null;
    let best = null;
    for (const t of targetsFn()) {
      const d = Math.hypot(t.x - player.pos.x, t.z - player.pos.z);
      if (!best || d < best.d) best = { ...t, d };
    }
    if (!best) return null;
    this.cooldowns.relicSense = 20;
    this.relicPing = { x: best.x, z: best.z, label: best.label, expiresAt: performance.now() / 1000 + 12 };
    return best;
  }

  // [B] Blade Escape (BLADE Tier 2+): the fight verb for the danger layer.
  // Player-side only: a hard shove away from the nearest predator in reach
  // plus a stamina save — the same player fields the serpent module itself
  // writes when it constricts (vel, stamina). No vendor state is touched.
  triggerBladeEscape(player, predators) {
    const mods = this.getModifiers();
    if (!mods.hasBladeEscape || this.cooldowns.bladeEscape > 0) return null;
    let best = null;
    for (const p of predators) {
      const d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
      if (d <= mods.meleeReach + 1.2 && (!best || d < best.d)) best = { ...p, d };
    }
    if (!best) return null;
    const dx = player.pos.x - best.x, dz = player.pos.z - best.z;
    const len = Math.max(0.001, Math.hypot(dx, dz));
    player.vel.x += (dx / len) * 16;
    player.vel.z += (dz / len) * 16;
    player.stamina = Math.min(100, player.stamina + 12 + this.level(BLADE) * 2);
    this.cooldowns.bladeEscape = 6 * mods.escapeCooldownMult;
    this.onBladeEscapeUsed();
    return best;
  }

  // [N] Thrown Blade (BLADE Tier 3+): a tracking throw — the struck predator
  // is marked on the minimap for 30 s. Fieldcraft, not a kill: the danger
  // layer's animals are never farmed, only read and escaped.
  triggerThrownBlade(player, predators) {
    const mods = this.getModifiers();
    if (!mods.thrownBladeRange || this.cooldowns.thrownBlade > 0) return null;
    let best = null;
    for (const p of predators) {
      const d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
      if (d <= mods.thrownBladeRange && (!best || d < best.d)) best = { ...p, d };
    }
    if (!best) return null;
    this.cooldowns.thrownBlade = 14;
    this.trackedPredator = { x: best.x, z: best.z, kind: best.kind, expiresAt: performance.now() / 1000 + 30, ref: best.ref };
    return best;
  }

  // Nearest predator inside the (night-adjusted) sense radius — read-only
  // scan of position providers the expedition passes in.
  nearestPredator(player, predators) {
    let best = null;
    for (const p of predators) {
      const d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
      if (!best || d < best.d) best = { ...p, d };
    }
    if (!best) return null;
    return { ...best, sensed: best.d <= (this._senseRadius || 30), isNight: !!this._isNight };
  }

  // Marks for the minimap: relic ping, sensed predators, tracked predator.
  minimapMarks(nowSec, predators) {
    const now = nowSec !== undefined ? nowSec : performance.now() / 1000;
    const marks = { relicPing: null, predators: [], tracked: null };
    if (this.relicPing && now < this.relicPing.expiresAt) marks.relicPing = this.relicPing;
    if (this.trackedPredator) {
      const tp = this.trackedPredator;
      if (now < tp.expiresAt && tp.ref) marks.tracked = { x: tp.ref.x, z: tp.ref.z, kind: tp.kind };
      else if (now < tp.expiresAt) marks.tracked = { x: tp.x, z: tp.z, kind: tp.kind };
    }
    for (const p of predators || []) marks.predators.push(p);
    marks.senseRadius = this._senseRadius || 30;
    return marks;
  }
}
