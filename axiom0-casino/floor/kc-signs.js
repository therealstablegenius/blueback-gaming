/**
 * Campaign signs across the real Kansas City map: billboards beside the main streets, video screens on the walls of
 * bigger commercial buildings, and small street banners at the corners. All of it is made-up advertising space, placed
 * by the same rule for everyone. Homes, and public buildings such as schools, churches and city offices, never get one.
 * A small pool follows you, so the whole city costs the same as one neighbourhood.
 */
import * as THREE from './three.module.js';
import { sign, campaign } from './bb-campaign.js';
import { area, nearestOnStreets } from './kc-grid.js';

const roll = (x, z, k = 0) => { const s = Math.sin(Math.round(x * 2) * 12.9898 + Math.round(z * 2) * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
const inside = (p, x, z) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i].z > z) !== (p[j].z > z) && x < (p[j].x - p[i].x) * (z - p[i].z) / (p[j].z - p[i].z) + p[i].x) on = !on; return on; };
export const BOARD_W = 8.4, SCREEN_W = 7;

/** Where this map square's signs go: { kind, x, z, yaw, k, up? }. Pure, so every player finds the same signs. */
export function signSpots(tile) {
  if (tile.signs) return tile.signs; const out = [], roads = tile.streets.filter((s) => s.cls <= 4); if (!roads.length) return (tile.signs = out);
  const publicOnes = tile.buildings.filter((b) => b.kind === 5), room = (kind, x, z, r) => !out.some((o) => o.kind === kind && Math.hypot(o.x - x, o.z - z) < r);
  const clear = (x, z, m = 1.2) => !tile.buildings.some((b) => { if (Math.abs(b.pts[0].x - x) > 120 || Math.abs(b.pts[0].z - z) > 120) return false; return inside(b.pts, x, z) || inside(b.pts, x + m, z) || inside(b.pts, x - m, z) || inside(b.pts, x, z + m) || inside(b.pts, x, z - m); });
  const offRoad = (x, z, m) => { const n = nearestOnStreets(roads, x, z); return !n || n.d > n.street.width / 2 + m; }, civic = (x, z) => publicOnes.some((b) => b.pts.some((p) => Math.hypot(p.x - x, p.z - z) < 45));
  const trees = (tile.colliders || []).filter((c) => c.tree && c.maxY - c.minY < 4).map((c) => ({ x: (c.minX + c.maxX) / 2, z: (c.minZ + c.maxZ) / 2 }));
  for (const c of tile.corners || []) for (const a of c.arms) {
    if (!a.arterial) continue; const r = roll(c.x, c.z, a.dx * 3 + a.dz * 7), rx = -a.dz, rz = a.dx; // r: the right-hand side of someone driving away from the corner
    let x = 0, z = 0, least = Infinity; const off = a.width / 2 + 5.2; for (let s = 22; s <= 58 && least; s += 4) { // slide along the block to where the fewest trees stand in front
      const px = c.x + a.dx * s + rx * off, pz = c.z + a.dz * s + rz * off, n = trees.filter((t) => { const u = (t.x - px) * -a.dx + (t.z - pz) * -a.dz, v = Math.abs((t.x - px) * rx + (t.z - pz) * rz + 1); return u > -3 && u < 13 && v < 5.5; }).length; if (n < least) { least = n; x = px; z = pz; } }
    if (r < 0.5 && room('board', x, z, 85) && !civic(x, z) && offRoad(x, z, 3)) { // the face looks back at the traffic, turned a little toward the street
      const nx = -a.dx * 0.92 - rx * 0.39, nz = -a.dz * 0.92 - rz * 0.39; let ok = true; for (const q of [-0.5, -0.25, 0, 0.25, 0.5]) if (!clear(x + nz * q * BOARD_W, z - nx * q * BOARD_W)) ok = false;
      if (ok) out.push({ kind: 'board', x, z, yaw: Math.atan2(nx, nz), k: Math.floor(r * 997) });
    }
    const bx = c.x + a.dx * (a.width / 2 + 11) - rx * (a.width / 2 + 1.5), bz = c.z + a.dz * (a.width / 2 + 11) - rz * (a.width / 2 + 1.5);
    if (r > 0.35 && room('street', bx, bz, 30) && !civic(bx, bz) && offRoad(bx, bz, 0.6) && clear(bx, bz, 0.9)) out.push({ kind: 'street', x: bx, z: bz, yaw: Math.atan2(a.dx, a.dz), k: Math.floor(r * 811) });
  }
  for (const b of tile.buildings) {
    if ((b.kind !== 3 && b.kind !== 4) || b.made || (b.h || 0) < 7.5 || Math.abs(area(b.pts)) < 220) continue; let best = null;
    for (let i = 0; i < b.pts.length; i++) { const p = b.pts[i], q = b.pts[(i + 1) % b.pts.length], L = Math.hypot(q.x - p.x, q.z - p.z); if (L < SCREEN_W + 1.6) continue; const x = (p.x + q.x) / 2, z = (p.z + q.z) / 2, n = nearestOnStreets(roads, x, z); if (!n || n.d > 34) continue; let nx = (q.z - p.z) / L, nz = -(q.x - p.x) / L; if (inside(b.pts, x + nx * 0.4, z + nz * 0.4)) { nx = -nx; nz = -nz; } if ((n.x - x) * nx + (n.z - z) * nz < n.d * 0.6) continue; if (!best || n.d < best.d) best = { d: n.d, x: x + nx * 0.42, z: z + nz * 0.42, yaw: Math.atan2(nx, nz) }; }
    if (best && roll(best.x, best.z, 5) < 0.45 && !trees.some((t) => Math.hypot(t.x - best.x - Math.sin(best.yaw) * 6, t.z - best.z - Math.cos(best.yaw) * 6) < 4) && room('screen', best.x, best.z, 60) && !civic(best.x, best.z) && clear(best.x + Math.sin(best.yaw), best.z + Math.cos(best.yaw), 0.3)) out.push({ kind: 'screen', x: best.x, z: best.z, yaw: best.yaw, up: Math.min(b.h - 3.1, 6.6), base: { x: best.x - Math.sin(best.yaw) * 2, z: best.z - Math.cos(best.yaw) * 2 }, k: 0 });
  }
  return (tile.signs = out);
}

export class CitySigns {
  constructor(scene, city, { ground, camera, low = false }) {
    Object.assign(this, { city, ground }); campaign.camera = camera; this.age = 9; this.group = new THREE.Group(); this.group.name = 'CITY_SIGNS'; scene.add(this.group);
    const pool = (kind, n, make) => Array.from({ length: n }, (_, i) => { const g = make(i); g.visible = false; this.group.add(g); return { kind, g, spot: null }; });
    this.pool = [...pool('board', low ? 6 : 12, (i) => sign({ kind: 'board', w: BOARD_W, k: i, up: 6.2, both: true })), ...pool('screen', low ? 4 : 8, () => sign({ kind: 'tv', w: SCREEN_W, reach: 150 })), ...pool('street', low ? 8 : 18, (i) => sign({ kind: 'board', w: 1.5, k: i, up: 3, both: true }))];
    this.reach = { board: low ? 260 : 460, screen: low ? 220 : 380, street: low ? 90 : 150 };
  }
  /** Every spot on the squares that are loaded now. */
  all() { const out = []; for (const e of this.city.live.values()) if (e.tile?.corners) out.push(...signSpots(e.tile)); return out; }
  update(dt, x, z) {
    this.age += dt; if (this.age < 0.8) return; this.age = 0; const all = this.all();
    for (const kind of ['board', 'screen', 'street']) {
      const mine = this.pool.filter((p) => p.kind === kind), want = all.filter((s) => s.kind === kind).map((s) => ({ s, d: Math.hypot(s.x - x, s.z - z) })).filter((q) => q.d < this.reach[kind]).sort((a, b) => a.d - b.d).slice(0, mine.length).map((q) => q.s), keep = new Set();
      for (const p of mine) { if (p.spot && want.includes(p.spot)) keep.add(p.spot); else { p.spot = null; p.g.visible = false; } } const free = mine.filter((p) => !p.spot);
      for (const s of want) { if (keep.has(s)) continue; const at = s.base || s, y = this.ground(at.x, at.z); if (y === null) continue; const p = free.shift(); if (!p) break; p.spot = s; p.g.position.set(s.x, y + (s.up || 0), s.z); p.g.rotation.y = s.yaw; p.g.visible = true; }
    }
  }
}
