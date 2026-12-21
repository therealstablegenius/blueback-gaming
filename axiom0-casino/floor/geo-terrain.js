/**
 * Missouri as it really is: elevation from public terrain tiles (AWS Open Data "Terrain Tiles", Terrarium
 * encoding; in the U.S. built from USGS 3DEP elevation), sampled by GPS. Everything that touches the ground —
 * the jet's wheels and terrain warning, walkers, horses, mounted police, the aerial imagery, landmarks and
 * towns — asks height(x, z). Each estate sits on a levelled pad at its real elevation, blended into the
 * hills around it. Offline or blocked: the ground stays flat at field elevation and everything still works.
 *
 * World height y = metres above MSL0 (field elevation), so a river valley at 150 m MSL is y ≈ −94.
 */
import { toLonLat, MSL0 } from './estates-data.js';

export const TERRAIN_URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
export const TERRAIN_CREDIT = 'Elevation: USGS 3DEP via AWS Terrain Tiles';
const tX = (lon, z) => (lon + 180) / 360 * 2 ** z;
const tY = (lat, z) => { const r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z; };
/** Terrarium: elevation metres = (R × 256 + G + B / 256) − 32768 */
export const decodeTerrarium = (r, g, b) => r * 256 + g + b / 256 - 32768;

export class Terrain {
  constructor(opts = {}) {
    this.url = opts.url || TERRAIN_URL; this.enabled = opts.enabled !== false;
    this.tiles = new Map(); this.pending = new Map(); this.version = 0; this.failures = 0; this.pads = []; this.listeners = [];
    this.zooms = [12, 10];  // detail near the ground, coverage for the whole state
  }
  /** A level pad (estate, runway) at its real elevation, blended into the land over `blend` metres. */
  addPad(x, z, radius, blend = 600) { const p = { x, z, r: radius, blend, h: null }; this.pads.push(p); this.refreshPad(p); return p; }
  refreshPad(p) { const h = this.raw(p.x, p.z); if (h !== null) p.h = h; }
  onChange(fn) { this.listeners.push(fn); }

  key(z, x, y) { return `${z}/${x}/${y}`; }
  /** Load the tile covering (lon, lat) at zoom z. Resolves true when ready. */
  load(lon, lat, z) {
    if (!this.enabled) return Promise.resolve(false);
    const x = Math.floor(tX(lon, z)), y = Math.floor(tY(lat, z)), k = this.key(z, x, y);
    if (this.tiles.has(k)) return Promise.resolve(true);
    if (this.pending.has(k)) return this.pending.get(k);
    const pr = new Promise((res) => {
      const img = new Image(); img.crossOrigin = 'anonymous'; img.decoding = 'async';
      img.onload = () => {
        try {
          const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d', { willReadFrequently: true });
          g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, 256, 256).data, h = new Float32Array(256 * 256);
          for (let i = 0; i < h.length; i++) h[i] = decodeTerrarium(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
          this.tiles.set(k, { z, x, y, h }); this.version++;
          for (const p of this.pads) if (p.h === null) this.refreshPad(p);
          for (const fn of this.listeners) fn(k);
          res(true);
        } catch { this.failures++; res(false); }
        this.pending.delete(k);
      };
      img.onerror = () => { this.failures++; this.pending.delete(k); res(false); };
      img.src = this.url.replace('{z}', z).replace('{x}', x).replace('{y}', y);
    });
    this.pending.set(k, pr); return pr;
  }
  /** Keep the tiles around a point loaded (call every second or so). */
  around(x, z, rings = 1) {
    if (!this.enabled || (this.failures > 30 && !this.tiles.size)) return;
    const { lon, lat } = toLonLat(x, z);
    for (const zz of this.zooms) {
      const cx = Math.floor(tX(lon, zz)), cy = Math.floor(tY(lat, zz));
      for (let dy = -rings; dy <= rings; dy++) for (let dx = -rings; dx <= rings; dx++) {
        const k = this.key(zz, cx + dx, cy + dy); if (this.tiles.has(k) || this.pending.has(k)) continue;
        // load by tile centre
        const n = 2 ** zz, tlon = (cx + dx + 0.5) / n * 360 - 180, tl = Math.PI - 2 * Math.PI * (cy + dy + 0.5) / n, tlat = 180 / Math.PI * Math.atan(0.5 * (Math.exp(tl) - Math.exp(-tl)));
        this.load(tlon, tlat, zz);
      }
    }
  }
  /** Elevation MSL (m) from the finest loaded tile, bilinear; null if none covers the point. */
  elevation(lon, lat) {
    for (const z of this.zooms) {
      const fx = tX(lon, z), fy = tY(lat, z), x = Math.floor(fx), y = Math.floor(fy), t = this.tiles.get(this.key(z, x, y));
      if (!t) continue;
      const px = Math.min(254.999, Math.max(0, (fx - x) * 256 - 0.5)), py = Math.min(254.999, Math.max(0, (fy - y) * 256 - 0.5));
      const i = Math.floor(px), j = Math.floor(py), u = px - i, v = py - j, h = t.h;
      const a = h[j * 256 + i], b = h[j * 256 + i + 1], c = h[(j + 1) * 256 + i], d = h[(j + 1) * 256 + i + 1];
      return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
    }
    return null;
  }
  /** World height without pads (y above MSL0), or null. */
  raw(x, z) { const { lon, lat } = toLonLat(x, z), e = this.elevation(lon, lat); return e === null ? null : e - MSL0; }
  /** World ground height at (x, z): real land, levelled under every estate. Falls back to 0 (flat). */
  height(x, z) {
    let h = this.raw(x, z); if (h === null) h = 0;
    for (const p of this.pads) {
      if (p.h === null) continue;
      const d = Math.hypot(x - p.x, z - p.z); if (d > p.r + p.blend) continue;
      const w = d <= p.r ? 1 : 1 - (d - p.r) / p.blend, s = w * w * (3 - 2 * w);
      h = h * (1 - s) + p.h * s;
    }
    return h;
  }
  padHeight(p) { return p.h ?? 0; }
  get status() { return this.tiles.size ? `terrain ${this.tiles.size}` : this.failures > 30 ? 'flat' : 'terrain…'; }
}
