/**
 * truth-ave-face.js — a speaking face for the street pedestrians.
 * Real eye meshes (sclera + iris that tracks the runner), skin eyelids that blink, brows that follow emotion,
 * and a mouth that opens on each spoken word. Built lazily on the one pedestrian who is talking, so the other
 * crowd members stay cheap. Sizes are in the same units as buildHuman's head (scaled by rig.s).
 */
import * as THREE from './three.module.js';

const SCL = new THREE.MeshStandardMaterial({ color: 0xf1ece4, roughness: 0.35 });
const IRIS = new THREE.MeshStandardMaterial({ color: 0x2b1a10, roughness: 0.25 });
const MOUTH = new THREE.MeshStandardMaterial({ color: 0x2a0d0d, roughness: 0.6 });
const BROW = new THREE.MeshStandardMaterial({ color: 0x120d0a, roughness: 0.9 });

/** Attach eyes, lids, brows and a mouth to a buildHuman rig's head. Returns the controller. */
export function buildFace(rig, skinColor = 0x8d5a3b) {
  const s = rig.s || 1, head = rig.head, g = new THREE.Group(); g.name = 'face';
  const skin = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.8 });
  const eyes = [], lids = [], brows = [];
  for (const sx of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(sx * 0.036 * s, 0.115 * s, 0.09 * s); g.add(eye);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.016 * s, 12, 10), SCL); eye.add(ball);
    const gaze = new THREE.Group(); eye.add(gaze);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0085 * s, 10, 8), IRIS); iris.position.z = 0.0105 * s; iris.scale.z = 0.5; gaze.add(iris);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.0172 * s, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), skin); lid.rotation.x = -1.0; eye.add(lid);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.034 * s, 0.006 * s, 0.008 * s), BROW); brow.position.set(sx * 0.036 * s, 0.14 * s, 0.093 * s); brow.rotation.x = -0.25; g.add(brow);
    eyes.push(gaze); lids.push(lid); brows.push({ m: brow, sx, y0: brow.position.y });
  }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.02 * s, 12, 8), MOUTH); mouth.position.set(0, 0.058 * s, 0.096 * s); mouth.scale.set(1, 0.18, 0.35); g.add(mouth);
  head.add(g);
  return new FaceRig({ g, eyes, lids, brows, mouth, s });
}

export class FaceRig {
  constructor(p) {
    Object.assign(this, p);
    this.blinkT = 1.5 + Math.random() * 2.5; this.blink = 0; this.open = 0; this.kick = 0; this.t = 0; this.gx = 0; this.gy = 0;
  }
  /** A spoken word landed: snap the mouth open (power 0..1). */
  word(power = 0.7) { this.kick = Math.max(this.kick, 0.55 + 0.45 * power); }
  /**
   * @param {number} dt
   * @param {boolean} speaking
   * @param {{x:number,y:number,z:number}} look  the runner, in the head's local frame
   * @param {{valence:number,arousal:number}} pad  emotion (-1..1)
   */
  update(dt, speaking, look, pad) {
    this.t += dt;
    // blink: a fast close and open every few seconds
    this.blinkT -= dt; if (this.blinkT <= 0 && this.blink <= 0) { this.blink = 1; this.blinkT = 2 + Math.random() * 3.5; }
    let closed = 0; if (this.blink > 0) { this.blink -= dt / 0.16; closed = Math.sin(Math.max(0, this.blink) * Math.PI); }
    const a = pad ? pad.arousal : 0, v = pad ? pad.valence : 0;
    const lidOpen = -1.0 - Math.max(0, a) * 0.35 + Math.max(0, -a) * 0.5; // wide when aroused, heavy when calm
    for (const l of this.lids) l.rotation.x = lidOpen + (1.57 - lidOpen) * closed;
    // gaze: irises follow the runner, clamped so they stay in the sockets
    if (look) {
      const d = Math.hypot(look.x, look.z) || 1;
      const ty = THREE.MathUtils.clamp(Math.atan2(look.x, look.z), -0.5, 0.5), tx = THREE.MathUtils.clamp(-Math.atan2(look.y - 1.6, d) * 0.6, -0.3, 0.3);
      this.gx += (tx - this.gx) * Math.min(1, dt * 12); this.gy += (ty - this.gy) * Math.min(1, dt * 12);
    }
    for (const e of this.eyes) e.rotation.set(this.gx, this.gy, 0);
    // mouth: opens on each word, closes between them; at rest a slight smile or flat line from valence
    this.kick = Math.max(0, this.kick - dt * 5.5);
    const target = speaking ? Math.min(1, this.kick + 0.12 * Math.abs(Math.sin(this.t * 13))) : 0;
    this.open += (target - this.open) * Math.min(1, dt * 22);
    this.mouth.scale.set(1 + 0.15 * v - 0.2 * this.open, 0.18 + this.open * 1.1, 0.35 + this.open * 0.25);
    // brows: lifted with arousal, drawn together and down when valence is low
    for (const b of this.brows) {
      b.m.position.y = b.y0 + (Math.max(0, a) * 0.006 - Math.max(0, -v) * 0.004) * this.s;
      b.m.rotation.z = b.sx * (-0.35 * Math.max(0, -v) + 0.15 * Math.max(0, v));
    }
  }
  /** Eyes open, mouth shut, brows neutral (when the speaker walks off). */
  rest() { this.open = 0; this.kick = 0; this.mouth.scale.set(1, 0.18, 0.35); for (const l of this.lids) l.rotation.x = -1.0; }
}
