/**
 * Listing photos on the real houses. As you come close, a home's own front photo lifts off its yard sign, grows, and settles on the wall that
 * faces the street, at the photo's true proportions. Walk away and it folds back. Only the few homes nearest you hold a photo in memory.
 */
import * as THREE from './three.module.js';
import { signSpot } from './homes-core.js';

export const photoURL = (id) => '/api/homes/photo/' + id + '.webp';
const COLS = 14, ROWS = 9, smooth = (t) => t * t * (3 - 2 * t);
const holds = (p, x, z) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i].z > z) !== (p[j].z > z) && x < (p[j].x - p[i].x) * (z - p[i].z) / (p[j].z - p[i].z) + p[i].x) on = !on; return on; };

/** The wall that faces the street: { x, z, nx, nz, len }, its middle and outward direction. With no street known, the longest wall. */
export function frontWall(pts, road) {
  let best = null, score = -Infinity; const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length, cz = pts.reduce((a, p) => a + p.z, 0) / pts.length;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length], len = Math.hypot(q.x - p.x, q.z - p.z); if (len < 2.5) continue;
    const x = (p.x + q.x) / 2, z = (p.z + q.z) / 2; let nx = (q.z - p.z) / len, nz = -(q.x - p.x) / len; if (holds(pts, x + nx * 0.2, z + nz * 0.2)) { nx = -nx; nz = -nz; }
    let s = len; if (road) { const dx = road.x - cx, dz = road.z - cz, d = Math.hypot(dx, dz) || 1; s = ((nx * dx + nz * dz) / d) * 30 + Math.min(len, 14) - Math.hypot(road.x - x, road.z - z) * 0.4; }
    if (s > score) { score = s; best = { x, z, nx, nz, len }; }
  }
  return best;
}
/** How big the photo stands on a wall: never stretched, never much taller than the house. */
export function fitPhoto(wall, tall, aspect) { const h = Math.max(2.6, Math.min((tall || 5) * 1.3, wall * 1.15 / aspect)); return { w: h * aspect, h }; }
/** 0 on the sign, 1 on the house. */
export const nearness = (d, far = 58, close = 22) => smooth(Math.max(0, Math.min(1, (far - d) / (far - close))));

export class HomePhotos {
  /** building(home): { pts, h } or null. offset(building): metres to stand clear of a porch. */
  constructor(scene, { signs, camera, building, road, ground, night = { value: 0 }, calm = false, max = 4, offset = () => 0.3 }) {
    Object.assign(this, { signs, camera, building, road, ground, night, calm, offset, age: 9, picked: null, slots: [] });
    const c = document.createElement('canvas'); c.width = 128; c.height = 84; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 84); g.filter = 'blur(3px)'; g.fillStyle = '#fff'; g.fillRect(6, 6, 116, 72); // soft edges, so it sits in the scene
    const edge = new THREE.CanvasTexture(c); this.loader = new THREE.TextureLoader(); this.group = new THREE.Group(); this.group.name = 'LISTING_PHOTOS'; scene.add(this.group);
    for (let i = 0; i < max; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, COLS, ROWS), new THREE.MeshBasicMaterial({ alphaMap: edge, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 })); m.visible = false; m.frustumCulled = false; m.renderOrder = 3; this.group.add(m); this.slots.push({ m, home: null, t: 0, drawn: -1 }); }
  }
  /** Bring one home's photo up now, whatever the distance: it was tapped, or its next picture was asked for. */
  show(home, i = 0) { this.picked = home?.photos.length ? { home, i } : null; this.age = 9; }
  free(s) { s.home = s.id = s.pose = null; s.t = 0; s.drawn = -1; s.m.visible = false; s.m.material.map?.dispose(); s.m.material.map = null; }
  load(s, home, i) {
    const id = home.photos[i] || home.photos[0]; if (s.home === home && s.id === id) return; if (s.home !== home) this.free(s); s.home = home; s.id = id;
    this.loader.load(photoURL(id), (tex) => { if (s.home !== home || s.id !== id) return tex.dispose(); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const had = s.m.material.map; had?.dispose(); s.m.material.map = tex; s.m.material.needsUpdate = true; s.pose = null; s.t = Math.min(s.t, had ? 0.35 : 0); }, undefined, () => { if (s.home === home && s.id === id) s.bad = id; });
  }
  /** Where it starts (the sign's face) and where it lands (the wall). Null until that block has loaded. */
  pose(s) {
    const h = s.home, b = this.building(h), img = s.m.material.map.image, r = this.road(h.x, h.z), sign = signSpot(h, r), gy = this.ground(sign.x, sign.z); if (!b || gy === null) return null;
    const w = frontWall(b.pts, r); if (!w) return null; const out = this.offset(b), x = w.x + w.nx * out, z = w.z + w.nz * out, y = this.ground(x, z); if (y === null) return null;
    const f = fitPhoto(w.len, b.h, img.width / img.height); return { x, y: y + f.h / 2 + 0.15, z, yaw: Math.atan2(w.nx, w.nz), w: f.w, h: f.h, from: { x: sign.x - x, y: gy + 1.42 - (y + f.h / 2 + 0.15), z: sign.z - z, yaw: sign.yaw, w: 1.12, h: 0.7 } };
  }
  /** Every corner of the grid travels on its own clock, top first, so the picture unrolls onto the house instead of just scaling. */
  morph(s) {
    const p = s.pose, a = p.from, at = s.m.geometry.attributes.position, sa = Math.sin(a.yaw), ca = Math.cos(a.yaw), sb = Math.sin(p.yaw), cb = Math.cos(p.yaw); let k = 0;
    for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++, k++) {
      const u = i / COLS - 0.5, v = 0.5 - j / ROWS, t = smooth(Math.max(0, Math.min(1, s.t * 1.45 - (0.5 - v) * 0.3 - Math.abs(u) * 0.3))), q = 1 - t, lift = Math.sin(t * Math.PI) * 0.5;
      at.setXYZ(k, (a.x + ca * u * a.w) * q + cb * u * p.w * t, (a.y + v * a.h) * q + v * p.h * t + lift, (a.z - sa * u * a.w) * q - sb * u * p.w * t);
    }
    at.needsUpdate = true;
  }
  update(dt, x, z) {
    this.age += dt; const eye = this.camera.position;
    if (this.age > 0.4) {
      this.age = 0; const pick = this.picked; if (pick && Math.hypot(pick.home.x - x, pick.home.z - z) > 400) this.picked = null;
      const want = this.signs.near(eye.x, eye.z, 80).filter((h) => h.photos.length && h !== pick?.home), list = [], used = new Set(); if (this.picked) want.unshift(pick.home);
      for (const h of want) { const b = this.building(h); if (!b || used.has(b)) continue; used.add(b); list.push(h); if (list.length === this.slots.length) break; } // one photo a building
      for (const s of this.slots) if (s.home && !list.includes(s.home) && s.t < 0.02) this.free(s);
      for (const h of list) { const s = this.slots.find((q) => q.home === h) || this.slots.find((q) => !q.home); if (s) this.load(s, h, this.picked?.home === h ? this.picked.i : 0); }
      for (const s of this.slots) s.want = list.includes(s.home);
    }
    for (const s of this.slots) {
      if (!s.home || !s.m.material.map) continue; if (!s.pose) { s.pose = this.pose(s); if (!s.pose) continue; s.m.position.set(s.pose.x, s.pose.y, s.pose.z); s.drawn = -1; }
      const goal = !s.want ? 0 : this.picked?.home === s.home ? 1 : nearness(eye.distanceTo(s.m.position)); s.t = this.calm ? Math.round(goal) : s.t + Math.max(-dt * 1.1, Math.min(dt * 0.8, goal - s.t));
      s.m.visible = s.t > 0.01; if (!s.m.visible) continue; s.m.material.opacity = Math.min(1, s.t / 0.12); s.m.material.color.setScalar(1 - 0.5 * this.night.value);
      if (Math.abs(s.t - s.drawn) > 0.0005) { s.drawn = s.t; this.morph(s); }
    }
  }
}
