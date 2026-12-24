/**
 * The live camera screen at 18th & Vine: a street billboard showing KC Scout's public traffic cameras nearest the corner.
 * They are still pictures that KC Scout replaces about every two minutes, not video, and the screen says so. The picture comes
 * straight from KC Scout to the visitor with Scout's own logo and time stamp left on; nothing is copied, stored or recorded here.
 * It is a page image laid on the 3D board, like the player in kc-honk.js, because Scout does not let other sites draw it in 3D.
 * ON = false takes it down.
 */
import * as THREE from './three.module.js';
import { onto } from './kc-honk.js';
export const ON = true, PLACE = { name: '18th & Vine', lat: 39.091232, lon: -94.563359 }, NEAR = 110, EVERY = 60_000;
const FOLDER = 'https://www.kcscout.net/TransSuite.VCS.CameraSnapshots/';
export const CAMERAS = [{ name: 'US-71 at 19th Street', file: 'M071NBIPC-28.jpg' }, { name: 'I-70 at 18th Street', file: 'M070WBIPC-11.jpg' }];
/** The picture's address. It changes once a minute, so a browser never shows an old one and never asks more often. */
export const pictureURL = (i, now = Date.now()) => `${FOLDER}${CAMERAS[i % CAMERAS.length].file}?t=${Math.floor(now / EVERY)}`;
/** Ground kept free of made-up trees and lamps: the empty lot on the southwest corner, where the screen stands. at: the crossing, in meters. */
export const lotOpen = (at) => (x, z) => !(x - at.x > -20 && x - at.x < -3 && z - at.z > 4 && z - at.z < 20);
const W = 9.6, H = W * 9 / 16, LEG = 4.6, PW = 960, PH = 540;
/** Does the line from a to b cross this building's outline? */
export function crosses(a, b, pts) {
  const side = (p, q, r) => Math.sign((q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x));
  return pts.some((p, i) => { const q = pts[(i + 1) % pts.length]; return side(a, b, p) !== side(a, b, q) && side(p, q, a) !== side(p, q, b); });
}
const inside = (x, z, pts) => { let on = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const p = pts[i], q = pts[j]; if ((p.z > z) !== (q.z > z) && x < (q.x - p.x) * (z - p.z) / (q.z - p.z) + p.x) on = !on; } return on; };
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
export class LiveScreen {
  /** near(x, z, r): the loaded map squares around a point. busy(): places to stay clear of, as {x, z}. */
  constructor(scene, camera, { canvas: view, geo, near, ground, busy = () => [], now = () => Date.now() }) {
    Object.assign(this, { scene, camera, view, geo, near, ground, busy, now }); this.pick = 0; this.checked = -1e9; this.v = new THREE.Vector3();
    this.group = new THREE.Group(); this.group.name = 'KC_LIVE_SCREEN'; this.group.visible = false; scene.add(this.group);
  }
  build() {
    if (this.screen) return; const M = (c, r) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), box = (w, h, d, m, x, y, z) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = true; this.group.add(q); };
    const steel = M(0x3d434b, 0.45), dark = M(0x15171b, 0.7); for (const e of [-1, 1]) box(0.34, LEG + 1, 0.34, steel, e * W * 0.36, (LEG + 1) / 2 - 0.5, -0.3);
    box(W + 0.5, H + 2, 0.34, dark, 0, LEG + (H + 2) / 2 - 0.1, -0.2);
    const head = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.85), new THREE.MeshBasicMaterial({ map: canvas(1280, 113, (g) => { g.fillStyle = '#10203a'; g.fillRect(0, 0, 1280, 113); g.fillStyle = '#e0a53a'; g.fillRect(0, 107, 1280, 6); g.fillStyle = '#ff4b4b'; g.beginPath(); g.arc(52, 54, 16, 0, 7); g.fill(); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.font = '800 54px system-ui, sans-serif'; g.fillText('KC LIVE TRAFFIC CAMERA', 88, 57, 760); g.textAlign = 'right'; g.font = '600 40px system-ui, sans-serif'; g.fillText('18TH & VINE', 1240, 57, 360); }) })); head.position.set(0, LEG + H + 1.2, 0); this.group.add(head);
    const foot = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.55), new THREE.MeshBasicMaterial({ map: canvas(1280, 73, (g) => { g.fillStyle = '#10203a'; g.fillRect(0, 0, 1280, 73); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 38px system-ui, sans-serif'; g.fillText('Camera: KC Scout \u00b7 New picture about every 2 minutes', 640, 38, 1220); }) })); foot.position.set(0, LEG + 0.3, 0); this.group.add(foot);
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: canvas(960, 540, (g) => { g.fillStyle = '#0d1626'; g.fillRect(0, 0, 960, 540); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '800 62px system-ui, sans-serif'; g.fillText('Kansas City traffic, live', 480, 255, 880); g.font = '500 36px system-ui, sans-serif'; g.fillText('Picture shows when you are close', 480, 325, 880); }) })); this.screen.position.set(0, LEG + H / 2 + 0.65, 0); this.group.add(this.screen);
    const tv = this.box = document.createElement('div'); tv.id = 'live-tv'; tv.hidden = true; const img = this.img = document.createElement('img'); img.referrerPolicy = 'no-referrer'; img.decoding = 'async'; img.draggable = false; tv.append(img);
    const bar = this.bar = document.createElement('div'); bar.id = 'live-bar'; bar.hidden = true; this.note = document.createElement('p'); const next = document.createElement('button'); next.type = 'button'; next.textContent = 'Next camera'; next.addEventListener('click', () => { this.pick = (this.pick + 1) % CAMERAS.length; this.good = undefined; this.src = ''; this.words(); this.load(); }); bar.append(this.note, next);
    this.view.after(tv); document.body.append(bar); this.words();
  }
  words() { const c = CAMERAS[this.pick]; this.bar.classList.toggle('off', this.good === false); this.img.alt = `KC Scout traffic camera, ${c.name}`; this.note.textContent = this.good === false ? `${c.name}: camera is offline. Trying again.` : `On screen: ${c.name}`; }
  /** Fetch the next picture out of sight and swap it in whole, so the screen never blinks. */
  load() {
    const url = pictureURL(this.pick, this.now()); if (url === this.src) return; this.src = url;
    const next = new Image(); next.referrerPolicy = 'no-referrer'; next.src = url;
    next.decode().then(() => true, () => false).then((good) => { if (this.src !== url) return; this.good = good; if (good) { next.alt = this.img.alt; next.draggable = false; this.img.replaceWith(next); this.img = next; } this.words(); });
  }
  /** Stand it on open ground by the corner, facing the crossing, clear of buildings, trees and other signs, with the fewest trees in the way. */
  place() {
    const p = this.geo.toMeters(PLACE.lat, PLACE.lon), tiles = this.near(p.x, p.z, 160); if (!tiles.length || this.ground(p.x, p.z) === null) return false;
    let at = null; for (const t of tiles) for (const k of t.corners || []) { const d = Math.hypot(k.x - p.x, k.z - p.z); if (d < 70 && (!at || d < at.d)) at = { x: k.x, z: k.z, d, arms: k.arms || [] }; } at ||= { ...p, arms: [] };
    const wide = Math.max(9, ...at.arms.map((a) => a.width || 0)) / 2, homes = tiles.flatMap((t) => t.buildings), trees = tiles.flatMap((t) => (t.colliders || []).filter((q) => q.tree)).map((q) => ({ x: (q.minX + q.maxX) / 2, z: (q.minZ + q.maxZ) / 2 })), other = this.busy(); let best = null;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const ox of [2.6, 4, 6.5, 9, 12, 16, 20]) for (const oz of [2.6, 4, 6.5, 9, 12, 16, 20]) {
      const out = (ox + oz) / 2, x = at.x + sx * (wide + ox), z = at.z + sz * (wide + oz), yaw = Math.atan2(at.x - x, at.z - z), ux = Math.cos(yaw), uz = -Math.sin(yaw), spots = [-1, -0.5, 0, 0.5, 1].map((e) => ({ x: x + ux * e * W / 2, z: z + uz * e * W / 2 }));
      if (spots.some((s) => Math.min(Math.abs(s.x - at.x), Math.abs(s.z - at.z)) < wide + 0.4)) continue; // never over the road
      if (homes.some((b) => spots.some((s) => inside(s.x, s.z, b.pts)) || crosses(spots[0], spots[4], b.pts))) continue;
      const gap = (list, max) => Math.min(max, ...list.flatMap((q) => spots.map((s) => Math.hypot(q.x - s.x, q.z - s.z)))), veil = trees.filter((q) => { const fx = Math.sin(yaw), fz = Math.cos(yaw), ahead = (q.x - x) * fx + (q.z - z) * fz, aside = Math.abs((q.x - x) * ux + (q.z - z) * uz); return ahead > -3 && ahead < 40 && aside < W / 2 + 3; }).length, score = gap(homes.flatMap((b) => b.pts), 8) + gap(trees, 8) + gap(other, 14) * 1.5 - out * 0.4 - veil * 12; if (!best || score > best.score) best = { x, z, yaw, score, veil };
    }
    if (!best) return false; this.build(); this.at = best; this.homes = homes; this.group.position.set(best.x, this.ground(best.x, best.z) ?? 0, best.z); this.group.rotation.y = best.yaw; this.group.updateMatrixWorld(true); return true;
  }
  hide() { this.where = null; this.group.visible = false; if (this.box) { this.box.hidden = this.bar.hidden = true; this.img.removeAttribute('src'); this.src = ''; this.good = undefined; } }
  update(dt, x, z) {
    if (!ON) return; const t = performance.now();
    if (t - this.checked > 350) { this.checked = t; const p = this.geo.toMeters(PLACE.lat, PLACE.lon), close = Math.hypot(p.x - x, p.z - z) < 420; if (!close) { if (this.where) this.hide(); } else if (!this.where && this.place()) { this.where = PLACE; this.group.visible = true; } if (this.where) this.clear = this.sees(); }
    if (this.where) this.show();
  }
  /** Is anything tall between you and the screen? The page image would otherwise show through buildings. */
  sees() { const c = this.v.setFromMatrixPosition(this.camera.matrixWorld), top = this.group.position.y + LEG + H + 2; if (c.y > top + 40) return true; const a = { x: c.x, z: c.z }; return !this.homes.some((b) => crosses(a, this.at, b.pts)); }
  show() {
    this.camera.updateMatrixWorld(); const eye = this.v.setFromMatrixPosition(this.camera.matrixWorld), d = eye.distanceTo(this.group.position); this.bar.hidden = d > NEAR * 0.6; let ok = d < NEAR && this.clear; if (ok && this.group.worldToLocal(eye).z < 1) ok = false; const pts = [];
    if (ok) for (const [px, py] of [[-W / 2, H / 2], [W / 2, H / 2], [W / 2, -H / 2], [-W / 2, -H / 2]]) { const q = this.v.set(px, py, 0.02).applyMatrix4(this.screen.matrixWorld).project(this.camera); if (q.z > 1 || Math.abs(q.x) > 3 || Math.abs(q.y) > 3) ok = false; pts.push({ x: (q.x + 1) / 2 * innerWidth, y: (1 - q.y) / 2 * innerHeight }); }
    if (ok || !this.bar.hidden) { if (!document.hidden) this.load(); }
    this.box.hidden = !(ok && this.good); if (!this.box.hidden) this.box.style.transform = onto(PW, PH, pts);
  }
}
