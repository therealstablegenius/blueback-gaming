// A real African city to run through: its streets from OpenStreetMap, laid on the real ground. The buildings are stand-ins
// placed along those streets (the map has no building shapes yet), so Truth Ave's moves have walls, ledges and rooftops.
import * as THREE from 'https://esm.sh/three@0.170.0';

const WIDTH = [16, 14, 12, 10, 9, 7, 7, 6, 5]; // metres, in the order of "kinds" in js/streets/*.json
const WALLS = [0xd9c7a3, 0xc98f62, 0xe8e0d0, 0xb7b0a2, 0xd6a98a, 0x9fb3b8, 0xc4b48c, 0xa8795a];
const rng = (s) => () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5 | 0, ((s ^ (s >>> 14)) >>> 0) / 4294967296));

export async function loadStreets(id, signal) {
  const r = await fetch(new URL(`./streets/${id}.json`, import.meta.url), { signal });
  if (!r.ok) throw new Error('streets ' + r.status);
  return r.json();
}

/** Where buildings go, as plain boxes. Pure, so it is tested without a screen. */
export function planBuildings(ways, heightAt, { max = 420, reach = 620 } = {}) {
  const rand = rng(77), CELL = 24, paved = new Map(), taken = new Map(), key = (x, z) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
  const put = (m, k, v) => { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); };
  const near = (m, x, z, f) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const v of m.get(key(x + i * CELL, z + j * CELL)) || []) if (f(v)) return true; return false; };
  const spots = [];
  for (const [kind, , line] of ways) {
    const half = WIDTH[kind] / 2; let next = 12;
    for (let i = 0; i + 3 < line.length; i += 2) {
      const ax = line[i], az = line[i + 1], dx = line[i + 2] - ax, dz = line[i + 3] - az, len = Math.hypot(dx, dz); if (len < 0.1) continue;
      for (let d = 0; d <= len; d += 3) { const x = ax + dx * d / len, z = az + dz * d / len; put(paved, key(x, z), [x, z, half]); }
      for (; next < len; next += 20) for (const s of [-1, 1]) spots.push([ax + dx * next / len, az + dz * next / len, -dz / len * s, dx / len * s, half]);
      next -= len;
    }
  }
  spots.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
  const out = [];
  for (const [sx, sz, nx, nz, half] of spots) {
    if (out.length >= max) break; if (Math.hypot(sx, sz) > reach) continue;
    const w = 9 + rand() * 6, d = 9 + rand() * 6, off = half + 2.5 + (Math.abs(nx) * w + Math.abs(nz) * d) / 2, x = sx + nx * off, z = sz + nz * off;
    if (near(paved, x, z, ([px, pz, h]) => Math.abs(px - x) < w / 2 + h + 1 && Math.abs(pz - z) < d / 2 + h + 1)) continue;
    if (near(taken, x, z, (b) => Math.abs(b.x - x) < (b.w + w) / 2 + 1.5 && Math.abs(b.z - z) < (b.d + d) / 2 + 1.5)) continue;
    const g = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => heightAt(x + i * w / 2, z + j * d / 2)), floors = 1 + Math.floor(rand() * rand() * 6 + (Math.hypot(x, z) < 220 ? rand() * 2 : 0));
    const b = { x, z, w, d, low: Math.min(...g), topY: Math.max(...g) + floors * 3.3, paint: Math.floor(rand() * WALLS.length) };
    Object.assign(b, { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 }); put(taken, key(x, z), b); out.push(b);
  }
  return out;
}

function facade() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { g.fillStyle = '#2b3742'; g.fillRect(12 + i * 40, 10 + j * 42, 22, 24); g.fillStyle = '#8fa6b5'; g.fillRect(14 + i * 40, 12 + j * 42, 9, 20); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** data: a street file. Returns { group, boxes, roads, points } */
export function buildCity(data, heightAt) {
  const group = new THREE.Group(), pos = [], idx = [], roads = [], points = [];
  for (const [kind, , line] of data.ways) {
    const half = WIDTH[kind] / 2, pts = [];
    for (let i = 0; i + 3 < line.length; i += 2) { const len = Math.hypot(line[i + 2] - line[i], line[i + 3] - line[i + 1]), n = Math.max(1, Math.ceil(len / 10)); for (let k = i ? 1 : 0; k <= n; k++) pts.push([line[i] + (line[i + 2] - line[i]) * k / n, line[i + 1] + (line[i + 3] - line[i + 1]) * k / n]); }
    const base = pos.length / 3;
    pts.forEach(([x, z], i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * half, nz = (b[0] - a[0]) / l * half;
      for (const s of [1, -1]) pos.push(x + nx * s, heightAt(x + nx * s, z + nz * s) + 0.07, z + nz * s);
      if (i) { const q = base + i * 2; idx.push(q - 2, q, q - 1, q - 1, q, q + 1); }
      if (Math.hypot(x, z) < 160 && i % 3 === 0) points.push(new THREE.Vector3(x, heightAt(x, z), z));
    });
    roads.push(pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1).map(([x, z]) => new THREE.Vector3(x, 0, z)));
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const street = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x4a4744, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); street.receiveShadow = true; group.add(street);
  const boxes = planBuildings(data.ways, heightAt), side = new THREE.MeshStandardMaterial({ map: facade(), roughness: 0.9 }), top = new THREE.MeshStandardMaterial({ color: 0xb8b0a4, roughness: 1 });
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), [side, side, top, top, side, side], Math.max(1, boxes.length)), m = new THREE.Matrix4(), c = new THREE.Color();
  mesh.count = boxes.length; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  boxes.forEach((b, i) => { const h = b.topY - b.low + 1; m.makeScale(b.w, h, b.d).setPosition(b.x, b.topY - h / 2, b.z); mesh.setMatrixAt(i, m); mesh.setColorAt(i, c.setHex(WALLS[b.paint])); }); group.add(mesh);
  group.userData.dispose = () => { geo.dispose(); street.material.dispose(); mesh.geometry.dispose(); side.map.dispose(); side.dispose(); top.dispose(); mesh.dispose(); };
  return { group, boxes, roads, points };
}
