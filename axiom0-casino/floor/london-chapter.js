/**
 * Kansas City Werewolf in London — draws and wires the chapter whose rules live in london-chapter-core.js:
 * the Moon and what it does to you, the stolen horse, howling the pack up at the Eye, the fountain, the Beefeaters,
 * the lifting bridge, the ghost train, and the climb up Elizabeth Tower to ring the bell. London only.
 * `host` is the small set of handles truth-ave.js lends it; nothing here runs in any other city.
 */
import * as THREE from './three.module.js';
import { labelSprite } from './truth-ave-atlas.js';
import { buildHorseBreed, gait } from './estate-horses.js';
import { buildHuman, buildRunner, animateHuman } from './truth-ave-humans.js';
import { MOON, moonMeter, moonDirection, HorsePhys, HORSE, TowerClimb, CLIMB, TOP, TUBE, fogBank, curseRecord } from './london-chapter-core.js';
export { MOON };

const EYE = 1.75, V = new THREE.Vector3();
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
/** A wolf standing up, drawn once and used for the shadow and the pause screen (original art). */
export const WOLF_PATH = 'M50 4 L57 17 Q64 14 70 5 L72 24 Q79 31 78 40 L90 47 Q93 51 87 54 L73 55 Q70 60 66 62 Q83 67 90 82 L99 112 L107 121 L103 122 L108 130 L102 128 L103 136 L97 130 L94 137 L90 126 L79 102 L76 118 Q86 140 82 158 L78 182 L90 193 L88 197 L62 197 L64 176 L59 150 L52 176 L51 197 L25 197 L24 193 L36 184 L35 160 Q30 138 38 118 L34 101 L22 125 L20 136 L15 130 L10 137 L11 128 L5 130 L9 121 L4 121 L13 111 L22 82 Q29 67 46 62 Q41 50 43 38 Q42 20 50 4 Z';

export class LondonChapter {
  constructor(host, { scene, camera, atlas, set, pods, wp }) {
    Object.assign(this, { host, scene, camera, atlas, set, pods, streets: set.streets, t: 0, fog: 1, pocket: null });
    // Stages 6 and 7 stand where their stories happen: inside the Tower's walls, and at the bridge's north tower.
    const S = this.streets, prize = S.tower.prize; wp[5].worldPos = { x: prize.x, z: prize.z }; wp[6].worldPos = { x: S.bridge.p.x, z: S.bridge.p.z - 72 };
    if (atlas.spire) atlas.spire.visible = false; this.wp = wp; atlas.mats.parkGrass.color.setHex(0x36543f);
    this.pillars(); this.moonRig(); this.shadowRig(); this.guards(); this.tower(); this.carriage(); this.hud();
    this.reset();
  }

  /* ---------- Cue 7: the beacon is a solid, moonlit pillar ---------- */
  pillars() {
    const g = new THREE.CylinderGeometry(0.52, 0.66, 3.4, 20), cap = new THREE.CylinderGeometry(0.8, 0.62, 0.3, 20), ball = new THREE.SphereGeometry(0.42, 18, 12);
    this.pods.forEach((m, i) => {
      const p = this.wp[i], y = p.y || 0; m.geometry = g; m.position.set(p.worldPos.x, y + 1.7, p.worldPos.z); m.material.roughness = 0.75; m.material.metalness = 0.05;
      for (const s of [-1, 1]) { const c = new THREE.Mesh(cap, m.material); c.position.y = s * 1.6; if (s < 0) c.rotation.x = Math.PI; m.add(c); } const b = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ color: 0xeaf1ff })); b.position.y = 2.1; m.add(b);
      m.userData.solid = { minX: p.worldPos.x - 0.6, maxX: p.worldPos.x + 0.6, minZ: p.worldPos.z - 0.6, maxZ: p.worldPos.z + 0.6, maxY: 0.01, h: y + 3.7, tag: 'STAGE_PILLAR', noGrapple: true };
      if (i !== 1) this.atlas.addCollider(m.userData.solid);
    });
  }
  /** Pale stone while it waits, silver when it is done. Stage 2 has a horse instead; stage 9's stands inside the Fold. */
  paint(i, done = false) { const m = this.pods[i]; m.material.color.setHex(0xcfd6e2); m.material.emissive.setHex(done ? 0x1f4a3a : 0x6f8fd0); m.material.emissiveIntensity = done ? 0.4 : 0.26; if (i === 1) m.visible = false; }
  solids() { this.pods.forEach((m, i) => { if (i !== 1) m.userData.solid.maxY = m.visible ? m.userData.solid.h : 0.01; }); }

  /* ---------- Cue 1: the Moon ---------- */
  moonRig() {
    const face = canvas(256, 256, (g) => {
      const r = g.createRadialGradient(108, 104, 10, 128, 128, 124); r.addColorStop(0, '#fffdf2'); r.addColorStop(0.75, '#efe8d2'); r.addColorStop(1, '#cfc6ac'); g.fillStyle = r; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill(); g.clip();
      g.fillStyle = 'rgba(120,116,112,.34)'; for (const [x, y, a, b, q] of [[92, 84, 34, 26, 0.3], [150, 78, 24, 20, 0], [176, 108, 20, 30, 0.4], [78, 132, 22, 34, 0.1], [118, 158, 36, 20, 0.2], [162, 150, 18, 14, 0]]) { g.beginPath(); g.ellipse(x, y, a, b, q, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.4)'; for (const [x, y, a] of [[132, 206, 7], [70, 178, 4], [196, 176, 5], [142, 112, 4]]) { g.beginPath(); g.arc(x, y, a, 0, 7); g.fill(); }
    });
    const halo = canvas(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 20, 128, 128, 128); r.addColorStop(0, 'rgba(220,230,255,.75)'); r.addColorStop(0.3, 'rgba(150,175,235,.28)'); r.addColorStop(1, 'rgba(120,150,230,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
    const sp = (map, s, o = {}) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, fog: false, depthWrite: false, transparent: true, ...o })); m.scale.setScalar(s); m.renderOrder = -0.5; m.frustumCulled = false; this.scene.add(m); return m; };
    this.halo = sp(halo, 420, { blending: THREE.AdditiveBlending }); this.moon = sp(face, 92); this.moon.renderOrder = -0.4; this.meter = 0; this.shown = 0.02; this.dir = moonDirection(0);
  }
  tickMoon(dt, target) {
    this.shown += Math.max(-dt * 0.4, Math.min(dt * 0.05, target - this.shown)); const d = this.dir = moonDirection(this.shown), c = this.camera.position, glow = 0.72 + 0.28 * this.shown;
    V.set(d.x, d.y, d.z).multiplyScalar(1180).add(c); this.moon.position.copy(V); this.halo.position.copy(V); const s = 92 + 30 * this.shown; this.moon.scale.setScalar(s); this.halo.scale.setScalar(s * (4 + 2.2 * this.shown)); this.halo.material.opacity = glow * 0.75;
    this.host.moonlight.position.set(d.x * 400, Math.max(120, d.y * 400), d.z * 400); this.host.moonlight.intensity = 1 + 0.9 * this.shown;
  }
  /** Stage 5 onwards: she does not let go until the bell rings. */
  get turned() { return !this.broken && this.host.state.taskIndex >= MOON.turnAt; }
  turn() {
    const h = this.host; h.lycan.moon = true; h.lycan.rage = 100; h.shape(true, true); h.applyGear(); this.bolt(); const p = h.police(); if (p) p.heatMult = MOON.heat;
    h.audio.caption('THE MOON HAS YOU. Faster, never tired, no hands for guns or car doors. The Met smell a wolf twice as quickly. Only the bell turns you back.', 9000);
  }

  /* ---------- Cue 2: the wolf's body ---------- */
  shadowRig() {
    const tex = canvas(224, 400, (g) => { g.scale(2, 2); g.translate(0, 1); g.filter = 'blur(1.6px)'; g.fillStyle = '#000'; g.fill(new Path2D(WOLF_PATH)); });
    const geo = new THREE.PlaneGeometry(2.1, 3.8); geo.translate(0, 1.9, 0); this.shadow = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    this.shadow.rotation.order = 'YXZ'; this.shadow.visible = false; this.scene.add(this.shadow);
  }
  body(dt, pose, sprinting) {
    const edge = Math.min(0.34, 0.3 * this.camera.aspect); this.host.claws.children.forEach((p, i) => { p.position.x = (i ? 1 : -1) * edge; }); // at the screen's edge on a phone too
    const on = this.host.lycan.on && !this.pocket; this.shadow.visible = on; if (!on) { this.pantT = 0.5; return; }
    this.shadow.position.set(pose.x, pose.feetY + 0.19, pose.z); this.shadow.rotation.set(-Math.PI / 2, Math.atan2(this.dir.x, this.dir.z), 0); this.shadow.scale.y = 1 + 0.9 * (1 - this.shown);
    if (sprinting) { this.pantT -= dt; if (this.pantT <= 0) { this.pantT = 0.34; this.pantIn = !this.pantIn; this.breath(this.pantIn ? 900 : 560, 0.17, 0.085); } }
  }
  breath(hz, len, vol) { const a = this.host.audio, c = a.ctx; if (!c) return; const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = a._noise(); f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = 1.4; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + len * 0.35); g.gain.exponentialRampToValueAtTime(0.0005, t + len); s.connect(f); f.connect(g); g.connect(a.master); s.start(t, Math.random() * 0.8, len + 0.02); }

  /* ---------- howl (H, or the phone button) ---------- */
  /** Returns true when it goes out. Costs stamina, drops one star, and Howard hears it. */
  howl() {
    const h = this.host, c = h.core(); if (this.howlCd > 0 || this.pocket) return false;
    if (c.stamina < MOON.howlStamina) { h.toast('Too winded to howl. Catch your breath.'); return false; }
    c.stamina -= MOON.howlStamina; this.howlCd = MOON.howlCd; this.howlSound(0, 1); const p = h.police();
    if (p && p.heat > 0) { p.heat = Math.max(0, Math.ceil(p.heat) - 1); p.unseen = 0; h.toast(p.heat ? 'Dogs answer all over London. The Met lose one star of you.' : 'Every dog in London answers. The Met have lost you.'); }
    if (h.howard.active) { h.howard.divert = null; h.howard.lastKnown = null; this.heard = 5; h.audio.caption('AAAOOOOO — and Howard turns his head. He heard that.', 2600); }
    this.answer(h.state.taskIndex, h.nearTask()); return true;
  }
  howlSound(at, k) {
    const a = this.host.audio, c = a.ctx; if (!c) return; const t = c.currentTime + at, len = 1.9;
    for (const [m, v, type] of [[1, 0.2, 'triangle'], [2, 0.1, 'sine'], [3.01, 0.045, 'sine']]) { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(260 * m, t); o.frequency.exponentialRampToValueAtTime(560 * m, t + 0.45); o.frequency.setValueAtTime(560 * m, t + 1.15); o.frequency.exponentialRampToValueAtTime(330 * m, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * k, t + 0.3); g.gain.setValueAtTime(v * k, t + 1.1); g.gain.exponentialRampToValueAtTime(0.0005, t + len); o.connect(g); g.connect(a.master); o.start(t); o.stop(t + len + 0.05); }
  }
  answer(task, near) {
    if (task !== 2 || !near) return; this.howls++; const h = this.host; for (let k = 0; k < this.howls; k++) this.howlSound(1.6 + k * 0.45, 0.34); this.replyT = 1.4;
    h.audio.caption(['', 'One howl over the river. Something answers from Battersea.', 'Two. Hampstead Heath joins in.', 'Three. The whole pack. London knows you are here.'][this.howls], 3200);
  }

  /* ---------- Cue 3: the King's Life Guard is about to lose a horse ---------- */
  guards() {
    const p = this.wp[1].worldPos, black = () => { const h = buildHorseBreed('arabian'); h.scale.setScalar(1.12); return h; };
    const man = () => { const m = buildHuman({ height: 1.82, build: 'strong', skin: 0xc79a7c, top: 0xb3121f, jacket: 0xb3121f, legs: 0xeeeae0, shoes: 0x0a0a0c, hair: null }), r = m.userData.rig, gold = new THREE.MeshStandardMaterial({ color: 0xe0b64a, metalness: 0.85, roughness: 0.25 }), plume = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }); if (r) { const hm = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), gold); hm.position.y = 0.12; const pl = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.24, 4, 8), plume); pl.position.set(0, 0.34, -0.03); const br = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.27), gold); br.position.set(0, 0.06, 0); r.head.add(hm, pl); r.chestJ.add(br); } return m; };
    this.mount = this.saddled(black(), man()); this.mount.position.set(p.x, 0, p.z); this.mount.rotation.y = Math.PI / 2; this.scene.add(this.mount);
    const other = this.saddled(black(), man()); other.position.set(p.x - 6, 0, p.z - 14); other.rotation.y = Math.PI / 2; this.scene.add(other); this.other = other;
    this.onFoot = man(); this.onFoot.visible = false; this.scene.add(this.onFoot); this.black = black;
    this.mountSolid = { minX: p.x - 1.3, maxX: p.x + 1.3, minZ: p.z - 0.5, maxZ: p.z + 0.5, maxY: 2.2, tag: 'KINGS_HORSE', noGrapple: true }; this.atlas.addCollider(this.mountSolid); this.atlas.addCollider({ minX: p.x - 7.3, maxX: p.x - 4.7, minZ: p.z - 14.5, maxZ: p.z - 13.5, maxY: 2.2, tag: 'KINGS_HORSE', noGrapple: true });
  }
  saddled(horse, rider) {
    const g = new THREE.Group(); g.add(horse); g.userData = { horse, rider }; const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.12, 0.86), new THREE.MeshStandardMaterial({ color: 0x1a1a22, roughness: 0.7 })); saddle.position.y = 2.1; g.add(saddle);
    if (rider) { rider.position.set(0, 1.18, -0.05); g.add(rider); this.sit(rider); } return g;
  }
  sit(m) { const r = m.userData.rig; if (!r) return; r.legs.forEach((L, i) => { L.hip.rotation.set(-1.25, 0, (i ? -1 : 1) * -0.42); if (L.knee) L.knee.rotation.x = 1.5; }); }
  steal() {
    const h = this.host, p = this.wp[1].worldPos; this.mount.visible = false; this.mountSolid.maxY = 0.01; this.onFoot.position.set(p.x - 2.4, 0, p.z + 1.4); this.onFoot.visible = true;
    const rider = buildRunner(h.state.character), mesh = this.saddled(this.black(), rider); const v = h.vehicles(), c0 = h.core(), open = (a) => { for (let d = 3; d < 60; d += 2) { const x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (c0.spatialIndex.queryRadius(x, z, 2, []).some((c) => c.maxY > 0.4 && x > c.minX - 1.2 && x < c.maxX + 1.2 && z > c.minZ - 1.2 && z < c.maxZ + 1.2)) return d; } return 60; };
    const yaw = [0.25, 0, 0.5, 0.8, -0.3, 1.2, Math.PI, 2.6].reduce((b, a) => (open(a) > open(b) + 4 ? a : b)); // nose to the open road
    const car = v.addRide(mesh, p.x, p.z, yaw, { kind: 'horse', hw: 0.5, hl: 1.3, maxY: 2.2, makePhys: () => new HorsePhys((m, t, s) => { gait(m.userData.horse, t, s); this.sit(rider); m.userData.horse.position.y = s > 9 ? Math.abs(Math.sin(t * 12)) * 0.12 : 0; rider.position.y = 1.18 + m.userData.horse.position.y; }) });
    car.stolen = true; this.horse = car; h.save.ldn.horse = true; h.persist(); h.police()?.crime(5, 5, "THE KING'S HORSE HAS BEEN STOLEN"); h.complete(); h.mountUp(car); this.neigh();
    h.audio.caption("You are on the King's horse. " + (h.touch() ? 'Stick up to gallop, sideways to steer, CAR to get down.' : 'W to gallop, A/D to steer, SPACE to pull up, V to get down.') + ' Every officer in London has just been told.', 7000);
  }
  neigh() { const a = this.host.audio, c = a.ctx; if (!c) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(700, t); o.frequency.exponentialRampToValueAtTime(1250, t + 0.2); o.frequency.exponentialRampToValueAtTime(380, t + 1.1); l.frequency.value = 13; lg.gain.value = 90; l.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0005, t + 1.1); o.connect(g); g.connect(a.master); o.start(t); l.start(t); o.stop(t + 1.15); l.stop(t + 1.15); }
  hooves(car) { const n = car.phys.hooves?.() || 0; for (let k = 0; k < n; k++) { const f = 300 + Math.random() * 140; this.host.audio.playTone(f, 0.06, 'triangle', 0.16, k * 0.05); this.host.audio.playTone(f * 3.1, 0.03, 'square', 0.03, k * 0.05); } }
  /** The horse will not carry a wolf. */
  bolt() { const v = this.host.vehicles(), c = this.horse; if (!c) return; if (v.driving === c) this.host.mountUp(null); v.removeRide(c, true); this.runaway = { m: c.mesh, yaw: c.yaw, t: 0 }; this.horse = null; this.neigh(); }

  /* ---------- Cue 4: up Elizabeth Tower ---------- */
  tower() {
    const e = this.atlas.latLonToMeters(51.50072, -0.12462), C = this.climb = new TowerClimb(e.x, e.z), g = this.stair = new THREE.Group(); g.position.set(e.x, 0, e.z); g.visible = false; this.scene.add(g); C.colliders.forEach((c) => this.atlas.addCollider(c)); this.head = this.atlas.worldGroup.getObjectByName('london-clock-head') || new THREE.Object3D(); this.towerSolid = this.atlas.colliders.find((c) => c.tag === 'ELIZABETH_TOWER');
    const stone = new THREE.MeshStandardMaterial({ color: 0xa89878, roughness: 0.92, emissive: 0x2a2114, emissiveIntensity: 0.35 }), wallM = new THREE.MeshStandardMaterial({ color: 0x6d6250, roughness: 0.96, emissive: 0x171209, emissiveIntensity: 0.5, side: THREE.BackSide }), iron = new THREE.MeshStandardMaterial({ color: 0x20242b, roughness: 0.5, metalness: 0.7 }), lit = new THREE.MeshBasicMaterial({ color: 0xffd58a }), bronze = new THREE.MeshStandardMaterial({ color: 0x8a6a3a, metalness: 0.75, roughness: 0.38, emissive: 0x2a1c08, emissiveIntensity: 0.8 });
    const box = new THREE.BoxGeometry(1, 1, 1), o = new THREE.Object3D(), many = (list, m, geo = box) => { const q = new THREE.InstancedMesh(geo, m, list.length); list.forEach(([x, y, z, a, b, c], i) => { o.position.set(x, y, z); o.scale.set(a, b, c); o.updateMatrix(); q.setMatrixAt(i, o.matrix); }); q.frustumCulled = false; g.add(q); return q; };
    many(C.steps.filter((s) => !s.missing).map((s) => [s.x, s.y - 0.2, s.z, s.hx * 2 - 0.02, 0.4, s.hz * 2 - 0.02]), stone);
    many(C.steps.filter((s) => s.ledge).map((s) => [s.x - s.dx * 0.27, s.y + 0.012, s.z - s.dz * 0.27, s.dx ? 0.1 : s.hx * 1.9, 0.03, s.dz ? 0.1 : s.hz * 1.9]), lit); // lamplight on the lip of every ledge
    many(C.steps.filter((s) => s.landing).flatMap((s) => { const c = Math.sign(s.x), d = Math.sign(s.z); return [[s.x - c * 1.1, s.y + 0.55, s.z - d * 1.1, 0.12, 1.1, 0.12]]; }), iron); many(C.steps.filter((s) => s.landing).map((s) => [s.x + Math.sign(s.x) * 1.05, s.y + 2.1, s.z + Math.sign(s.z) * 1.05, 0.26, 0.36, 0.26]), lit);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(11.9, 54, 11.9), wallM); shaft.position.y = 27; g.add(shaft); const slits = []; for (let y = 9; y < 52; y += 8) for (const s of [-1, 1]) slits.push([s * 5.93, y, 0, 0.04, 2.6, 0.5], [0, y + 4, s * 5.93, 0.5, 2.6, 0.04]); many(slits, new THREE.MeshBasicMaterial({ color: 0x9db4e8 }));
    const e2 = CLIMB.r - CLIMB.half, floor = new THREE.Mesh(new THREE.BoxGeometry(e2 * 2, 0.4, e2 * 2), stone); floor.position.y = TOP - 0.2; g.add(floor); this.belfryFloor = floor;
    many([[-5.6, 1], [5.6, 1], [5.6, -1], [-5.6, -1]].map(([x, s]) => [x, TOP + 3.6, s * 5.6, 0.7, 9, 0.7]), stone); many([[0, 5.7, 11.6, 0.12], [0, -5.7, 11.6, 0.12], [5.7, 0, 0.12, 11.6], [-5.7, 0, 0.12, 11.6]].map(([x, z, a, b]) => [x, TOP + 1, z, a, 0.12, b]), iron);
    // the Great Bell: 2.7 m across the mouth
    const prof = [[0.1, 2.2], [0.5, 2.15], [0.72, 1.9], [0.78, 1.3], [0.92, 0.7], [1.2, 0.2], [1.35, 0]].map(([r, y]) => new THREE.Vector2(r, y)), bell = this.bell = new THREE.Group(), cup = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), bronze); bronze.side = THREE.DoubleSide; cup.position.y = -2.2; bell.add(cup); const clap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), iron); clap.position.y = -2; bell.add(clap); bell.position.y = TOP + 6.2; g.add(bell);
    const beam = new THREE.Mesh(box, iron); beam.scale.set(11, 0.5, 0.6); beam.position.y = TOP + 6.4; g.add(beam); this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.4, 8), new THREE.MeshStandardMaterial({ color: 0xd9c08a, roughness: 1, emissive: 0x5a4618, emissiveIntensity: 0.6 })); this.rope.position.y = TOP + 2.5; g.add(this.rope); const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.4, 4, 8), new THREE.MeshStandardMaterial({ color: 0xb3121f, roughness: 0.9 })); grip.position.y = -1.6; this.rope.add(grip);
    this.lamp = new THREE.PointLight(0xffca80, 0, 22, 1.2); g.add(this.lamp);
  }
  enterTower() {
    const h = this.host, s = this.climb.start(), c = h.core(); this.pocket = 'climb'; this.stair.visible = true; this.head.visible = false; this.towerSolid.maxY = 0.01; c.setPosition(s.x, s.z, 0); h.setYaw(-Math.PI / 2); c.stamina = c.staminaMax; h.flash(0.5); this.lamp.intensity = 13;
    h.audio.caption('ELIZABETH TOWER. 334 steps, no lift. Broken flights have ledges: walk at them and pull yourself up. Jump the gaps. Sprint burns stamina, landings with a bench of light give it back.', 9000);
  }
  tickClimb(dt) {
    const h = this.host, C = this.climb, c = h.core(), o = C.update(dt, { x: c.x, z: c.z, feet: c.y - EYE, stamina: c.stamina }, h.hold());
    c.stamina = Math.max(0, c.stamina - o.cost); if (o.back) c.setPosition(o.back.x, o.back.z, o.back.y);
    this.climbSpeed = o.speed; c.staminaRegenMult = MOON.regen * o.regen; this.lamp.position.set(0, Math.min(TOP + 3, c.y + 2), 0); this.belfryFloor.visible = C.k > CLIMB.steps - 60;
    for (const e of o.events) {
      if (e.t === 'ledge') { this.breath(480, 0.22, 0.12); h.audio.playTone(190, 0.08, 'triangle', 0.1); }
      else if (e.t === 'step') { if (e.k % 2) h.audio.playTone(210 + (e.k % 3) * 24, 0.045, 'triangle', 0.05); }
      else if (e.t === 'rest') { h.audio.chord(330 + e.k); h.audio.caption({ 84: 'A landing. Breathe. TRUE LONDON — The tower was finished in 1859, and it leans very slightly to the north-west.', 168: 'Halfway. TRUE LONDON — Old pennies on the pendulum keep the clock to time. One penny changes it by about two-fifths of a second a day.', 252: 'Nearly there. TRUE LONDON — The clock faces are at step 292. Each dial is seven metres across.' }[e.k], 7000); }
      else if (e.t === 'fall') { h.audio.thud(); h.flash(0.25); h.audio.caption('You catch a rope and swing back to the last landing.', 2600); }
      else if (e.t === 'top') { h.audio.chord(520); h.audio.caption('THE BELFRY. London, all of it, under one moon. Take the rope.', 5000); }
      else if (e.t === 'toll') this.toll(e.n); else if (e.t === 'broken') this.breakCurse();
    }
    const top = C.phase !== 'climb'; if (C.phase === 'belfry') { h.prompt(C.near ? 'HOLD [E] — RING BIG BEN' : 'TAKE THE BELL ROPE'); if (C.pull > 0) h.progress(C.pull); } else if (!top) h.prompt(`STEP ${C.best} OF ${CLIMB.steps}${C.tired ? ' · WINDED' : C.rest ? ' · RESTING' : ''}`);
    this.rope.position.y = TOP + 2.5 - 0.5 * Math.min(1, C.pull); this.swing = (this.swing || 0) * Math.exp(-dt * 0.45); this.bell.rotation.x = Math.sin(this.t * 2.6) * this.swing; this.shake = Math.max(0, (this.shake || 0) - dt * 0.55);
  }
  /** The Great Bell, voiced for a phone speaker: the strike note near 330 Hz with its upper partials doing the work. */
  toll(n) {
    const h = this.host, a = h.audio, c = a.ctx; this.swing = 0.34; this.shake = h.still ? 0 : 1; h.flash(0.35); navigator.vibrate?.(n === CLIMB.tolls ? [120, 60, 240] : 160); this.tolled = n; if (!c) return; const t = c.currentTime + 0.02;
    for (const [m, v, d] of [[0.5, 0.2, 7], [1, 0.26, 6], [1.19, 0.17, 5], [1.5, 0.12, 4], [2, 0.24, 3.6], [2.52, 0.1, 2.4], [3.01, 0.1, 1.8], [4.1, 0.07, 1.1], [5.4, 0.05, 0.7]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 329 * m; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0004, t + d); o.connect(g); g.connect(a.master); o.start(t); o.stop(t + d + 0.05); }
    a.thud(); a.caption(['', 'BONG.', 'BONG. The moon flinches.', 'BONG. Something lets go of you.'][n], 2400);
  }
  breakCurse() {
    const h = this.host; this.broken = true; h.lycan.moon = false; h.shape(false, true); const p = h.police(); if (p) p.heatMult = 1;
    Object.assign(h.save.ldn, { stage: 9, bell: true, curse: 'broken', date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) }); h.persist();
    this.leaveTower(); const T = this.atlas.truthAve; h.core().setPosition(T.x, T.northZ + 70); h.setYaw(0); h.setWave(T.northZ + 70 + 48); h.complete(); h.applyGear(); h.audio.shatter();
  }
  leaveTower() { this.pocket = null; this.stair.visible = false; this.head.visible = true; this.climb.reset(); this.towerSolid.maxY = 96; this.lamp.intensity = 0; this.shake = 0; }

  /* ---------- Cue 8: the ghost train ---------- */
  carriage() {
    const x = this.carX = -3000, z = this.carZ = 0, g = this.train = new THREE.Group(); g.position.set(x, 0, z); g.visible = false; this.scene.add(g); const M = (c, e = 0, k = 1) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, emissive: e || c, emissiveIntensity: e ? k : 0.18 }), b = (w, h, d, m, px, py, pz, to = g) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(px, py, pz); to.add(o); return o; };
    const red = M(0x9e1b22), cream = M(0xe8dfc4), floor = M(0x4a3626), seat = M(0x23407a), lit = new THREE.MeshBasicMaterial({ color: 0xffe9b8 }), pole = M(0xd9a52a);
    b(3, 0.1, 18, floor, 0, -0.05, 0); b(3, 0.1, 18, cream, 0, 2.5, 0); for (const s of [-1, 1]) { b(0.1, 0.9, 18, red, s * 1.5, 0.45, 0); b(0.1, 0.6, 18, cream, s * 1.5, 2.2, 0); for (let k = 0; k <= 6; k++) b(0.1, 1, 0.4, red, s * 1.5, 1.4, -9 + k * 3); b(0.6, 0.45, 16, seat, s * 1.15, 0.3, 0); b(0.12, 0.5, 16, seat, s * 1.4, 0.75, 0); b(3, 2.5, 0.1, red, 0, 1.25, s * 9); for (let k = -2; k <= 2; k++) b(0.05, 2.5, 0.05, pole, s * 0.75, 1.25, k * 3.4); } for (let k = -3; k <= 3; k++) b(0.3, 0.06, 1.2, lit, 0, 2.43, k * 2.5);
    this.ribs = new THREE.Group(); g.add(this.ribs); const rib = M(0x2b2d33); for (let k = 0; k < 14; k++) for (const s of [-1, 1]) { b(0.3, 4, 0.5, rib, s * 2.6, 1.2, k * 4 - 28, this.ribs); if (k % 3 === 0) b(0.1, 0.5, 0.5, lit, s * 2.4, 1.7, k * 4 - 26, this.ribs); }
    const ghosts = [[-1.1, -5, 0], [1.1, -2, 1], [-1.1, 3, 2], [1.1, 6, 3]].map(([gx, gz]) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.6, 4, 10), new THREE.MeshBasicMaterial({ color: 0xbcd3ff, transparent: true, opacity: 0.32, depthWrite: false })); m.position.set(gx, 1, gz); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), m.material); hd.position.y = 0.66; m.add(hd); g.add(m); return m; }); this.ghosts = ghosts;
    for (const w of [[-2.4, -1.35, -10, 10], [1.35, 2.4, -10, 10], [-2, 2, -10, -8.8], [-2, 2, 8.8, 10]]) this.atlas.addCollider({ minX: x + w[0], maxX: x + w[1], minZ: z + w[2], maxZ: z + w[3], maxY: 6, tag: 'CARRIAGE', noGrapple: true });
    const s = this.streets.aldwych; this.tubeMark = new THREE.Mesh(new THREE.RingGeometry(1.7, 2, 40), new THREE.MeshBasicMaterial({ color: 0xffe2a8, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })); this.tubeMark.rotation.x = -Math.PI / 2; this.tubeMark.position.set(s.x, 0.2, s.z + 1.5); this.tubeMark.visible = false; this.scene.add(this.tubeMark);
  }
  get tubeOpen() { return !this.rode && this.host.state.taskIndex === 5; }
  board() { const h = this.host; this.rode = true; this.pocket = 'tube'; this.rideT = 0; this.beat = 0; this.train.visible = true; h.core().setPosition(this.carX, this.carZ + 5); h.setYaw(0); h.flash(0.6); h.audio.playTone(880, 0.25, 'sine', 0.1); h.audio.playTone(660, 0.4, 'sine', 0.1, 0.25); }
  tickTube(dt) {
    const h = this.host; this.rideT += dt; const t = this.rideT, v = Math.min(1, t / 3, (TUBE.time - t) / 3); this.ribs.position.z = (this.ribs.position.z + dt * 26 * Math.max(0, v)) % 12; this.ghosts.forEach((g, i) => { g.position.y = 1 + Math.sin(this.t * 1.4 + i) * 0.03; });
    if (this.beat < TUBE.beats.length && t > TUBE.beats[this.beat][0]) h.audio.caption(TUBE.beats[this.beat++][1], 6000);
    h.audio.collapse(0.25 * Math.max(0, v)); this.clack = (this.clack || 0) - dt * (0.4 + v); if (this.clack <= 0) { this.clack = 0.62; h.audio.playTone(150, 0.05, 'triangle', 0.12); h.audio.playTone(170, 0.05, 'triangle', 0.1, 0.11); }
    h.prompt(`TOWER HILL IN ${Math.max(0, Math.ceil(TUBE.time - t))}s`);
    if (t >= TUBE.time) { const e = this.streets.towerHill; this.pocket = null; this.train.visible = false; h.audio.collapse(0); h.core().setPosition(e.x, e.z + 3); h.setYaw(Math.PI); h.flash(0.6); h.howardAt(150); h.audio.caption('TOWER HILL. The doors stay open a second too long, then there is no train.', 4500); }
  }

  /* ---------- HUD ---------- */
  hud() { const bars = document.querySelector('.bars'); if (!bars) return; const d = document.createElement('div'); d.id = 'moon-meter'; d.innerHTML = '<div class="bar-label mono"><span><i class="moon-disc"></i> MOON</span><span id="moon-val">0%</span></div><div class="bar-track" role="meter" aria-label="Moon" aria-valuemin="0" aria-valuemax="100"><div class="bar-fill" id="moon-fill"></div></div>'; bars.prepend(d); this.disc = d.querySelector('.moon-disc'); this.mv = d.querySelector('#moon-val'); this.mf = d.querySelector('#moon-fill'); }
  drawMeter() { const p = Math.round(this.shown * 100), txt = this.broken ? 'BROKEN' : p >= 100 ? 'FULL' : `${p}%${this.turned ? ' · TURNED' : ''}`; if (this.mv && this.mv.textContent !== txt) { this.mv.textContent = txt; this.mf.style.transform = `scaleX(${Math.max(0, this.shown)})`; this.mf.parentElement.setAttribute('aria-valuenow', String(p)); this.disc.style.setProperty('--lit', `${p}%`); } }

  /* ---------- lifecycle ---------- */
  reset() {
    this.broken = false; this.howls = 0; this.replyT = 0; this.howlCd = 0; this.heard = 0; this.rode = false; this.tolled = 0; this.fog = 1; this.fever = 0; this.pantT = 0; this.shown = 0.02; this.sentBack = 0;
    if (this.pocket === 'climb') this.leaveTower(); this.pocket = null; this.train.visible = false; this.tubeMark.visible = false; if (this.horse) { this.host.vehicles()?.removeRide(this.horse); this.horse = null; } if (this.runaway) { this.scene.remove(this.runaway.m); this.runaway = null; }
    this.mount.visible = true; this.mountSolid.maxY = 2.2; this.onFoot.visible = false; this.streets.bridge.up = false; this.streets.roadblock.show(false); this.set.sneaking = false; this.set.patrol.seen = 0; this.shadow.visible = false;
    this.pods.forEach((_, i) => this.paint(i)); this.solids(); const p = this.host.police(); if (p) p.heatMult = 1; this.host.lycan.moon = false;
  }
  /** Every frame, menus included. */
  idle(dt) { this.t += dt; const st = this.host.state, live = st.phase === 'running'; this.tickMoon(dt, this.broken ? 0 : live ? moonMeter(st.taskIndex, st.progress) : 0.35); if (live) this.drawMeter(); gait(this.mount.userData.horse, this.t, 0); this.mount.userData.horse.userData.head.rotation.x = Math.sin(this.t * 0.7) * 0.08; if (this.onFoot.visible) animateHuman(this.onFoot, dt, 0, 0.8); if (!live) { this.streets.bridge.tick(dt); } }
  /** Before the physics step. */
  frame(dt) {
    const h = this.host, st = h.state, c = h.core(); this.howlCd -= dt; this.heard = Math.max(0, this.heard - dt); this.replyT -= dt; c.tetherRate = 3 * (h.lycan.on ? MOON.tether : 1);
    this.streets.bridge.up = st.taskIndex === 6 && st.t7Plugged; const shut = this.streets.bridge.tick(dt), east = st.taskIndex === 5; this.streets.roadblock.show(east && !this.pocket);
    const zones = []; if (shut) zones.push([this.streets.bridge.p.x, this.streets.bridge.p.z, 16, 64]); if (east) zones.push([this.streets.roadblock.x, this.streets.roadblock.z, 26, 12]);
    const tr = h.traffic(); if (tr) for (const z of zones) for (const car of tr.cars) if (car.on && Math.abs((car.c.minX + car.c.maxX) / 2 - z[0]) < z[2] && Math.abs((car.c.minZ + car.c.maxZ) / 2 - z[1]) < z[3]) { car.on = false; car.wait = 12; tr.setCar(car, null); }
    if (east && !this.warned && Math.hypot(c.x - this.streets.roadblock.x, c.z - this.streets.roadblock.z) < 45) { this.warned = true; h.police()?.crime(1, 0, 'WOLF SEEN AT THE CANNON ST ROADBLOCK'); h.audio.caption('ROADBLOCK. The Met have shut Cannon Street. Vault it, or go round.', 4500); } if (!east) this.warned = false;
    const a = this.streets.aldwych, b = this.streets.towerHill, q = (c.x - a.x) / (b.x - a.x), want = east && !this.pocket && Math.abs(c.z - a.z) < 420 ? fogBank(q) : 1; this.fog += (want - this.fog) * Math.min(1, dt * 0.8); if (want > 2 && !this.fogged) { this.fogged = true; h.audio.caption('Fog off the river. Nobody can see you in here. That goes both ways.', 4500); } if (want === 1) this.fogged = false;
    if (this.runaway) { const r = this.runaway; r.t += dt; r.m.position.x += Math.sin(r.yaw) * HORSE.gallop * dt; r.m.position.z += Math.cos(r.yaw) * HORSE.gallop * dt; gait(r.m.userData.horse, this.t, HORSE.gallop); if (r.m.userData.rider) r.m.userData.rider.visible = false; if (r.t > 6) { this.scene.remove(r.m); this.runaway = null; } }
    this.tubeMark.visible = this.tubeOpen; if (this.pocket === 'climb') this.tickClimb(dt); else if (this.pocket === 'tube') this.tickTube(dt);
  }
  get hidden() { return !!this.pocket || this.fog > 2.4; }
  /** Speed the core should run at, or null to leave it alone. */
  speed(core, sprint) { if (this.pocket === 'climb') return (sprint ? CLIMB.sprint / (core.sprintSpeed * core.sprintMult) : CLIMB.walk / core.walkSpeed) * (this.climbSpeed || 1); return this.pocket === 'tube' ? 0.4 : null; }
  target() { return this.pocket ? { x: this.climb.x, z: this.climb.z, label: this.pocket === 'climb' ? `THE BELL · ${Math.max(0, Math.round(TOP - (this.host.core().y - EYE)))} m UP` : 'TOWER HILL' } : null; }
  taskDone(id) {
    const s = this.host.save.ldn; s.stage = Math.max(s.stage, id); this.host.persist(); this.paint(id - 1, true); this.solids(); this.set.sneaking = false;
    if (id === 1) { this.host.lycan.rage = 80; this.host.shape(true); this.host.wakeHoward(); }
    if (id === 4) this.turn(); if (id === 5) setTimeout(() => { if (this.tubeOpen && this.host.state.phase === 'running') this.host.audio.caption('The Tower is three kilometres east. Run it — or there is a light on in Aldwych station, which closed in 1994.', 7000); }, 9000);
  }

  /** The stages that work differently in London. Returns true when it has dealt with this frame. */
  task(t, dt, pose, near) {
    const h = this.host, st = h.state, need = h.need(t); if (this.pocket) return true;
    if (this.tubeOpen) { const s = this.streets.aldwych; if (Math.hypot(pose.x - s.x, pose.z - s.z - 1.5) < 3) { h.prompt('HOLD [E] — RIDE THE GHOST TRAIN TO TOWER HILL'); this.tubeHold = h.hold() ? (this.tubeHold || 0) + dt / TUBE.hold : 0; if (this.tubeHold > 0) h.progress(this.tubeHold); if (this.tubeHold >= 1) { this.tubeHold = 0; this.board(); } return true; } }
    if (t.id === 2) { const p = this.wp[1].worldPos; if (Math.hypot(pose.x - p.x, pose.z - p.z) < 4) { h.prompt("HOLD [E] — STEAL THE KING'S HORSE"); if (h.hold()) { st.progress += dt / HORSE.steal * (t.fastHash && st.character === 'elena' ? 1.33 : 1); this.mount.userData.horse.rotation.x = -0.16 * Math.sin(Math.min(1, st.progress) * Math.PI); } h.progress(st.progress); if (st.progress >= 1) { this.mount.userData.horse.rotation.x = 0; this.steal(); } } return true; }
    if (t.id === 3) { if (near) { h.prompt(this.howls >= 3 ? 'LISTEN…' : `HOWL ${h.touch() ? '(HOWL BUTTON)' : '[H]'} — CALL THE PACK · ${this.howls}/3`); st.progress = this.howls / 3 * 0.99; h.progress(this.howls / 3); if (this.howls >= 3 && this.replyT <= 0) h.complete(); } return true; }
    if (t.id === 4) { const p = this.wp[3].worldPos, inWater = Math.hypot(pose.x - p.x, pose.z - p.z) < 5.6 && pose.feetY < 0.6; if (inWater) { st.progress += dt / need; h.prompt(`COOLING THE FEVER · ${Math.max(35, 42 - st.progress * 5).toFixed(1)}°C`); h.progress(st.progress); if (Math.random() < dt * 9) this.breath(1500 + Math.random() * 900, 0.12, 0.06); if (st.progress >= 1) h.complete(); } else if (Math.hypot(pose.x - p.x, pose.z - p.z) < 16) h.prompt('GET IN THE FOUNTAIN'); return true; }
    if (t.id === 6) return this.sneak(dt, pose, near, need);
    if (t.id === 9) { if (near && !h.nightmareOpen()) { h.prompt('HOLD [E] — THE TOWER DOOR'); if (h.hold()) st.progress += dt / 0.8; h.progress(st.progress); if (st.progress >= 1) { st.progress = 0; this.enterTower(); } } return true; }
    return false;
  }
  sneak(dt, pose, near, need) {
    const h = this.host, st = h.state, W = this.streets.tower, P = this.set.patrol, inside = Math.abs(pose.x - W.x) < 60 && Math.abs(pose.z - W.z) < 60; this.set.sneaking = true;
    const r = P.update(dt, inside && pose.feetY < 8 ? { x: pose.x, z: pose.z } : null, h.crouching());
    if (r === 'halt') { st.progress = 0; const c = h.core(); c.setPosition(W.gate.x, W.gate.z); h.setYaw(-Math.PI / 2); h.flash(0.4); h.audio.thud(); h.audio.speak(this.sentBack++ ? 'Halt! Who comes there? Back of the queue, wolf.' : 'Halt! Who comes there? A Beefeater walks you to the gate by the scruff of the neck.'); h.police()?.crime(1, 0, 'A WOLF IN THE TOWER OF LONDON'); return true; }
    if (near) { h.prompt('HOLD [E] — LIFT THE RAVENS\u2019 KEY'); if (h.hold()) st.progress += dt / need; h.progress(st.progress); if (st.progress >= 1) { h.complete(); return true; } }
    else if (inside) h.prompt(P.seen > 0 ? `SOMEBODY HAS SEEN SOMETHING ${'▮'.repeat(Math.ceil(P.seen * 5)).padEnd(5, '▯')}` : 'KEEP OUT OF THE LANTERN LIGHT · CROUCH TO HIDE'); else if (Math.hypot(pose.x - W.gate.x, pose.z - W.gate.z) < 30) h.prompt('THE WEST GATE IS OPEN');
    return true;
  }
}
/** The wolf on the pause screen. */
export function wolfArt() { return `<svg class="wolf-art" viewBox="0 0 300 210" role="img" aria-label="A werewolf standing in front of a full moon over the London rooftops"><defs><radialGradient id="wa"><stop offset="0" stop-color="#fffbe9"/><stop offset=".8" stop-color="#e9dfbd"/><stop offset="1" stop-color="#cdbf92"/></radialGradient></defs><circle cx="150" cy="96" r="84" fill="url(#wa)"/><path d="M0 210V168h22v-14h10v14h26v-22l8-10 8 10v22h40v14h70v-20h16v-26l7-14 7 14v26h30v12h28v-18h12v18h16v36z" fill="#0a0d16"/><g transform="translate(94 4)"><path d="${WOLF_PATH}" fill="#0a0d16"/><circle cx="57" cy="34" r="2.6" fill="#ffc400"/><circle cx="67" cy="35" r="2.6" fill="#ffc400"/></g></svg>`; }
export { curseRecord };
