/**
 * Truth Ave Relay — city life: cars, a freight train, people, airplanes. All intermittent.
 *  - Cars: instanced, right-hand lanes on every paved arterial, density rises and falls in
 *    waves (rush / lull), brake for a runner standing in the lane, and shove you clear if
 *    you step in front of them (dynamic AABBs near the runner)
 *  - Freight train: along the rail line under the Cliff Drive bluffs, every few minutes,
 *    with a two-tone horn as it nears you; solid while it passes
 *  - People: pedestrians on the sidewalks around you, real clothing/skin variety, who
 *    scatter when Howard comes close
 *  - Airplanes: jets on approach toward the downtown airport, blinking nav lights,
 *    a distant engine roar
 * Pi / phones (low) run fewer of each.
 */
import * as THREE from './three.module.js';
import { buildHuman, animateHuman } from './truth-ave-humans.js';
import { RAIL } from './truth-ave-atlas.js';
import { CITY } from './truth-ave-city.js';
import { NeuroKineticAvatarEngine, EMOTION_VECTORS } from './truth-ave-neurokinetic.js';
import { buildFace } from './truth-ave-face.js';
import { SpeakerGestures } from './truth-ave-gestures.js';

const CAR_COLORS = [0x1c1d22, 0xd9dbe0, 0x8a8f96, 0x2b3a55, 0x6b1d1d, 0x3d4a3a, 0xc7c2b6, 0x101418, 0x5b6470, 0x7a2f12, 0x2d5a8a];
const SKIN = [0x3b2219, 0x4a2e22, 0x5a3727, 0x6b4430, 0x8a5a3c, 0x9a6b4c, 0xb98a68, 0xd6a88a, 0xe8c4a8];
const CLOTH = [0x1f2126, 0x2b3040, 0x40382e, 0x4f6a8a, 0x6b2f2f, 0x2e3a52, 0x3d3f38, 0x7a6d52, 0x1d2a44, 0x5b4630, 0x8a8f96, 0xa33b3b, 0x245c4a];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const TRAIN = { z: RAIL.z, x0: RAIL.x0, x1: RAIL.x1, speed: 14, cars: 26, carLen: 17.5, gap: 1.2 };

export class CityTraffic {
  constructor(scene, roadSegments, opts = {}) {
    this.scene = scene; this.low = !!opts.low; this.audio = opts.audio || null; this.t = 0;
    this.lanes = opts.lanes || [];
    if (!opts.lanes) for (const r of roadSegments) {
      if (!r.arterial) continue;
      const alongZ = r.x1 === r.x2, off = (r.width / 2 - 2.4) * (CITY.leftHand ? -1 : 1); // London drives on the left
      const lo = alongZ ? Math.min(r.z1, r.z2) : Math.min(r.x1, r.x2), hi = alongZ ? Math.max(r.z1, r.z2) : Math.max(r.x1, r.x2);
      const c = alongZ ? r.x1 : r.z1;
      // Right-hand traffic: southbound (+z) keeps west (-x); eastbound (+x) keeps south (+z).
      this.lanes.push({ alongZ, dir: 1, fixed: alongZ ? c - off : c + off, lo, hi, name: r.streetName });
      this.lanes.push({ alongZ, dir: -1, fixed: alongZ ? c + off : c - off, lo, hi, name: r.streetName });
    }
    this.buildCars(this.low ? 18 : 44);
    this.buildTrain();
    this.buildPeople(this.low ? 6 : 16);
    this.buildPlanes(this.low ? 1 : 2);
    this.colliders = [];
  }

  /* ---------- cars ---------- */
  buildCars(n) {
    const body = new THREE.BoxGeometry(1.84, 0.82, 4.5); body.translate(0, 0.72, 0);
    const cabin = new THREE.BoxGeometry(1.62, 0.66, 2.3); cabin.translate(0, 1.45, -0.2);
    const lamp = new THREE.BoxGeometry(1.5, 0.12, 0.06); lamp.translate(0, 0.85, 2.26);
    const tail = lamp.clone(); tail.translate(0, 0, -4.52);
    this.carBody = new THREE.InstancedMesh(body, new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.65 }), n);
    this.carCabin = new THREE.InstancedMesh(cabin, new THREE.MeshStandardMaterial({ color: 0x0c1118, roughness: 0.08, metalness: 0.6 }), n);
    this.carHead = new THREE.InstancedMesh(lamp, new THREE.MeshBasicMaterial({ color: 0xfff3d6 }), n);
    this.carTail = new THREE.InstancedMesh(tail, new THREE.MeshBasicMaterial({ color: 0xff2a2a }), n);
    for (const m of [this.carBody, this.carCabin, this.carHead, this.carTail]) { m.frustumCulled = false; m.castShadow = !this.low; this.scene.add(m); }
    this.cars = [];
    for (let i = 0; i < n; i++) {
      const radio = i % 7 === 3; // a few cruisers ride slow with the system up (candy paint)
      this.carBody.setColorAt(i, new THREE.Color(radio ? pick([0x5b1a7a, 0x8a1022, 0xb8860b, 0x0e4d6b]) : pick(CAR_COLORS)));
      this.cars.push({ i, radio, color: null, on: false, wait: Math.random() * 5, lane: null, s: 0, v: 0, vmax: radio ? 6.5 + Math.random() * 2 : 11 + Math.random() * 6, c: { minX: 0, maxX: 0, minZ: 0, maxZ: 0, maxY: 1.8, vx: 0, vz: 0, tag: 'CAR' } });
    }
    this.carBody.instanceColor.needsUpdate = true;
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1); this._hide = new THREE.Matrix4().makeScale(0, 0, 0);
  }
  density() { return 0.55 + 0.45 * Math.sin(this.t / 70) * Math.sin(this.t / 23 + 1); } // rush hours and lulls
  nearLane(l, x, z, range) {
    if (!l.sample) return (l.alongZ ? Math.abs(l.fixed - x) : Math.abs(l.fixed - z)) < range;
    const pt = l.sample(l.alongZ ? z : x);
    return Math.hypot(pt.x - x, pt.z - z) < range;
  }
  updateCars(dt, px, pz) {
    const want = Math.max(0.35, this.density());
    for (const car of this.cars) {
      if (!car.on) {
        car.wait -= dt;
        if (car.wait > 0 || Math.random() > want) { if (car.wait <= 0) car.wait = 2 + Math.random() * 8; this.setCar(car, null); continue; }
        // Spawn on a lane that passes near the runner, upstream of them, out of sight.
        const near = this.lanes.filter((l) => this.nearLane(l, px, pz, 260));
        if (!near.length) { car.wait = 3; this.setCar(car, null); continue; }
        const l = pick(near), along = l.alongZ ? pz : px;
        car.lane = l; car.s = THREE.MathUtils.clamp(along - l.dir * (140 + Math.random() * 120), l.lo, l.hi);
        car.v = car.vmax; car.on = true;
      }
      const l = car.lane;
      // Brake for the runner (or another car) in the lane ahead.
      const ahead = this.cars.find((o) => o !== car && o.on && o.lane === l && (o.s - car.s) * l.dir > 0 && (o.s - car.s) * l.dir < 9);
      const pt = l.sample?.(l.alongZ ? pz : px);
      const rLat = l.alongZ ? Math.abs(px - (pt?.x ?? l.fixed)) : Math.abs(pz - (pt?.z ?? l.fixed)), rAhead = ((l.alongZ ? pz : px) - car.s) * l.dir;
      const block = ahead || (rLat < 1.6 && rAhead > 0 && rAhead < 14);
      car.v += ((block ? 0 : car.vmax) - car.v) * Math.min(1, dt * (block ? 4 : 0.8));
      car.s += l.dir * car.v * dt;
      if (car.s < l.lo || car.s > l.hi || Math.abs(car.s - (l.alongZ ? pz : px)) > 420) { car.on = false; car.wait = 1 + Math.random() * 10; this.setCar(car, null); continue; }
      this.setCar(car, l);
    }
    for (const m of [this.carBody, this.carCabin, this.carHead, this.carTail]) m.instanceMatrix.needsUpdate = true;
  }
  setCar(car, l) {
    const i = car.i;
    if (!l) { for (const m of [this.carBody, this.carCabin, this.carHead, this.carTail]) m.setMatrixAt(i, this._hide); car.c.minX = car.c.maxX = 1e9; return; }
    const { x, z, dx, dz } = l.sample?.(car.s) || {
      x: l.alongZ ? l.fixed : car.s, z: l.alongZ ? car.s : l.fixed, dx: +!l.alongZ, dz: +l.alongZ
    };
    const yaw = car.yaw = Math.atan2(dx * l.dir, dz * l.dir);
    this._q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw); this._p.set(x, 0, z);
    this._m.compose(this._p, this._q, this._s);
    for (const m of [this.carBody, this.carCabin, this.carHead, this.carTail]) m.setMatrixAt(i, this._m);
    const hw = Math.abs(dx)*2.3 + Math.abs(dz)*0.95, hl = Math.abs(dz)*2.3 + Math.abs(dx)*0.95, c = car.c;
    c.minX = x - hw; c.maxX = x + hw; c.minZ = z - hl; c.maxZ = z + hl;
    c.vx = dx * l.dir * car.v; c.vz = dz * l.dir * car.v;
  }

  /* ---------- freight train under the bluffs ---------- */
  buildTrain() {
    const T = TRAIN, len = T.x1 - T.x0;
    const ballast = new THREE.Mesh(new THREE.BoxGeometry(len, 0.3, 4.2), new THREE.MeshStandardMaterial({ color: 0x4a4640, roughness: 0.95 }));
    ballast.position.set((T.x0 + T.x1) / 2, 0.15, T.z); ballast.receiveShadow = true; this.scene.add(ballast);
    for (const dz of [-0.72, 0.72]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.16, 0.08), new THREE.MeshStandardMaterial({ color: 0x8a8f96, roughness: 0.3, metalness: 0.9 })); rail.position.set((T.x0 + T.x1) / 2, 0.38, T.z + dz); this.scene.add(rail); }
    const car = new THREE.BoxGeometry(T.carLen, 3.6, 3.0); car.translate(0, 2.3, 0);
    this.trainCars = new THREE.InstancedMesh(car, new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0.3 }), T.cars);
    this.trainCars.frustumCulled = false; this.trainCars.castShadow = !this.low;
    const colors = [0x6b2f12, 0x2b3a55, 0x3d4a3a, 0x5b6470, 0x7a6d52, 0x4a2e22];
    for (let i = 0; i < T.cars; i++) this.trainCars.setColorAt(i, new THREE.Color(i === 0 ? 0xd9a520 : pick(colors)));
    this.scene.add(this.trainCars);
    this.train = { on: false, wait: 40 + Math.random() * 60, x: 0, dir: 1, horned: false };
    this.trainCollider = { minX: 1e9, maxX: 1e9, minZ: T.z - 1.6, maxZ: T.z + 1.6, maxY: 4.1, vx: 0, vz: 0, tag: 'TRAIN' };
    this.setTrain();
  }
  setTrain() {
    const T = TRAIN, tr = this.train, m = this._m || new THREE.Matrix4();
    for (let i = 0; i < T.cars; i++) {
      if (!tr.on) { m.makeScale(0, 0, 0); this.trainCars.setMatrixAt(i, m); continue; }
      m.makeTranslation(tr.x - tr.dir * i * (T.carLen + T.gap), 0, T.z); this.trainCars.setMatrixAt(i, m);
    }
    this.trainCars.instanceMatrix.needsUpdate = true;
    const tail = tr.x - tr.dir * (T.cars - 1) * (T.carLen + T.gap);
    if (tr.on) { this.trainCollider.minX = Math.min(tr.x, tail) - T.carLen / 2; this.trainCollider.maxX = Math.max(tr.x, tail) + T.carLen / 2; this.trainCollider.vx = tr.dir * T.speed; }
    else { this.trainCollider.minX = this.trainCollider.maxX = 1e9; this.trainCollider.vx = 0; }
  }
  updateTrain(dt, px, pz) {
    const T = TRAIN, tr = this.train;
    if (!tr.on) { tr.wait -= dt; if (tr.wait <= 0) { tr.on = true; tr.dir = Math.random() < 0.5 ? 1 : -1; tr.x = tr.dir > 0 ? T.x0 : T.x1; tr.horned = false; } else return; }
    tr.x += tr.dir * T.speed * dt;
    const tail = tr.x - tr.dir * (T.cars - 1) * (T.carLen + T.gap);
    if (!tr.horned && Math.abs(tr.x - px) < 420 && Math.abs(T.z - pz) < 500 && (px - tr.x) * tr.dir > 0) { tr.horned = true; this.audio?.horn?.(); }
    if ((tr.dir > 0 && tail > T.x1) || (tr.dir < 0 && tail < T.x0)) { tr.on = false; tr.wait = 150 + Math.random() * 180; }
    this.setTrain();
  }

  /* ---------- people ---------- */
  buildPeople(n) {
    this.people = []; this._lp = { x: 0, y: 1.65, z: 1 };
    for (let i = 0; i < n; i++) {
      const h = 1.55 + Math.random() * 0.35;
      const mesh = buildHuman({ height: h, build: pick(['lean', 'sturdy', 'lanky', 'strong']), skin: pick(SKIN), top: pick(CLOTH), jacket: pick(CLOTH), legs: pick(CLOTH), shoes: pick(CLOTH), hair: Math.random() < 0.7 ? pick([0x120d0a, 0x241812, 0x3b2a1a, 0x6b5a48]) : null });
      if (!this.low) mesh.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      mesh.visible = false; this.scene.add(mesh);
      this.people.push({ mesh, on: false, x: 0, z: 0, vx: 0, vz: 0, speed: 1.2 + Math.random() * 0.5, flee: 0 });
    }
  }
  /** Knocked down by a punch: falls away from the hit, lies there, then gets up and runs. */
  knockDown(p, fx, fz) {
    p.down = 2.6 + Math.random(); p.fall = 0; p.hitX = fx; p.hitZ = fz; p.flee = 0;
    p.mesh.rotation.y = Math.atan2(-fx, -fz);
  }
  updatePeople(dt, px, pz, threat) {
    for (const p of this.people) {
      if (p.down > 0 && p.on) {
        p.down -= dt; p.fall = Math.min(1, p.fall + dt * 5);
        if (p.fall < 1) { p.x += p.hitX * 2.2 * dt; p.z += p.hitZ * 2.2 * dt; }
        p.mesh.rotation.order = 'YXZ'; p.mesh.rotation.x = -p.fall * Math.PI / 2 * 0.96;
        p.mesh.position.set(p.x, 0.12 * p.fall, p.z);
        if (p.down <= 0) { p.mesh.rotation.x = 0; p.mesh.position.y = 0; p.vx = p.hitX * p.speed; p.vz = p.hitZ * p.speed; p.flee = 4; }
        continue;
      }
      if (!p.on || Math.hypot(p.x - px, p.z - pz) > 190) {
        // Respawn on a sidewalk 40–150 m from the runner, walking along it.
        const near = this.lanes.filter((l) => this.nearLane(l, px, pz, 150));
        if (!near.length) { p.on = false; p.mesh.visible = false; continue; }
        const l = pick(near), side = l.dir > 0 ? -1 : 1, walk = l.fixed + side * 5.2;
        const along = (l.alongZ ? pz : px) + (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 110);
        const s = THREE.MathUtils.clamp(along, l.lo, l.hi), d = Math.random() < 0.5 ? 1 : -1;
        const pt = l.sample?.(s, l.dir * (l.width / 2 + 1.6));
        p.x = pt?.x ?? (l.alongZ ? walk : s); p.z = pt?.z ?? (l.alongZ ? s : walk);
        p.vx = (pt?.dx ?? +!l.alongZ) * d * p.speed; p.vz = (pt?.dz ?? +l.alongZ) * d * p.speed; p.on = true; p.mesh.visible = true; p.flee = 0; p.down = 0; p.mesh.rotation.x = 0;
      }
      let vx = p.vx, vz = p.vz, sp = p.speed, stress = 0;
      const talking = p === this.talker && this.audio?.chatBusy && !threat && p.flee <= 0;
      if (talking) { vx = 0; vz = 0; sp = 0; }
      if (threat) {
        const dx = p.x - threat.x, dz = p.z - threat.z, d = Math.hypot(dx, dz);
        if (d < 25) { p.flee = 3; vx = dx / d * 5.2; vz = dz / d * 5.2; sp = 5.2; stress = 1; }
      }
      if (p.flee > 0 && sp < 5) { p.flee -= dt; if (!threat) { const n = Math.hypot(vx, vz) || 1; vx = vx / n * 4.6; vz = vz / n * 4.6; sp = 4.6; stress = 1; } }
      p.x += vx * dt; p.z += vz * dt;
      p.mesh.position.set(p.x, 0, p.z);
      if (talking) p.mesh.rotation.y = Math.atan2(px - p.x, pz - p.z); else p.mesh.rotation.y = Math.atan2(vx, vz); // a speaker stops and faces the runner
      animateHuman(p.mesh, dt, sp, stress, { lookBack: stress > 0 });
      this.talkHead(p, dt, talking, px, pz);
    }
  }

  /** The speaker's body: breathing, a turn shared across spine, neck and head, and an emotion-driven tilt; eased back to neutral afterwards. */
  talkHead(p, dt, talking, px, pz) {
    const rig = p.mesh.userData.rig;
    if (!rig?.head) return;
    if (talking && !p.nk) { p.nk = new NeuroKineticAvatarEngine({ spine: rig.spine, chest: rig.chestJ, neck: rig.neck, head: rig.head }, null); p.nk.setEmotion(EMOTION_VECTORS.ENGAGED); }
    if (!p.nk) return;
    const ry = p.mesh.rotation.y, dx = px - p.x, dz = pz - p.z, c = Math.cos(ry), s = Math.sin(ry);
    if (talking) { this._lp.x = dx * c - dz * s; this._lp.z = dx * s + dz * c; this._lp.y = 1.65; } // the runner in the speaker's local frame
    else { this._lp.x = 0; this._lp.z = 1; this._lp.y = 1.65; p.nk.setEmotion(EMOTION_VECTORS.NEUTRAL); }
    if (talking && this.talkMood) p.nk.setEmotion(this.talkMood);
    p.nk.update(dt, 0, this._lp, null);
    if (talking && !p.face) { const sk = rig.head.children[0]?.material?.color?.getHex?.(); p.face = buildFace(rig, sk); p.faceBeat = this.audio?.beatSeq || 0; }
    if (p.face) {
      if (talking && (this.audio?.beatSeq || 0) !== p.faceBeat) { p.faceBeat = this.audio.beatSeq; p.face.word(Math.min(1, (this.audio.beatLen || 4) / 8)); }
      p.face.update(dt, talking, this._lp, p.nk.padCurrent); // eyes follow the runner, lids blink, the mouth opens on each word
    }
    if (rig.arms?.length === 2) { // hands: beats land on spoken words; if the voice reports no word events, a steady speech rhythm stands in
      if (!p.gest) { p.gest = new SpeakerGestures(rig.arms); p.beatSeen = this.audio?.beatSeq || 0; p.rhythm = 0; }
      const seq = this.audio?.beatSeq || 0, pad = p.nk.padCurrent;
      if (talking) {
        if (seq !== p.beatSeen) { p.beatSeen = seq; p.rhythm = 0; if ((this.audio.beatLen || 4) >= 4) p.gest.beat(0.6 + Math.min(0.4, (this.audio.beatLen || 4) / 12), pad); }
        else if ((p.rhythm += dt) > 0.7) { p.rhythm = 0; p.gest.beat(0.7, pad); }
      }
      p.gest.update(dt, talking, pad);
    }
    if (!talking && Math.abs(p.nk.springs.headYaw.x) < 0.01 && Math.abs(p.nk.springs.spineYaw.x) < 0.01) { rig.head.rotation.set(0, 0, 0); rig.spine.rotation.y = 0; rig.neck.rotation.set(0, 0, 0); p.nk = null; p.gest = null; if (p.face) p.face.rest(); }
  }

  /** Street talk: a pedestrian within earshot speaks a line from the city's chatter list (London only), never the same one twice running. */
  updateChatter(dt, px, pz) {
    const L = CITY.chatter, lv = this.audio?.chatLevel ?? 2; if (!L || !L.length || !this.audio?.chatter || lv <= 0) return;
    this.chatCd = (this.chatCd ?? 6) - dt; if (this.chatCd > 0) return;
    const near = this.people.find((p) => p.on && !p.down && p.flee <= 0 && Math.hypot(p.x - px, p.z - pz) < 9 && Math.hypot(p.x - px, p.z - pz) > 2);
    if (!near) return;
    // Never the same line twice: every line heard is remembered across visits (keyed by its own text), and the
    // deck is shuffled from the lines not yet heard. Only when all of them have been heard does a new round begin.
    const key = (e) => { let h = 0; for (const ch of e.say) h = (h * 31 + ch.charCodeAt(0)) | 0; return (h >>> 0).toString(36); };
    if (!this.chatHeard) { try { this.chatHeard = new Set(JSON.parse(localStorage.getItem('ta-chat-heard') || '[]')); } catch { this.chatHeard = new Set(); } }
    if (!this.chatDeck || !this.chatDeck.length) {
      let d = L.map((_, k) => k).filter((k) => !this.chatHeard.has(key(L[k])));
      if (!d.length) { this.chatHeard.clear(); try { localStorage.removeItem('ta-chat-heard'); } catch {} d = L.map((_, k) => k); }
      for (let k = d.length - 1; k > 0; k--) { const r = Math.floor(Math.random() * (k + 1)); [d[k], d[r]] = [d[r], d[k]]; }
      if (d.length > 1 && d[d.length - 1] === this.lastChat) d.unshift(d.pop()); // the next pick is d.pop()
      this.chatDeck = d;
    }
    const i = this.chatDeck[this.chatDeck.length - 1];
    if (this.audio.chatter(L[i])) {
      this.talker = near; if (!near.persona) near.persona = { who: L[i].who, g: L[i].g, lang: L[i].lang, pitch: L[i].pitch }; this.talkMood = null; this.chatDeck.pop(); this.lastChat = i; this.chatHeard.add(key(L[i]));
      try { localStorage.setItem('ta-chat-heard', JSON.stringify([...this.chatHeard])); } catch {}
      this.chatCd = (16 + Math.random() * 14) * [0, 2, 1, 0.5][lv]; } else this.chatCd = 3;
  }

  /* ---------- airplanes ---------- */
  buildPlanes(n) {
    this.planes = [];
    const metal = new THREE.MeshStandardMaterial({ color: 0xd9dbe0, roughness: 0.35, metalness: 0.6, fog: false });
    for (let i = 0; i < n; i++) {
      const g = new THREE.Group();
      const fus = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.6, 34, 12), metal); fus.rotation.x = Math.PI / 2; g.add(fus);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(1.9, 12, 8), metal); nose.position.z = 17; nose.scale.z = 2; g.add(nose);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(32, 0.5, 5), metal); wing.position.set(0, -0.6, 1); g.add(wing);
      const stab = new THREE.Mesh(new THREE.BoxGeometry(11, 0.4, 3), metal); stab.position.set(0, 0.6, -15); g.add(stab);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7, 4), metal); fin.position.set(0, 3.6, -15); g.add(fin);
      const red = new THREE.Mesh(new THREE.SphereGeometry(0.7, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff2020, fog: false })); red.position.set(-16, -0.6, 1);
      const green = new THREE.Mesh(new THREE.SphereGeometry(0.7, 6, 4), new THREE.MeshBasicMaterial({ color: 0x20ff40, fog: false })); green.position.set(16, -0.6, 1);
      const strobe = new THREE.Mesh(new THREE.SphereGeometry(0.9, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); strobe.position.set(0, 5.4, -16);
      g.add(red, green, strobe); g.visible = false; this.scene.add(g);
      this.planes.push({ g, strobe, on: false, wait: 20 + i * 45 + Math.random() * 40, p: new THREE.Vector3(), v: new THREE.Vector3() });
    }
  }
  updatePlanes(dt, px, pz) {
    for (const a of this.planes) {
      if (!a.on) {
        a.wait -= dt; if (a.wait > 0) continue;
        // On approach toward the downtown airport (northwest of the map), descending.
        const ang = (-0.75 + (Math.random() - 0.5) * 0.5) * Math.PI;
        const dir = new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang)).normalize();
        a.p.set(px - dir.x * 2600 + (Math.random() - 0.5) * 900, 520 + Math.random() * 380, pz - dir.z * 2600 + (Math.random() - 0.5) * 900);
        a.v.copy(dir).multiplyScalar(72); a.v.y = -3.2; a.on = true; a.g.visible = true; a.life = 75;
        a.g.lookAt(a.p.clone().add(a.v));
      }
      a.p.addScaledVector(a.v, dt); a.life -= dt;
      a.g.position.copy(a.p); a.g.lookAt(a.p.x + a.v.x, a.p.y + a.v.y, a.p.z + a.v.z);
      a.strobe.visible = (this.t % 1.2) < 0.1;
      const d = Math.hypot(a.p.x - px, a.p.z - pz);
      this.audio?.engineHum?.(Math.max(0, 1 - d / 1800));
      if (a.life <= 0) { a.on = false; a.g.visible = false; a.wait = 60 + Math.random() * 90; this.audio?.engineHum?.(0); }
    }
  }

  /** Distance from (px, pz) to the nearest cruising radio car. */
  nearestRadio(px, pz) {
    let d0 = Infinity;
    for (const car of this.cars) if (car.on && car.radio) { const d = Math.hypot((car.c.minX + car.c.maxX) / 2 - px, (car.c.minZ + car.c.maxZ) / 2 - pz); if (d < d0) d0 = d; }
    return d0;
  }
  /** Per frame. Returns the moving obstacles near the runner (cars + train) for the physics core. */
  update(dt, px, pz, threat) {
    this.t += dt;
    this.updateCars(dt, px, pz); this.updateTrain(dt, px, pz); this.updatePeople(dt, px, pz, threat); this.updateChatter(dt, px, pz); this.updatePlanes(dt, px, pz);
    this.colliders.length = 0;
    for (const car of this.cars) if (car.on && Math.abs(car.c.minX - px) < 50 && Math.abs(car.c.minZ - pz) < 50) this.colliders.push(car.c);
    if (this.train.on && Math.abs(TRAIN.z - pz) < 60) this.colliders.push(this.trainCollider);
    return this.colliders;
  }
}
