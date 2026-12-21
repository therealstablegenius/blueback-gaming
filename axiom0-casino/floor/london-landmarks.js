/**
 * London set pieces for the Kansas City Werewolf: the Thames with drivable bridges, Elizabeth Tower (Big Ben)
 * and the Palace of Westminster, the London Eye, Nelson's Column and the Trafalgar Square fountains, the Tower
 * of London with its Yeoman Warders, Tower Bridge, St Paul's, the Shard, Shakespeare's Globe, red phone boxes.
 * Positions are real (WGS84); shapes are simplified, sizes are true to scale.
 */
import * as THREE from './three.module.js';
import { labelSprite } from './truth-ave-atlas.js';
import { worldPBR, kitOn } from './kc-kit.js';
import { shop } from './stl-landmarks.js';

// Thames centreline from Lambeth Bridge to past Tower Bridge.
export const THAMES = [[51.4935, -0.1228], [51.4990, -0.1222], [51.5009, -0.1219], [51.5045, -0.1214], [51.5065, -0.1200], [51.5085, -0.1165], [51.5092, -0.1110],
  [51.5096, -0.1045], [51.5096, -0.0985], [51.5091, -0.0930], [51.5080, -0.0877], [51.5070, -0.0812], [51.5057, -0.0754], [51.5046, -0.0690]];
export const BRIDGES = [
  { name: 'WESTMINSTER BRIDGE', lat: 51.50085, lon: -0.12185, along: 'x', color: 0x3f7f5a },
  { name: 'WATERLOO BRIDGE', lat: 51.5086, lon: -0.1178, along: 'z', color: 0xb9b2a4 },
  { name: 'BLACKFRIARS BRIDGE', lat: 51.5096, lon: -0.1045, along: 'z', color: 0xa83a3a },
  { name: 'MILLENNIUM BRIDGE · FOOT ONLY', lat: 51.5096, lon: -0.0985, along: 'z', color: 0xc8ccd2, foot: true },
  { name: 'SOUTHWARK BRIDGE', lat: 51.5091, lon: -0.0930, along: 'z', color: 0x7a8f5a },
  { name: 'LONDON BRIDGE', lat: 51.5080, lon: -0.0877, along: 'z', color: 0x9aa0a6 },
  { name: 'TOWER BRIDGE', lat: 51.5057, lon: -0.0754, along: 'z', color: 0x5b8fc7, tower: true },
];
const RIVER_W = 220;

export function buildLondon(atlas, set) {
  const M = (lat, lon) => atlas.latLonToMeters(lat, lon), W = atlas.worldGroup, mats = atlas.mats;
  const stone = new THREE.MeshStandardMaterial({ color: 0xcdbf98, roughness: 0.82 }), portland = new THREE.MeshStandardMaterial({ color: 0xe4dfd2, roughness: 0.75 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2b2f35, roughness: 0.6, metalness: 0.3 }), gold = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.3 });
  const red = new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.45 }), glass = mats.glassTower || new THREE.MeshStandardMaterial({ color: 0x9fb8c8, metalness: 0.8, roughness: 0.15 });
  if (kitOn('pbr')) { worldPBR(stone, 'limestone', { tile: 6 }); worldPBR(portland, 'limestone', { tile: 6 }); }
  const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; W.add(o); return o; };
  const cyl = (rt, rb, h, m, x, y, z, seg = 16) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y, z); o.castShadow = true; W.add(o); return o; };
  const solid = (x, z, hw, hd, h, tag) => { atlas.addCollider({ minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd, maxY: h, tag }); atlas.keepClear.push({ minX: x - hw - 6, maxX: x + hw + 6, minZ: z - hd - 6, maxZ: z + hd + 6 }); };
  const sign = (text, color, x, y, z, size = 52, scale = 1.2) => { const s = labelSprite(text, color, size, scale); s.position.set(x, y, z); W.add(s); return s; };

  // --- The Thames: water quads along the centreline; walls except where a bridge crosses.
  const water = new THREE.MeshStandardMaterial({ color: 0x3d4a48, roughness: 0.12, metalness: 0.2, envMapIntensity: 1.2 });
  const bridgePts = BRIDGES.map((b) => ({ ...b, p: M(b.lat, b.lon) }));
  for (let i = 0; i < THAMES.length - 1; i++) {
    const a = M(...THAMES[i]), b = M(...THAMES[i + 1]), dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
    const q = new THREE.Mesh(new THREE.PlaneGeometry(RIVER_W, len + RIVER_W * 0.5), water); q.rotation.x = -Math.PI / 2; q.rotation.z = -Math.atan2(dx, dz);
    q.position.set((a.x + b.x) / 2, 0.05, (a.z + b.z) / 2); W.add(q);
    atlas.keepClear.push({ minX: Math.min(a.x, b.x) - RIVER_W / 2, maxX: Math.max(a.x, b.x) + RIVER_W / 2, minZ: Math.min(a.z, b.z) - RIVER_W / 2, maxZ: Math.max(a.z, b.z) + RIVER_W / 2 });
    // short collider boxes along the segment, skipped where a bridge crosses
    const steps = Math.ceil(len / 40);
    for (let k = 0; k < steps; k++) {
      const t = (k + 0.5) / steps, cx = a.x + dx * t, cz = a.z + dz * t;
      if (bridgePts.some((bp) => Math.hypot(bp.p.x - cx, bp.p.z - cz) < 30)) continue;
      const hw = Math.abs(dx) > Math.abs(dz) ? 22 : RIVER_W / 2 - 8, hd = Math.abs(dx) > Math.abs(dz) ? RIVER_W / 2 - 8 : 22;
      atlas.addCollider({ minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd, maxY: 6, tag: 'RIVER_THAMES' });
    }
  }
  sign('RIVER THAMES', '#9fe8ff', M(51.5094, -0.1010).x, 6, M(51.5094, -0.1010).z, 64, 1.6);

  // --- Bridges: road decks at street level so you can drive or run across.
  for (const b of bridgePts) {
    const len = RIVER_W + 60, w = b.foot ? 6 : 22, deck = b.along === 'x' ? box(len, 0.4, w, new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.8 }), b.p.x, 0.12, b.p.z) : box(w, 0.4, len, new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.8 }), b.p.x, 0.12, b.p.z);
    deck.receiveShadow = true; deck.castShadow = false;
    const rail = new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.5, metalness: 0.3 });
    for (const s of [-1, 1]) b.along === 'x' ? box(len, 1.1, 0.4, rail, b.p.x, 0.85, b.p.z + s * w / 2) : box(0.4, 1.1, len, rail, b.p.x + s * w / 2, 0.85, b.p.z);
    if (!b.tower) sign(b.name, '#f5b942', b.p.x, 9, b.p.z, 44, 1.0);
  }

  // --- Tower Bridge: two Gothic towers, high walkways, blue suspension chains.
  { const tb = bridgePts.find((b) => b.tower).p, blue = new THREE.MeshStandardMaterial({ color: 0x5b8fc7, roughness: 0.45, metalness: 0.4 });
    for (const s of [-1, 1]) { const z = tb.z + s * 61; for (const px of [-1, 1]) { box(8, 44, 18, stone, tb.x + px * 15, 22, z); atlas.addCollider({ minX: tb.x + px * 15 - 4, maxX: tb.x + px * 15 + 4, minZ: z - 9, maxZ: z + 9, maxY: 44, tag: 'TOWER_BRIDGE_PIER' }); cyl(0.1, 2.6, 20, stone, tb.x + px * 15, 54, z, 4); } box(38, 14, 18, stone, tb.x, 37, z); box(20, 10, 14, stone, tb.x, 49, z); }
    for (const dx of [-5, 5]) box(3, 4, 104, blue, tb.x + dx, 44, tb.z);
    for (const s of [-1, 1]) { const ch = box(1.2, 1.2, 90, blue, tb.x, 30, tb.z + s * 115); ch.rotation.x = s * 0.42; }
    sign('TOWER BRIDGE · 1894', '#9fd0ff', tb.x, 66, tb.z, 56, 1.4); }

  // --- Palace of Westminster, Elizabeth Tower (Big Ben) and Victoria Tower.
  { const et = M(51.50072, -0.12462), pal = M(51.4995, -0.1250), vt = M(51.4984, -0.1253);
    box(60, 30, 265, stone, pal.x - 18, 15, pal.z); solid(pal.x - 18, pal.z, 30, 132, 30, 'PALACE_OF_WESTMINSTER');
    for (let k = -6; k <= 6; k++) cyl(0.2, 1.4, 9, stone, pal.x + 13, 34, pal.z + k * 20, 4);
    box(12, 61, 12, stone, et.x, 30.5, et.z); box(14, 14, 14, stone, et.x, 66, et.z); cyl(0.2, 9, 22, dark, et.x, 84, et.z, 4).rotation.y = Math.PI / 4;
    const faceM = new THREE.MeshStandardMaterial({ color: 0xf6f1e0, emissive: 0xfff2c4, emissiveIntensity: 0.55, roughness: 0.4 });
    for (const [nx, nz, ry] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) { const f = new THREE.Mesh(new THREE.CircleGeometry(3.5, 32), faceM); f.position.set(et.x + nx * 7.05, 66, et.z + nz * 7.05); f.rotation.y = ry; W.add(f); const ring = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.35, 8, 32), gold); ring.position.copy(f.position); ring.rotation.y = ry; W.add(ring); }
    solid(et.x, et.z, 7, 7, 96, 'ELIZABETH_TOWER');
    box(23, 98, 23, stone, vt.x, 49, vt.z); solid(vt.x, vt.z, 12, 12, 98, 'VICTORIA_TOWER');
    sign('ELIZABETH TOWER · BIG BEN', '#f5d77b', et.x, 100, et.z, 60, 1.5); sign('HOUSES OF PARLIAMENT', '#e8edf5', pal.x - 18, 40, pal.z, 48, 1.1); }

  // --- The London Eye: 120 m wheel, 32 capsules, turning slowly (one turn takes about 30 minutes).
  const eye = new THREE.Group(); { const e = M(51.50330, -0.11953); eye.position.set(e.x + 6, 75, e.z); W.add(eye);
    const white = new THREE.MeshStandardMaterial({ color: 0xf2f4f6, metalness: 0.6, roughness: 0.3 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(60, 0.9, 8, 96), white); rim.rotation.y = Math.PI / 2; eye.add(rim);
    for (let k = 0; k < 16; k++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 120, 4), white); sp.rotation.x = (k / 16) * Math.PI; eye.add(sp); }
    const capM = new THREE.MeshStandardMaterial({ color: 0xcfe7f5, metalness: 0.2, roughness: 0.1, transparent: true, opacity: 0.8, emissive: 0x8fc8ff, emissiveIntensity: 0.25 });
    for (let k = 0; k < 32; k++) { const a = (k / 32) * Math.PI * 2, c = new THREE.Mesh(new THREE.CapsuleGeometry(1.6, 4.2, 4, 8), capM); c.rotation.z = Math.PI / 2; c.position.set(0, Math.cos(a) * 62, Math.sin(a) * 62); eye.add(c); }
    for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.2, 82, 8), white); leg.position.set(e.x + 6 + s * 18, 38, e.z + 14); leg.rotation.x = -0.18; leg.rotation.z = s * 0.2; W.add(leg); }
    solid(e.x + 6, e.z, 22, 10, 14, 'LONDON_EYE_BASE'); sign('THE LONDON EYE', '#9fe8ff', e.x + 6, 142, e.z, 60, 1.5); }

  // --- Trafalgar Square: Nelson's Column, four lions, two fountains.
  { const t = M(51.50803, -0.12804); cyl(1.8, 2.2, 46, portland, t.x, 23 + 5, t.z); box(10, 10, 10, portland, t.x, 5, t.z); cyl(1.2, 1.2, 4.5, dark, t.x, 53.5, t.z, 10);
    for (const [ox, oz] of [[9, 9], [-9, 9], [9, -9], [-9, -9]]) box(2.4, 3, 6, dark, t.x + ox, 1.5, t.z + oz);
    solid(t.x, t.z, 12, 12, 10, 'NELSONS_COLUMN');
    const fw = new THREE.MeshStandardMaterial({ color: 0x5fa8c8, roughness: 0.05, metalness: 0.3, emissive: 0x1e4a5c, emissiveIntensity: 0.4 });
    for (const s of [-1, 1]) { const f = M(51.5081, -0.1281); const bx = f.x + s * 26; cyl(9, 9, 1, portland, bx, 0.5, f.z - 30, 32); cyl(8.4, 8.4, 0.2, fw, bx, 1.05, f.z - 30, 32); cyl(0.5, 0.9, 6, portland, bx, 3, f.z - 30, 12); }
    sign("TRAFALGAR SQUARE · NELSON'S COLUMN", '#f5b942', t.x, 60, t.z, 56, 1.3); }

  // --- The Tower of London: the White Tower inside its curtain wall, and the Yeoman Warders (Beefeaters).
  const warders = []; { const w = M(51.50812, -0.07595); box(36, 27, 32, portland, w.x, 13.5, w.z); solid(w.x, w.z, 18, 16, 27, 'WHITE_TOWER');
    for (const [ox, oz] of [[-18, -16], [18, -16], [-18, 16], [18, 16]]) { cyl(3.2, 3.2, 32, portland, w.x + ox, 16, w.z + oz, 12); const cup = new THREE.Mesh(new THREE.SphereGeometry(3.4, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), dark); cup.position.set(w.x + ox, 32, w.z + oz); W.add(cup); }
    for (const [ox, oz, ww, dd] of [[0, -62, 124, 4], [0, 62, 124, 4], [-62, 0, 4, 124], [62, 0, 4, 124]]) { box(ww, 11, dd, stone, w.x + ox, 5.5, w.z + oz); }
    for (const [ox, oz] of [[-62, -62], [62, -62], [-62, 62], [62, 62]]) cyl(7, 7, 16, stone, w.x + ox, 8, w.z + oz, 14);
    const beef = new THREE.MeshStandardMaterial({ color: 0x1b2a5a, roughness: 0.7 }), redTrim = new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.6 }), skin = new THREE.MeshStandardMaterial({ color: 0x8d5a3b, roughness: 0.8 });
    for (let k = 0; k < 6; k++) { const g = new THREE.Group(), a = (k / 6) * Math.PI * 2; g.position.set(w.x + Math.cos(a) * 38, 0, w.z + Math.sin(a) * 38);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 1.5, 10), beef); body.position.y = 1.05; g.add(body); const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.12, 10), redTrim); belt.position.y = 1.1; g.add(belt);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8), skin); head.position.y = 2.0; g.add(head); const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.32, 12), beef); hat.position.y = 2.32; g.add(hat);
      W.add(g); warders.push({ g, a, r: 38, cx: w.x, cz: w.z }); }
    sign('THE TOWER OF LONDON · 1078', '#f5d77b', w.x, 44, w.z, 60, 1.5); sign('YEOMAN WARDERS · THE BEEFEATERS', '#ff6b6b', w.x, 8, w.z + 48, 40, 0.9); }

  // --- Horse Guards: two mounted sentries on the Whitehall side.
  { const h = M(51.5048, -0.1273), coat = new THREE.MeshStandardMaterial({ color: 0x9e1b22, roughness: 0.6 }), horseM = new THREE.MeshStandardMaterial({ color: 0x1d1713, roughness: 0.55 });
    for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(h.x + 6, 0, h.z + s * 7); g.rotation.y = Math.PI; const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 1.8, 4, 10), horseM); body.rotation.z = Math.PI / 2; body.position.y = 1.7; g.add(body);
      for (const [lx, lz] of [[-0.8, -0.35], [0.8, -0.35], [-0.8, 0.35], [0.8, 0.35]]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 1.3, 6), horseM); leg.position.set(lx, 0.65, lz); g.add(leg); }
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 1.2, 8), horseM); neck.position.set(-1.25, 2.4, 0); neck.rotation.z = 0.6; g.add(neck);
      const rider = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 1.1, 10), coat); rider.position.set(0, 2.85, 0); g.add(rider); const helm = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), gold); helm.position.set(0, 3.55, 0); g.add(helm); W.add(g); }
    box(20, 14, 60, portland, h.x - 18, 7, h.z); solid(h.x - 18, h.z, 10, 30, 14, 'HORSE_GUARDS'); sign("HORSE GUARDS · THE KING'S LIFE GUARD", '#f5b942', h.x + 6, 9, h.z, 42, 1.0); }

  // --- St Paul's Cathedral, the Shard, Shakespeare's Globe.
  { const sp = M(51.51381, -0.09840); box(150, 28, 36, portland, sp.x, 14, sp.z); box(36, 28, 75, portland, sp.x, 14, sp.z); cyl(17, 17, 24, portland, sp.x, 40, sp.z, 32);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(17, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8c9590, metalness: 0.5, roughness: 0.45 })); dome.position.set(sp.x, 52, sp.z); W.add(dome);
    cyl(2.5, 3.5, 22, portland, sp.x, 80, sp.z, 12); const ball = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 10), gold); ball.position.set(sp.x, 92, sp.z); W.add(ball);
    for (const s of [-1, 1]) cyl(5, 5, 40, portland, sp.x - 70, 20, sp.z + s * 14, 12);
    solid(sp.x, sp.z, 75, 38, 60, 'ST_PAULS'); sign("ST PAUL'S CATHEDRAL", '#f5d77b', sp.x, 104, sp.z, 60, 1.5);
    const sh = M(51.50451, -0.08649), shard = new THREE.Mesh(new THREE.ConeGeometry(42, 306, 4, 1, true), glass); shard.position.set(sh.x, 153, sh.z); shard.rotation.y = Math.PI / 4; W.add(shard);
    solid(sh.x, sh.z, 30, 30, 306, 'THE_SHARD'); sign('THE SHARD · 310 M', '#9fe8ff', sh.x, 40, sh.z - 36, 56, 1.3);
    const gl = M(51.50808, -0.09719), globe = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 10, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xf1ead8, roughness: 0.9, side: THREE.DoubleSide })); globe.position.set(gl.x, 5, gl.z); W.add(globe);
    const thatch = new THREE.Mesh(new THREE.CylinderGeometry(14, 17, 3, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0x8a6d3b, roughness: 1, side: THREE.DoubleSide })); thatch.position.set(gl.x, 11.5, gl.z); W.add(thatch);
    solid(gl.x, gl.z, 16, 16, 12, 'GLOBE_THEATRE'); sign("SHAKESPEARE'S GLOBE", '#f5b942', gl.x, 18, gl.z, 48, 1.1); }

  // --- Red phone boxes and post boxes near the stages.
  for (const [lat, lon] of [[51.5079, -0.1262], [51.5112, -0.1232], [51.5010, -0.1262], [51.5098, -0.0790], [51.5108, -0.1170], [51.5040, -0.1188]]) {
    const p = M(lat, lon); box(1.0, 2.5, 1.0, red, p.x, 1.25, p.z); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.0, 12, 1, false, 0, Math.PI), red); top.rotation.z = Math.PI / 2; top.position.set(p.x, 2.6, p.z); W.add(top);
    cyl(0.32, 0.32, 1.4, red, p.x + 2.2, 0.7, p.z, 12); atlas.addCollider({ minX: p.x - 0.6, maxX: p.x + 2.6, minZ: p.z - 0.6, maxZ: p.z + 0.6, maxY: 2.6, tag: 'PHONE_BOX' }); }

  const food = set.food.map((f) => { const p = M(f.lat, f.lon); shop(atlas, p, f); return { ...f, x: p.x, z: p.z, r: 11 }; });
  let t = 0;
  return {
    food, eye, warders,
    tick(camera, fogColor, lights) { t += 1 / 60; eye.rotation.x += (Math.PI * 2) / (30 * 60 * 60); // one turn in about 30 minutes
      for (const w of warders) { w.a += 0.0009; w.g.position.set(w.cx + Math.cos(w.a) * w.r, 0, w.cz + Math.sin(w.a) * w.r); w.g.rotation.y = -w.a; } },
  };
}
