/**
 * Every building's own real roof. Missouri photographed the whole state from the air at six inches a pixel (2023 and 2024, leaves off, free to the
 * public). When someone asks, each map square's picture around you is laid on the roofs and the ground at once, so each roof is a photograph of that very roof.
 * One picture a square, through this site's own cache; squares you leave give their memory back. Outside Missouri nothing changes.
 */
import * as THREE from './three.module.js';
import { GRID, tileSW, tileAt } from './kc-grid.js';
export const ROOF_CREDIT = 'Close-up aerial photos: MSDIS and the State of Missouri, 2023\u20132024';

/** Planar picture coordinates for points of a square: west 0 to east 1, south 0 to north 1. */
export function roofUV(pos, origin, sw, ne) { const uv = new Float32Array(pos.length / 3 * 2), w = ne.x - sw.x, d = ne.z - sw.z; for (let i = 0, j = 0; i < pos.length; i += 3, j += 2) { uv[j] = (pos[i] + origin.x - sw.x) / w; uv[j + 1] = (pos[i + 2] + origin.z - sw.z) / d; } return uv; }
/** A picture that is all one shade is a hole in the survey (Kansas, or a missing sheet), not a neighborhood. */
export function blank(data) { let lo = 255, hi = 0; for (let i = 0; i < data.length; i += 4) { const v = (data[i] + data[i + 1] + data[i + 2]) / 3; if (v < lo) lo = v; if (v > hi) hi = v; } return hi - lo < 24; }

/** Which part of its square's picture shows a place: a `metres`-wide frame around it, kept inside the picture. Fractions, y down from the north edge. */
export function frameAt(lat, lon, sw, grid, metres = 46) {
  const w = metres / (grid.dLon * 111320 * Math.cos(lat * Math.PI / 180)), h = metres / (grid.dLat * 111320), keep = (v, s) => Math.max(0, Math.min(1 - s, v - s / 2));
  return { x: keep((lon - sw.lon) / grid.dLon, w), y: keep(1 - (lat - sw.lat) / grid.dLat, h), w, h };
}
/** A photograph of one place from above, as a canvas. Asked for only when someone taps for it. */
export async function photoOf(lat, lon) {
  const t = tileAt(lat, lon), img = await RoofPhotos.prototype.fetch(t.c, t.r, 2000), f = frameAt(lat, lon, tileSW(t.c, t.r), GRID), c = document.createElement('canvas'); c.width = c.height = 480;
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(img, f.x * img.naturalWidth, f.y * img.naturalHeight, f.w * img.naturalWidth, f.h * img.naturalHeight, 0, 0, 480, 480);
  if (blank(g.getImageData(0, 0, 480, 480).data)) throw Error('blank'); return c;
}

/** The roof as we drew it, turning into its photograph. */
function photoRoof(base, map, mix) {
  const m = base.clone(); m.vertexColors = true; m.map = map; m.normalMap = m.roughnessMap = m.bumpMap = null;
  m.onBeforeCompile = (sh) => { sh.uniforms.uMix = mix; sh.fragmentShader = 'uniform float uMix;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'vec3 roofPhoto = texture2D(map, vMapUv).rgb;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, roofPhoto, uMix);'); };
  m.customProgramCacheKey = () => 'kc-roof-photo'; return m;
}

export class RoofPhotos {
  /** corners(tile): the square's south-west and north-east corners in metres. onGround(ground, texture | null): show the sharp picture on the land, or stop. */
  constructor(city, { corners, onGround, ring = 1, size = 2000, anisotropy = 4, calm = false, load = null }) { Object.assign(this, { city, corners, onGround, ring, size, anisotropy, calm, load: load || this.fetch, on: true, age: 9, open: new Map(), busy: 0, misses: 0, none: new Set() }); }
  fetch(c, r, size) { return new Promise((ok, no) => { const i = new Image(), t = setTimeout(() => { i.src = ''; no(Error('slow')); }, 30000); i.decoding = 'async'; i.onload = () => { clearTimeout(t); ok(i); }; i.onerror = () => { clearTimeout(t); no(Error('none')); }; i.src = `/api/kc/photo/${c}/${r}?w=${size}`; }); }
  show(on) { this.on = on; if (!on) for (const k of [...this.open.keys()]) this.shut(k); this.age = 9; }
  shut(k) {
    const o = this.open.get(k); this.open.delete(k); if (!o) return; o.gone = true; if (!o.tex) return;
    for (const { mesh, was, mat } of o.meshes) { if (mesh.material === mat) mesh.material = was; mat.dispose(); } if (!o.ground?.userData.disposed) this.onGround(o.ground, null); o.tex.dispose();
  }
  async start(k, e) {
    const o = { meshes: [], mix: { value: this.calm ? 1 : 0 }, ground: e.tile.ground, group: e.group }; this.open.set(k, o); this.busy++;
    try {
      const img = await this.load(e.tile.c, e.tile.r, this.size), c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, 32, 32);
      // Single pixels above, not averages: a whole neighborhood averages out to one gray.
      if (blank(g.getImageData(0, 0, 32, 32).data)) { this.none.add(k); this.open.delete(k); return; } this.misses = 0; if (o.gone || this.city.live.get(k) !== e) { this.open.delete(k); return; }
      const tex = o.tex = new THREE.Texture(img), { sw, ne } = this.corners(e.tile); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = this.anisotropy; tex.needsUpdate = true;
      for (const mesh of e.group.children) { if (!mesh.isMesh || (mesh.userData.layer !== 'roof' && mesh.userData.layer !== 'flat')) continue; const at = mesh.geometry.attributes; mesh.geometry.setAttribute('uv', new THREE.BufferAttribute(roofUV(at.position.array, e.tile.origin, sw, ne), 2)); const mat = photoRoof(mesh.material, tex, o.mix); o.meshes.push({ mesh, was: mesh.material, mat }); mesh.material = mat; }
      if (o.ground && !o.ground.userData.disposed) this.onGround(o.ground, tex);
    } catch { this.misses++; this.none.add(k); this.open.delete(k); } // the drawn roofs stay; after three misses in a row, stop asking for this visit
    finally { this.busy--; }
  }
  update(dt, x, z, high = false) {
    for (const o of this.open.values()) if (o.tex && o.mix.value < 1) o.mix.value = Math.min(1, o.mix.value + dt * 0.9);
    this.age += dt; if (this.age < 0.5) return; this.age = 0; const t = this.city.tileOf(x, z);
    for (const [k, o] of [...this.open]) { const [c, r] = k.split(',').map(Number), e = this.city.live.get(k); if (!e || e.group !== o.group || Math.max(Math.abs(c - t.c), Math.abs(r - t.r)) > this.ring + 1) this.shut(k); }
    if (!this.on || high || this.busy >= 2 || this.misses >= 3) return; let best = null, bd = 99;
    for (const [k, e] of this.city.live) { const d = Math.max(Math.abs(e.tile.c - t.c), Math.abs(e.tile.r - t.r)); if (e.group && d <= this.ring && d < bd && !this.open.has(k) && !this.none.has(k)) { best = [k, e]; bd = d; } }
    if (best) this.start(...best);
  }
}
