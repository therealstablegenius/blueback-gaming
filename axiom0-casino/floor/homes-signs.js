/**
 * Yard signs and price tags for homes for sale, on the live Kansas City map. A small pool follows you, and nothing is fetched until the city itself is up.
 * geo: { toMeters }. road(x, z): the closest street point { x, z, d, width } or null. ground(x, z): height, or null while it loads.
 */
import * as THREE from './three.module.js';
import { loadHomes, short, money, facts, signSpot, Nearby } from './homes-core.js';

const paper = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, g: c.getContext('2d'), t }; };
const fit = (g, text, w, size, weight = 700) => { do g.font = `${weight} ${size}px system-ui, sans-serif`; while (g.measureText(text).width > w && --size > 13); g.fillText(text, 256, g.y, w); };
function paint({ g, t }, h) {
  g.fillStyle = '#f7f5ef'; g.fillRect(0, 0, 512, 320); g.fillStyle = '#0f5c4a'; g.fillRect(0, 0, 512, 92); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff'; g.y = 48; fit(g, 'FOR SALE', 480, 62, 800); g.fillStyle = '#14100a'; g.y = 144; fit(g, money(h.price), 470, 62, 800); g.y = 212; fit(g, h.address, 480, 36, 650); g.y = 268; fit(g, facts(h), 480, 28, 500); t.needsUpdate = true;
}
function paintTag({ g, t }, h) { g.clearRect(0, 0, 512, 320); g.fillStyle = '#0f5c4a'; g.strokeStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.roundRect(66, 60, 380, 150, 40); g.fill(); g.stroke(); g.beginPath(); g.moveTo(222, 208); g.lineTo(256, 262); g.lineTo(290, 208); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.y = 138; fit(g, short(h.price), 340, 92, 800); t.needsUpdate = true; }

export class HomeSigns {
  constructor(scene, { geo, road, ground, max = 12, reach = 260, when = Promise.resolve(), load = loadHomes }) {
    Object.assign(this, { road, ground, reach, index: new Nearby([]), age: 9, pool: [] });
    this.group = new THREE.Group(); this.group.name = 'HOMES_FOR_SALE'; scene.add(this.group);
    this.ready = when.then(load).then((feed) => { const homes = feed.homes.map((h) => Object.assign(h, geo.toMeters(h.lat, h.lon))); const sure = homes.filter((h) => !h.approx); this.index = new Nearby(sure); if (sure.length) this.build(Math.min(max, sure.length)); return feed; });
  }
  build(n) {
    const wood = new THREE.MeshStandardMaterial({ color: 0xf0eee8, roughness: 0.7 }), post = new THREE.BoxGeometry(0.1, 2, 0.1), arm = new THREE.BoxGeometry(1.35, 0.09, 0.09), face = new THREE.PlaneGeometry(1.12, 0.7);
    for (let i = 0; i < n; i++) {
      const g = new THREE.Group(), p = paper(512, 320), mat = new THREE.MeshStandardMaterial({ map: p.t, roughness: 0.6, emissive: 0xffffff, emissiveMap: p.t, emissiveIntensity: 0.22 }), a = new THREE.Mesh(post, wood), b = new THREE.Mesh(arm, wood), front = new THREE.Mesh(face, mat), back = new THREE.Mesh(face, mat);
      a.position.set(-0.62, 1, 0); b.position.set(0, 1.86, 0); front.position.set(0.04, 1.42, 0.025); back.position.set(0.04, 1.42, -0.025); back.rotation.y = Math.PI; g.add(a, b, front, back); g.visible = false;
      const q = paper(512, 320), tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: q.t, depthTest: false, sizeAttenuation: false, fog: false, transparent: true })); tag.center.set(0.5, 0.18); tag.scale.set(0.085, 0.053, 1); tag.renderOrder = 8; tag.visible = false; tag.userData.paper = q; this.group.add(tag);
      this.group.add(g); this.pool.push({ g, p, mat, tag, home: null });
    }
  }
  near(x, z, r) { return this.index.near(x, z, r); }
  /** showTags: price tags for looking down from above; on foot the yard signs are enough. */
  update(dt, x, z, showTags = false, reach = this.reach) {
    if (!this.pool.length) return; for (const p of this.pool) p.tag.visible = showTags && p.g.visible;
    this.age += dt; if (this.age < 0.6) return; this.age = 0; const want = this.near(x, z, reach).slice(0, this.pool.length);
    for (const p of this.pool) if (p.home && !want.includes(p.home)) { p.home = null; p.g.visible = false; p.tag.visible = false; }
    for (const h of want) {
      if (this.pool.some((p) => p.home === h)) continue; const p = this.pool.find((q) => !q.home); if (!p) break;
      const s = signSpot(h, this.road(h.x, h.z)), y = this.ground(s.x, s.z); if (y === null) continue; // that block is still loading
      p.home = h; paint(p.p, h); p.g.position.set(s.x, y, s.z); p.g.rotation.y = s.yaw; p.g.visible = true; paintTag(p.tag.userData.paper, h); p.tag.position.set(h.x, (this.ground(h.x, h.z) ?? y) + 11, h.z); p.tag.visible = showTags;
    }
  }
}
