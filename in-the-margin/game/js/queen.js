// ============================================================================
// IN THE MARGIN — the QUEEN discipline (game code), pulled from Howard's own
// Infinite Queen, live at bluebackgaming.com/infinite-queen (Episode I:
// Beneath the Limestone — Queen Arrion). Howard directed the pull 2026-12-23
// ("Pull players skills from infinite queen as well" / "That full package
// and armory"), then chose pulling FROM THE LIVE GAME when the source
// package could not be found in the workspace/GitHub/memory. The live
// game's source (queen.html + queen.js, 28.5 KB) is archived byte-identical
// in vendor/infinite-queen-live/ as the reference this module is built from.
//
// WHAT WAS PULLED (the live game's own skill set, from its controls):
//   - Wing glide (hold jump in air)      -> WING GLIDE here: hold Space
//     airborne with the paraglider stowed; a slower, tighter glide than the
//     paraglider — the Queen's wing beside the pilot's canopy.
//   - Roll (0.42s in her game)           -> ROLL: land hard holding Shift.
//   - Soft-walk (hold to walk softly)    -> SOFT-WALK: hold C — half speed,
//     the stalk approach; QUEEN XP accrues inside a predator's ground.
//   - Grapple gold rings (E)             -> GOLDEN RINGS on each peak's
//     approach: grapple through one to ring it (XP + chime via say()).
//   - Bow (hold to draw, release)        -> the QUEEN BOW in the armory and
//     a working draw/loose verb here (hold H, release to loose).
//   - Queen's Way crown challenges       -> GURU'S WAY: a toggle on the HUD.
//     Harder drain while it is on; a summit stamped under it earns a CROWN
//     in the Guru's Way record — her crowns, his Ledger.
//   - Pistols (her 1/2 weapons)          -> NOT integrated. Firearms in the
//     Margin are Howard's explicit call; the armory records them as hers,
//     unintegrated, until he rules.
//
// HOW IT EXTENDS (never forks): same pattern as skills-plus.js — the QUEEN
// branch registers into Howard's skills module state and persists through
// its own _saveState() (store mandingo_expedition_skills_v1); XP flows
// through its awardXP(). The Guru's Way record is its own tiny store
// (inTheMargin.gurusway.v1) because the Ledger save loader keeps only its
// known fields. Vendor modules are NOT modified. THREE is injected via
// bindSystems so this module stays importable by the node tests.
// STATUS: game code. Syntax- and logic-tested; NOT play-tested.
// ============================================================================

export const QUEEN = "queen";
const STORE = "inTheMargin.gurusway.v1";
const SINK = [2.3, 2.3, 2.0, 1.7, 1.4];        // wing sink m/s by tier 0..4 (index = level-? -> use level)
const SINK_BY_LEVEL = { 1: 2.3, 2: 2.0, 3: 1.7, 4: 1.4 };

export class MandingoQueen {
  constructor(skills, storage) {
    this.skills = skills;
    if (!skills.state[QUEEN]) {
      skills.state[QUEEN] = { xp: 0, level: 1, name: "Queen — The Queen's Way" };
      skills._saveState();
    }
    this.storage = storage || null; // tests inject; browser uses localStorage
    this.gw = this._loadGW();
    this.wingGliding = false;
    this.softWalking = false;
    this.draw = 0;               // bow draw 0..1 while R held
    this.arrows = [];            // {mesh, vel, stuck}
    this.rings = [];             // {x,y,z, mesh, rung}
    this.rollT = 0;
    this._wasGrounded = true;
    this._lastVy = 0;
    this._acc = { glide: 0, stalk: 0 };
    this._THREE = null; this._scene = null; this._camera = null; this._field = null;
  }

  _store() {
    try { return this.storage || localStorage; } catch { return null; }
  }
  _loadGW() {
    try {
      const raw = this._store() && this._store().getItem(STORE);
      const g = raw ? JSON.parse(raw) : null;
      return { on: !!(g && g.on), crowns: Array.isArray(g && g.crowns) ? g.crowns : [] };
    } catch { return { on: false, crowns: [] }; }
  }
  _saveGW() {
    try { const s = this._store(); if (s) s.setItem(STORE, JSON.stringify(this.gw)); } catch {}
  }

  get gurusWay() { return this.gw.on; }
  setGurusWay(on) { this.gw.on = !!on; this._saveGW(); return this.gw.on; }
  recordCrown(peakNo) {
    if (!this.gw.crowns.includes(peakNo)) { this.gw.crowns.push(peakNo); this.gw.crowns.sort(); this._saveGW(); }
    return this.gw.crowns.slice();
  }

  level() { return this.skills.state[QUEEN] ? this.skills.state[QUEEN].level : 1; }

  getModifiers() {
    const q = this.level();
    return {
      wingSink: SINK_BY_LEVEL[q] || 2.3,
      wingSpeed: [9, 9, 10.5, 12, 13.5][q] || 9,
      stalkRadius: [22, 22, 28, 34, 40][q] || 22,
      bowDrawTime: [1.1, 1.1, 0.95, 0.8, 0.65][q] || 1.1,
    };
  }

  bindSystems(THREE, scene, camera, field, peaks) {
    this._THREE = THREE; this._scene = scene; this._camera = camera; this._field = field;
    // Golden rings on each peak's southern approach (her grapple rings).
    if (THREE && scene && peaks) {
      const geo = new THREE.TorusGeometry(2.6, 0.18, 10, 28);
      const mat = new THREE.MeshBasicMaterial({ color: 0xf5b942 });
      for (const p of peaks) {
        const mesh = new THREE.Mesh(geo, mat);
        const ry = (field ? field.sample(p.x, p.z + 20) : 0) + 7;
        mesh.position.set(p.x, ry, p.z + 20);
        scene.add(mesh);
        this.rings.push({ x: p.x, y: ry, z: p.z + 20, mesh, rung: false, peak: p.id });
      }
    }
  }

  // Bow: called by expedition on H keydown/keyup edges.
  onDrawStart() { this._drawing = true; }
  onDrawRelease(player) {
    this._drawing = false;
    const draw = this.draw; this.draw = 0;
    if (draw < 0.2 || !this._THREE || !this._scene || !this._camera) return null;
    const THREE = this._THREE;
    const dir = new THREE.Vector3();
    this._camera.getWorldDirection(dir);
    const from = this._camera.position.clone();
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 1.1, 5),
      new THREE.MeshBasicMaterial({ color: 0xd8c58f }));
    mesh.position.copy(from);
    this._scene.add(mesh);
    const speed = 16 + 30 * draw;
    const arrow = { mesh, vel: dir.multiplyScalar(speed), stuck: false, from: from.clone(), draw };
    this.arrows.push(arrow);
    return arrow;
  }

  update(dt, player, ctx) {
    const mods = this.getModifiers();
    const keys = ctx.keys || {};
    const airborne = !player.grounded;

    // --- Wing glide: hold Space airborne, paraglider stowed, hands free.
    const wantWing = airborne && !!keys["Space"] && !ctx.paragliderDeployed && !ctx.traversalActive && !ctx.driving;
    this.wingGliding = wantWing && player.vel.y < 1;
    if (this.wingGliding) {
      const THREE = this._THREE;
      player.vel.y += ((-mods.wingSink) - player.vel.y) * Math.min(1, dt * 5);
      if (THREE && this._camera) {
        const fwd = new THREE.Vector3(); this._camera.getWorldDirection(fwd); fwd.y = 0;
        if (fwd.lengthSq() > 0.001) {
          fwd.normalize();
          player.vel.x += fwd.x * dt * 7; player.vel.z += fwd.z * dt * 7;
          const sp = Math.hypot(player.vel.x, player.vel.z);
          if (sp > mods.wingSpeed) { player.vel.x *= mods.wingSpeed / sp; player.vel.z *= mods.wingSpeed / sp; }
        }
      }
      this._acc.glide += dt;
      if (this._acc.glide >= 5) { this._acc.glide = 0; this.skills.awardXP(QUEEN, 3); }
    }

    // --- Soft-walk stalk: inside a predator's ground, moving softly.
    this.softWalking = !!keys["KeyC"] && player.grounded;
    if (this.softWalking && ctx.nearestPredatorDist !== null && ctx.nearestPredatorDist !== undefined
        && ctx.nearestPredatorDist < mods.stalkRadius) {
      this._acc.stalk += dt;
      if (this._acc.stalk >= 6) { this._acc.stalk = 0; this.skills.awardXP(QUEEN, 4); }
    }

    // --- Roll: hard landing while holding Shift (her 0.42s roll).
    if (this._wasGrounded === false && player.grounded && this._lastVy < -13
        && (keys["ShiftLeft"] || keys["ShiftRight"])) {
      this.rollT = 0.42;
      this.skills.awardXP(QUEEN, 4);
      if (this._camera && this._THREE) {
        const fwd = new this._THREE.Vector3(); this._camera.getWorldDirection(fwd); fwd.y = 0;
        if (fwd.lengthSq() > 0.001) { fwd.normalize(); player.vel.x += fwd.x * 4.5; player.vel.z += fwd.z * 4.5; }
      }
    }
    if (this.rollT > 0) this.rollT = Math.max(0, this.rollT - dt);
    this._wasGrounded = player.grounded;
    this._lastVy = player.vel.y;

    // --- Golden rings: grapple through one to ring it.
    if (ctx.grappleActive) {
      for (const r of this.rings) {
        if (r.rung) continue;
        const d = Math.hypot(player.pos.x - r.x, player.pos.y - r.y, player.pos.z - r.z);
        if (d < 7) {
          r.rung = true;
          if (r.mesh) r.mesh.material = r.mesh.material.clone(), r.mesh.material.color.set(0x5fe08a);
          this.skills.awardXP(QUEEN, 10);
          if (ctx.say) ctx.say("A GOLDEN RING RINGS — the Queen's road remembers you. (+QUEEN XP)", 3500);
        }
      }
    }
    for (const r of this.rings) if (r.mesh) r.mesh.rotation.y += dt * 0.6;

    // --- Bow draw + arrows.
    if (this._drawing) this.draw = Math.min(1, this.draw + dt / mods.bowDrawTime);
    for (const a of this.arrows) {
      if (a.stuck) continue;
      a.vel.y -= 16.0 * dt;
      a.mesh.position.addScaledVector(a.vel, dt);
      a.mesh.lookAt(a.mesh.position.clone().add(a.vel));
      a.mesh.rotateX(Math.PI / 2);
      const gy = this._field ? this._field.sample(a.mesh.position.x, a.mesh.position.z) : 0;
      if (a.mesh.position.y <= gy + 0.05) {
        a.stuck = true;
        const dist = a.from.distanceTo(a.mesh.position);
        this.skills.awardXP(QUEEN, dist >= 40 ? 8 : 3);
        if (ctx.say && dist >= 40) ctx.say(`LONG SHOT — ${Math.round(dist)}m. The bow remembers. (+QUEEN XP)`, 3000);
      }
    }

    // --- Guru's Way: the mountain charges more while the crown is sought.
    if (this.gw.on && (airborne || ctx.moving)) {
      if (typeof player.stamina === "number") player.stamina = Math.max(0, player.stamina - dt * 1.15);
    }
  }
}
