/** Original Blueback vault surface kit. Procedural, no purchased assets or runtime
 * network dependency. Linear radiance probe approximates an interior light rig;
 * it is not a captured room reflection, light transport, or real-time GI. */
import * as THREE from './three.module.js';

const wrap = (x, n) => ((x % n) + n) % n;
const smooth = (a, b, t) => THREE.MathUtils.smoothstep(t, a, b);
const hash = (x, y) => {
  let h = Math.imul(x + 37, 374761393) + Math.imul(y + 91, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

// Every texel uses wrapped coordinates, so both normal and roughness derivatives
// match their repeats. Surface values are independent of gameplay randomness
// (Three.js still generates its normal object UUIDs during allocation).
export function heistSurfaceMaps(kind, size, repeat) {
  const heights = new Float32Array(size * size);
  const rough = new Uint8Array(size * size * 4);
  const normal = new Uint8Array(rough.length);
  const cells = kind === 'floor' ? 8 : 4;
  const side = size / cells;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, r = i * 4;
    const u = x % side, v = y % side;
    const edge = Math.min(u, v, side - 1 - u, side - 1 - v);
    const grain = hash(x, y);
    let height, value;
    if (kind === 'floor') {
      const inset = smooth(0, Math.max(1.3, side * .055), edge);
      // Grout is slightly recessed and more diffuse than honed stone.
      height = inset * .55 + grain * .025;
      value = .74 - .35 * inset + .065 * grain;
    } else if (kind === 'deposit') {
      const raised = smooth(1.5, 3.5, edge);
      // Recessed panel gaps, a shallow bevel and a fine horizontal grain.
      height = raised * .55 + .023 * hash(Math.floor(x / 6), y);
      value = .63 - .18 * raised + .08 * grain;
    } else {
      // Brushed steel: fine elongated, irregular micro-grooves.
      height = .009 * hash(Math.floor(x / 8), y) + .003 * grain;
      value = .42 + .13 * hash(Math.floor(x / 8), y);
    }
    heights[i] = height;
    rough[r] = rough[r + 1] = rough[r + 2] = Math.round(value * 255); rough[r + 3] = 255;
  }
  const at = (x, y) => heights[wrap(y, size) * size + wrap(x, size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    const dx = (at(x - 1, y) - at(x + 1, y)) * 1.5;
    const dy = (at(x, y - 1) - at(x, y + 1)) * 1.5;
    const len = Math.hypot(dx, dy, 1);
    normal[i] = Math.round((dx / len * .5 + .5) * 255);
    normal[i + 1] = Math.round((dy / len * .5 + .5) * 255);
    normal[i + 2] = Math.round((1 / len * .5 + .5) * 255); normal[i + 3] = 255;
  }
  const texture = data => {
    const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat); t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true; return t;
  };
  return { normalMap: texture(normal), roughnessMap: texture(rough) };
}

// Compact half-float equirectangular light rig, filtered once into PMREM.
// Broad walls and strip luminaires, not an image of a real or proprietary room.
export function heistInteriorProbe(renderer, low = false) {
  const w = low ? 128 : 256, h = w / 2;
  const data = new Uint16Array(w * h * 4);
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const phi = (px + .5) / w * Math.PI * 2;
    const theta = (1 - (py + .5) / h) * Math.PI;
    const y = Math.cos(theta), x = Math.sin(theta) * Math.cos(phi), z = Math.sin(theta) * Math.sin(phi);
    const ceiling = smooth(.32, .90, y);
    const strip = smooth(.35, .62, y) * (1 - smooth(.10, .22, Math.abs(x))) * smooth(.18, .42, Math.abs(z));
    const wall = (1 - smooth(.05, .45, Math.abs(y))) * smooth(.72, .98, Math.abs(x));
    const ambient = .07 + .19 * ceiling + .08 * wall;
    const k = (py * w + px) * 4;
    data[k] = THREE.DataUtils.toHalfFloat(ambient * 1.04 + 4.5 * strip);
    data[k + 1] = THREE.DataUtils.toHalfFloat(ambient + 4.35 * strip);
    data[k + 2] = THREE.DataUtils.toHalfFloat(ambient * .93 + 4.1 * strip);
    data[k + 3] = THREE.DataUtils.toHalfFloat(1);
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.LinearSRGBColorSpace;
  tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(renderer);
  try { return pm.fromEquirectangular(tex); }
  finally { tex.dispose(); pm.dispose(); }
}

/** Lathed chamfered face within the original door radius and thickness. */
export function heistDoorGeometry(radius) {
  const s = .065, d = .45;
  return new THREE.LatheGeometry([
    [0, -d], [radius - s, -d], [radius, -d + s], [radius, d - s], [radius - s, d], [0, d],
  ].map(([x, y]) => new THREE.Vector2(x, y)), 48);
}

/** Shared tapered cast ingot, inside the original bar dimensions.
 * 12 triangles: the visual silhouette without the costly extruded bevel.
 */
const INGOT_HEIGHT_M = .12;
const PALLET_TOP_M = .144;

export function heistIngotGeometry() {
  const g = new THREE.BoxGeometry(.34, INGOT_HEIGHT_M, .18);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > 0) { p.setX(i, p.getX(i) * .8); p.setZ(i, p.getZ(i) * .8); }
  }
  p.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

/** Original unbranded stringer pallet; shared, indexed geometry in metre space.
 *  The floor is local y=0. The five deck boards contact the three full-length
 *  stringers, and both ingot rows are seated on the support surface below.
 *  No new textures, materials, animation or physics/collision objects.
 */
export function heistPalletGeometry() {
  const deck = .026, runner = PALLET_TOP_M - deck;
  const positions = [], normals = [], uv = [], indices = [];
  function add(w, h, d, x, y, z) {
    const part = new THREE.BoxGeometry(w, h, d);
    part.translate(x, y, z);
    const offset = positions.length / 3;
    positions.push(...part.attributes.position.array);
    normals.push(...part.attributes.normal.array);
    uv.push(...part.attributes.uv.array);
    for (const i of part.index.array) indices.push(offset + i);
    part.dispose();
  }
  for (const x of [-.54, 0, .54]) add(.12, runner, 1, x, runner / 2, 0);
  for (let i = -2; i <= 2; i++) add(1.4, deck, .19, 0, runner + deck / 2, i * .2025);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/** Contact height of each existing visual ingot layer. */
export const heistIngotCenterY = layer => PALLET_TOP_M + INGOT_HEIGHT_M * (layer + .5);
