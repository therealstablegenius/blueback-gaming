/**
 * The 3rd District tab in Kansas City 3D: the district's outline drawn on the ground as a red line you can see from the
 * air, a small map you can tap to travel, places inside the line, whether you are in it right now, and the campaign film.
 */
import * as THREE from './three.module.js';
import { DISTRICTS } from './kc-grid.js';
import { RING, inThird, outline, DISTRICT_SOURCE } from './kc-district.js';
import { THIRD_TOUR } from './kc-third-tour.js';
import { loadPack, mediaUrl } from './bb-campaign.js';

const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x !== undefined) n.textContent = x; return n; };
const LON = RING.map((p) => p[0]), LAT = RING.map((p) => p[1]), BOX = { w: Math.min(...LON), e: Math.max(...LON), s: Math.min(...LAT), n: Math.max(...LAT) }, PAD = 12, K = Math.cos(39.065 * Math.PI / 180);

export class DistrictPanel {
  constructor(host, { scene, geo, ground, go, where, base, low }) {
    Object.assign(this, { host, geo, ground, go, where, base }); this.open = false; this.age = 9; this.pts = outline((lat, lon) => geo.toMeters(lat, lon), low ? 90 : 45); this.line(scene); this.build(); host.hidden = true;
  }
  /** A low wall of light along the boundary; its foot follows the hills once they have loaded. */
  line(scene) {
    const n = this.pts.length, pos = new Float32Array(n * 6), idx = []; this.y = new Float32Array(n).fill(NaN); for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(i * 2, j * 2, i * 2 + 1, i * 2 + 1, j * 2, j * 2 + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
    this.wall = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff2a36, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })); this.wall.frustumCulled = false; this.wall.renderOrder = 3; this.wall.visible = false; scene.add(this.wall);
  }
  lay() { const a = this.wall.geometry.attributes.position, b = this.base(); let last = b; this.pts.forEach((p, i) => { const y = this.ground(p.x, p.z); if (y !== null) this.y[i] = y; last = Number.isNaN(this.y[i]) ? last : this.y[i]; a.setXYZ(i * 2, p.x, last - 2, p.z); a.setXYZ(i * 2 + 1, p.x, last + 16, p.z); }); a.needsUpdate = true; }
  update(dt) { if (!this.wall.visible) return; this.age += dt; if (this.age > 1.5) { this.age = 0; this.lay(); } }
  build() {
    const head = el('div', 'th-h'); head.append(el('b', '', '3rd District')); this.state = el('span', '', ''); this.state.setAttribute('role', 'status'); const x = el('button', '', '\u00d7'); x.type = 'button'; x.setAttribute('aria-label', 'Close the 3rd District tab'); x.addEventListener('click', () => this.show(false)); head.append(this.state, x);
    this.map = el('canvas'); this.map.width = 600; this.map.height = Math.round(600 * (BOX.n - BOX.s) / ((BOX.e - BOX.w) * K)); this.map.setAttribute('role', 'img'); this.map.setAttribute('aria-label', 'Map of the 3rd District. Tap a spot to go there, or use the buttons below.');
    this.map.addEventListener('click', (e) => { const r = this.map.getBoundingClientRect(), p = this.from((e.clientX - r.left) / r.width * this.map.width, (e.clientY - r.top) / r.height * this.map.height); this.go(p.lat, p.lon, inThird(p.lat, p.lon) ? 'A spot in the 3rd District' : 'A spot just outside the 3rd District'); });
    const line = el('button', '', 'Hide the boundary line'); line.type = 'button'; line.addEventListener('click', () => { this.wall.visible = !this.wall.visible; line.textContent = this.wall.visible ? 'Hide the boundary line' : 'Show the boundary line'; }); this.lineB = line;
    const list = el('div', 'th-p'); for (const d of DISTRICTS.filter((q) => inThird(q.lat, q.lon))) { const b = el('button', '', d.name); b.type = 'button'; b.addEventListener('click', () => this.go(d.lat, d.lon, d.name)); list.append(b); }
    const tour = el('div','th-tour'), status=el('p','','Explore '+THIRD_TOUR.length+' existing map stops inside the district. Stop-by-stop visits, not turn-by-turn navigation.');status.setAttribute('role','status');
    let index=-1,busy=false;const previous=el('button','','Previous stop'),next=el('button','','Start district tour'),source=el('a'),attribution=el('a','','© OpenStreetMap contributors');attribution.target='_blank';attribution.rel='noopener noreferrer';attribution.hidden=true;source.target='_blank';source.rel='noopener noreferrer';source.hidden=true;source.textContent='Official stop information';previous.disabled=true;
    const visit=async i=>{if(busy||i<0||i>=THIRD_TOUR.length)return;busy=true;index=i;previous.disabled=next.disabled=true;const d=THIRD_TOUR[i];status.textContent='Stop '+(i+1)+' of '+THIRD_TOUR.length+' · '+d.name;source.hidden=!d.source;if(d.source)source.href=d.source;else source.removeAttribute('href');attribution.hidden=!d.attribution;if(d.attribution)attribution.href=d.attribution;else attribution.removeAttribute('href');try{await this.go(d.lat,d.lon,d.name);}finally{busy=false;previous.disabled=i===0;next.disabled=i===THIRD_TOUR.length-1;next.textContent='Next stop';}};
    previous.type=next.type='button';previous.addEventListener('click',()=>visit(index-1));next.addEventListener('click',()=>visit(index+1));tour.append(status,previous,next,source,attribution);
    this.film = el('div', 'th-f'); this.host.append(head, this.map, line, el('h3', '', '3rd District tour'), tour, el('h3', '', 'Go to'), list, this.film, el('small', '', 'Boundary: ' + DISTRICT_SOURCE + ', simplified. For an address near the line, check with the City.')); this.draw();
    loadPack().then((p) => { if (!p.on || !p.film) return; const v = el('video'); v.controls = true; v.preload = 'none'; v.playsInline = true; v.src = mediaUrl(p.film.file); v.poster = mediaUrl(p.film.poster); const a = el('a', '', 'HowardRiceFor3rd.com'); a.href = p.link; a.target = '_blank'; a.rel = 'noopener'; this.film.append(el('h3', '', p.film.title), v, a, el('small', '', p.paidFor)); this.video = v; });
  }
  to(lat, lon) { const W = this.map.width - PAD * 2, H = this.map.height - PAD * 2; return [PAD + (lon - BOX.w) / (BOX.e - BOX.w) * W, PAD + (BOX.n - lat) / (BOX.n - BOX.s) * H]; }
  from(x, y) { const W = this.map.width - PAD * 2, H = this.map.height - PAD * 2; return { lon: BOX.w + (x - PAD) / W * (BOX.e - BOX.w), lat: BOX.n - (y - PAD) / H * (BOX.n - BOX.s) }; }
  draw() {
    const c = this.map.getContext('2d'), path = (l, shut) => { c.beginPath(); l.forEach(([lon, lat], i) => c[i ? 'lineTo' : 'moveTo'](...this.to(lat, lon))); if (shut) c.closePath(); }; c.fillStyle = '#0a0f19'; c.fillRect(0, 0, this.map.width, this.map.height); path(RING, true); c.fillStyle = '#7d1420'; c.fill();
    path(RING, true); c.strokeStyle = '#ff4a55'; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke(); c.font = '600 21px system-ui, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left';
    const put = []; for (const d of DISTRICTS.filter((q) => inThird(q.lat, q.lon)).sort((a, b) => b.lat - a.lat)) { const [x, y] = this.to(d.lat, d.lon); let ty = y; for (const p of put) if (Math.abs(p.x - x) < 190 && ty - p.y < 25) ty = p.y + 25; put.push({ x, y: ty }); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.lineWidth = 5; c.strokeStyle = '#4d0c14'; c.strokeText(d.name, x + 11, ty); c.fillText(d.name, x + 11, ty); }
    if (this.at) { const [x, y] = this.to(this.at.lat, this.at.lon); if (x > 0 && y > 0 && x < this.map.width && y < this.map.height) { c.fillStyle = '#f5b942'; c.strokeStyle = '#14100a'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 10, 0, 7); c.fill(); c.stroke(); } }
  }
  /** Called a few times a second with where you are. */
  locate(lat, lon) { if (!this.open) return; const moved = !this.at || Math.abs(this.at.lat - lat) + Math.abs(this.at.lon - lon) > 0.0002; if (!moved) return; this.at = { lat, lon }; const t = inThird(lat, lon) ? 'You\u2019re in it' : 'You\u2019re outside it'; if (this.state.textContent !== t) this.state.textContent = t; this.draw(); }
  show(on = !this.open) { if (on === this.open) return; this.open = on; this.host.hidden = !on; this.wall.visible = on; this.lineB.textContent = 'Hide the boundary line'; if (on) { this.age = 0; this.lay(); const w = this.where(); this.at = null; this.locate(w.lat, w.lon); } else this.video?.pause(); this.onShow?.(on); }
}
