/**
 * The live Kansas City, in Three.js: loads the squares around a point, builds them, and takes them down behind you.
 * Used by Truth Ave (flat streets, collisions) and by the 3D city map (real hills). Data and honesty notes: kc-grid.js.
 */
import * as THREE from './three.module.js';
import { TileStore, buildGeometry, tileAt, ringTiles, inCore, nearestOnStreets, streetCorners, hundredBlock, DISTRICTS, findPlace, onGrid } from './kc-grid.js';
export { DISTRICTS, findPlace, tileAt, inCore, onGrid };
export const KC_CREDIT = 'Streets: U.S. Census Bureau TIGER · Buildings: FEMA / ORNL USA Structures (CC BY 4.0) · Addresses: U.S. DOT National Address Database';
export const triangulate = (p) => THREE.ShapeUtils.triangulateShape(p.map((v) => new THREE.Vector2(v.x, v.z)), []);

/** Small sash windows for houses, shop-size panes for the rest; lit at night. World-space, so nothing stretches. */
export function windowed(mat, night, { w = 2.6, h = 2.9, base = 0.9, lap = false } = {}) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uNight = night;
    sh.vertexShader = 'varying vec3 kP; varying vec3 kN;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n kP=(modelMatrix*vec4(transformed,1.)).xyz; kN=normalize(mat3(modelMatrix)*objectNormal);');
    sh.fragmentShader = 'uniform float uNight; varying vec3 kP; varying vec3 kN; float kH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
 float kG=0.,kL=0.; if(abs(kN.y)<.5){ vec2 t=normalize(vec2(-kN.z,kN.x)); vec2 uv=vec2(dot(kP.xz,t)/${w.toFixed(2)},(kP.y-${base.toFixed(2)})/${h.toFixed(2)}); vec2 c=floor(uv),f=fract(uv);
 float fr=step(.27,f.x)*step(f.x,.73)*step(.2,f.y)*step(f.y,.8); kG=step(.32,f.x)*step(f.x,.68)*step(.25,f.y)*step(f.y,.75)*step(0.,uv.y); fr*=step(0.,uv.y);
 ${lap ? 'diffuseColor.rgb*=.9+.1*step(.14,fract(kP.y*5.));' : ''}
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78),fr); float bar=step(.485,f.x)*step(f.x,.515)+step(.49,f.y)*step(f.y,.515); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.06,.08),kG*(1.-min(1.,bar))); kL=step(.55,kH(c+floor(kP.xz/40.)));}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.12,kG);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(1.,.72,.38)*kG*kL*uNight*.55;');
  };
  mat.customProgramCacheKey = () => 'kc-win-' + w + h + base + lap;
  return mat;
}
/** A lamp lens: a soft warm glow by day, bright after dark. */
export function glow(mat, night) {
  mat.onBeforeCompile = (sh) => { sh.uniforms.uNight = night; sh.fragmentShader = 'uniform float uNight;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1., .78, .46) * (.15 + 2.6 * uNight);'); };
  mat.customProgramCacheKey = () => 'kc-lamp'; return mat;
}
export function kcMaterials(night, own = {}) {
  const std = (color, roughness = 0.88, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02, ...more });
  return { road: std(0x2b2e34), walk: std(0x85888d), line: new THREE.MeshBasicMaterial({ color: 0xd9a441 }), white: std(0xe8eaec),
    siding: windowed(std(0xffffff, 0.8, { vertexColors: true }), night, { lap: true }), roof: std(0xffffff, 0.92, { vertexColors: true }), trim: std(0xffffff, 0.9, { vertexColors: true }), flat: std(0xffffff, 0.95, { vertexColors: true }),
    brick: windowed(std(0x7a4636), night), leaf: std(0xffffff, 0.9, { vertexColors: true }), pole: std(0x3d434b, 0.45, { metalness: 0.6 }), lamp: glow(new THREE.MeshStandardMaterial({ color: 0xfff1d6, roughness: 0.4 }), night), stone: windowed(std(0x9a948a), night, { w: 3.4, h: 3.6 }), glass: windowed(std(0x4a5d70, 0.35, { metalness: 0.35 }), night, { w: 2.2, h: 3.7 }), ...own };
}
function mesh(layer, mat, uv) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(layer.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(layer.nor, 3));
  if (mat.vertexColors) g.setAttribute('color', new THREE.Float32BufferAttribute(layer.col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv || new Float32Array(layer.pos.length / 3 * 2), 2)); g.computeBoundingSphere();
  return new THREE.Mesh(g, mat);
}

export class LiveCity {
  /**
   * geo: makeGeodesic(...). skip(c, r): squares whose geometry already exists (their addresses still load).
   * onTile(tile)/offTile(tile): the game adds and removes roads and collisions. prepare(tile): async work first (hills).
   */
  constructor(parent, geo, { materials, ring = 2, skip = () => false, onTile, offTile, prepare, shadows = false, detail = true, step, lift, omit, store, surfaceUV, mapFoliage, options = () => null } = {}) {
    this.options = options; Object.assign(this, { geo, materials, ring, skip, onTile, offTile, prepare, shadows, detail, step, lift, omit, surfaceUV, mapFoliage });
    this.group = new THREE.Group(); this.group.name = 'KC_LIVE_DISTRICTS'; parent.add(this.group);
    this.store = store || new TileStore((lat, lon) => geo.toMeters(lat, lon), { keep: (2 * ring + 1) ** 2 * 3 });
    this.live = new Map(); this.want = new Map(); this.ready = []; this.at = null; this.count = { buildings: 0, addresses: 0, streets: 0 };
  }
  tileOf(x, z) { const g = this.geo.toLatLon(x, z); return tileAt(g.lat, g.lon); }
  /** Change the streaming radius live (Perf pass, 2026-12-28: Fly carries a wider
   *  window than the ground modes, so its speed-scaled look-ahead fits inside it).
   *  Raises the tile cache alongside so the bigger window cannot thrash it, and
   *  forces the next update() to re-plan the window around the player. */
  setRing(n) { if (n === this.ring) return; this.ring = n; const keep = (2 * n + 1) ** 2 * 3; if (this.store.keep < keep) this.store.keep = keep; this.recheck = 0; }
  /** Call every frame. Builds at most one square a frame, so driving stays smooth. */
  update(x, z) {
    const t = this.tileOf(x, z), k = t.c + ',' + t.r, now = performance.now();
    if (k !== this.at || now > (this.recheck || 0)) {
      this.at = k; this.recheck = now + 5000; this.want = new Map(ringTiles(t.c, t.r, this.ring).map((q) => [q.c + ',' + q.r, q]));
      this.store.focus(t.c, t.r, this.ring + 1);
      for (const [key, e] of this.live) { const [c, r] = key.split(',').map(Number); if (Math.max(Math.abs(c - t.c), Math.abs(r - t.r)) > this.ring + 1) this.drop(key, e); }
      for (const [key, q] of this.want) if (!this.live.has(key)) this.store.load(q.c, q.r).then(async (tile) => { if (tile && this.prepare && !tile.prepared) { await this.prepare(tile); tile.prepared = true; } if (tile && !this.live.has(key) && !this.ready.includes(tile)) this.ready.push(tile); });
      // Half-built squares (Issue #729): the usable partial geometry stays on
      // screen, but a bounded, coalesced backoff retry asks the store again -
      // and only a complete copy may replace what is already standing.
      for (const [key, e] of this.live) {
        if (!e.partial || e.retrying || !this.want.has(key) || now < (e.retryAt || 0) || (e.tries || 0) >= 8) continue;
        e.retrying = true; e.tries = (e.tries || 0) + 1; e.retryAt = now + Math.min(60000 * 2 ** e.tries, 960000);
        const [c, r] = key.split(',').map(Number);
        this.store.load(c, r).then(async (tile) => {
          e.retrying = false;
          if (this.live.get(key) !== e) return; // dropped or replaced while we fetched
          if (!tile || tile.missing.length) { if (tile) { this.store.tiles.delete(key); this.store.rest.set(key, Date.now() + Math.max(30000, e.retryAt - performance.now())); } return; } // still half a square: keep what stands, ask again at the next backoff
          if (this.prepare && !tile.prepared) { await this.prepare(tile); tile.prepared = true; }
          if (this.live.get(key) !== e || !this.want.has(key)) return;
          if (!this.ready.includes(tile)) this.ready.push(tile);
        });
      }
    }
    while (this.ready.length) { const tile = this.ready.shift(), key = tile.c + ',' + tile.r; if (!this.want.has(key)) continue; const cur = this.live.get(key); if (cur) { if (!cur.partial || tile.missing.length) continue; this.replace(tile, key); } else this.build(tile, key); break; }
  }
  /** Build a tile's scene entry - geometry, colliders, corners - without attaching it.
   *  build() commits a fresh entry; replace() swaps one in whole. */
  assemble(tile) {
    const e = { tile, group: null };
    if (!this.skip(tile.c, tile.r)) {
      const built = buildGeometry(tile, { height: tile.height, triangulate, detail: this.detail, step: this.step, lift: this.lift, omit: this.omit, mapFoliage: this.mapFoliage, ...this.options(tile) });
      tile.colliders = built.colliders; tile.corners = streetCorners(tile.streets);
      e.group = new THREE.Group(); e.group.position.set(tile.origin.x, 0, tile.origin.z);
      for (const [k, l] of Object.entries(built.layers)) { const m = mesh(l, this.materials[k], this.surfaceUV?.(l, k, tile.origin)); const flat = k === 'road' || k === 'walk' || k === 'line' || k === 'white'; m.receiveShadow = this.shadows; m.castShadow = this.shadows && !flat; if (tile.height && flat) m.renderOrder = 1; m.userData.layer = k; e.group.add(m); }
      if (tile.ground) e.group.add(tile.ground);
      if (tile.waterMesh) e.group.add(tile.waterMesh);
    }
    return e;
  }
  /** Take an entry's meshes out of the scene and dispose them; drop() and replace() share this. */
  teardown(e) { if (e.group) { this.group.remove(e.group); e.group.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.userData.own) { o.userData.disposed = true; for(const tex of new Set([o.userData.photo,o.userData.nasa,o.material.map]))tex?.dispose(); o.userData.photo = o.userData.nasa = null; o.material.dispose(); } } }); e.tile.ground = null; e.tile.prepared = false; this.offTile?.(e.tile); } }
  build(tile, key = tile.c + ',' + tile.r) {
    const e = this.assemble(tile);
    if (e.group) { this.group.add(e.group); this.onTile?.(tile); }
    this.live.set(key, e); this.tally();
    if (tile.missing.length) { e.partial = true; e.tries = 0; e.retryAt = performance.now() + 60000; this.store.tiles.delete(key); this.store.rest.set(key, Date.now() + 60000); } // half a square: it stands for now; the bounded retry in update() asks again (#729)
  }
  /** A complete copy of a half-built square arrived: swap it in whole - new entry
   *  committed, old meshes disposed, offTile/onTile fired together - so geometry
   *  and colliders can never be a mix of the old and new copies (#729). */
  replace(tile, key = tile.c + ',' + tile.r) {
    const old = this.live.get(key); if (!old || !old.partial || tile.missing.length) return;
    const e = this.assemble(tile);
    this.live.set(key, e); this.teardown(old);
    if (e.group) { this.group.add(e.group); this.onTile?.(tile); }
    this.tally();
  }
  drop(key, e) { this.live.delete(key); this.teardown(e); this.tally(); }
  tally() { const c = this.count = { buildings: 0, addresses: 0, streets: 0 }, names = new Set(); for (const { tile } of this.live.values()) { c.buildings += tile.buildings.length; c.addresses += tile.addresses.length; for (const s of tile.streets) if (s.cls <= 3) names.add(s.name); } c.streets = names.size; }
  near(x, z, reach) { const out = [], a = this.tileOf(x - reach, z + reach), b = this.tileOf(x + reach, z - reach); for (let c = a.c; c <= b.c; c++) for (let r = a.r; r <= b.r; r++) { const e = this.live.get(c + ',' + r); if (e) out.push(e.tile); } return out; }
  addresses(x, z, r = 45) { return this.near(x, z, r).flatMap((t) => t.index.near(x, z, r)).sort((a, b) => a.d - b.d); }
  /** The street you are on, the next corner, and the closest address. */
  locate(x, z) {
    const tiles = this.near(x, z, 200), n = nearestOnStreets(tiles.flatMap((t) => t.streets), x, z), a = this.addresses(x, z)[0];
    if (!n || n.d > 40) return { street: 'OFF STREET', cross: '', address: a?.text || '' };
    let cross = '', best = 180;
    for (const t of tiles) for (const c of t.corners || []) { const d = Math.hypot(c.x - x, c.z - z); if (d < best && c.arms.some((q) => q.name === n.street.name)) { const o = c.arms.find((q) => q.name !== n.street.name); if (o) { best = d; cross = o.name.toUpperCase() + ' · ' + Math.round(d) + ' m'; } } }
    return { street: n.street.name.toUpperCase(), cross, address: a?.text || '' };
  }
  /** A safe place to stand: the middle of the nearest real street, clear of walls. Loads the square first. */
  async arrive(lat, lon) {
    const p = this.geo.toMeters(lat, lon), t = tileAt(lat, lon); let tile = await this.store.load(t.c, t.r);
    if (!tile) throw Error('That part of the map did not load. Check your connection and try again.');
    let s = nearestOnStreets(tile.streets.filter((q) => q.cls === 3 || q.cls === 2), p.x, p.z);
    if (!s) for (const q of ringTiles(t.c, t.r, 1).slice(1)) { tile = await this.store.load(q.c, q.r); s = tile && nearestOnStreets(tile.streets.filter((v) => v.cls <= 3), p.x, p.z); if (s) break; }
    return { x: s ? s.x : p.x, z: s ? s.z : p.z, yaw: s ? Math.atan2(-(p.x - s.x) || -s.dx, -(p.z - s.z) || -s.dz) : 0, along: s ? Math.atan2(s.dx, s.dz) : 0, street: s?.street.name || '' };
  }
}

/** Makes real buildings lean and ripple when amount rises above 0. Feet stay put, so walls and collisions still agree. */
export function bend(mat, u) {
  if (!mat || mat.userData.bends) return; mat.userData.bends = true; const was = mat.onBeforeCompile, key = mat.customProgramCacheKey.bind(mat);
  mat.onBeforeCompile = (sh, r) => { was?.call(mat, sh, r); sh.uniforms.uBend = u.amount; sh.uniforms.uBendT = u.time; sh.vertexShader = 'uniform float uBend; uniform float uBendT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { float bY = clamp(position.y, 0., 9.); vec3 bW = (modelMatrix * vec4(position, 1.)).xyz; transformed.xz += uBend * bY * vec2(sin(bW.y * .55 + bW.z * .06 + uBendT * 1.7), cos(bW.y * .5 + bW.x * .06 + uBendT * 1.3)) * .15; }'); };
  mat.customProgramCacheKey = () => key() + '|bend'; mat.needsUpdate = true;
}

/** Green street blades at real corners and house numbers at real address points. A fixed pool: textures never pile up. */
export class StreetFurniture {
  constructor(parent, city, { corners = 6, numbers = 18, height = () => 0 } = {}) {
    Object.assign(this, { city, height }); this.group = new THREE.Group(); parent.add(this.group); this.last = null;
    const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, t }; };
    const pole = new THREE.CylinderGeometry(0.05, 0.05, 2.7, 8), steel = new THREE.MeshStandardMaterial({ color: 0x7b848d, roughness: 0.4, metalness: 0.7 }), blade = new THREE.PlaneGeometry(1.7, 0.36);
    this.posts = Array.from({ length: corners }, () => { const g = new THREE.Group(); g.visible = false; const m = new THREE.Mesh(pole, steel); m.position.y = 1.35; g.add(m);
      const blades = [3.28, 2.89].map((y) => { const k = canvas(512, 108), b = new THREE.Group(); for (const r of [0, Math.PI]) { const f = new THREE.Mesh(blade, k.mat || (k.mat = new THREE.MeshStandardMaterial({ map: k.t, emissiveMap: k.t, emissive: 0xffffff, emissiveIntensity: 0.22, roughness: 0.5 }))); f.rotation.y = r; f.position.z = r ? -0.012 : 0.012; b.add(f); } b.position.y = y; g.add(b); return { ...k, g: b, text: '' }; });
      this.group.add(g); return { g, blades }; });
    this.plates = Array.from({ length: numbers }, () => { const k = canvas(256, 72), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: k.t, depthWrite: false })); s.scale.set(1.5, 0.42, 1); s.visible = false; this.group.add(s); return { ...k, s, text: '' }; });
  }
  update(x, z, force) {
    if (!force && this.last && Math.hypot(x - this.last.x, z - this.last.z) < 6) return; this.last = { x, z };
    const cs = this.city.near(x, z, 130).flatMap((t) => (t.corners || []).map((c) => ({ c, t, d: Math.hypot(c.x - x, c.z - z) }))).filter((q) => q.d < 130).sort((a, b) => a.d - b.d);
    this.posts.forEach((p, i) => { const q = cs[i]; p.g.visible = !!q; if (!q) return;
      const A = q.c.arms[0], B = q.c.arms.find((a) => a.name !== A.name), off = (w) => w / 2 + 1.2, px = q.c.x + A.dx * off(B.width) + B.dx * off(A.width), pz = q.c.z + A.dz * off(B.width) + B.dz * off(A.width);
      p.g.position.set(px, this.height(px, pz), pz);
      [A, B].forEach((a, k) => { const b = p.blades[k], alias = q.c.arms.find(o => o.name === a.name && o.sourceName)?.sourceName, text = a.name + '|' + (hundredBlock(q.t.index, a.name, q.c.x, q.c.z) || (alias ? hundredBlock(q.t.index, alias, q.c.x, q.c.z) : '')); b.g.rotation.y = Math.atan2(-a.dz, a.dx); if (b.text === text) return; b.text = text; this.blade(b, ...text.split('|')); }); });
    const list = this.city.addresses(x, z, 60);
    this.plates.forEach((p, i) => { const a = list[i]; p.s.visible = !!a; if (!a) return; p.s.position.set(a.x, this.height(a.x, a.z) + 2.4, a.z); const text = a.nums.length > 1 ? a.nums[0] + '–' + a.nums.at(-1) : a.nums[0]; if (p.text === text) return; p.text = text;
      const c = p.c.getContext('2d'); c.fillStyle = '#f4ecd6'; c.fillRect(0, 0, 256, 72); c.strokeStyle = '#7a5a24'; c.lineWidth = 6; c.strokeRect(3, 3, 250, 66); c.fillStyle = '#14181d'; c.font = '700 44px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 128, 38, 232); p.t.needsUpdate = true; });
  }
  blade(b, name, block) {
    const c = b.c.getContext('2d'); c.fillStyle = '#0a5c43'; c.fillRect(0, 0, 512, 108); c.strokeStyle = '#eef6f2'; c.lineWidth = 5; c.strokeRect(6, 6, 500, 96); c.fillStyle = '#fff'; c.textBaseline = 'middle';
    c.font = '700 58px "Arial Narrow", Arial, sans-serif'; c.textAlign = 'left'; c.fillText(name, 24, 57, block ? 372 : 464); if (block) { c.font = '700 30px Arial, sans-serif'; c.textAlign = 'right'; c.fillText(block, 490, 40); } b.t.needsUpdate = true;
  }
}
