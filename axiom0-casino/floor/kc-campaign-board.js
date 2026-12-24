/**
 * Howard's campaign film on its own street billboard at 27th & Prospect in Kansas City 3D. It plays the pack's billboard cut,
 * silent, with the "paid for by" line on screen throughout; the film with sound is in the 3rd District panel. Unlike the shared
 * wall screens it plays on phones too. People who ask for less motion get a still campaign sign. It follows the pack's on/off switch
 * and app-store editions leave it out, like every campaign sign. ON = false takes it down.
 */
import * as THREE from './three.module.js';
import { sign, loadPack, mediaUrl } from './bb-campaign.js';
export const ON = true, PLACE = { name: '27th & Prospect', lat: 39.077094, lon: -94.55248 }, W = 9.6, UP = 4.6, PLAY = 130;
/** The clip this board plays: the pack's "billboard" entry, or nothing if the pack is off or has none. */
export const boardClip = (pack) => (pack?.on && pack.billboard && pack.videos.includes(pack.billboard) ? pack.billboard : null);
const inside = (x, z, pts) => { let on = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const p = pts[i], q = pts[j]; if ((p.z > z) !== (q.z > z) && x < (q.x - p.x) * (z - p.z) / (q.z - p.z) + p.x) on = !on; } return on; };
/** Open ground by the crossing at, facing it: off the road, clear of buildings, trees and other signs. Null when there is no room. */
export function standAt(at, { homes = [], trees = [], signs = [] }) {
  const wide = Math.max(9, ...(at.arms || []).map((a) => a.width || 0)) / 2; let best = null;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const ox of [3, 5, 7, 9, 12, 16, 20]) for (const oz of [3, 5, 7, 9, 12, 16, 20]) {
    const x = at.x + sx * (wide + ox), z = at.z + sz * (wide + oz), yaw = Math.atan2(at.x - x, at.z - z), fx = Math.sin(yaw), fz = Math.cos(yaw), spots = [-1, -0.5, 0, 0.5, 1].map((e) => ({ x: x + fz * e * W / 2, z: z - fx * e * W / 2 }));
    if (spots.some((s) => Math.min(Math.abs(s.x - at.x), Math.abs(s.z - at.z)) < wide + 0.4 || homes.some((b) => inside(s.x, s.z, b.pts)))) continue;
    const gap = (list, max) => Math.min(max, ...list.flatMap((q) => spots.map((s) => Math.hypot(q.x - s.x, q.z - s.z)))), veil = trees.filter((q) => { const ahead = (q.x - x) * fx + (q.z - z) * fz, aside = Math.abs((q.x - x) * fz - (q.z - z) * fx); return ahead > -2 && ahead < 35 && aside < W / 2 + 2; }).length;
    const score = gap(homes.flatMap((b) => b.pts), 8) + gap(trees, 6) + gap(signs, 14) * 1.5 - (ox + oz) * 0.2 - veil * 10; if (!best || score > best.score) best = { x, z, yaw, score, veil };
  }
  return best;
}
export class CampaignBoard {
  constructor(scene, camera, { geo, near, ground, signs = () => [] }) { Object.assign(this, { scene, camera, geo, near, ground, signs }); this.checked = -1e9; this.v = new THREE.Vector3(); this.where = null; loadPack().then((p) => { this.clip = boardClip(p); this.pack = p; }); }
  build() {
    if (this.group) return; const g = this.group = sign({ kind: 'board', w: W, up: UP }); g.name = 'CAMPAIGN_FILM'; g.visible = false; this.scene.add(g);
    this.face = g.children[0].children.find((m) => m.geometry.type === 'PlaneGeometry'); this.skin = new THREE.MeshBasicMaterial({ color: 0xf0f0f0, toneMapped: false });
    new THREE.TextureLoader().load(mediaUrl(this.pack.signs[0]), (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.still = t; if (!this.skin.map) { this.skin.map = t; this.skin.needsUpdate = true; } this.face.material = this.skin; });
  }
  place() {
    const p = this.geo.toMeters(PLACE.lat, PLACE.lon), tiles = this.near(p.x, p.z, 160); if (!tiles.length || this.ground(p.x, p.z) === null) return false;
    let at = null; for (const t of tiles) for (const k of t.corners || []) { const d = Math.hypot(k.x - p.x, k.z - p.z); if (d < 70 && (!at || d < at.d)) at = { x: k.x, z: k.z, d, arms: k.arms }; }
    const best = standAt(at || p, { homes: tiles.flatMap((t) => t.buildings), trees: tiles.flatMap((t) => (t.colliders || []).filter((q) => q.tree)).map((q) => ({ x: (q.minX + q.maxX) / 2, z: (q.minZ + q.maxZ) / 2 })), signs: this.signs() }); if (!best) return false;
    this.build(); this.at = best; this.group.position.set(best.x, this.ground(best.x, best.z) ?? 0, best.z); this.group.rotation.y = best.yaw; return true;
  }
  play() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!this.video) {
      const v = this.video = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.src = mediaUrl(this.clip);
      v.addEventListener('playing', () => { if (this.tex) return; this.tex = new THREE.VideoTexture(v); this.tex.colorSpace = THREE.SRGBColorSpace; this.skin.map = this.tex; this.skin.needsUpdate = true; this.face.material = this.skin; });
    }
    if (this.video.paused) this.video.play().catch(() => { /* the still sign stays up */ });
  }
  update(x, z) {
    if (!ON || !this.clip) return; const t = performance.now(); if (t - this.checked < 500) return; this.checked = t;
    const p = this.geo.toMeters(PLACE.lat, PLACE.lon), close = Math.hypot(p.x - x, p.z - z) < 460;
    if (!close) { if (this.where) { this.where = null; this.group.visible = false; } } else if (!this.where && this.place()) { this.where = PLACE; this.group.visible = true; }
    const d = this.where ? this.v.setFromMatrixPosition(this.camera.matrixWorld).distanceTo(this.group.position) : Infinity;
    if (d < PLAY && !document.hidden) this.play(); else if (this.video && !this.video.paused) this.video.pause();
  }
}
