/**
 * Accurate ground from the air: real aerial imagery under the jet, at true position.
 * Source: USGS The National Map "USGSImageryOnly" tile service (U.S. government imagery, public domain;
 * credited on screen). Web-Mercator tiles are placed by converting each tile's corner GPS to our
 * flight-world metres with the same geo() every vehicle uses, so roads, rivers, towns and fields under
 * you are where they really are. Several detail rings stream around the camera; finer rings sit on top.
 * Tiles are draped over the real terrain (geo-terrain.js): each is a grid whose heights come from the
 * elevation tiles and is re-fitted when finer elevation arrives. Until (or unless) the photo loads, a tile
 * shows a farmland texture, so the ground is never missing.
 */
import * as THREE from './three.module.js';
import { geo, toLonLat } from './estates-data.js';

export const IMAGERY_URL = 'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}';
export const IMAGERY_CREDIT = 'Imagery: USGS The National Map';
const tileX = (lon, z) => Math.floor((lon + 180) / 360 * 2 ** z);
const tileY = (lat, z) => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z); };
const lonOf = (x, z) => x / 2 ** z * 360 - 180;
const latOf = (y, z) => { const n = Math.PI - 2 * Math.PI * y / 2 ** z; return 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))); };
/** Tile corners in world metres (NW, NE, SW, SE). */
export function tileCorners(x, y, z) {
  const w = lonOf(x, z), e = lonOf(x + 1, z), n = latOf(y, z), s = latOf(y + 1, z);
  return [geo(w, n), geo(e, n), geo(w, s), geo(e, s)];
}

/** Where tile x/y/z sits inside its ancestor at zoom pz: the ancestor's address and the UV window to show. */
export function tileCrop(x, y, z, pz) {
  const n = 2 ** (z - pz), px = Math.floor(x / n), py = Math.floor(y / n);
  return { x: px, y: py, repeat: 1 / n, u: (x - px * n) / n, v: 1 - (y - py * n + 1) / n };
}

// zoom, ring radius in tiles, height (finer on top), only when the camera is below this height AGL (m)
const LEVELS = [
  { z: 9, r: 2, y: -0.40, below: Infinity },
  { z: 11, r: 2, y: -0.30, below: 20000 },
  { z: 13, r: 2, y: -0.20, below: 6000 },
  { z: 15, r: 2, y: -0.10, below: 1500 },
  { z: 16, r: 1, y: -0.05, below: 300 }, // the service has no photos past z16
];

const SEG = 16;
export class ImageryGround {
  constructor(scene, opts = {}) {
    this.scene = scene; this.url = opts.url || IMAGERY_URL; this.tiles = new Map(); this.loader = new THREE.TextureLoader(); this.loader.setCrossOrigin('anonymous');
    this.failures = 0; this.loaded = 0; this.t = 0; this.enabled = opts.enabled !== false; this.maxAniso = opts.anisotropy || 4;
    this.terrain = opts.terrain || null; this.fallback = opts.fallback || null; // farmland texture while the photo loads
  }
  /** Re-fit a tile's grid to the terrain. */
  drape(t) {
    const pos = t.mesh.geometry.attributes.position, c = t.corners, y0 = t.lv.y;
    for (let j = 0; j <= SEG; j++) for (let i = 0; i <= SEG; i++) {
      const u = i / SEG, v = j / SEG, k = j * (SEG + 1) + i;
      const x = (c[0].x * (1 - u) + c[1].x * u) * (1 - v) + (c[2].x * (1 - u) + c[3].x * u) * v;
      const z = (c[0].z * (1 - u) + c[1].z * u) * (1 - v) + (c[2].z * (1 - u) + c[3].z * u) * v;
      pos.setXYZ(k, x, (this.terrain ? this.terrain.height(x, z) : 0) + y0, z);
    }
    pos.needsUpdate = true; t.mesh.geometry.computeVertexNormals(); t.mesh.geometry.computeBoundingSphere(); t.ver = this.terrain ? this.terrain.version : 0;
  }
  key(x, y, z) { return `${z}/${x}/${y}`; }
  make(x, y, z, lv) {
    const g = new THREE.BufferGeometry(), n = (SEG + 1) * (SEG + 1), uv = [], idx = [];
    for (let j = 0; j <= SEG; j++) for (let i = 0; i <= SEG; i++) uv.push(i / SEG, 1 - j / SEG);
    for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) { const a = j * (SEG + 1) + i, b = a + 1, c = a + SEG + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: this.fallback, roughness: 1, polygonOffset: true, polygonOffsetFactor: -lv.z, polygonOffsetUnits: -lv.z });
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = -10 + lv.z; m.visible = !!this.fallback || !this.enabled;
    const t = { mesh: m, z, used: 0, lv, corners: tileCorners(x, y, z), ver: -1, retired: false, ownedTexture: null };
    this.drape(t);
    // A photo the service doesn't have is cut from the next coarser one, so farmland never covers a real photo.
    const load = (pz) => {
      if (t.retired) return;
      const c = tileCrop(x, y, z, pz);
      this.loader.load(this.url.replace('{z}', pz).replace('{y}', c.y).replace('{x}', c.x), (tex) => {
        // An evicted tile no longer owns a material or a pending photo.
        if (t.retired) { tex.dispose(); return; }
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = this.maxAniso; tex.generateMipmaps = true;
        tex.repeat.set(c.repeat, c.repeat); tex.offset.set(c.u, c.v);
        t.ownedTexture = tex; mat.map = tex; mat.needsUpdate = true; m.visible = true; this.loaded++;
      }, undefined, () => { if (t.retired) return; this.failures++; if (pz > z - 3 && pz > LEVELS[0].z) load(pz - 1); });
    };
    if (this.enabled) load(z);
    this.scene.add(m); return t;
  }
  /** Call ~every frame with the camera's world position and height above ground. */
  update(dt, camX, camZ, agl) {
    if (!this.enabled && !this.fallback) return; this.t += dt; if (this.t < 0.5) return; this.t = 0;
    const { lon, lat } = toLonLat(camX, camZ), frame = (this.frame = (this.frame || 0) + 1);
    for (const lv of LEVELS) {
      if (agl > lv.below) continue;
      const cx = tileX(lon, lv.z), cy = tileY(lat, lv.z);
      for (let dy = -lv.r; dy <= lv.r; dy++) for (let dx = -lv.r; dx <= lv.r; dx++) {
        const k = this.key(cx + dx, cy + dy, lv.z); let t = this.tiles.get(k);
        if (!t) { if (this.failures > 40 && this.loaded === 0 && !this.fallback) continue; t = this.make(cx + dx, cy + dy, lv.z, lv); this.tiles.set(k, t); }
        else if (this.terrain && t.ver !== this.terrain.version) this.drape(t);
        t.used = frame;
      }
    }
    for (const [k, t] of this.tiles) if (frame - t.used > 6) { t.retired = true; this.scene.remove(t.mesh); t.mesh.geometry.dispose(); t.ownedTexture?.dispose(); t.mesh.material.dispose(); this.tiles.delete(k); }
  }
  get status() { return this.loaded ? `imagery ${this.loaded}` : this.failures > 40 ? 'imagery offline' : !this.enabled ? 'no imagery' : 'imagery…'; }
}
