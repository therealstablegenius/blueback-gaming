/**
 * BLUEBACK ESTATES · FARM — the field and tractor meshes (the logic lives in estate-farm.js).
 */
import * as THREE from './three.module.js';
import { FIELD } from './estate-farm.js';

const COLORS = { fallow: '#6b8f3a', plowed: '#5a3b22', planted: '#4b3420', ready: '#d9b44a' };
const WORKED = { fallow: '#5a3b22', plowed: '#3f2a18', ready: '#8a7a3a' };
/** Field mesh with a canvas texture that shows each worked strip. */
export function buildField() {
  const W = FIELD.x1 - FIELD.x0, H = FIELD.z1 - FIELD.z0;
  const c = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  if (c) { c.width = 280; c.height = 440; }
  const tex = c ? new THREE.CanvasTexture(c) : null; if (tex) tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
  mesh.rotation.x = -Math.PI / 2; mesh.position.set((FIELD.x0 + FIELD.x1) / 2, 0.08, (FIELD.z0 + FIELD.z1) / 2); mesh.receiveShadow = true;
  // corn stalks (instanced) shown when planted (short) or ready (tall)
  const stalkGeo = new THREE.ConeGeometry(0.5, 2.4, 5); stalkGeo.translate(0, 1.2, 0);
  const n = FIELD.cols * FIELD.rows * 6, stalks = new THREE.InstancedMesh(stalkGeo, new THREE.MeshStandardMaterial({ color: 0x5f8f2a, roughness: 0.9 }), n);
  const m4 = new THREE.Matrix4(); let k = 0;
  for (let r = 0; r < FIELD.rows; r++) for (let col = 0; col < FIELD.cols; col++) for (let i = 0; i < 6; i++) {
    const x = FIELD.x0 + (col + 0.2 + (i % 3) * 0.3) * W / FIELD.cols, z = FIELD.z0 + (r + 0.3 + Math.floor(i / 3) * 0.4) * H / FIELD.rows;
    m4.makeTranslation(x, 0, z); stalks.setMatrixAt(k++, m4);
  }
  stalks.visible = false;
  const group = new THREE.Group(); group.add(mesh, stalks);
  group.userData.paint = (field) => {
    stalks.visible = field.stage === 'planted' || field.stage === 'ready';
    stalks.scale.y = field.stage === 'ready' ? 1 : 0.35; stalks.material.color.set(field.stage === 'ready' ? 0xc9a43a : 0x5f8f2a);
    if (!c) return; const x = c.getContext('2d'), cw = c.width / FIELD.cols, ch = c.height / FIELD.rows;
    x.fillStyle = COLORS[field.stage]; x.fillRect(0, 0, c.width, c.height);
    for (const cell of field.cells) { const col = cell % FIELD.cols, r = Math.floor(cell / FIELD.cols); x.fillStyle = WORKED[field.stage] || COLORS[field.stage]; x.fillRect(col * cw, (FIELD.rows - 1 - r) * ch, cw, ch); }
    x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 2; for (let i = 0; i < c.height; i += 8) { x.beginPath(); x.moveTo(0, i); x.lineTo(c.width, i); x.stroke(); }
    tex.needsUpdate = true;
  };
  return group;
}

/** A green farm tractor: big rear wheels, cab, exhaust stack, and an implement on the back (plow / seeder / header). */
export function buildTractor() {
  const g = new THREE.Group(), M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.2, ...o });
  const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; return b; };
  const green = M(0x2f7d32), yellow = M(0xf2c230), tyre = M(0x111111, { roughness: 0.9 }), glass = M(0x9fd3ff, { transparent: true, opacity: 0.45 });
  g.add(box(1.5, 1.1, 3.2, green, 0, 1.4, 0.4)); // hood + body
  g.add(box(1.7, 1.6, 1.6, glass, 0, 2.5, -0.6)); g.add(box(1.9, 0.12, 1.9, green, 0, 3.35, -0.6)); // cab
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.4, 8), M(0x333333)); stack.position.set(0.45, 2.6, 1.3); g.add(stack);
  const wheel = (r, w, x, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 18), tyre); m.rotation.z = Math.PI / 2; m.position.set(x, r, z); const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, w + 0.02, 12), yellow); hub.rotation.z = Math.PI / 2; hub.position.copy(m.position); g.add(m, hub); return m; };
  const wheels = [wheel(1.0, 0.6, -1.15, -0.8), wheel(1.0, 0.6, 1.15, -0.8), wheel(0.55, 0.35, -0.9, 1.6), wheel(0.55, 0.35, 0.9, 1.6)];
  const impl = new THREE.Group(); impl.position.set(0, 0, -2.6); g.add(impl);
  const tools = {
    plow: (() => { const t = new THREE.Group(); t.add(box(3.4, 0.2, 0.4, M(0xb03020), 0, 0.7, 0)); for (let i = -1; i <= 1; i++) t.add(box(0.15, 0.6, 0.7, M(0x888888, { metalness: 0.7 }), i * 1.1, 0.3, -0.2)); return t; })(),
    plant: (() => { const t = new THREE.Group(); t.add(box(3.6, 0.5, 0.8, yellow, 0, 0.8, 0)); for (let i = -1; i <= 1; i++) t.add(box(0.5, 0.5, 0.5, green, i * 1.2, 1.3, 0)); return t; })(),
    harvest: (() => { const t = new THREE.Group(); t.add(box(4.2, 0.6, 1.2, yellow, 0, 0.7, -0.2)); for (let i = -3; i <= 3; i++) t.add(box(0.12, 0.4, 1.2, M(0x444444), i * 0.6, 0.6, -0.9)); return t; })(),
  };
  for (const t of Object.values(tools)) { t.visible = false; impl.add(t); }
  g.userData = { wheels, tools, setTool(name) { for (const [k, t] of Object.entries(tools)) t.visible = k === name; } };
  return g;
}

/**
 * Original fictional galvanized stock tank, metres. Its envelope and the
 * estate's interaction location deliberately match the former solid block.
 * No external textures, product mesh, or real-world installation represented.
 */
export const TROUGH_SPEC = Object.freeze({
  length: 4, width: 1.2, height: 0.8, waterY: 0.70,
  wall: 0.045, corner: 0.23
});
function troughRing(length, width, radius, y, segments) {
  const points = [];
  for (let q = 0; q < 4; q++) {
    const cx = (q === 0 || q === 3 ? 1 : -1) * (length / 2 - radius);
    const cz = (q < 2 ? 1 : -1) * (width / 2 - radius);
    for (let i = 0; i <= segments; i++) {
      const angle = (q + i / segments) * Math.PI / 2;
      points.push(cx + radius * Math.cos(angle), y, cz + radius * Math.sin(angle));
    }
  }
  return points;
}
function troughGeometry(rings, segments, { bottom = false, top = false } = {}) {
  const p = [], indices = [], colors = [];
  const n = 4 * (segments + 1);
  for (const [l, w, r, y, shade = 1] of rings) {
    p.push(...troughRing(l, w, r, y, segments));
    for (let i = 0; i < n; i++) colors.push(shade, shade, shade);
  }
  for (let j = 0; j < rings.length - 1; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n;
      indices.push(a, c, d, a, d, b);
    }
  }
  function cap(j, upward) {
    const center = p.length / 3;
    p.push(0, rings[j][3], 0);
    const shade = rings[j][4] ?? 1; colors.push(shade, shade, shade);
    for (let i = 0; i < n; i++) {
      const a = j * n + i, b = j * n + (i + 1) % n;
      if (upward) indices.push(center, b, a); else indices.push(center, a, b);
    }
  }
  if (bottom) cap(0, false);
  if (top) cap(rings.length - 1, true);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices); geo.computeVertexNormals(); geo.computeBoundingBox(); geo.computeBoundingSphere();
  return geo;
}

/** Two opaque PBR draw batches. Mobile reduces only corner tessellation. */
export function buildWaterTrough({ low = false } = {}) {
  const { length: L, width: W, height: H, waterY: Y, wall: t, corner: r } = TROUGH_SPEC;
  const segments = low ? 2 : 5;
  // Grounded tapered base, gently pressed side ribs, rolled rim, inner wall
  // and sealed basin floor. Rings run from exterior bottom up and back inside.
  const rings = [
    [L-.20,W-.20,r-.04,0,.68],
    [L-.12,W-.12,r-.02,.035,.88],
    [L-.12,W-.12,r-.02,.24,.90],
    [L-.06,W-.06,r,.26,1],
    [L-.06,W-.06,r,.30,.95],
    [L-.12,W-.12,r-.02,.32,.88],
    [L-.08,W-.08,r,.49,.90],
    [L-.02,W-.02,r,.51,1],
    [L-.02,W-.02,r,.55,.95],
    [L-.08,W-.08,r,.57,.90],
    [L-.06,W-.06,r,.73,.94],
    [L,W,r,H-.035,1],
    [L-.025,W-.025,r,H,1],
    [L-2*t,W-2*t,r-t,H-.012,.94],
    [L-2*t,W-2*t,r-t,H-.045,.86],
    [L-.15,W-.15,r-.06,.30,.72],
    [L-.20,W-.20,r-.08,.09,.67]
  ];
  const shell = new THREE.Mesh(troughGeometry(rings, segments, { bottom:true, top:true }),
    new THREE.MeshStandardMaterial({ color:0x9da8a7, metalness:.48, roughness:.46, vertexColors:true }));
  shell.name = 'stock-tank-shell'; shell.castShadow = true; shell.receiveShadow = true;
  // Match the inner-wall section at Y, with a 1 mm nominal overlap so no bright
  // seam is exposed. Surface remains a separate horizontal, opaque proxy.
  const interp = (Y-.30)/(H-.045-.30);
  const waterL = THREE.MathUtils.lerp(L-.15,L-2*t,interp)+.002;
  const waterW = THREE.MathUtils.lerp(W-.15,W-2*t,interp)+.002;
  const waterR = THREE.MathUtils.lerp(r-.06,r-t,interp)+.001;
  const water = new THREE.Mesh(troughGeometry([[waterL,waterW,waterR,Y]], segments, {top:true}),
    new THREE.MeshStandardMaterial({ color:0x426f79, roughness:.19, metalness:0 }));
  water.name = 'stock-tank-water'; water.receiveShadow = true;
  const group = new THREE.Group(); group.name = 'estate-water-trough';
  group.add(shell,water);
  return group;
}
