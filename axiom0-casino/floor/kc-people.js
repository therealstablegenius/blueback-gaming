/**
 * People on the real sidewalks. Every street in the live city has its own regulars: where each one is comes from the
 * street, the person's number and the clock, so nothing is stored, the whole city is populated, and two players see the
 * same person at the same corner. Only the ones near you are drawn (one instanced mesh; the stride runs on the GPU).
 * They are scenery: no names, no minds, not modelled on real residents, and they can't be hurt.
 */
import * as THREE from './three.module.js';

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const roll = (seed, k) => { let t = (seed + Math.imul(k + 1, 0x9e3779b9)) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Share of the street's regulars who are out at this hour. */
export const outNow = (hour) => (hour < 5 ? 0.1 : hour < 7 ? 0.35 : hour < 20 ? 1 : hour < 23 ? 0.55 : 0.25);

/** Who walks this stretch: seeds and paces, the same for everyone, every time. */
export function regulars(street, tile = '') {
  if (street.walkers) return street.walkers;
  const at = [0]; for (let i = 1; i < street.pts.length; i++) at.push(at[i - 1] + Math.hypot(street.pts[i].x - street.pts[i - 1].x, street.pts[i].z - street.pts[i - 1].z));
  const len = at.at(-1), n = street.cls !== 3 || len < 25 ? 0 : Math.max(1, Math.round(len / (street.arterial ? 34 : 62))), base = hash(tile + '|' + street.name + '|' + Math.round(len));
  street.along = at; return (street.walkers = Array.from({ length: n }, (_, i) => { const s = (base + Math.imul(i, 2654435761)) >>> 0; return { s, start: roll(s, 0) * 2 * len, pace: 1.05 + roll(s, 1) * 0.6, side: roll(s, 2) < 0.5 ? -1 : 1, out: roll(s, 3), len }; }));
}
/** Where one of them is at time t (seconds): up the block, turn around, back again. */
export function walkerAt(street, w, t, out = {}) {
  const two = 2 * w.len, p = (((w.start + w.pace * t) % two) + two) % two, back = p > w.len, d = back ? two - p : p, A = street.along; let i = 1; while (i < A.length - 1 && A[i] < d) i++;
  const a = street.pts[i - 1], b = street.pts[i], L = A[i] - A[i - 1] || 1, k = (d - A[i - 1]) / L, ux = (b.x - a.x) / L, uz = (b.z - a.z) / L, off = (street.width / 2 + 1.5 + roll(w.s, 4) * 0.8) * (back ? -w.side : w.side);
  out.x = a.x + (b.x - a.x) * k - uz * off; out.z = a.z + (b.z - a.z) * k + ux * off; out.yaw = back ? Math.atan2(-ux, -uz) : Math.atan2(ux, uz); out.walked = p; out.ux = ux; out.uz = uz; out.off = off; return out;
}

/* ---------------- one body, many people ---------------- */
const SKIN = [0x3b2417, 0x4d2f1f, 0x64402a, 0x7d5236, 0x9a6b48, 0xb98a63, 0xd3a681, 0xe6c0a0], HAIR = [0x0e0b0a, 0x15100d, 0x2a1b12, 0x4a3020, 0x7c7a78, 0x6a4424], TOP = [0x23395b, 0x8c2f39, 0xe9e5db, 0x2f5d50, 0xd9a441, 0x30343c, 0x6b4e71, 0xb8573a, 0x5d7ea3, 0x1c1f26], LEG = [0x1f2a40, 0x2b2d33, 0x4a5570, 0x6e6250, 0x15171c, 0x7b7f87];
function body(cheap = false) {
  const pos = [], nor = [], idx = [], part = [], limb = []; // part: 0 skin 1 top 2 legs 3 hair 4 shoes. limb: which joint moves it
  const put = (g, x, y, z, p, l) => { const o = pos.length / 3, P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i) + x, P.getY(i) + y, P.getZ(i) + z); nor.push(N.getX(i), N.getY(i), N.getZ(i)); part.push(p); limb.push(l); } for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + o); g.dispose(); };
  const cap = (r, len, sx = 1, sz = 1) => { const g = new THREE.CapsuleGeometry(r, len, cheap ? 1 : 2, cheap ? 5 : 8); g.scale(sx, 1, sz); g.computeVertexNormals(); return g; };
  put(cap(0.155, 0.32, 1.22, 0.78), 0, 1.2, 0, 1, 0); put(cap(0.14, 0.06, 1.12, 0.86), 0, 0.93, 0, 2, 0); put(new THREE.CylinderGeometry(0.05, 0.06, 0.12, cheap ? 5 : 8), 0, 1.49, 0, 0, 0);
  const head = new THREE.SphereGeometry(0.112, cheap ? 8 : 12, cheap ? 6 : 9); head.scale(0.9, 1.14, 1); put(head, 0, 1.63, 0.01, 0, 0); const nose = new THREE.SphereGeometry(0.02, 5, 4); put(nose, 0, 1.62, 0.125, 0, 0); const hair = new THREE.SphereGeometry(0.12, cheap ? 8 : 12, cheap ? 5 : 8, 0, Math.PI * 2, 0, Math.PI * 0.62); hair.rotateX(-0.42); put(hair, 0, 1.66, -0.005, 3, 5);
  for (const e of [-1, 1]) { const L = e < 0 ? 1 : 2, A = e < 0 ? 3 : 4; put(cap(0.074, 0.3), e * 0.092, 0.68, 0, 2, L); put(cap(0.056, 0.32), e * 0.092, 0.28, 0, 2, L + 10); const shoe = new THREE.BoxGeometry(0.088, 0.075, 0.24); put(shoe, e * 0.092, 0.04, 0.045, 4, L + 10); put(cap(0.048, 0.22), e * 0.225, 1.27, 0, 1, A); put(cap(0.038, 0.24), e * 0.235, 1.0, 0.015, 0, A + 10); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1)); g.setAttribute('aLimb', new THREE.Float32BufferAttribute(limb, 1)); g.setIndex(idx); return g;
}
const POSE = `
 float lm=mod(aLimb,10.), kneed=step(9.5,aLimb), sg=(lm==1.||lm==4.)?1.:-1., sw=sin(aGait.x)*sg*aGait.y;
 vec3 q=position, qn=normal;
 if(lm==1.||lm==2.){ if(kneed>.5){ float bend=max(0.,-cos(aGait.x)*sg)*.95*aGait.y; rotX(q,qn,vec2(.5,0.),bend); } rotX(q,qn,vec2(.9,0.),-sw*.52); }
 else if(lm==3.||lm==4.){ if(kneed>.5) rotX(q,qn,vec2(1.13,0.),-.35*aGait.y-.12); rotX(q,qn,vec2(1.42,0.),-sw*.45); }
 else if(lm==5.){ q.xz*=aGait.z; q.y=1.63+(q.y-1.63)*(1.+(aGait.z-1.)*1.2); }
 q.y+=abs(cos(aGait.x))*.022*aGait.y; q.x*=aGait.w;`;
function personMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = `attribute float aPart; attribute float aLimb; attribute vec4 aGait; attribute vec3 iSkin; attribute vec3 iTop; attribute vec3 iLeg; attribute vec3 iHair; varying vec3 vWho;
void rotX(inout vec3 p, inout vec3 n, vec2 c, float a){ float s=sin(a),k=cos(a); p.yz-=c; p.yz=vec2(p.y*k-p.z*s,p.y*s+p.z*k)+c; n.yz=vec2(n.y*k-n.z*s,n.y*s+n.z*k); }
` + sh.vertexShader.replace('#include <beginnormal_vertex>', POSE + '\n vec3 objectNormal=qn;').replace('#include <begin_vertex>', 'vec3 transformed=q; vWho=aPart<.5?iSkin:aPart<1.5?iTop:aPart<2.5?iLeg:aPart<3.5?iHair:iLeg*.35+.02;');
    sh.fragmentShader = 'varying vec3 vWho;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb=vWho;');
  };
  m.customProgramCacheKey = () => 'kc-people'; return m;
}

/** The drawing half: hand it a list of people, wherever they are. Seeds decide the look, so a person stays themselves. */
export class Crowd {
  // Existing callers retain the exact original geometry. Opt-in distant tier
  // preserves dimensions, parts, pivots and palette, reducing only tessellation.
  constructor(parent, max, { cheap = false } = {}) {
    const g = body(cheap), I = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; }; this.max = max;
    this.a = { aGait: I(4), iSkin: I(3), iTop: I(3), iLeg: I(3), iHair: I(3) }; for (const [k, v] of Object.entries(this.a)) g.setAttribute(k, v);
    this.mesh = new THREE.InstancedMesh(g, personMaterial(), max); this.mesh.frustumCulled = false; this.mesh.count = 0; parent.add(this.mesh); this.d = new THREE.Object3D(); this.c = new THREE.Color();
  }
  /** who: { s: seed }. uniform: { top, leg } dresses everyone alike. */
  dress(i, w, uniform) {
    const r = (k) => roll(w.s, k), pick = (l, k) => l[Math.floor(r(k) * l.length)], put = (a, hex) => { this.c.setHex(hex); a.setXYZ(i, this.c.r, this.c.g, this.c.b); };
    put(this.a.iSkin, pick(SKIN, 10)); put(this.a.iTop, uniform ? uniform.top : pick(TOP, 11)); put(this.a.iLeg, uniform ? uniform.leg : pick(LEG, 12)); put(this.a.iHair, pick(HAIR, 13)); w.tall = 0.91 + r(14) * 0.17; w.wide = 0.9 + r(15) * 0.32; w.hair = r(16) < 0.3 ? 1.3 + r(17) * 0.35 : 1 + r(17) * 0.12;
  }
  dressed(n) { for (const k of ['iSkin', 'iTop', 'iLeg', 'iHair']) this.a[k].needsUpdate = true; this.mesh.count = n; }
  /** walked: metres so far (drives the stride). stride: 1 walking, 0 standing. */
  place(i, w, x, y, z, yaw, walked, stride = 1) { const d = this.d; d.position.set(x, y, z); d.rotation.y = yaw; d.scale.setScalar(w.tall); d.updateMatrix(); this.mesh.setMatrixAt(i, d.matrix); this.a.aGait.setXYZW(i, walked / w.tall * 4.3 + w.s % 7, stride, w.hair, w.wide); }
  placed() { this.mesh.instanceMatrix.needsUpdate = true; this.a.aGait.needsUpdate = true; }
}

const KC_TIME = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', hourCycle: 'h23' });
export const kcHour = () => +KC_TIME.format(new Date());
export class StreetPeople {
  /** city: LiveCity. height(x, z): ground. clock/hour: replaceable, so tests don't wait for noon. */
  constructor(parent, city, { max = 220, reach = 130, height = () => 0, clock = () => Date.now() / 1000, hour = kcHour, step = 0.02 } = {}) {
    Object.assign(this, { city, max, reach, height, clock, hour, step }); this.crowd = new Crowd(parent, max); this.mesh = this.crowd.mesh; this.mesh.name = 'KC_PEOPLE'; this.near = []; this.scan = -1; this.p = {};
  }
  update(dt, x, z) {
    const t = this.clock(); this.scan -= dt;
    if (this.scan < 0) { // twice a second: who is close enough to draw
      this.scan = 0.5; const crowd = outNow(this.hour()), R2 = this.reach ** 2, list = [];
      for (const tile of this.city.near(x, z, this.reach)) { if (!tile.colliders) continue; for (const s of tile.streets) for (const w of regulars(s, tile.c + ',' + tile.r)) { if (w.out > crowd) continue; const p = walkerAt(s, w, t, this.p), d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < R2) list.push({ s, w, d }); } }
      this.near = list.sort((a, b) => a.d - b.d).slice(0, this.max); this.near.forEach((q, i) => this.crowd.dress(i, q.w)); this.crowd.dressed(this.near.length);
    }
    this.near.forEach(({ s, w }, i) => {
      const p = walkerAt(s, w, t, this.p), dx = p.x - x, dz = p.z - z, dist = Math.hypot(dx, dz), give = dist < 1.6 ? 1.6 - dist : 0; w.aside = (w.aside || 0) + (give - (w.aside || 0)) * Math.min(1, dt * 7); // step around you
      const o = Math.sign(p.off) * w.aside, px = p.x - p.uz * o, pz = p.z + p.ux * o; this.crowd.place(i, w, px, this.height(px, pz) + this.step, pz, p.yaw, p.walked);
    });
    this.crowd.placed();
  }
}
