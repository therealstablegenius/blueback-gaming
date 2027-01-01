// [BUILD-COMPLETED: dedicated module split from the Africa monolith
//  (2026-12-30) so script-src 'self' authorizes it — the page CSP
//  stays strict, no inline scripts anywhere. Howard's code and data
//  are preserved verbatim inside; only import/export glue is new.]
import * as THREE from 'https://esm.sh/three@0.170.0';
import RAPIER from 'https://esm.sh/@dimforge/rapier3d-compat@0.17.3';


// =========================================================================
// 5. TERRAIN & DYNAMIC HEIGHTFIELD COLLIDER STREAMER
// =========================================================================
// [BUILD-COMPLETED: the procedural height formula, extracted verbatim
//  from buildFallbackSavannaTerrain so every ground placement in the
//  build (player ground-follow, vehicle spawns) samples the SAME
//  height the mesh was built from.]
function savannaHeightAt(x, z) {
  return (
    Math.sin(x * 0.008) * Math.cos(z * 0.008) * 9.5 +
    Math.sin(x * 0.025 + z * 0.018) * 2.2 +
    Math.max(0, (Math.hypot(x, z) - 320) * 0.06)
  );
}

function buildFallbackSavannaTerrain(scene) {
  const size = 2400;
  const segs = 140;
  const geom = new THREE.PlaneGeometry(size, size, segs, segs);
  geom.rotateX(-Math.PI / 2);
  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cGrass = new THREE.Color(0x6b7c3c);
  const cSand = new THREE.Color(0xb89758);
  const cRock = new THREE.Color(0x6e6459);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = savannaHeightAt(x, z);
    pos.setY(i, h);
    const c = h > 14 ? cRock : h > 2.5 ? cGrass : cSand;
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
  mesh.receiveShadow = true;
  const acaciaGroup = scatterAcacias(savannaHeightAt, 140, 28, 578);
  const group = new THREE.Group();
  group.add(mesh, acaciaGroup);
  // [BUILD-COMPLETED: tree positions ride on the group so the Fleet
  //  Spawner's clearance checks can avoid spawning inside a tree.]
  group.userData.treePositions = acaciaGroup.userData.treePositions;
  scene.add(group);
  return group;
}

// [BUILD-COMPLETED: Howard's acacia scatter, factored out of the
//  fallback builder so the real-terrain build scatters the same trees
//  on real heights. Same shapes, same materials, same placement rule
//  (ring 28..578 m); the height source is injected.]
function scatterAcacias(heightFn, count = 140, rMin = 28, rMax = 578) {
  const trunkGeom = new THREE.CylinderGeometry(0.25, 0.4, 4.2, 7);
  const canopyGeom = new THREE.CylinderGeometry(3.8, 1.8, 1.1, 10);
  const acaciaGroup = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3728 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4b632a });
  const treePositions = [];
  if (!count) { acaciaGroup.userData.treePositions = treePositions; return acaciaGroup; }
  // every trunk in one draw, every canopy in another
  const trunks = new THREE.InstancedMesh(trunkGeom, trunkMat, count), leaves = new THREE.InstancedMesh(canopyGeom, leafMat, count), at = new THREE.Matrix4();
  acaciaGroup.add(trunks, leaves);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const r = rMin + Math.random() * (rMax - rMin);
    const tx = Math.cos(angle) * r;
    const tz = Math.sin(angle) * r;
    const ty = heightFn(tx, tz);
    trunks.setMatrixAt(i, at.makeTranslation(tx, ty + 2.1, tz));
    leaves.setMatrixAt(i, at.makeTranslation(tx, ty + 4.4, tz));
    treePositions.push({ x: tx, z: tz });
  }
  acaciaGroup.userData.treePositions = treePositions;
  return acaciaGroup;
}

class TileHeightfieldStreamer {
  constructor({ physicsWorld, terrainGroup, chunkSize = 240, segments = 60 }) {
    this.world = physicsWorld;
    this.terrainGroup = terrainGroup;
    this.chunkSize = chunkSize;
    this.segments = segments;
    this.cellSize = chunkSize / segments;
    this.collider = null;
    this.lastCX = Infinity;
    this.lastCZ = Infinity;
    this.lastY = 0;
    this._ray = new THREE.Raycaster();
    this._down = new THREE.Vector3(0, -1, 0);
  }

  update(pos, force = false) {
    const cx = Math.floor(pos.x / (this.chunkSize * 0.4));
    const cz = Math.floor(pos.z / (this.chunkSize * 0.4));
    if (!force && cx === this.lastCX && cz === this.lastCZ) return;
    const centerX = cx * (this.chunkSize * 0.4);
    const centerZ = cz * (this.chunkSize * 0.4);
    const rows = this.segments + 1;
    const cols = this.segments + 1;
    const heights = new Float32Array(rows * cols);
    const half = this.chunkSize * 0.5;
    let hitsCount = 0;
    for (let col = 0; col < cols; col++) {
      const x = centerX - half + col * this.cellSize;
      for (let row = 0; row < rows; row++) {
        const z = centerZ - half + row * this.cellSize;
        this._ray.set(new THREE.Vector3(x, 4000, z), this._down);
        const hits = this._ray.intersectObject(this.terrainGroup, true);
        if (hits.length > 0) {
          this.lastY = hits[0].point.y;
          hitsCount++;
        }
        heights[col * rows + row] = this.lastY;
      }
    }
    if (hitsCount < rows) return;
    if (this.collider) this.world.removeCollider(this.collider, true);
    this.collider = this.world.createCollider(
      RAPIER.ColliderDesc.heightfield(
        this.segments,
        this.segments,
        heights,
        new RAPIER.Vector3(this.chunkSize, 1, this.chunkSize)
      ).setTranslation(centerX, 0, centerZ).setFriction(0.95)
    );
    this.lastCX = cx;
    this.lastCZ = cz;
  }
}

// =========================================================================
// 5B. REAL-GEOGRAPHY TERRAIN (D2, 2026-12-30) — "a 3D map like America"
// [BUILD-COMPLETED: real elevation for the playable region from the
//  public AWS/Mapzen terrarium tiles (keyless), with Esri World
//  Imagery draped as the ground texture when it loads. The live CSP
//  permits both: connect-src includes https: (tile fetches) and
//  img-src includes https: (imagery) — verified against the live
//  /africa headers before building this; the CSP is NOT relaxed.
//  Tiles are fetched as blobs and drawn from object URLs, so canvas
//  readback (elevation decode) is never CORS-tainted.
//  FAIL-SOFT BY CONSTRUCTION: loadRealTerrainTiles() is only ever
//  called in the background after the boot; any failure (network,
//  timeout, decode) resolves to null and the procedural savanna —
//  already on screen — simply stays. Nothing awaits it at boot.
//  FOLLOW-UP REPAIR (2026-12-30): the failure is no longer silent —
//  the loader retries once and reports its state + reason to the
//  panel (#terrain-status); imagery moved off the gated path into
//  _drapeImagery below. See loadRealTerrainTiles.]
// =========================================================================
const REAL_EXTENT = 1500;      // half-size of the real-terrain square (m) — 3000 m across
const REAL_GRID_N = 121;       // height samples per side
let realGrid = null;           // { n, extent, heights: Float32Array, originElev }
let realTerrainGroup = null;

function terrainHeightAt(x, z) {
  if (!realGrid) return savannaHeightAt(x, z);
  const { n, extent, heights } = realGrid;
  const fx = THREE.MathUtils.clamp(((x + extent) / (2 * extent)) * (n - 1), 0, n - 1.001);
  const fz = THREE.MathUtils.clamp(((z + extent) / (2 * extent)) * (n - 1), 0, n - 1.001);
  const ix = Math.floor(fx), iz = Math.floor(fz);
  const tx = fx - ix, tz = fz - iz;
  const i00 = iz * n + ix, i10 = i00 + 1, i01 = i00 + n, i11 = i01 + 1;
  const top = heights[i00] * (1 - tx) + heights[i10] * tx;
  const bot = heights[i01] * (1 - tx) + heights[i11] * tx;
  return top * (1 - tz) + bot * tz;
}

function isRealTerrainActive() { return !!realGrid; }
/** Back to the procedural savanna's heights. */
function dropRealTerrain() { realGrid = null; realTerrainGroup = null; }
/** How far from the middle there is ground to stand on. */
function groundLimit() { return realGrid ? REAL_EXTENT - 15 : 1185; }

const _lon2tile = (lon, z) => ((lon + 180) / 360) * Math.pow(2, z);
const _lat2tile = (lat, z) => {
  const rad = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * Math.pow(2, z);
};

async function _fetchTileImage(url, signal) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('tile fetch ' + res.status);
  const blob = await res.blob();
  return await createImageBitmap(blob);
}

// Loads a 3x3 tile mosaic at zoom z centered on (lat, lon); returns a
// sampler(px, py) over the mosaic's pixel space plus the mosaic's
// geographic pixel frame { x0, y0 } (tile-pixel coords of the mosaic's
// top-left corner, in global tile pixels at zoom z).
async function _loadMosaic(lat, lon, z, urlFor, signal) {
  const cx = Math.floor(_lon2tile(lon, z));
  const cy = Math.floor(_lat2tile(lat, z));
  const jobs = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      jobs.push(_fetchTileImage(urlFor(z, cx + dx, cy + dy), signal)
        .then((img) => ({ dx, dy, img }))
        .catch(() => ({ dx, dy, img: null })));
    }
  }
  const tiles = await Promise.all(jobs);
  if (tiles.every((t) => !t.img)) throw new Error('all tiles failed');
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S * 3; canvas.height = S * 3;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  for (const t of tiles) {
    if (t.img) ctx.drawImage(t.img, (t.dx + 1) * S, (t.dy + 1) * S);
  }
  return { canvas, ctx, x0: (cx - 1) * S, y0: (cy - 1) * S, z };
}

// [BUILD-COMPLETED — FOLLOW-UP REPAIR (2026-12-30, Finding 1): the
//  shipped loader gated the WHOLE terrain swap on one 12 s budget that
//  the satellite-imagery mosaic shared with the elevation mosaic — a
//  slow imagery fetch (or a slow link) aborted the entire build, the
//  promise resolved null, and the procedural fallback stayed with no
//  visible explanation (console.warn only). A real-browser gameplay
//  test then read the fallback as "the terrain", next to panel copy
//  implying a Google key was required. Repairs:
//   1. Elevation is the only gated path, with its own 30 s budget and
//      one automatic retry — it is keyless (public terrarium tiles,
//      CORS-verified from the page origin) and it alone decides real
//      vs fallback.
//   2. Satellite imagery loads AFTER the swap, in its own background
//      pass with its own budget, and drapes onto the live mesh when it
//      arrives; its failure changes nothing but the ground texture.
//   3. The outcome is VISIBLE: _setTerrainStatus writes the state and
//      the reason to the panel (#terrain-status), to
//      window.__terrainStatus, and to the boot diagnostics. A fallback
//      is named as a fallback, with the failure that caused it.]
function _setTerrainStatus(state, detail) {
  window.__terrainStatus = { state, detail, at: new Date().toISOString() };
  const el = document.getElementById('terrain-status');
  if (el) {
    el.textContent = 'Terrain: ' + detail;
    el.style.color = state === 'real' ? '#68d391' : state === 'fallback' ? '#fc8181' : '#e6b85c';
  }
  if (window.__bootMark) window.__bootMark('terrain status [' + state + ']: ' + detail);
}

// [2027-01-01, country picker: name, trees and current() are new. current() goes
//  false when the player has already picked somewhere else, so a slow download
//  for the last place can never replace the ground of this one.]
async function loadRealTerrainTiles({ lat, lon, name = 'Serengeti', trees = 170, current = () => true, timeoutMs = 30000 } = {}) {
  _setTerrainStatus('loading', name + ': loading real elevation (keyless public tiles)…');
  let lastErr = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    if (!current()) return null;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const group = await Promise.race([
        _buildRealTerrain(lat, lon, ctrl.signal, { name, trees, current }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('real terrain timeout after ' + timeoutMs + ' ms')), timeoutMs + 500))
      ]);
      clearTimeout(timer);
      return group;
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
      console.warn('[Africa] Real terrain attempt ' + attempt + ' failed.', err);
      if (attempt === 1) await new Promise((r) => setTimeout(r, 3000));
    }
  }
  if (!current()) return null;
  const reason = lastErr && lastErr.message ? lastErr.message : String(lastErr);
  _setTerrainStatus('fallback',
    'PROCEDURAL FALLBACK — real elevation tiles failed (' + reason + '). ' +
    'The base 3D terrain is keyless; no Google API key is required for it. ' +
    'Reload to retry.');
  if (window.__bootError) window.__bootError('real terrain unavailable: ' + reason);
  return null;
}

async function _buildRealTerrain(lat0, lon0, signal, { name, trees: treeCount, current }) {
  const mLat = 111132.92;
  const mLon = 111412.84 * Math.cos(THREE.MathUtils.degToRad(lat0));
  const EZ = 14; // elevation zoom (~9.5 m/px at the equator)
  const elev = await _loadMosaic(lat0, lon0, EZ,
    (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`, signal);
  if (!current()) return null;
  const ectx = elev.ctx;
  const eimg = ectx.getImageData(0, 0, elev.canvas.width, elev.canvas.height).data;
  const sampleElev = (lat, lon) => {
    const gx = _lon2tile(lon, EZ) * 256 - elev.x0;
    const gy = _lat2tile(lat, EZ) * 256 - elev.y0;
    const ix = THREE.MathUtils.clamp(Math.round(gx), 0, elev.canvas.width - 1);
    const iy = THREE.MathUtils.clamp(Math.round(gy), 0, elev.canvas.height - 1);
    const o = (iy * elev.canvas.width + ix) * 4;
    return Math.max(0, eimg[o] * 256 + eimg[o + 1] + eimg[o + 2] / 256 - 32768); // the sea is flat: no walking down the ocean floor
  };
  const originElev = sampleElev(lat0, lon0);
  // Height grid over the playable square, relative to the spawn origin
  // so the world stays near y = 0 (true local relief, no exaggeration).
  const n = REAL_GRID_N, extent = REAL_EXTENT;
  const heights = new Float32Array(n * n);
  let minH = Infinity, maxH = -Infinity;
  for (let iz = 0; iz < n; iz++) {
    for (let ix = 0; ix < n; ix++) {
      const x = -extent + (ix / (n - 1)) * 2 * extent;
      const z = -extent + (iz / (n - 1)) * 2 * extent;
      const la = lat0 - z / mLat;
      const lo = lon0 + x / mLon;
      const h = sampleElev(la, lo) - originElev;
      heights[iz * n + ix] = h;
      if (h < minH) minH = h;
      if (h > maxH) maxH = h;
    }
  }
  realGrid = { n, extent, heights, originElev };
  // [BUILD-COMPLETED — FOLLOW-UP REPAIR (2026-12-30, Finding 1): the
  //  satellite imagery is NO LONGER awaited here. It loads in its own
  //  background pass (_drapeImagery, own budget) once this build has
  //  returned and the swap has gone live, and drapes onto the mesh
  //  when it arrives. The mesh always starts on elevation-band vertex
  //  colors, so the ground is fully real (shape + heights) from the
  //  moment of the swap; imagery only enriches its texture.]
  // Mesh from the same grid terrainHeightAt() samples.
  const geom = new THREE.PlaneGeometry(extent * 2, extent * 2, n - 1, n - 1);
  geom.rotateX(-Math.PI / 2);
  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cGrass = new THREE.Color(0x6b7c3c);
  const cSand = new THREE.Color(0xb89758);
  const cRock = new THREE.Color(0x6e6459);
  const span = Math.max(12, maxH - minH);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = terrainHeightAt(x, z);
    pos.setY(i, h);
    const t = THREE.MathUtils.clamp((h - minH) / span, 0, 1);
    const c = t > 0.72 ? cRock : t > 0.3 ? cGrass : cSand;
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
  mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.add(mesh);
  const trees = scatterAcacias(terrainHeightAt, treeCount, 28, 1400);
  group.add(trees);
  group.userData.treePositions = trees.userData.treePositions;
  group.userData.isRealTerrain = true;
  group.userData.hasImagery = false;
  realTerrainGroup = group;
  if (window.__bootMark) window.__bootMark('real terrain built (relief ' + Math.round(span) + ' m, imagery pending)');
  _setTerrainStatus('real', 'REAL — ' + name + ' elevation from public tiles (relief ' + Math.round(span) + ' m, keyless). Satellite imagery loading…');
  // Background drape — never awaited, never gates the swap.
  _drapeImagery(lat0, lon0, mLat, mLon, extent, mesh, group, name, current);
  return group;
}

// [BUILD-COMPLETED — FOLLOW-UP REPAIR (2026-12-30, Finding 1): the
//  Esri World Imagery drape as its own pass. Own AbortController and
//  30 s budget; on success the live mesh's material gains the cropped
//  satellite texture and the status line says so; on failure the
//  status line names it and the elevation colors simply stay.]
async function _drapeImagery(lat0, lon0, mLat, mLon, extent, mesh, group, name, current) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  try {
    const IZ = 15;
    const img = await _loadMosaic(lat0, lon0, IZ,
      (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`, ctrl.signal);
    if (!current()) return;
    const latN = lat0 + extent / mLat, latS = lat0 - extent / mLat;
    const lonW = lon0 - extent / mLon, lonE = lon0 + extent / mLon;
    const px0 = _lon2tile(lonW, IZ) * 256 - img.x0, px1 = _lon2tile(lonE, IZ) * 256 - img.x0;
    const py0 = _lat2tile(latN, IZ) * 256 - img.y0, py1 = _lat2tile(latS, IZ) * 256 - img.y0;
    const crop = document.createElement('canvas');
    crop.width = 1024; crop.height = 1024;
    crop.getContext('2d').drawImage(img.canvas, px0, py0, px1 - px0, py1 - py0, 0, 0, 1024, 1024);
    const texture = new THREE.CanvasTexture(crop);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    mesh.material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.95 });
    group.userData.hasImagery = true;
    if (window.__bootMark) window.__bootMark('satellite imagery draped on real terrain');
    _setTerrainStatus('real', 'REAL — ' + name + ' elevation from public tiles (keyless), satellite imagery on.');
  } catch (imgErr) {
    if (!current()) return;
    console.warn('[Africa] Satellite imagery unavailable; elevation colors carry the ground.', imgErr);
    if (window.__bootMark) window.__bootMark('satellite imagery failed: ' + (imgErr && imgErr.message ? imgErr.message : imgErr));
    _setTerrainStatus('real', 'REAL — ' + name + ' elevation from public tiles (keyless). Satellite imagery unavailable this session — elevation colors shown.');
  } finally {
    clearTimeout(timer);
  }
}

export { buildFallbackSavannaTerrain, TileHeightfieldStreamer, savannaHeightAt, terrainHeightAt, loadRealTerrainTiles, isRealTerrainActive, dropRealTerrain, groundLimit };

// [BUILD-COMPLETED: per-module load breadcrumb]
if (window.__bootMark) window.__bootMark('module loaded: terrain.js');
