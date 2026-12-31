/**
 * The real city in photographs: Google's Photorealistic 3D Tiles, walls and roofs and trees, standing exactly where our map stands.
 * Streamed live from Google while you look and never saved, copied or measured, which is what its terms ask. Our own city stays loaded but unseen
 * underneath, so a tap on a house still answers with our address data. Without a key, or when the day's limit is spent, the drawn city stays.
 */
import * as THREE from './three.module.js';
export const REAL_LAYER = 3;
const GEOID = -30.5; // Google measures height from an ellipsoid; around Kansas City sea level lies about 30.5 m below it
const D = Math.PI / 180;

/** Where Google's earth-centred tiles go so that (lat, lon) lands on map point (x, z): x east, y up, z south, y = 0 at `base` metres above sea level. */
export function placeEarth(ellipsoid, lat, lon, x, z, base, out = new THREE.Matrix4()) {
  ellipsoid.getEastNorthUpFrame(lat * D, lon * D, base + GEOID, out).invert(); // earth → east, north, up
  return out.premultiply(new THREE.Matrix4().set(1, 0, 0, x, 0, 0, 1, 0, 0, -1, 0, z, 0, 0, 0, 1));
}

export class RealCity {
  /** keep(): the things of ours that belong over the photographs. onChange(state): 'off' | 'loading' | 'on' | 'failed'. */
  constructor({ scene, camera, renderer, geo, base, low = false, keep, onChange, lib = () => import('./real-city.js') }) {
    Object.assign(this, { scene, camera, renderer, geo, base, low, keep, onChange, lib, state: 'off', key: null, tiles: null, at: null, since: 0 });
    this.ready = fetch('/api/kc/real').then((r) => (r.ok ? r.json() : {})).then((d) => { this.key = d.key || null; return !!this.key; }).catch(() => false);
  }
  set(state) { if (state === this.state) return; this.state = state; this.camera.layers.set(state === 'on' ? REAL_LAYER : 0); if (state === 'on') this.mark(); this.onChange(state); }
  mark() { for (const o of this.keep()) o?.traverse((q) => q.layers.enable(REAL_LAYER)); }
  get active() { return this.state === 'on'; }
  async start() {
    if (!this.key || this.state === 'on' || this.state === 'loading') return;
    this.set('loading'); this.since = 0;
    if (this.tiles) { this.tiles.group.visible = true; return; } // the visit already opened its session: showing it again costs nothing
    try {
      const L = await this.lib(), tiles = new L.TilesRenderer(), draco = new L.DRACOLoader().setDecoderPath('./draco/'), gltf = new L.GLTFLoader(tiles.manager);
      draco.setWorkerLimit(this.low ? 2 : 4); gltf.setDRACOLoader(draco); tiles.manager.addHandler(/\.(gltf|glb)$/i, gltf); this.L = L;
      tiles.registerPlugin(this.auth = new L.GoogleCloudAuthPlugin({ apiToken: this.key, autoRefreshToken: true }));
      tiles.errorTarget = this.low ? 28 : 12; tiles.lruCache.maxBytesSize = (this.low ? 180 : 500) * 2 ** 20; tiles.lruCache.minBytesSize = (this.low ? 120 : 350) * 2 ** 20;
      tiles.addEventListener('load-model', ({ scene }) => scene.traverse((o) => { o.layers.set(REAL_LAYER); for (const m of [].concat(o.material || [])) { m.toneMapped = false; m.fog = false; if (m.map) m.map.anisotropy = 4; } })); // photographs are already lit
      tiles.addEventListener('load-error', ({ tile }) => { if (!tile && this.state !== 'off') this.fail(); }); // the opening request itself: no key, no quota, no network
      tiles.group.matrixAutoUpdate = false; tiles.setCamera(this.camera); this.scene.add(tiles.group); this.tiles = tiles; this.at = null;
      if (this.state === 'off') tiles.group.visible = false;
    } catch { this.fail(); }
  }
  stop() { if (this.tiles) this.tiles.group.visible = false; this.set('off'); }
  fail() { if (this.tiles) { this.tiles.dispose(); this.tiles = null; } this.set('failed'); }
  /** The data credits of every tile on screen, gathered as Google asks. */
  words() { if (!this.tiles) return ''; const a = []; this.auth.getAttributions(a); return a.map((v) => v.value).filter(Boolean).join('; '); }
  update(dt, x, z) {
    const t = this.tiles; if (!t || (this.state !== 'on' && this.state !== 'loading')) return;
    if (!this.at || Math.hypot(x - this.at.x, z - this.at.z) > 400) { // the earth curves; our map is flat. Setting it down again under you keeps both together
      const g = this.geo.toLatLon(x, z); this.at = { x, z }; placeEarth(t.ellipsoid, g.lat, g.lon, x, z, this.base, t.group.matrix); t.group.updateMatrixWorld(true);
    }
    this.camera.updateMatrixWorld(); t.setResolutionFromRenderer(this.camera, this.renderer); t.update();
    if (this.state !== 'loading') return; this.since += dt;
    const seen = t.visibleTiles.size > 0; if (seen && (t.loadProgress === 1 || this.since > 6)) this.set('on'); else if (this.since > 45) this.fail();
  }
}
