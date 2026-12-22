/**
 * Shops on Kansas City's real commercial buildings: gas stations, corner stores, liquor stores (one with a divorce
 * lawyer upstairs), a GLP-1 clinic with a donut shop right next door that sells jelly injections (jelly donuts), and
 * Chinese carry-outs. Which building gets which shop comes from the building's own position, so every player finds the
 * same shop in the same building. Names are made up. Howard is the only employee of every one of them.
 */
import * as THREE from './three.module.js';
import { area, nearestOnStreets } from './kc-grid.js';

export const KINDS = Object.freeze({
  gas: { names: ["HOWARD'S GAS & GO", 'PROSPECT FUEL STOP', 'EAST SIDE GAS & GO'], sub: 'UNLEADED · DIESEL · COLD DRINKS', color: '#7fd6ff', items: [['Fill-up (play money)', 40], ['Cold drink', 2], ['Car wash', 8]], howard: 'I pump it, I ring it up, I squeegee the windshield. Nobody else works here.' },
  corner: { names: ['CORNER STOP', 'BLOCK MARKET', 'QUICK PICK FOODS'], sub: 'SNACKS · LOTTO · OPEN LATE', color: '#7dff9c', items: [['Chips', 2], ['Hot pickle', 1], ['Loosie lighter', 1]], howard: "Chips are on aisle one. There is only aisle one. I manage it." },
  liquor: { names: ['STATE LINE SPIRITS', 'CORNER LIQUOR', 'TOP SHELF LIQUOR'], sub: 'BEER · WINE · SPIRITS · ID REQUIRED', color: '#ff6fb0', items: [['Six-pack', 11], ['Bottle of wine', 14]], howard: 'I card everybody. Even me.' },
  liquorlaw: { names: ['BOTTOMS UP LIQUOR'], sub: 'BEER · WINE · SPIRITS', upstairs: 'SPLIT DECISION · DIVORCE LAW · 2ND FL', color: '#ff6fb0', items: [['Bottle of something', 18], ['Free consultation (upstairs)', 0]], howard: 'Downstairs I sell the bottle. Upstairs I file the papers. Same guy, same stairs.' },
  clinic: { names: ['NEW YOU GLP-1 CLINIC'], sub: 'WEEKLY SHOTS · NEXT TO THE DONUTS', color: '#5ef2d6', items: [['Consultation', 0]], howard: 'I run the clinic and the donut shop next door. Business is good on both sides of the wall.' },
  donut: { names: ['GLAZED & CONFUSED DONUTS'], sub: 'JELLY INJECTIONS · FILLED TO ORDER', color: '#ff9ac2', items: [['Jelly injection (a jelly donut)', 2], ['Dozen glazed', 12]], howard: 'Jelly injection: I take a donut and I fill it with jelly. Right here, while you wait. Also me at the clinic.' },
  chinese: { names: ['GOLDEN DRAGON CARRY-OUT', 'LUCKY STAR CHINESE', 'JADE GARDEN'], sub: 'CRAB RANGOON · FRIED RICE · WINGS', color: '#f5b942', items: [['Crab rangoon', 6], ['Shrimp fried rice', 10], ['Wings and fries', 9]], howard: 'I take the order, I work the wok, I hand it through the window. Same guy.' },
});
const ORDER = ['gas', 'corner', 'liquor', 'chinese', 'corner', 'liquorlaw', 'chinese', 'gas', 'clinic', 'liquor'];
const hash = (x, z, k = 0) => { let t = (Math.round(x * 3) * 73856093) ^ (Math.round(z * 3) * 19349663) ^ (k * 83492791); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** The shops on one map square: [{ kind, name, sub, upstairs?, howard, items, x, z, front:{x,z,ax,az}, h, street }]. */
export function assignShops(tile) {
  if (tile.shops) return tile.shops; const out = [], streets = tile.streets.filter((s) => s.cls <= 4); if (!streets.length) return (tile.shops = out);
  const cands = [];
  for (const b of tile.buildings) {
    if (b.kind !== 3 || b.made) continue; const A = Math.abs(area(b.pts)); if (A < 140 || A > 4000) continue;
    const x = b.pts.reduce((s, p) => s + p.x, 0) / b.pts.length, z = b.pts.reduce((s, p) => s + p.z, 0) / b.pts.length, n = nearestOnStreets(streets, x, z); if (!n || n.d > 45 || n.d < 2) continue;
    const k = (n.street.width / 2 + 2.5) / n.d; cands.push({ b, x, z, h: b.h || 6, street: n.street.name, front: { x: n.x + (x - n.x) * k, z: n.z + (z - n.z) * k, ax: n.dx, az: n.dz } });
  }
  const used = new Set();
  for (const c of cands) {
    if (used.has(c) || hash(c.x, c.z) > 0.42) continue; let kind = ORDER[Math.floor(hash(c.x, c.z, 1) * ORDER.length)];
    if (kind === 'liquorlaw' && c.h < 6.5) kind = 'liquor';
    const mate = kind === 'clinic' ? cands.filter((o) => o !== c && !used.has(o)).map((o) => ({ o, d: Math.hypot(o.x - c.x, o.z - c.z) })).filter((q) => q.d < 45).sort((a, b) => a.d - b.d)[0]?.o : null;
    if (kind === 'clinic' && !mate) kind = 'corner';
    const put = (q, k) => { const K = KINDS[k]; used.add(q); out.push({ kind: k, name: K.names[Math.floor(hash(q.x, q.z, 2) * K.names.length)], sub: K.sub, upstairs: K.upstairs, howard: K.howard, items: K.items, x: q.x, z: q.z, h: q.h, front: q.front, street: q.street, pts: q.b.pts }); };
    put(c, kind); if (mate) put(mate, 'donut');
  }
  return (tile.shops = out);
}

const label = (text, color, size) => {
  const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = `bold ${size}px system-ui, sans-serif`; const w = Math.ceil(g.measureText(text).width) + 28;
  c.width = w; c.height = size + 22; g.fillStyle = 'rgba(12,14,20,.86)'; g.fillRect(0, 0, c.width, c.height); g.font = `bold ${size}px system-ui, sans-serif`; g.fillStyle = color; g.textBaseline = 'middle'; g.fillText(text, 14, c.height / 2 + 1);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false })); s.scale.set(c.width / c.height * (size / 30) * 1.1, size / 30 * 1.1, 1); return s;
};

/** Signs, a gas canopy and a donut on the roof, for the shops on loaded map squares. */
export class ShopsView {
  constructor(scene, city, { ground }) { Object.assign(this, { scene, city, ground }); this.group = new THREE.Group(); scene.add(this.group); this.built = new Map(); this.age = 9; }
  /** Every shop on the loaded squares. */
  all() { const out = []; for (const e of this.city.live.values()) if (e.tile) out.push(...assignShops(e.tile)); return out; }
  near(x, z, r = 14) { let best = null, bd = r; for (const s of this.all()) { const d = Math.hypot(s.front.x - x, s.front.z - z); if (d < bd) { bd = d; best = s; } } return best; }
  update(dt, me) {
    this.age += dt; if (this.age < 1.5 || !me) return; this.age = 0; const live = new Set();
    for (const e of this.city.live.values()) {
      if (!e.tile) continue; const k = e.tile.c + ',' + e.tile.r; live.add(k); if (this.built.has(k)) continue;
      const g = new THREE.Group(); for (const s of assignShops(e.tile)) this.dress(g, s); this.group.add(g); this.built.set(k, g);
    }
    for (const [k, g] of this.built) if (!live.has(k)) { this.group.remove(g); g.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); this.built.delete(k); }
  }
  dress(g, s) {
    const y = this.ground(s.x, s.z) ?? 0, fy = this.ground(s.front.x, s.front.z) ?? y, K = KINDS[s.kind];
    const sign = label(s.name, K.color, 30); sign.position.set(s.front.x, fy + Math.min(s.h, 9) + 1.4, s.front.z); g.add(sign);
    const sub = label(s.sub + ' · HOWARD ON SHIFT', '#e8edf5', 18); sub.position.set(s.front.x, fy + Math.min(s.h, 9) + 0.3, s.front.z); g.add(sub);
    if (s.upstairs) { const up = label(s.upstairs, '#ffe9b0', 20); up.position.set(s.front.x, fy + Math.min(s.h, 9) + 2.7, s.front.z); g.add(up); }
    if (s.kind === 'gas') {
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(12, 0.5, 7), new THREE.MeshStandardMaterial({ color: 0x1f6f8b, emissive: 0xffffff, emissiveIntensity: 0.1 }));
      canopy.position.set(s.front.x, fy + 5, s.front.z); canopy.rotation.y = Math.atan2(s.front.ax, s.front.az); g.add(canopy);
      for (const k of [-1, 1]) { const pump = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.6, 0.6), new THREE.MeshStandardMaterial({ color: 0xd62e2e })); pump.position.set(s.front.x + s.front.ax * k * 3, fy + 0.8, s.front.z + s.front.az * k * 3); g.add(pump); }
    }
    if (s.kind === 'donut') { const d = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.75, 10, 20), new THREE.MeshStandardMaterial({ color: 0xd9a066 })); d.position.set(s.x, y + s.h + 2.2, s.z); g.add(d); }
  }
}
