/**
 * Accurate ground from the air: real aerial imagery under the jet, at true position.
 * Source: USGS The National Map "USGSImageryOnly" tile service (U.S. government imagery, public domain;
 * credited on screen). Web-Mercator tiles are placed by converting each tile's corner GPS to our
 * flight-world metres with the same geo() every vehicle uses, so roads, rivers, towns and fields under
 * you are where they really are. Several detail rings stream around the camera; finer rings sit on top.
 * If imagery can't load (offline, blocked), the farmland base stays visible underneath.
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

// zoom, ring radius in tiles, height (finer on top), only when the camera is below this height AGL (m)
const LEVELS = [
  { z: 9, r: 2, y: -0.40, below: Infinity },
  { z: 11, r: 2, y: -0.30, below: 20000 },
  { z: 13, r: 2, y: -0.20, below: 6000 },
  { z: 15, r: 2, y: -0.10, below: 1500 },
  { z: 17, r: 1, y: -0.05, below: 300 },
];

export class ImageryGround {
  constructor(scene, opts = {}) {
    this.scene = scene; this.url = opts.url || IMAGERY_URL; this.tiles = new Map(); this.loader = new THREE.TextureLoader(); this.loader.setCrossOrigin('anonymous');
    this.failures = 0; this.loaded = 0; this.t = 0; this.enabled = opts.enabled !== false; this.maxAniso = opts.anisotropy || 4;
  }
  key(x, y, z) { return `${z}/${x}/${y}`; }
  make(x, y, z, lv) {
    const [nw, ne, sw, se] = tileCorners(x, y, z), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([nw.x, lv.y, nw.z, ne.x, lv.y, ne.z, sw.x, lv.y, sw.z, se.x, lv.y, se.z], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
    g.setIndex([0, 2, 1, 1, 2, 3]); g.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0, depthWrite: true, polygonOffset: true, polygonOffsetFactor: -lv.z, polygonOffsetUnits: -lv.z });
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = -10 + lv.z; m.visible = false;
    const t = { mesh: m, z, used: 0 };
    this.loader.load(this.url.replace('{z}', z).replace('{y}', y).replace('{x}', x), (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = this.maxAniso; tex.generateMipmaps = true;
      mat.map = tex; mat.opacity = 1; mat.transparent = false; mat.needsUpdate = true; m.visible = true; this.loaded++;
    }, undefined, () => { this.failures++; });
    this.scene.add(m); return t;
  }
  /** Call ~every frame with the camera's world position and height above ground. */
  update(dt, camX, camZ, agl) {
    if (!this.enabled) return; this.t += dt; if (this.t < 0.5) return; this.t = 0;
    const { lon, lat } = toLonLat(camX, camZ), frame = (this.frame = (this.frame || 0) + 1);
    for (const lv of LEVELS) {
      if (agl > lv.below) continue;
      const cx = tileX(lon, lv.z), cy = tileY(lat, lv.z);
      for (let dy = -lv.r; dy <= lv.r; dy++) for (let dx = -lv.r; dx <= lv.r; dx++) {
        const k = this.key(cx + dx, cy + dy, lv.z); let t = this.tiles.get(k);
        if (!t) { if (this.failures > 40 && this.loaded === 0) continue; t = this.make(cx + dx, cy + dy, lv.z, lv); this.tiles.set(k, t); }
        t.used = frame;
      }
    }
    for (const [k, t] of this.tiles) if (frame - t.used > 6) { this.scene.remove(t.mesh); t.mesh.geometry.dispose(); t.mesh.material.map?.dispose(); t.mesh.material.dispose(); this.tiles.delete(k); }
  }
  get status() { return this.loaded ? `${this.loaded} tiles` : this.failures > 40 ? 'offline' : 'loading'; }
}
