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

/** Original fictional display-book presentation only (not account, ledger or game state).
 * Reuse the book's existing mesh, material and box geometry; BufferAttributes need
 * no extra scene object, material or geometry UUIDs and do not advance game RNG.
 */
export const DISPLAY_BOOK = Object.freeze({
  width: .9, height: .14, depth: .65, board: .018, spine: .057,
  paperDepth: .606, foreEdge: .019,
});

/** The passed mesh is the original .9 x .14 x .65 m BoxGeometry.
 * Keep the existing bounding volume, replace its one-block silhouette with the
 * cover boards, inset text block and spine, using one indexed batch.
 */
export function bindDisplayBook(mesh) {
  const { width:w, height:h, depth:d, board:b, spine:s, paperDepth:pd, foreEdge:f } = DISPLAY_BOOK;
  const geometry = mesh.geometry;
  const boxP = geometry.attributes.position, boxN = geometry.attributes.normal, boxUv = geometry.attributes.uv, boxI = geometry.index;
  const n = boxP.count, ni = boxI.count;
  const parts = [
    // width, height, depth, x, y, z, color
    [w, b, d, 0, -(h-b)/2, 0, 0x3b0a0a],
    [w-s-f, h-2*b, pd, (s-f)/2, 0, 0, 0xd8c6a2],
    [s, h-2*b, d, -(w-s)/2, 0, 0, 0x290909],
    [w, b, d, 0, (h-b)/2, 0, 0x3b0a0a],
  ];
  const positions = new Float32Array(n*3*parts.length);
  const normals = new Float32Array(positions.length), colors = new Float32Array(positions.length);
  const uvs = new Float32Array(n*2*parts.length), indices = new Uint16Array(ni*parts.length);
  const color = new THREE.Color();
  for (const [part, [pw,ph,pd,px,py,pz,hex]] of parts.entries()) {
    color.setHex(hex);
    for (let i=0;i<n;i++) {
      const a=(part*n+i)*3, uv=(part*n+i)*2;
      positions.set([boxP.getX(i)*pw/w+px, boxP.getY(i)*ph/h+py, boxP.getZ(i)*pd/d+pz], a);
      normals.set([boxN.getX(i),boxN.getY(i),boxN.getZ(i)], a);
      colors.set([color.r,color.g,color.b],a);
      uvs.set([boxUv.getX(i),boxUv.getY(i)],uv);
    }
    for (let i=0;i<ni;i++) indices[part*ni+i]=boxI.getX(i)+part*n;
  }
  geometry.clearGroups();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions,3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals,3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs,2));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors,3));
  geometry.setIndex(new THREE.BufferAttribute(indices,1));
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  mesh.material.vertexColors=true;
  mesh.material.color.setHex(0xffffff);
  mesh.material.emissive.setHex(0x120603);
  mesh.material.roughness=.78;
  mesh.material.needsUpdate=true;
  return mesh;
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
export function heistIngotGeometry() {
  const g = new THREE.BoxGeometry(.34, .12, .18);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > 0) { p.setX(i, p.getX(i) * .8); p.setZ(i, p.getZ(i) * .8); }
  }
  p.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}
