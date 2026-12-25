/**
 * Queen Arrion. Howard's HeroineCharacterRig (2026-12-22) made to move: his joints, hand and back sockets, physical skin with
 * pores and sweat, and hair that answers the wind. Her look is her own: big curls, plum bomber, gold hoops and chains, a warded
 * gold shoulder, twin pistols carried under the arms. Faces +z, feet on y = 0, 1.72 m tall.
 */
import * as THREE from './three.module.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = (a, b, k) => a + (b - a) * k;
export class QueenRig {
  constructor({ low = false, skin = 0x7a4a30, sweat = 0.25 } = {}) {
    this.low = low; this.root = new THREE.Group(); this.root.name = 'QUEEN_ARRION'; this.sockets = {}; this.sweat = sweat; this.phase = 0; this.t = 0; this.pose = {}; this.gaitHeight = 0.93; this.soleTransform = new THREE.Matrix4(); this._materials(skin); this._body(); this._hair(); this._gear();
    this.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  }
  _materials(skin) {
    const n = this.low ? 64 : 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = 128 + (Math.random() - 0.5) * 28; d.data[i + 1] = 128 + (Math.random() - 0.5) * 28; d.data[i + 2] = 255; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); const pores = new THREE.CanvasTexture(c); pores.wrapS = pores.wrapT = THREE.RepeatWrapping; pores.repeat.set(6, 6);
    const S = (color, roughness = 0.8, metalness = 0.04) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    this.m = { skin: this.low ? S(skin, 0.5) : new THREE.MeshPhysicalMaterial({ color: skin, roughness: 0.48 - this.sweat * 0.2, normalMap: pores, normalScale: new THREE.Vector2(0.3, 0.3), sheen: 0.5, sheenRoughness: 0.4, sheenColor: new THREE.Color(0x8d5538), clearcoat: this.sweat * 0.6, clearcoatRoughness: 0.25 }), jacket: S(0x4a1d5e, 0.5, 0.08), lining: S(0x1a1420, 0.9), pants: S(0x1b1d22, 0.86), shoe: S(0xf1ede4, 0.6), sole: S(0xb3243c, 0.7), leather: S(0x261710, 0.5), steel: S(0x9aa3ad, 0.28, 0.85), gold: S(0xe2ab3c, 0.24, 0.8), hair: S(0x120d0b, 0.42), lip: S(0x7d3a36, 0.4), white: S(0xf3efe8, 0.3), eye: S(0x20120b, 0.15), glow: new THREE.MeshBasicMaterial({ color: 0xffcf6a }) };
  }
  _joint(p, x, y, z = 0) { const j = new THREE.Group(); j.position.set(x, y, z); p.add(j); return j; }
  _mesh(p, geo, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); p.add(o); return o; }
  _limb(p, x, y, r1, r2, len, m) { const j = this._joint(p, x, y); this._mesh(j, new THREE.CylinderGeometry(r1, r2, len, 14), m, 0, -len / 2); this._mesh(j, new THREE.SphereGeometry(r1 * 1.02, 14, 10), m); this._mesh(j, new THREE.SphereGeometry(r2 * 1.02, 12, 8), m, 0, -len); return j; }
  _body() {
    const m = this.m, seg = this.low ? 14 : 24; this.hips = this._joint(this.root, 0, 0.93); this.spine = this._joint(this.hips, 0, 0.1); this.chest = this._joint(this.spine, 0, 0.2); this.neck = this._joint(this.chest, 0, 0.23); this.head = this._joint(this.neck, 0, 0.09);
    this._mesh(this.hips, new THREE.SphereGeometry(0.155, seg, 14), m.pants).scale.set(1.12, 0.86, 0.92); const waist = this._mesh(this.spine, new THREE.CylinderGeometry(0.128, 0.142, 0.24, seg), m.lining, 0, 0.07); waist.scale.z = 0.78; const top = this._mesh(this.chest, new THREE.SphereGeometry(0.17, seg, 16), m.lining, 0, 0.07, 0); top.scale.set(1.06, 1.02, 0.76);
    // the bomber: open down the front, ribbed hem, stands a little off the body
    const coat = this._mesh(this.chest, new THREE.CylinderGeometry(0.185, 0.17, 0.32, seg, 1, true, 0.42, Math.PI * 2 - 0.84), m.jacket, 0, 0.04); coat.scale.z = 0.82; m.jacket.side = THREE.DoubleSide; const hem = this._mesh(this.chest, new THREE.TorusGeometry(0.168, 0.02, 8, seg, Math.PI * 2 - 0.84), m.lining, 0, -0.115); hem.rotation.set(Math.PI / 2, 0, -Math.PI / 2 + Math.PI - 0.42 + Math.PI); hem.scale.y = 0.82; const yoke = this._mesh(this.chest, new THREE.SphereGeometry(0.186, seg, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), m.jacket, 0, 0.11); yoke.scale.set(1.02, 0.62, 0.8);
    this._mesh(this.neck, new THREE.CylinderGeometry(0.043, 0.052, 0.14, 14), m.skin, 0, 0.03, 0.004);
    const face = this._mesh(this.head, new THREE.SphereGeometry(0.105, this.low ? 20 : 36, this.low ? 16 : 28), m.skin, 0, 0.085, 0.01); face.scale.set(0.86, 1.14, 0.95); const jaw = this._mesh(this.head, new THREE.SphereGeometry(0.07, 18, 14), m.skin, 0, 0.022, 0.03); jaw.scale.set(0.94, 0.7, 0.9);
    this._mesh(this.head, new THREE.SphereGeometry(0.0165, 12, 10), m.skin, 0, 0.066, 0.112).scale.set(1.15, 0.85, 0.9); this._mesh(this.head, new THREE.CylinderGeometry(0.008, 0.013, 0.05, 8), m.skin, 0, 0.092, 0.107).rotation.x = -0.2;
    for (const e of [-1, 1]) { this._mesh(this.head, new THREE.SphereGeometry(0.0155, 14, 10), m.white, e * 0.034, 0.1, 0.092).scale.set(1.25, 0.72, 0.6); this._mesh(this.head, new THREE.SphereGeometry(0.0085, 12, 8), m.eye, e * 0.034, 0.1, 0.1005).scale.z = 0.5; const brow = this._mesh(this.head, new THREE.CapsuleGeometry(0.0042, 0.03, 4, 8), m.hair, e * 0.035, 0.124, 0.1); brow.rotation.set(0, 0, Math.PI / 2 + e * 0.16); this._mesh(this.head, new THREE.SphereGeometry(0.016, 10, 8), m.skin, e * 0.092, 0.085, 0.0).scale.set(0.45, 1.2, 0.8); const hoop = this._mesh(this.head, new THREE.TorusGeometry(0.03, 0.0036, 8, 24), m.gold, e * 0.1, 0.035, 0.004); hoop.rotation.y = Math.PI / 2; }
    this._mesh(this.head, new THREE.CapsuleGeometry(0.0072, 0.026, 6, 10), m.lip, 0, 0.034, 0.099).rotation.z = Math.PI / 2; this._mesh(this.head, new THREE.CapsuleGeometry(0.0088, 0.02, 6, 10), m.lip, 0, 0.0235, 0.098).rotation.z = Math.PI / 2;
    const arm = (e) => { const sh = this._limb(this.chest, e * 0.185, 0.12, 0.062, 0.05, 0.25, m.jacket), el = this._limb(sh, 0, -0.26, 0.05, 0.042, 0.2, m.jacket); this._mesh(el, new THREE.TorusGeometry(0.04, 0.012, 8, 16), m.lining, 0, -0.2).rotation.x = Math.PI / 2; this._mesh(el, new THREE.CylinderGeometry(0.026, 0.024, 0.06, 10), m.skin, 0, -0.23); this._mesh(el, new THREE.BoxGeometry(0.062, 0.085, 0.034), m.skin, 0, -0.285); return [sh, el]; }, leg = (e) => { const hip = this._limb(this.hips, e * 0.085, -0.03, 0.088, 0.064, 0.41, m.pants), kn = this._limb(hip, 0, -0.42, 0.064, 0.05, 0.36, m.pants), an = this._joint(kn, 0, -0.4); this._mesh(an, new THREE.CylinderGeometry(0.052, 0.056, 0.1, 12), m.shoe, 0, 0.02); this._mesh(an, new THREE.BoxGeometry(0.095, 0.07, 0.25), m.shoe, 0, -0.03, 0.05); const sole = this._mesh(an, new THREE.BoxGeometry(0.102, 0.028, 0.262), m.sole, 0, -0.066, 0.05); sole.geometry.computeBoundingBox(); return [hip, kn, an, sole]; };
    [this.shL, this.elL] = arm(1); [this.shR, this.elR] = arm(-1); [this.hipL, this.knL, this.anL, this.soleL] = leg(1); [this.hipR, this.knR, this.anR, this.soleR] = leg(-1); this.soleChains = [[this.hipL, this.knL, this.anL, this.soleL], [this.hipR, this.knR, this.anR, this.soleR]];
    for (const [k, el] of [['leftHand', this.elL], ['rightHand', this.elR]]) { const s = new THREE.Object3D(); s.position.set(0, -0.3, 0.02); el.add(s); this.sockets[k] = s; } const back = new THREE.Object3D(); back.position.set(0, 0.08, -0.17); this.chest.add(back); this.sockets.backPack = back;
  }
  /** Big curls: many small coils on a crown, each hanging from its own pivot so the wind can move it. */
  _hair() {
    const cap = this._mesh(this.head, new THREE.SphereGeometry(0.112, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), this.m.hair, 0, 0.1, -0.012); cap.scale.set(0.95, 1.12, 1.02); cap.rotation.x = -0.34; const N = this.low ? 46 : 120, geo = new THREE.TorusGeometry(0.021, 0.0105, 6, 9), mesh = new THREE.InstancedMesh(geo, this.m.hair, N * 4); mesh.frustumCulled = false; mesh.castShadow = true; this.head.add(mesh); this.curls = { mesh, list: [] };
    for (let i = 0; i < N; i++) { const a = i * 2.39996, u = (i + 0.5) / N, y = lerp(0.235, 0.05, Math.pow(u, 0.8)), front = Math.sin(a) > 0.45 && y < 0.185; const r = 0.085 + 0.055 * Math.sin(Math.min(1, (0.25 - y) / 0.13) * Math.PI / 2); let x = Math.cos(a) * r, z = Math.sin(a) * r - 0.02; if (front) { x = Math.sign(x || 1) * (0.092 + Math.abs(x) * 0.28); z = Math.min(z, 0.045); } this.curls.list.push({ x, y, z, len: y < 0.17 ? 4 : 3, ph: i * 0.7, out: 0.35 + (i % 5) * 0.08 }); }
    this._curl(0, 0);
  }
  _curl(speed, wind) { const o = new THREE.Object3D(), { mesh, list } = this.curls; let n = 0; for (const c of list) { const L = Math.hypot(c.x, c.z) || 1; for (let k = 0; k < 4; k++) { if (k >= c.len) { o.scale.setScalar(0); } else { const sway = Math.sin(this.t * 5 + c.ph) * (0.003 + speed * 0.0012) * k + wind * 0.004 * k, d = k * 0.034; o.position.set(c.x + c.x / L * d * c.out * 0.5 + sway, c.y - d * (0.86 - speed * 0.045), c.z + c.z / L * d * c.out * 0.35 - speed * 0.005 * k); o.rotation.set(k * 1.3 + c.ph, c.ph * 2 + k, k * 0.6); o.scale.setScalar(1.12 - k * 0.08); } o.updateMatrix(); mesh.setMatrixAt(n++, o.matrix); } } mesh.instanceMatrix.needsUpdate = true; }
  _gear() {
    const m = this.m, belt = this._mesh(this.hips, new THREE.CylinderGeometry(0.162, 0.166, 0.042, 24), m.leather, 0, 0.075); belt.scale.z = 0.86; this._mesh(this.hips, new THREE.BoxGeometry(0.06, 0.046, 0.02), m.gold, 0, 0.075, 0.145);
    for (const [r, y, z] of [[0.062, 0.2, 0.052], [0.085, 0.165, 0.072]]) { const c = this._mesh(this.chest, new THREE.TorusGeometry(r, 0.0036, 6, 32), m.gold, 0, y, z); c.rotation.x = 1.15; } this._mesh(this.chest, new THREE.OctahedronGeometry(0.014), m.glow, 0, 0.09, 0.142);
    // warded gold shoulder and forearm: the one piece of old armour
    const pad = this._mesh(this.shL, new THREE.SphereGeometry(0.088, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), m.gold, 0.012, 0.004); pad.rotation.z = -0.5; for (let i = 0; i < 3; i++) this._mesh(this.shL, new THREE.TorusGeometry(0.076 - i * 0.016, 0.003, 6, 24), m.glow, 0.03 + i * 0.012, 0.04 + i * 0.014).rotation.set(Math.PI / 2, -0.5, 0); this._mesh(this.elL, new THREE.CylinderGeometry(0.053, 0.048, 0.13, 14), m.gold, 0, -0.11);
    const roll = this._mesh(this.sockets.backPack, new THREE.CapsuleGeometry(0.075, 0.2, 6, 14), m.leather, 0, 0, 0.01); roll.rotation.z = Math.PI / 2; for (const e of [-1, 1]) this._mesh(this.sockets.backPack, new THREE.TorusGeometry(0.078, 0.008, 6, 18), m.gold, e * 0.08, 0, 0.01).rotation.y = Math.PI / 2;
  }
  setSweat(k) { this.sweat = Math.max(0, Math.min(1, k)); if (this.m.skin.clearcoat !== undefined) { this.m.skin.roughness = 0.48 - this.sweat * 0.2; this.m.skin.clearcoat = this.sweat * 0.6; } }
  /**
   * Keep the lowest visible shoe sole on the root's support plane for ordinary
   * grounded locomotion. Use the rendered sole box (not ankle centres), in
   * root-local metres, without moving the gameplay root or altering a joint's
   * angle. The bounded correction avoids extreme offsets on state transitions.
   * This is vertical support, not world-space foot locking or running flight IK.
   */
  _seatSoles() {
    this.hips.updateMatrix();
    let lowest = Infinity;
    for (const chain of this.soleChains) {
      const m = this.soleTransform.copy(this.hips.matrix);
      for (const node of chain) { node.updateMatrix(); m.multiply(node.matrix); }
      const e = m.elements, { min, max } = chain[3].geometry.boundingBox;
      // Minimum of an affine function on a box occurs at a corner.
      const y = e[13] + e[1] * (e[1] < 0 ? max.x : min.x) + e[5] * (e[5] < 0 ? max.y : min.y) + e[9] * (e[9] < 0 ? max.z : min.z);
      lowest = Math.min(lowest, y);
    }
    this.hips.position.y -= THREE.MathUtils.clamp(lowest, -0.12, 0.12);
  }
  /** s: { speed, state: 'run' | 'air' | 'glide' | 'climb' | 'hook' | 'roll' | 'ride' | 'fall', aim: bool, pitch, k, groundContact }. k: how far through a climb or roll, 0..1. */
  update(dt, s) {
    this.t += dt; const run = Math.min(1, s.speed / 6.6), idle = s.speed < 0.3; if (!idle) this.phase += dt * (3.2 + s.speed * 1.55); const p = this.phase, w = Math.sin(p), c = Math.cos(p), T = {}, set = (n, x = 0, y = 0, z = 0) => { T[n] = [x, y, z]; }, br = Math.sin(this.t * 2.1);
    const A = 0.35 + run * 0.62; set('hips'); set('spine', run * 0.16); set('chest', 0, idle ? 0 : w * 0.16); set('head', -run * 0.12); set('hipL', -w * A); set('hipR', w * A); set('knL', idle ? 0.05 : Math.max(0, c) * (0.5 + run * 1.05) + 0.12); set('knR', idle ? 0.05 : Math.max(0, -c) * (0.5 + run * 1.05) + 0.12); set('shL', w * A * 0.85, 0, 0.14); set('shR', -w * A * 0.85, 0, -0.14); set('elL', -0.3 - run * 0.95); set('elR', -0.3 - run * 0.95); let lift = idle ? br * 0.004 : Math.abs(c) * 0.045 * run - run * 0.03;
    if (idle) { set('shL', 0.06, 0, 0.2); set('shR', 0.06, 0, -0.2); set('elL', -0.42); set('elR', -0.42); set('hipL', -0.05, 0, 0.07); set('hipR', 0.04, 0, -0.07); set('chest', 0, 0.06, 0); set('head', 0.02, Math.sin(this.t * 0.35) * 0.16, 0); }
    if (s.state === 'air' || s.state === 'fall') { set('hipL', -0.75); set('hipR', 0.25); set('knL', 1.15); set('knR', 0.6); set('shL', -0.5, 0, 0.75); set('shR', -0.3, 0, -0.75); } if (s.state === 'fall') { set('hips', 1.15); set('hipL', -0.1, 0, 0.18); set('hipR', -0.1, 0, -0.18); set('knL', 0.5); set('knR', 0.5); set('shL', -0.4, 0, 1.35); set('shR', -0.4, 0, -1.35); set('elL', -0.7); set('elR', -0.7); set('head', -0.7); }
    if (s.state === 'glide') { set('hipL', -0.35); set('hipR', -0.15); set('knL', 0.5); set('knR', 0.7); set('shL', -2.75, 0, 0.3); set('shR', -2.75, 0, -0.3); set('elL', -0.35); set('elR', -0.35); } if (s.state === 'hook') { set('shR', -2.9); set('elR', -0.1); set('shL', -0.5, 0, 0.4); set('hipL', 0.35); set('hipR', -0.3); set('knL', 0.8); set('knR', 0.5); }
    if (s.state === 'climb') { const k = s.k || 0; set('shL', -2.9 + k * 2, 0, 0.1); set('shR', -2.9 + k * 2, 0, -0.1); set('elL', -0.25 - k); set('elR', -0.25 - k); set('hipL', -1.5 * k); set('hipR', -0.3); set('knL', 1.8 * k); set('knR', 0.6); set('spine', 0.35 * k); } if (s.state === 'ride') { set('hipL', -0.85, 0, 0.85); set('hipR', -0.85, 0, -0.85); set('knL', 1.05, 0, -0.75); set('knR', 1.05, 0, 0.75); set('shL', -0.85, 0, 0.1); set('shR', -0.85, 0, -0.1); set('elL', -0.6); set('elR', -0.6); lift = Math.abs(Math.sin(this.t * 7)) * 0.05 * run; }
    if (s.state === 'vault') { const q = Math.sin((s.k || 0) * Math.PI); set('hipL', -1.1 * q - 0.3); set('hipR', -0.85 * q - 0.2); set('knL', 1.5 * q); set('knR', 1.2 * q); set('shL', -1.1, 0, 0.35); set('elL', -0.15); set('shR', 0.5, 0, -0.5); set('spine', 0.35 * q); } if (s.state === 'slide') { set('hips', -0.5); set('hipL', -0.95); set('hipR', -0.35); set('knL', 0.25); set('knR', 1.5); set('spine', 0.2); set('head', 0.3); set('shL', 0.75, 0, 0.5); set('elL', -0.2); set('shR', -0.5, 0, -0.3); lift = -0.52; }
    if (s.state === 'roll') { set('hipL', -2); set('hipR', -2); set('knL', 2.2); set('knR', 2.2); set('spine', 0.8); set('chest', 0.5); set('shL', -1.4); set('shR', -1.4); set('elL', -1.7); set('elR', -1.7); lift = -0.42; } if (s.aim && !['climb', 'roll', 'hook', 'glide', 'vault', 'slide'].includes(s.state)) { const q = -Math.PI / 2 - (s.pitch || 0); set('shL', q, 0.16); set('shR', q, -0.16); set('elL', -0.06); set('elR', -0.06); set('chest', 0, 0); if (s.bow) { set('shL', q, 0.1, 0.12); set('shR', q, -0.5 - (s.draw || 0) * 0.35, -0.2); set('elR', -0.5 - (s.draw || 0) * 1.35); set('chest', 0, -0.35 * (s.draw || 0)); } }
    const k = Math.min(1, dt * (s.state === 'roll' || s.aim ? 22 : 13)); for (const [n, r] of Object.entries(T)) { const j = this[n].rotation; j.x += (r[0] - j.x) * k; j.y += (r[1] - j.y) * k; j.z += (r[2] - j.z) * k; } this.gaitHeight += (0.93 + lift - this.gaitHeight) * k; this.hips.position.y = this.gaitHeight; this.chest.scale.setScalar(1 + br * 0.006); this.root.children[0].rotation.x = s.state === 'roll' ? (s.k || 0) * Math.PI * 2 : this.hips.rotation.x;
    if (s.groundContact === true && s.state === 'run') this._seatSoles();
    if (!this.low || (this.tick = !this.tick)) this._curl(s.state === 'glide' || s.state === 'fall' ? 5 : s.speed, s.wind || 0.4);
  }
}
void V;
