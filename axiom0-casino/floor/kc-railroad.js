/**
 * The Railroad: drive a train on the real track under the living map, with a live rail map.
 * Track, junctions, crossings: Federal Railroad Administration data. Other trains, signal places and dispatching are this game's simulation, never real traffic.
 */
import * as THREE from './three.module.js';
import { CELL, G, MPH, NET_NAME, SPACING, STATIONS, TRAINS, ADHESION, DEPOTS, trainsServing, STREETCAR, STREETCAR_STOPS, MEMBER_CAPACITY, BOOKING_KEY, bookedMembers, runFull, RailNet, RailPath, TrainSim, aspects, signalsOn, stations } from './kc-rail-core.js';
import { RollingStock, Puffs, signalMast, crossingSet, switchStand, nameBoard, departuresBoard, platformPiece, cabFrame } from './kc-rail-stock.js';
import { Riders } from './kc-rail-luxury.js';
import { Aboard, PLANS, FLOOR, NIGHT } from './kc-rail-people.js';
import { onGrid, tileAt } from './kc-grid.js';
import { RailSound } from './kc-rail-sound.js';

const FT = 3.28084, MILE = 1609.344, PAINT = { diesel: 0x1c4fa0, express: 0xf0f2f4, coach: 0xc4cad1, well: 0x9a3a2a, boxcar: 0x7a3b2a, hopper: 0xa8a59c, tankcar: 0x23262b, parlor: 0x16284f, suite: 0x16284f, diner: 0x16284f, cafe: 0x2a4a7f, party: 0x16284f, lounge: 0x16284f, wellness: 0x16284f, crew: 0x16284f, p42: 0xf0f2f4, streetcar: 0xdfe3e6 }, CRATES = [0x9a3a2a, 0x2d6a4f, 0xc77f2a, 0x5b6470, 0x1c4fa0];
const ASPECT = ['Stop', 'Approach', 'Clear'], VIEWS = ['Chase', 'Cab', 'Trackside', 'Overhead', 'Aboard'], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cellAt = (lat, lon) => { const t = tileAt(lat, lon); return { x: Math.floor(t.c / CELL), y: Math.floor(t.r / CELL) }; };
const cellServed = (x, y) => { for (let c = 0; c < CELL; c++) for (let r = 0; r < CELL; r++) if (onGrid(x * CELL + c, y * CELL + r)) return true; return false; };
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k === 'on' ? Object.entries(v).forEach(([n, f]) => e.addEventListener(n, f)) : k in e && k !== 'style' ? e[k] = v : e.setAttribute(k, v); e.append(...kids); return e; };
const button = (text, label, run, o = {}) => el('button', { type: 'button', textContent: text, ariaLabel: label || text, on: { click: run }, ...o });

/** One train on the line: its route, where its front is, and its cars. */
class Train {
  constructor(path, s, cars, color) { this.path = path; this.s = s; this.v = 0; this.cars = cars; this.length = cars.reduce((a, c) => a + c.L, 0); this.color = color; this.rolled = 0; this.near = []; }
  get tail() { return this.s - this.length; }
}


/** The KC Streetcar's own line: a path along the real Main Street alignment through the 19 real stops
 * (STREETCAR_STOPS in kc-rail-core.js), resampled with the same spline the rail network uses. It speaks
 * just enough of the RailPath interface for the train machinery: no junctions, one track, 25 mph. */
class StreetcarLine {
  constructor(geo, ground) {
    const pts = STREETCAR_STOPS.map((q) => geo.toMeters(q.lat, q.lon)), st = stations(pts);
    Object.assign(this, { X: st.X, Z: st.Z, n: st.n, ds: st.ds, L: st.L, ground, edge: null });
    this.arc = { net: 'T', L: st.L, crossings: [], tracks: 1, owner: 'KC Streetcar Authority', sub: 'Main Street', listed: 0 };
    this.segs = [{ arc: this.arc, s0: 0 }];
    this.stops = STREETCAR_STOPS.map((q, i) => ({ ...q, s: this.nearestS(pts[i]) }));
  }
  nearestS(p) { let b = 0, bd = Infinity; for (let i = 0; i <= this.n; i++) { const d = Math.hypot(this.X[i] - p.x, this.Z[i] - p.z); if (d < bd) { bd = d; b = i; } } return b * this.ds; }
  get end() { return this.L; } get start() { return 0; }
  at(s) {
    s = clamp(s, 0, this.L); const t = s / this.ds, i = Math.min(this.n - 1, Math.floor(t)), u = t - i, x = this.X[i] + (this.X[i + 1] - this.X[i]) * u, z = this.Z[i] + (this.Z[i + 1] - this.Z[i]) * u, dx = this.X[i + 1] - this.X[i], dz = this.Z[i + 1] - this.Z[i], L = Math.hypot(dx, dz) || 1, g = this.ground ? this.ground(x, z) : null;
    return { x, z, y: (g ?? 0) + 0.45, dx: dx / L, dz: dz / L, rise: 0, curve: 0, arc: this.arc, s, dir: 1 };
  }
  extend() { return true; } extendBack() { return true; } trim() {} junctions() { return []; } limit() { return { mph: 25, listed: false }; }
}

/** A station's depot, fully built (Howard, 2027-01-02): every station in STATIONS gets one, from DEPOTS in
 * kc-rail-core.js. Local frame: the group is anchored behind the platform, +x away from the track, +z back
 * along it, so the open front (x = 0) faces the platform. Hall with door gaps in the front wall, a furnished
 * waiting room inside \u2014 benches, a ticket and member desk (the in-world face of the MEMBERS-tab booking: the
 * same store and rules, read by the panel and the tab alike), a departures board listing the trains that stop
 * here (trainsServing; no times, because the railroad runs no timetable) \u2014 a canopy over the platform, and
 * for the five main stations a grander hall with wings, a trainshed and restroom signs. Kansas City's hall
 * carries a clock tower, after Union Station's massing; form only, no architectural claims. */
function buildDepot(q) {
  const spec = DEPOTS[q.id] || DEPOTS.kc, { l, d, h } = spec.hall, g = new THREE.Group(); g.userData.depot = spec.tier;
  const std = (color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness });
  const M = { stone: std(0x8a7a63, 0.95), roof: std(0x2a2c2f, 0.8), wood: std(0x6b4022), darkwood: std(0x3f2615), cream: std(0xe9dcc3), floor: std(0x3a3f47, 1), steel: std(0x8b9097, 0.4), glow: new THREE.MeshBasicMaterial({ color: 0xffdf9e }) };
  const box = (m, x, y, z, sx, sy, sz, rz = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); b.position.set(x, y, z); if (rz) b.rotation.z = rz; g.add(b); return b; };
  box(M.floor, d / 2, 0.06, 0, d + 1.4, 0.12, l + 1.4); // the hall floor
  box(M.stone, d, h / 2, 0, 0.35, h, l); box(M.stone, d / 2, h / 2, -l / 2, d, h, 0.35); box(M.stone, d / 2, h / 2, l / 2, d, h, 0.35); // back and end walls
  const gaps = [-l / 5, l / 5], edges = [-l / 2, gaps[0] - 0.95, gaps[0] + 0.95, gaps[1] - 0.95, gaps[1] + 0.95, l / 2]; // the front wall, with two door gaps onto the platform
  for (let i = 0; i < edges.length; i += 2) box(M.stone, 0, h / 2, (edges[i] + edges[i + 1]) / 2, 0.35, h, edges[i + 1] - edges[i]);
  for (const gz of gaps) box(M.stone, 0, (2.6 + h) / 2, gz, 0.35, h - 2.6, 1.9); // lintels over the doors
  box(M.roof, d / 2, h + 0.18, 0, d + 1.8, 0.36, l + 1.8); // the roof
  if (spec.main) { box(M.stone, d / 2, h + 1.15, 0, d * 0.45, 1.95, l * 0.52); box(M.roof, d / 2, h + 2.3, 0, d * 0.56, 0.32, l * 0.6); // a raised clerestory
    for (const s of [-1, 1]) { box(M.stone, d * 0.32, h * 0.3, s * (l / 2 + l * 0.17), d * 0.64, h * 0.6, l * 0.34); box(M.roof, d * 0.32, h * 0.63, s * (l / 2 + l * 0.17), d * 0.72, 0.28, l * 0.38); } } // wings
  if (q.id === 'kc') { box(M.stone, d - 2.2, (h + 6) / 2, -l / 2 + 2.2, 4.4, h + 6, 4.4); box(M.roof, d - 2.2, h + 6.3, -l / 2 + 2.2, 5.4, 0.55, 5.4); box(M.glow, d - 4.45, h + 4.1, -l / 2 + 2.2, 0.08, 1.15, 1.15); } // Union Station's clock tower, in massing only
  box(M.roof, -2.55, 3.12, 0, 5.7, 0.12, l * 0.92, 0.07); for (const z of [-l * 0.4, 0, l * 0.4]) box(M.steel, -5.1, 1.5, z, 0.14, 3.0, 0.14); // the platform canopy and its poles
  if (spec.trainshed) { box(M.roof, -4.4, 5.65, 0, 9.4, 0.14, l * 1.06, 0.045); for (const z of [-l * 0.45, -l * 0.15, l * 0.15, l * 0.45]) box(M.steel, -8.7, 2.75, z, 0.16, 5.5, 0.16); } // a trainshed over the platform at the main stations
  const bench = (x, z) => { box(M.wood, x, 0.5, z, 0.55, 0.09, 1.9); box(M.wood, x + 0.26, 0.78, z, 0.09, 0.62, 1.9); box(M.darkwood, x, 0.24, z, 0.45, 0.48, 1.7); };
  for (const bx of spec.main ? [2.3, 4.9] : [2.4]) for (let z = -l * 0.33; z <= l * 0.33; z += 3.3) bench(bx, z); // bench rows facing the doors
  box(M.darkwood, d - 1.5, 0.55, 0, 1.1, 1.1, 4.8); box(M.wood, d - 1.5, 1.14, 0, 1.3, 0.08, 5.1); // the ticket and member desk
  const sign = nameBoard('MEMBERS \u00b7 TICKETS'); sign.scale.setScalar(0.45); sign.position.set(d - 2.15, 1.95, 0); sign.rotation.y = -Math.PI / 2; g.add(sign);
  const board = departuresBoard(q.name.toUpperCase(), trainsServing(q.id).map((k) => TRAINS[k].name.toUpperCase())); board.position.set(d - 0.3, Math.min(h * 0.58, h - 1.9), 0); board.rotation.y = -Math.PI / 2; g.add(board); // the departures board, on the back wall
  if (spec.main) for (const s of [-1, 1]) { const r = nameBoard('RESTROOMS'); r.scale.setScalar(0.3); r.position.set(d - 0.3, 2.2, s * l * 0.32); r.rotation.y = -Math.PI / 2; g.add(r); }
  const name = nameBoard(q.name.toUpperCase()); name.scale.setScalar(1.35); name.position.set(-0.3, h * 0.8, 0); name.rotation.y = -Math.PI / 2; g.add(name); // the station's name over the doors
  for (let z = -l * 0.38; z <= l * 0.38; z += l * 0.19) box(M.glow, d / 2, h - 0.3, z, 0.5, 0.07, 0.9); box(M.glow, -0.5, 3.32, 0, 0.3, 0.06, l * 0.8); // hall lights, and a lit strip under the canopy edge
  return g;
}

export class Railroad {
  constructor(scene, { geo, ground, heights, camera, low = false, say = () => {}, goTo, enter, leave, weather = () => 'clear', dusk = () => 0, fetcher = (u) => fetch(u) }) {
    Object.assign(this, { scene, geo, ground, heights, camera, low, say, goTo, enter, leave, weather, dusk, fetcher });
    this.net = new RailNet((lat, lon) => geo.toMeters(lat, lon), (arc, end) => this.ready(arc, end)); this.cells = new Map(); this.active = false; this.riding = false; this.player = null; this.others = []; this.view = 0;
    this.group = new THREE.Group(); this.group.name = 'railroad'; scene.add(this.group); this.stock = null; this.chunks = new Map(); this.signals = new Map(); this.gates = new Map(); this.stops = new Map(); this.switches = new Map(); this.score = null; this.ptc = true; this.tick = 0; this.slow = 0; this.clock = 0; this.M = new THREE.Matrix4(); this.sound = new RailSound();
    this.sc = null; this.scHint = '';
    document.addEventListener('keydown', (e) => { if (e.code === 'KeyV' && !this.riding && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) this.tryBoardStreetcar(); });
    this.book = { miles: 0, stops: 0 }; try { Object.assign(this.book, JSON.parse(localStorage.getItem('kc-railroad-book') || '{}')); } catch { /* no storage here */ }
    this.ui();
  }
  /* ---------- track loading ---------- */
  ready(arc, end) { const i = end ? arc.n : 0, g = this.geo.toLatLon(arc.X[i], arc.Z[i]), c = cellAt(g.lat, g.lon); if (!cellServed(c.x, c.y)) return true; if (!this.net.cells.has(c.x + ',' + c.y)) return false; const node = this.net.nodes.get(end ? arc.b : arc.a); return !node || node.ends.every((e) => e.arc.Y); }
  stream(x, z) {
    const g = this.geo.toLatLon(x, z), c = cellAt(g.lat, g.lon), now = Date.now(), want = []; this.at = c;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) want.push([c.x + i, c.y + j, Math.abs(i) + Math.abs(j)]);
    if (this.player) { const p = this.player.path.at(Math.min(this.player.path.end, this.player.s + 7000)), h = this.geo.toLatLon(p.x, p.z), k = cellAt(h.lat, h.lon); want.push([k.x, k.y, 1]); }
    want.sort((a, b) => a[2] - b[2]); let busy = [...this.cells.values()].filter((v) => v.state === 'loading').length;
    for (const [X, Y] of want) { const key = X + ',' + Y, had = this.cells.get(key); if (had && (had.state !== 'failed' || now < had.again)) continue; if (!cellServed(X, Y)) { this.cells.set(key, { state: 'off', X, Y }); continue; } if (busy >= 3) break; busy++; this.load(X, Y, key); }
    for (const [key, v] of this.cells) if (v.state === 'ready' && Math.max(Math.abs(v.X - c.x), Math.abs(v.Y - c.y)) > 4) { this.cells.delete(key); this.net.dropCell(key, this.inUse()); }
  }
  async load(X, Y, key) {
    const e = { state: 'loading', X, Y }; this.cells.set(key, e);
    try {
      const res = await this.fetcher(`/api/kc-railroad/${X}/${Y}`); if (!res.ok) throw Error('HTTP ' + res.status); const raw = await res.json(); if (raw.v !== 1) throw Error('version');
      const fresh = this.net.addCell(raw); await Promise.all(fresh.map(async (arc) => { const H = await this.heights(arc); if (this.net.arcs.get(arc.id) === arc) this.net.setGround(arc, H); })); e.state = 'ready'; this.trackError = '';
    } catch { e.state = 'failed'; e.again = Date.now() + 15000; this.trackError = 'Track data did not load. Trying again.'; }
  }
  inUse() { return new Set([this.player, ...this.others].filter(Boolean).flatMap((t) => t.path.segs.map((g) => g.arc.id))); }

  /* ---------- starting and stopping ---------- */
  show(on = true) { this.active = on; this.group.visible = on; if (on && !this.stock) { this.stock = new RollingStock(this.group, { max: this.low ? 50 : 90, shadows: !this.low, reflect: !!this.scene.environment }); this.smoke = new Puffs(this.group, this.low ? 40 : 110, { size: 1.1, grow: 2.1, rise: 0.9, color: 0x55585c }); this.sparks = new Puffs(this.group, this.low ? 60 : 220, { size: 0.22, fall: 7, glow: true, color: 0xffb04a }); } if (on && !this.sc) this.spawnStreetcar(); if (!on) { this.others = []; this.sound.stop(); } }
  async start(kind, x, z, station = null) {
    if (kind === 'streetcar') return this.boardStreetcar(x, z);
    const token = this.token = (this.token || 0) + 1; this.show(); this.panel.hidden = true; this.kind = kind; this.player = null; this.riding = true; this.enter(); this.hud.hidden = false; this.say('Laying track from the federal rail map\u2026'); this.note('Loading track\u2026'); this.sound.start();
    const until = Date.now() + 45000; let spot = null;
    while (token === this.token && this.riding) { this.stream(x, z); const c = this.at, home = this.cells.get(c.x + ',' + c.y); spot = this.spot(x, z, kind, station); if (spot) break; if (home && ['ready', 'off'].includes(home.state) && ![...this.cells.values()].some((v) => v.state === 'loading')) break; if (Date.now() > until) break; await new Promise((ok) => setTimeout(ok, 250)); }
    if (token !== this.token || !this.riding) return false;
    if (!spot) { this.exit(this.trackError || 'No railroad track long enough within two miles of here. Pick a station, or start closer to the tracks.'); return false; }
    const sim = new TrainSim(TRAINS[kind].cars), t = new Train(spot.path, spot.s, sim.cars, PAINT.diesel); t.sim = sim; this.player = t; this.aboard = sim.cars.some((c) => PLANS[c.kind]) ? new Aboard(TRAINS[kind].cars) : null; if (this.aboard) { this.riders ||= new Riders(this.group, { shadows: !this.low }); this.aboard.setNight(this.dusk() > NIGHT); const loungeAt = TRAINS[kind].cars.indexOf('lounge'); this.me = { car: loungeAt >= 0 ? loungeAt : TRAINS[kind].cars.findIndex((k) => PLANS[k]), z: 9, yaw: 0 }; } else this.riders?.clear(); if (this.view === 4) this.view = 0; this.auto = false; this.others = this.others.filter((o) => this.gap(o, t) > 900 && !this.shares(o));
    this.score = { from: t.s, t0: this.clock, stops: 0, over: 0, red: 0, horn: 0, missed: 0, top: 0 }; this.penalty = null; this.done = new Set(); this.station = station ? { ...station, s: t.s } : null; if (station) this.done.add(station.id); this.board = 0; this.wreck = false; this.camera.userData.rail = null; this.slow = 0; this.tick = 0;
    const a = t.path.at(t.s).arc; this.say(`${TRAINS[kind].name} on the ${a.owner || 'local'} ${a.sub ? a.sub.toLowerCase().replace(/\b\w/g, (m) => m.toUpperCase()) : 'track'}. ${this.low ? 'Power up to go.' : 'W for power, Q and E for the train brake.'}`); this.note(''); return true;
  }
  /** Somewhere the whole train fits, with track ahead. */
  spot(x, z, kind, station) {
    const need = new TrainSim(TRAINS[kind].cars).length, at = this.net.nearest(x, z, station ? 500 : 3200, (a) => a.Y && a.net === 'M' && (!station || a.passenger || !TRAINS[kind].stops)) || this.net.nearest(x, z, station ? 800 : 3200, (a) => a.Y && a.net === 'M') || this.net.nearest(x, z, 1500, (a) => a.Y); if (!at) return null;
    const c = this.at, home = this.cells.get(c.x + ',' + c.y); if (home?.state === 'loading') return null; let best = null;
    for (const dir of [1, -1]) { const path = new RailPath(this.net, at.arc, at.s, dir), back = path.extendBack(-need - 60), far = path.extend(3000), s = back ? 0 : path.start + need + 30; if (s > path.end - 300) continue; const score = Math.min(3000, path.end - s) - Math.abs(s) * 2; if (!best || score > best.score) best = { path, s, score, far }; }
    return best;
  }
  exit(why = '') { if (this.beam) this.beam.visible = false; if (this.sc && this.player === this.sc.train) { this.sc.aboard = false; this.sc.exitNext = false; this.sc.dwell = Math.max(this.sc.dwell, 6); this.sc.pos = this.sc.train.s - this.sc.dir * this.sc.train.length / 2; } this.aboard = null; this.auto = false; this.riders?.clear(); if (this.view === 4) this.view = 0; this.token = (this.token || 0) + 1; const p = this.player && this.player.path.at(this.player.s); if (this.player) this.keep(); this.player = null; this.riding = false; this.hud.hidden = true; this.more.hidden = true; this.map.hidden = true; document.body.classList.remove('rr-on', 'rr-map'); this.sound.stop(); if (this.cab) this.cab.visible = false; this.leave(p); if (why) this.say(why); }
  keep() { const miles = Math.max(0, this.player.s - this.score.from) / MILE; this.book.miles += miles; this.book.stops += this.score.stops; this.score.from = this.player.s; try { localStorage.setItem('kc-railroad-book', JSON.stringify(this.book)); } catch { /* no storage here */ } }

  /* ---------- controls ---------- */
  key(code) {
    const t = this.player; if (!t) return false; const s = t.sim;
    if (this.view === 4) { const go = { ArrowUp: 1, ArrowDown: -1 }[code]; if (go) { this.stride = go; return true; } const hop = { ArrowLeft: 1, ArrowRight: -1 }[code]; if (hop) { this.hop(hop); return true; } }
    const act = { KeyW: () => this.power(1), ArrowUp: () => this.power(1), KeyS: () => this.power(-1), ArrowDown: () => this.power(-1), KeyE: () => this.brake(4), KeyQ: () => this.brake(-26), KeyA: () => this.route(-1), ArrowLeft: () => this.route(-1), KeyD: () => this.route(1), ArrowRight: () => this.route(1), Space: () => this.horn(true), KeyB: () => this.bell(), KeyR: () => this.reverse(), KeyX: () => this.dump(), KeyC: () => this.look(), Digit1: () => this.look(1), Digit2: () => this.look(0), Digit3: () => this.look(3), Digit4: () => this.look(2), Digit5: () => this.look(4), KeyG: () => this.engineer(!this.auto), KeyM: () => this.toggleMap(), KeyV: () => { if (this.kind === 'streetcar') this.streetcarKey(); else { s.sand = !s.sand; this.note(s.sand ? 'Sand on' : 'Sand off'); } } }[code];
    if (!act) return false; act(); return true;
  }
  power(by) { const s = this.player?.sim; if (!s) return; this.engineer(false); if (this.penalty || this.wreck) return this.note('Train control has the brakes. Wait for the stop.'); if (by > 0 && s.emergency) return this.note('Release the emergency brake first.'); s.lever(by); this.paint(); }
  brake(by) { const s = this.player?.sim; if (!s) return; this.engineer(false); if (this.penalty || this.wreck) return; const was = s.air; if (!s.setAir(by < 0 ? 0 : Math.max(6, was + by))) this.note('Emergency: the train must stop first.'); this.paint(); }
  dump() { const s = this.player?.sim; if (!s) return; this.engineer(false); s.dump(); this.sound.air(1); this.note('EMERGENCY BRAKE'); this.paint(); }
  reverse() { const s = this.player?.sim; if (!s) return; if (Math.abs(s.v) > 0.1) return this.note('Stop before you change direction.'); s.notch = 0; s.reverser = -s.reverser; this.note(s.reverser > 0 ? 'Forward' : 'Reverse'); this.paint(); }
  horn(on) { this.sound.horn(on); if (on) this.blown = this.clock; }
  bell() { this.ringing = !this.ringing; this.sound.bell(this.ringing); this.paint(); }
  look(to = (this.view + 1) % (this.aboard ? 5 : 4)) { if (to === 4 && !this.aboard) return this.note('This train has no walk-through cars. The Grand and the Limited can be walked through.'); this.view = to; this.stride = 0; if (to === 4 && !this.auto) this.engineer(true); this.paint(); this.camera.userData.rail = null; this.onLook?.(); this.note(VIEWS[this.view] + ' view'); }
  /** The crew's engineer: keeps to the limits and signals, and stops at the platforms, while you walk the train. */
  engineer(on) { if (!this.player || !!on === !!this.auto) return; this.auto = !!on; if (on && this.kind === 'streetcar' && this.sc) this.sc.pos = this.player.s - this.sc.dir * this.player.length / 2; this.note(on ? 'Your engineer has the train. Touch power or brake to take over.' : 'You have the train.'); if (!on) this.player.sim.notch = Math.min(0, this.player.sim.notch); this.paint(); }
  autopilot(t, aims, limit) {
    const s = t.sim; if (this.board > 0 || this.penalty || this.wreck || s.emergency) return; if (s.reverser < 0) { if (s.v !== 0) return void s.setAir(20); s.reverser = 1; } s.independent = 0; const v = Math.max(0, s.v), grade = this.feel?.grade || 0, full = s.hold / (s.mass * 1.06); let want = (limit - 3) / MPH, need = 0;
    const stop = (d, to) => { const room = Math.max(0.5, d - v * (3 + this.player.length / 170)); want = Math.min(want, Math.sqrt(to * to + 2 * full * 0.42 * Math.max(0, room))); if (v > to) need = Math.max(need, (v * v - to * to) / (2 * room)); };
    for (const a of aims) stop(a.s - t.s - (a.v ? 15 : 45), Math.max(0, a.v - 0.8)); const st = this.station, due = st && TRAINS[this.kind].stops && !this.done.has(st.id) && st.s > t.s - 45 ? st.s - t.s : Infinity; if (due < 6000) { stop(due + 4, 0); if (due < 60) want = Math.min(want, Math.max(0, due * 0.09)); }
    if (due < 3 || (due < 12 && v < 0.5)) { s.notch = 0; s.setAir(14); return; } const over = v - want;
    if (over > 0.35 || (need > full * 0.3 && v > want - 0.6)) { s.notch = over > 0.1 ? -6 : 0; const ask = Math.min(1, Math.max(need, over * 0.12) - grade * G > 0 ? Math.max(need, over * 0.12) / full : 0); s.setAir(ask > 0.06 ? 6 + ask * 20 : 0); }
    else if (over < -0.5) { if (s.air) s.setAir(0); if (s.cylinder < 8) s.notch = Math.min(8, Math.max(1, Math.round(-over * 1.6 + grade * 300))); else s.notch = 0; } else { if (s.air) s.setAir(0); s.notch = Math.max(0, Math.min(3, Math.round(grade * 260 + 1))); }
  }
  hop(by) { const n = this.me.car - by; if (!PLANS[this.player.cars[n]?.kind]) return; this.me.car = n; this.me.z = by > 0 ? -9 : 9; this.paint(); }
  route(by) {
    const t = this.player; if (!t) return; const j = t.path.junctions(t.s, 6000)[0]; if (!j) return this.note('No junction ahead yet.'); if (j.at - t.s < 30) return this.note('Too close. That switch is locked.');
    if (this.others.some((o) => o.path.segs.some((g) => g.arc === j.ways[j.on]?.arc) && this.gap(o, t) < 400)) return this.note('Another train holds that junction.');
    if (t.path.throwSwitch(j, by)) { this.plan(); this.note('Switch thrown'); } else this.note(by < 0 ? 'Already the leftmost way.' : 'Already the rightmost way.'); this.sound.click();
  }

  /* ---------- every frame ---------- */
  update(dt, x, z, mode) {
    if (!this.active) return; this.clock += dt; this.slow -= dt; this.tick -= dt;
    if (this.slow <= 0) { this.slow = 0.5; this.stream(x, z); this.tracks(); this.traffic(x, z); }
    const t = this.player; if (t && !(this.kind === 'streetcar' && this.auto)) { const n = Math.max(1, Math.ceil(dt / 0.02)); for (let i = 0; i < n; i++) this.drive(t, dt / n); }
    for (const o of this.others) this.run(o, dt);
    if (this.sc) this.scDrive(dt);
    if (this.tick <= 0) { this.tick = 0.25; if (t) this.plan(); this.scenery(); if (!this.hud.hidden) this.paint(); if (!this.map.hidden) this.draw(); }
    for (const [id, g] of this.gates) { const on = [t, ...this.others].some((q) => q && q.near.some((c) => c.id === id && c.s > q.tail - 12 && c.s - q.s < Math.max(70, Math.abs(q.v) * 24))); g.group.userData.run(on, this.clock, dt); }
    for (const w of this.switches.values()) w.group.userData.set(-(w.turn || 0), dt);
    if (this.aboard) { this.aboard.setNight(this.dusk() > NIGHT); this.aboard.update(dt); } this.cars(dt); if (t) this.sound.update({ load: Math.max(0, t.sim.load), notch: t.sim.notch, v: Math.abs(t.v), cylinder: t.sim.cylinder, curve: this.feel?.curve || 0, slip: t.sim.slip, inside: this.view === 1 || this.view === 4 });
  }
  drive(t, dt) {
    const s = t.sim, here = t.path.at(t.s); let grade = 0, curve = 0, mass = 0, back = t.s; for (let i = 0; i < t.cars.length; i++) { const c = t.cars[i], p = t.path.at(back - c.L / 2); grade += p.rise * c.t; curve += p.curve * c.t; mass += c.t; back -= c.L; } grade /= mass; curve /= mass; this.feel = { grade, curve, here };
    if (this.penalty) { s.notch = Math.min(0, s.notch); s.setAir(26); } if (this.board > 0) { s.notch = 0; s.independent = 1; this.board -= dt; if (this.board <= 0) { s.independent = 0; this.note('Doors closed. Ready to go.'); } }
    s.step(dt, { grade, curve, adhesion: ADHESION[this.weather()] ?? 0.28 }); const was = t.s; t.s += s.v * dt; t.v = s.v; t.rolled = (t.rolled || 0) + s.v * dt;
    if (t.s > t.path.end - 8) { t.s = t.path.end - 8; if (s.v > 0) { if (t.path.edge === 'loading') this.note('Waiting for track to load\u2026'); else if (s.v > 1) { this.sound.air(1); this.note('End of track.'); } s.v = t.v = 0; s.notch = 0; } }
    if (t.tail < t.path.start + 6 && s.v < 0) { t.s = was; s.v = t.v = 0; this.note('End of track behind.'); }
    const v = Math.abs(s.v) * MPH; this.score.top = Math.max(this.score.top, v); const bend = here.curve; if (bend > 0.5 && v > Math.sqrt(13 / (0.0007 * bend)) && v > 25 && !this.wreck) this.crash('Too fast for the curve. The train derailed.');
    for (const o of this.others) if (!this.wreck && this.gap(o, t) < 400) { const p = t.path.at(t.s), q = o.path; for (let d = q.end < o.s ? q.end : o.s; d > o.tail; d -= 8) { const r = q.at(d); if (Math.hypot(r.x - p.x, r.z - p.z) < 2.4 && Math.abs(r.y - p.y) < 3 && v > 1) { this.crash('You hit another train.'); break; } } }
  }
  crash(why) { const s = this.player.sim; this.wreck = true; s.dump(); s.v = 0; this.player.v = 0; this.sound.crash(); this.note(why + ' Open More and press Start again.'); this.more.hidden = false; }
  gap(a, b) { const p = a.path.at(a.s), q = b.path.at(b.s); return Math.hypot(p.x - q.x, p.z - q.z); }
  /** Four times a second: route, limits, signals, stations, crossings, and positive train control. */
  plan() {
    const t = this.player, path = t.path, s = t.sim; path.extend(t.s + 7000); path.trim(t.tail - 400); path.extendBack(t.tail - 60);
    for (const q of [t, ...this.others]) q.near = q.path.segs.filter((g) => g.s0 < q.s + 1500 && g.s0 + g.arc.L > q.tail - 50).flatMap((g) => g.arc.crossings.map((c) => ({ id: c.id, c, s: g.s0 + (g.dir > 0 ? c.s : g.arc.L - c.s) })));
    let end = path.end - 8; for (let d = t.s; d < Math.min(end, t.s + 6500); d += 150) { const p = path.at(d), g = this.geo.toLatLon(p.x, p.z), k = tileAt(g.lat, g.lon); if (!onGrid(k.c, k.r)) { end = d - 50; break; } }
    let blocked = path.edge === 'loading' && end === path.end - 8 ? Infinity : end; // trains ahead on my track
    for (const o of this.others) if (this.gap(o, t) < 7000) for (const g of path.segs) { if (g.s0 + g.arc.L < t.s) continue; for (const q of o.path.segs) { if (q.arc !== g.arc || q.s0 > o.s || q.s0 + q.arc.L < o.tail) continue; if (g.arc.tracks > 1 && q.dir !== g.dir) continue; const a = clamp(o.s - q.s0, 0, q.arc.L), b = clamp(o.tail - q.s0, 0, q.arc.L), put = (d) => g.s0 + (q.dir === g.dir ? d : g.arc.L - d), near = Math.min(put(a), put(b)); if (near > t.s) blocked = Math.min(blocked, near); } }
    this.ahead = aspects(signalsOn(path, t.s - 300, Math.min(path.end, t.s + 6500)), blocked === end ? Infinity : blocked); if (blocked === end && this.ahead.length && path.edge === 'end' && end - t.s < 6400) this.ahead.at(-1).aspect = 1; const next = this.ahead.find((g) => g.s > t.s), past = this.ahead.filter((g) => g.s <= t.s).at(-1); this.next = next;
    if (past && this.lastSignal && past.id !== this.lastSignal.id && this.lastNext?.id === past.id && this.lastNext.aspect === 0 && s.v > 0.2) { this.score.red++; this.note('You passed a stop signal.'); s.dump(); } this.lastSignal = past; this.lastNext = next;
    let limit = TRAINS[this.kind].top, listed = false; for (let d = Math.max(path.start, t.tail); d <= t.s; d += 40) { const l = path.limit(d); if (l.mph < limit) { limit = l.mph; listed = l.listed; } } const front = path.limit(t.s); if (front.mph <= limit) { limit = Math.min(limit, front.mph); listed = front.listed; } this.limit = limit; this.listed = listed;
    const V = Math.abs(s.v), grade = this.feel?.grade || 0, reach = s.stopping(grade) * 1.3 + 700; this.change = null; const aims = []; let run = limit;
    for (let d = t.s + 25; d < Math.min(end, t.s + reach); d += 25) { const l = Math.min(TRAINS[this.kind].top, path.limit(d).mph); if (l < run) { aims.push({ s: d, v: l / MPH, why: l + ' mph ahead' }); if (!this.change) this.change = { s: d, mph: l }; run = l; } }
    if (next && next.aspect === 0) aims.push({ s: next.s - 15, v: 0, why: 'Stop signal ahead' }); if (blocked < Infinity) aims.push({ s: blocked - (blocked === end ? 15 : 60), v: 0, why: blocked === end ? 'End of the line ahead' : 'Train ahead' });
    if (this.auto && this.kind !== 'streetcar') this.autopilot(t, aims, limit);
    this.warn = ''; if (s.v > 0) for (const a of aims) { const need = s.stopping(grade, a.v); if (V <= a.v + 0.3) continue; const left = a.s - t.s; if (left < need + V * 14) this.warn = 'Brake: ' + a.why; if (this.ptc && left < need && !this.penalty && left > -40) { this.penalty = { ...a }; this.score.over++; this.sound.air(0.7); this.note('Train control is stopping the train: ' + a.why.toLowerCase() + '.'); } }
    if (V * MPH > limit + 4) { this.warn = 'Over the limit'; if (this.ptc && V * MPH > limit + 8 && !this.penalty) { this.penalty = { s: Infinity, v: limit / MPH, why: 'overspeed' }; this.score.over++; this.sound.air(0.7); this.note('Overspeed: train control applied the brakes.'); } }
    if (this.penalty && (V < 0.05 || V <= this.penalty.v && this.penalty.v > 0)) { this.penalty = null; s.setAir(0); this.note('Brakes released to you.'); } this.sound.alarm(!!this.warn);
    for (const c of t.near) { if (c.c.priv || c.c.quiet || c.s > t.s || this.done.has(c.id)) continue; this.done.add(c.id); if (V > 3) { if (this.clock - (this.blown ?? -99) < 30) this.score.horn++; else this.score.missed++; } }
    if (!this.station || this.station.s < t.tail - 60 || !(this.found > this.clock - 3)) { this.found = this.clock; this.station = this.findStation(t) || (this.station?.s > t.tail - 60 ? this.station : null); }
    const st = this.station; if (st && !this.done.has(st.id) && V < 0.08 && Math.abs(st.s - t.s) < 60 && TRAINS[this.kind].stops && this.board <= 0) { this.done.add(st.id); this.score.stops++; this.board = this.aboard ? 35 : 15; const off = this.aboard?.exchange(); this.note(`${st.name}. ${Math.round(Math.abs(st.s - t.s) * FT)} ft from the mark. Doors open.${off ? ` ${off} off, ${off} on.` : ''}`); this.sound.chime(); }
  }
  findStation(t) { let best = null; for (const q of STATIONS) { const p = this.geo.toMeters(q.lat, q.lon), me = t.path.at(t.s); if (Math.hypot(p.x - me.x, p.z - me.z) > 9000) continue; let bd = 260, bs = null; for (let d = t.tail; d < Math.min(t.path.end, t.s + 7000); d += 40) { const r = t.path.at(d), k = Math.hypot(r.x - p.x, r.z - p.z); if (k < bd) { bd = k; bs = d; } } if (bs !== null && !(this.done.has(q.id) && bs < t.s - 200)) { const s = bs + Math.min(70, t.length / 2); if (!best || s < best.s) best = { ...q, s }; } } return best; }

  /* ---------- the other trains (simulated) ---------- */
  traffic(x, z) {
    const want = this.low ? 2 : 4; this.others = this.others.filter((o) => { const p = o.path.at(o.s); return Math.hypot(p.x - x, p.z - z) < 5500 && !(o.held > 45 && Math.hypot(p.x - this.camera.position.x, p.z - this.camera.position.z) > 700); });
    if (this.others.length >= want || [...this.cells.values()].some((c) => c.state === 'loading')) return;
    const pool = [...this.net.arcs.values()].filter((a) => a.net === 'M' && a.Y && a.L > 300 && (!this.player || a.tracks > 1 || !this.player.path.segs.some((g) => g.arc === a))); if (!pool.length) return;
    for (let i = 0; i < 6; i++) {
      const arc = pool[Math.floor(Math.random() * pool.length)], s = Math.random() * arc.L, p = this.net.at(arc, s), d = Math.hypot(p.x - x, p.z - z), g = this.geo.toLatLon(p.x, p.z), k = tileAt(g.lat, g.lon); if (d < 900 || d > 4200 || !onGrid(k.c, k.r)) continue;
      const kind = arc.passenger && Math.random() < 0.3 ? 'passenger' : ['manifest', 'intermodal', 'grain'][Math.floor(Math.random() * 3)], cars = new TrainSim(TRAINS[kind].cars.slice(0, this.low ? 9 : 16)).cars, path = new RailPath(this.net, arc, s, Math.random() < 0.5 ? 1 : -1), o = new Train(path, 0, cars, PAINT.diesel); o.top = TRAINS[kind].top; if (!path.extendBack(-o.length - 20)) continue; path.extend(1500);
      if ([this.player, ...this.others].some((q) => q && this.gap(q, o) < 900)) continue; if (this.player && this.shares(o)) continue; o.v = 6; this.others.push(o); break;
    }
  }

  /* ---------- the KC Streetcar service: automatic operation on the Main Street line ---------- */
  spawnStreetcar() {
    const line = new StreetcarLine(this.geo, this.ground), sim = new TrainSim(TRAINS.streetcar.cars), t = new Train(line, 0, sim.cars, PAINT.streetcar); t.sim = sim;
    const home = line.stops.find((q) => q.id === 'unionstation') || line.stops[0];
    this.sc = { line, train: t, pos: home.s, dir: 1, dwell: 8, aboard: false, exitNext: false, atStop: home }; t.s = home.s + t.length / 2;
  }
  scPos() { const t = this.sc.train; return this.sc.aboard && !this.auto ? t.s - this.sc.dir * t.length / 2 : this.sc.pos; }
  scStopNear(pos, within = 22) { return this.sc.line.stops.find((q) => Math.abs(q.s - pos) < within) || null; }
  /** Automatic operation: run stop to stop at city speed, dwell at each, turn at the terminals. Also drives the car while a rider leaves it to the operator (this.auto). */
  scDrive(dt) {
    const sc = this.sc; if (sc.aboard && !this.auto) { this.scExitCheck(); return; }
    const t = sc.train;
    if (sc.dwell > 0) { sc.dwell -= dt; t.v = t.sim.v = 0; if (sc.dwell <= 0) sc.atStop = null; return; }
    let target = null; for (const q of sc.line.stops) { const d = (q.s - sc.pos) * sc.dir; if (d > 2 && (!target || d < (target.s - sc.pos) * sc.dir)) target = q; }
    if (!target) { sc.dir *= -1; sc.dwell = 6; sc.atStop = sc.line.stops[sc.dir > 0 ? 0 : sc.line.stops.length - 1]; return; }
    const dist = Math.abs(target.s - sc.pos), v = Math.min(9, Math.max(0.7, Math.sqrt(2 * 0.45 * Math.max(0, dist - 0.5))));
    if (dist <= Math.max(0.05, v * dt)) { sc.pos = target.s; t.v = t.sim.v = 0; sc.atStop = target; sc.dwell = 12; t.s = sc.pos + sc.dir * t.length / 2; t.rolled = (t.rolled || 0); if (sc.aboard && sc.exitNext) this.exitStreetcar(); else if (!sc.aboard) { const w = this.where?.(); if (w) { const p = sc.line.at(sc.pos); if (Math.hypot(p.x - w.x, p.z - w.z) < 40 && this.scHint !== target.id) { this.scHint = target.id; this.say(`The KC Streetcar is at ${target.name}. Press V to board \u2014 it is fare-free.`); } } } return; }
    sc.pos += sc.dir * v * dt; t.s = sc.pos + sc.dir * t.length / 2; t.v = t.sim.v = sc.dir * v; t.rolled = (t.rolled || 0) + v * dt;
  }
  /** A rider who pressed V between stops steps off when the car next stands at a stop, even when they are driving it themselves. */
  scExitCheck() { const sc = this.sc; if (!sc?.exitNext) return; const t = sc.train; if (Math.abs(t.sim.v) < 0.15) { const stop = this.scStopNear(this.scPos(), 26); if (stop) { sc.atStop = stop; this.exitStreetcar(); } } }
  streetcarKey() {
    const sc = this.sc; if (!sc?.aboard) return;
    if (sc.exitNext) { sc.exitNext = false; this.note('Staying aboard.'); return; }
    const stopped = Math.abs(this.player.sim.v) < 0.15, stop = stopped ? this.scStopNear(this.scPos(), 26) || (sc.atStop && Math.abs(sc.atStop.s - this.scPos()) < 40 ? sc.atStop : null) : null;
    if (stop) { sc.atStop = stop; this.exitStreetcar(); } else { sc.exitNext = true; this.note('Exiting at the next stop.'); }
  }
  exitStreetcar() {
    const sc = this.sc; if (!sc?.aboard) return; const stop = sc.atStop || this.scStopNear(this.scPos(), 40);
    sc.aboard = false; sc.exitNext = false; sc.dwell = Math.max(sc.dwell, 8); sc.pos = sc.train.s - sc.dir * sc.train.length / 2;
    this.exit(stop ? `You stepped off the KC Streetcar at ${stop.name} (${stop.street}). It carries on without you.` : 'You stepped off the KC Streetcar. It carries on without you.');
  }
  /** V on foot: board when the car stands at a stop and you are beside it. Boarding is at a stop, never mid-block. */
  tryBoardStreetcar() {
    const sc = this.sc; if (!sc || sc.aboard || !this.active || !sc.atStop || Math.abs(sc.train.sim.v) > 0.05) return;
    const w = this.where?.(); if (!w) return; const p = sc.line.at(sc.pos);
    if (Math.hypot(p.x - w.x, p.z - w.z) > 30) return;
    this.embarkStreetcar(sc.atStop);
  }
  /** The panel's streetcar start: the car is brought to the chosen stop and the player boards there. */
  boardStreetcar(x, z) {
    this.show(); const sc = this.sc; if (!sc) return false;
    let stop = sc.line.stops[0], bd = Infinity; for (const q of sc.line.stops) { const p = sc.line.at(q.s), d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; stop = q; } }
    sc.pos = stop.s; sc.dir = 1; sc.dwell = 12; sc.atStop = stop; sc.train.s = stop.s + sc.train.length / 2; sc.train.v = sc.train.sim.v = 0;
    this.embarkStreetcar(stop); return true;
  }
  embarkStreetcar(stop) {
    const sc = this.sc, t = sc.train; this.kind = 'streetcar'; this.player = t; sc.aboard = true; sc.exitNext = false; this.riding = true; this.enter(); this.hud.hidden = false; this.panel.hidden = true; this.aboard = new Aboard(TRAINS.streetcar.cars); this.riders ||= new Riders(this.group, { shadows: !this.low }); this.aboard.setNight(this.dusk() > NIGHT); this.me = { car: 0, z: 6, yaw: 0 }; if (this.view === 4) this.view = 0; this.auto = true; this.ptc = false; this.score = { from: t.s, t0: this.clock, stops: 0, over: 0, red: 0, horn: 0, missed: 0, top: 0 }; this.penalty = null; this.done = new Set(); this.station = null; this.board = 0; this.wreck = false; this.sound.start();
    this.say(`Aboard the KC Streetcar at ${stop.name} \u2014 fare-free, no booking. The operator has the car; press W or S to drive it yourself, or take the Aboard view and walk through the car while it runs. V steps off at a stop.`); this.note('V \u2014 exit at the next stop');
  }
  /** Would this train want the same track as the player: any single track, or the same side of a double one? */
  shares(o) { const mine = new Map(this.player.path.segs.map((g) => [g.arc, g.dir])); return o.path.segs.some((g) => mine.has(g.arc) && (g.arc.tracks < 2 || mine.get(g.arc) === g.dir) && g.s0 < o.s + 1500); }
  run(o, dt) {
    o.path.extend(o.s + 1600); o.path.trim(o.tail - 200); let stop = o.path.end - 30, want = o.top / MPH;
    o.look = (o.look || 0) - dt; if (o.look <= 0) { o.look = 0.4; let lim = o.top; for (let d = o.tail; d < o.s + 200; d += 60) lim = Math.min(lim, o.path.limit(Math.max(o.path.start, d)).mph); o.lim = lim / MPH; o.stop = Infinity;
      const mine = this.player && new Map(this.player.path.segs.filter((g) => g.s0 < this.player.s + 5000 && g.s0 + g.arc.L > this.player.tail).map((g) => [g.arc, g.dir]));
      if (mine) for (const g of o.path.segs) if (g.s0 > o.s && mine.has(g.arc) && (g.arc.tracks < 2 || mine.get(g.arc) === g.dir)) { o.stop = g.s0 - 40; break; } // the player has the line
      for (const q of [this.player, ...this.others]) { if (!q || q === o) continue; if (this.gap(q, o) > 2500) continue; for (const g of o.path.segs) { if (g.s0 + g.arc.L < o.s || g.s0 > o.s + 1600) continue; for (const h of q.path.segs) { if (h.arc !== g.arc || h.s0 > q.s || h.s0 + h.arc.L < q.tail || (g.arc.tracks > 1 && h.dir !== g.dir)) continue; const a = clamp(q.s - h.s0, 0, h.arc.L), b = clamp(q.tail - h.s0, 0, h.arc.L), put = (d) => g.s0 + (h.dir === g.dir ? d : g.arc.L - d), n = Math.min(put(a), put(b)); if (n > o.s) o.stop = Math.min(o.stop, n - 60); } } } }
    stop = Math.min(stop, o.stop ?? Infinity); want = Math.min(want, o.lim ?? 10, Math.sqrt(Math.max(0, 2 * 0.25 * (stop - o.s)))); o.v += clamp(want - o.v, -0.5 * dt, 0.14 * dt); if (stop - o.s < 1) o.v = 0; o.s += o.v * dt; o.rolled += o.v * dt; o.held = o.v < 0.1 ? (o.held || 0) + dt : 0;
  }

  /* ---------- drawing ---------- */
  cars(dt) {
    const S = this.stock, eye = this.camera.position, X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), far = this.low ? 900 : 1700, seen = []; S.begin(); S.dusk(this.dusk());
    for (const t of [this.player, ...this.others, ...(this.sc && !this.sc.aboard ? [this.sc.train] : [])]) { if (!t) continue; let front = t.s; t.cars.forEach((c, i) => { const rear = front; front -= c.L; const a = t.path.at(rear - c.L * 0.18), b = t.path.at(rear - c.L * 0.82), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; if (Math.hypot(x - eye.x, z - eye.z) > far || (i === 0 && t === this.player && this.view === 1)) return; /* from the cab, cabFrame draws it */ const flip = c.hp && i === 1 ? -1 : 1; Z.set(a.x - b.x, a.y - b.y, a.z - b.z).normalize().multiplyScalar(flip); X.set(0, 1, 0).cross(Z).normalize(); Y.crossVectors(Z, X); this.M.makeBasis(X, Y, Z).setPosition(x, (a.y + b.y) / 2, z); if (this.aboard && t === this.player) { const near = this.view === 4 ? Math.abs(i - this.me.car) < 4 : Math.hypot(x - eye.x, z - eye.z) < (this.low ? 75 : 170); this.carAt ||= []; (this.carAt[i] ||= new THREE.Matrix4()).copy(this.M); if (near) seen[i] = this.carAt[i]; } S.put(c.kind, this.M, c.kind === 'well' ? CRATES[i % CRATES.length] : PAINT[c.kind]);
      if (Math.hypot(x - eye.x, z - eye.z) < (this.low ? 320 : 700)) for (const k of S.trucks(c.kind)) { const p = t.path.at(rear - c.L / 2 + k.z * flip); Z.set(p.dx, p.rise, p.dz).normalize().multiplyScalar(flip); X.set(0, 1, 0).cross(Z).normalize(); Y.crossVectors(Z, X); S.putTruck(k, this.M.makeBasis(X, Y, Z).setPosition(p.x, p.y, p.z), t.rolled || 0, flip); } }); }
    S.end(); if (this.aboard) this.riders.draw(this.aboard, seen, this.clock, this.dusk(), this.view === 4 ? this.me : null); this.exhaust(dt);
  }
  /** Exhaust follows the throttle; sparks fly when the shoes are clamped hard at speed. */
  exhaust(dt) {
    const t = this.player, s = t?.sim, R = () => Math.random() - 0.5, load = s ? Math.max(0, s.load) : 0; if (t && this.view === 1) return this.smoke.update(dt, 0, 0, 1, null);
    this.smoke.update(dt, t ? 3 + load * (this.low ? 10 : 26) : 0, 0.1 + load * 0.5, 2.6, () => { const p = t.path.at(t.s - t.cars[0].L * 0.52); return [p.x, p.y + 4.5, p.z, p.dx * t.v * 0.5 + R(), 2 + load * 4, p.dz * t.v * 0.5 + R()]; });
    const hard = s && s.cylinder > 45 && Math.abs(t.v) > 9; this.sparks.update(dt, hard ? (this.low ? 90 : 380) : 0, 1, 0.5, () => { const p = t.path.at(t.s - Math.random() * Math.min(t.length, 60)), o = Math.random() < 0.5 ? -0.8 : 0.8; return [p.x - p.dz * o, p.y + 0.08, p.z + p.dx * o, p.dx * t.v * 0.55 + R() * 3, 0.6 + Math.random() * 2, p.dz * t.v * 0.55 + R() * 3]; });
  }
  /** Ballast, ties and rail near the camera, in 200 m pieces. */
  tracks() {
    const eye = this.camera.position, reach = this.low ? 480 : 850, seen = new Set(), todo = [];
    for (const arc of this.net.arcs.values()) { if (!arc.Y) continue; const step = Math.max(4, Math.round(200 / arc.ds)); for (let i = 0; i < arc.n; i += step) { const m = Math.min(arc.n, i + (step >> 1)), d = Math.hypot(arc.X[m] - eye.x, arc.Z[m] - eye.z); if (d > reach) continue; const key = arc.id + ':' + i; seen.add(key); const had = this.chunks.get(key); if (had && had.stamp === arc.stamp) continue; if (this.ground(arc.X[m], arc.Z[m]) === null) continue; todo.push({ key, arc, i, to: Math.min(arc.n, i + step), d }); } }
    todo.sort((a, b) => a.d - b.d); for (const q of todo.slice(0, this.low ? 8 : 24)) { this.drop(q.key); this.chunks.set(q.key, this.chunk(q)); }
    for (const key of [...this.chunks.keys()]) if (!seen.has(key)) this.drop(key); if (todo.length > 8) this.slow = 0.12; this.ties();
  }
  /** Solid crossties close by, standing exactly on the ones in the ballast texture, which carries the rest of the view. */
  ties() {
    const eye = this.camera.position, reach = this.low ? 55 : 140, max = this.low ? 700 : 3200; if (!this.tie) { const m = this.tie = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.18, 0.24), new THREE.MeshStandardMaterial({ color: 0x53473c, roughness: 0.9, metalness: 0.02 }), max); m.frustumCulled = false; m.castShadow = m.receiveShadow = !this.low; this.tieAt = new THREE.Object3D(); this.group.add(m); }
    const o = this.tieAt, far = (x, z) => Math.hypot(x - eye.x, z - eye.z); let n = 0;
    for (const { arc, from, to } of this.chunks.values()) { const a = this.net.arcs.get(arc.id) === arc && arc.Y, m = (from + to) >> 1; if (!a || far(arc.X[m], arc.Z[m]) > reach + 130) continue;
      for (let s = Math.ceil((from * arc.ds - 0.305) / 0.6) * 0.6 + 0.305; s < to * arc.ds && n < max; s += 0.6) { const p = this.net.at(arc, s); if (far(p.x, p.z) > reach) continue; const spread = this.net.spread(arc, s); for (let k = 0; k < arc.tracks && n < max; k++) { const side = (k - (arc.tracks - 1) / 2) * SPACING * spread; o.position.set(p.x - p.dz * side, p.y - 0.215, p.z + p.dx * side); o.rotation.set(0, Math.atan2(p.dx, p.dz), 0); o.updateMatrix(); this.tie.setMatrixAt(n++, o.matrix); } } }
    this.tie.count = n; this.tie.instanceMatrix.needsUpdate = true;
  }
  drop(key) { const c = this.chunks.get(key); if (!c) return; this.group.remove(c.group); for (const m of c.group.children) m.geometry.dispose(); this.chunks.delete(key); }
  chunk({ arc, i: from, to }) {
    if (!this.mats) this.mats = trackMaterials(!!this.scene.environment); const group = new THREE.Group(), ox = arc.X[from], oy = arc.Y[from], oz = arc.Z[from], bed = { p: [], u: [], i: [] }, iron = { p: [], i: [], c: [] }, pier = { p: [], i: [] }; group.position.set(ox, oy, oz);
    for (let lane = 0; lane < arc.tracks; lane++) for (let i = from; i <= to; i++) {
      const s = i * arc.ds, a = Math.max(0, i - 1), b = Math.min(arc.n, i + 1), L = Math.hypot(arc.X[b] - arc.X[a], arc.Z[b] - arc.Z[a]) || 1, dx = (arc.X[b] - arc.X[a]) / L, dz = (arc.Z[b] - arc.Z[a]) / L, side = (lane - (arc.tracks - 1) / 2) * SPACING * this.net.spread(arc, s), cx = arc.X[i] - dz * side, cz = arc.Z[i] + dx * side, y = arc.Y[i] - lane * 0.004, g = this.ground(cx, cz), gap = g === null ? 0.8 : y - 0.18 - g, high = gap > 4, drop = high ? 1 : clamp(gap + 0.35, 0.3, 4.4), out = high ? 1.85 : 1.75 + drop * 1.5;
      const put = (q, off, h) => q.p.push(cx - dz * off - ox, y + h - oy, cz + dx * off - oz), k = bed.p.length / 3; for (const [off, h, u] of [[-out, -0.18 - drop, 0], [-1.75, -0.18, 0.18], [1.75, -0.18, 0.82], [out, -0.18 - drop, 1]]) { put(bed, off, h); bed.u.push(u, s / 4.8); }
      const r = iron.p.length / 3; for (const c of [-0.7535, 0.7535]) for (const [off, h] of [[c - 0.07, -0.18], [c - 0.037, 0], [c + 0.037, 0], [c + 0.07, -0.18]]) { put(iron, off, h); iron.c.push(...(h ? [0.42, 0.27, 0.19] : [1, 1, 1])); }
      if (i > from) { for (let q = 0; q < 3; q++) bed.i.push(k - 4 + q, k - 3 + q, k + q, k - 3 + q, k + 1 + q, k + q); for (const e of [0, 4]) for (let q = 0; q < 3; q++) iron.i.push(r - 8 + e + q, r - 7 + e + q, r + e + q, r - 7 + e + q, r + 1 + e + q, r + e + q); }
      if (high && i % 3 === 0) { const n = pier.p.length / 3; for (const h of [-1.15, -gap - 0.6]) for (const [o, f] of [[-1.5, -0.6], [1.5, -0.6], [1.5, 0.6], [-1.5, 0.6]]) pier.p.push(cx - dz * o + dx * f - ox, y + h - oy, cz + dx * o + dz * f - oz); for (let q = 0; q < 4; q++) { const w = (q + 1) % 4; pier.i.push(n + q, n + w, n + 4 + q, n + w, n + 4 + w, n + 4 + q); } }
    }
    for (const [q, m] of [[bed, this.mats.bed], [iron, this.mats.iron], [pier, this.mats.pier]]) { if (!q.i.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); if (q.c) g.setAttribute('color', new THREE.Float32BufferAttribute(q.c, 3)); if (q.u) g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); g.setIndex(q.i); g.computeVertexNormals(); const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = !this.low; group.add(mesh); }
    this.group.add(group); return { group, arc, from, to, stamp: arc.stamp };
  }
  /** Signals on my route, crossings and platforms near the camera. */
  scenery() {
    const eye = this.camera.position, place = (store, list, make) => { const keep = new Set(list.map((q) => q.id)); for (const [id, g] of store) if (!keep.has(id)) { this.group.remove(g.group); g.group.traverse((o) => o.userData.own?.forEach((m) => m.dispose())); store.delete(id); } for (const q of list) { if (!store.has(q.id)) { const group = make(q); this.group.add(group); store.set(q.id, { group }); } } };
    const t = this.player, sig = t ? (this.ahead || []).filter((g) => g.s < t.s + 2200) : []; place(this.signals, sig, () => signalMast());
    for (const q of sig) { const p = t.path.at(q.s), g = this.signals.get(q.id).group; g.position.set(p.x - p.dz * 2.6, p.y - 0.2, p.z + p.dx * 2.6); g.rotation.y = Math.atan2(p.dx, p.dz); g.userData.aspect(q.aspect); }
    const cross = [...this.net.crossings.values()].filter((c) => c.arc.Y && Math.hypot(c.x - eye.x, c.z - eye.z) < 650).sort((a, b) => Math.hypot(a.x - eye.x, a.z - eye.z) - Math.hypot(b.x - eye.x, b.z - eye.z)).slice(0, this.low ? 5 : 12);
    place(this.gates, cross, (c) => crossingSet(c.device, (c.arc.tracks - 1) * SPACING)); for (const c of cross) { const p = this.net.at(c.arc, c.s), g = this.gates.get(c.id).group; g.position.set(p.x, p.y, p.z); g.rotation.y = Math.atan2(p.dx, p.dz); }
    const turns = t ? t.path.junctions(t.s, 1500).filter((j) => j.at < t.path.end).slice(0, 4).map((j) => ({ ...j, id: j.key })) : []; place(this.switches, turns, () => switchStand());
    for (const j of turns) { const p = t.path.at(j.at - 0.5), g = this.switches.get(j.id).group; g.position.set(p.x, p.y, p.z); g.rotation.y = Math.atan2(p.dx, p.dz); this.switches.get(j.id).turn = j.ways[j.on]?.turn || 0; }
    const st = this.station && t ? [this.station] : []; place(this.stops, st, (q) => { const g = new THREE.Group(); for (let i = 0; i < clamp(Math.ceil((this.player?.length || 160) / 10), 16, 30); i++) g.add(platformPiece()); for (const i of [3, 11]) { const b = nameBoard(q.name); b.userData.at = i; g.add(b); } g.add(buildDepot(q)); return g; });
    for (const q of st) { const g = this.stops.get(q.id).group; if (this.stops.get(q.id).path === t.path && this.stops.get(q.id).s === q.s) continue; Object.assign(this.stops.get(q.id), { path: t.path, s: q.s }); g.children.forEach((c, i) => { if (c.userData.depot) { const p = t.path.at(q.s - 15); c.position.set(p.x - p.dz * 11, p.y, p.z + p.dx * 11); c.rotation.y = Math.atan2(p.dx, p.dz) + Math.PI; return; } const d = q.s + 10 - (c.userData.at ?? i) * 10, p = t.path.at(d), o = c.userData.at === undefined ? 3.75 : 5.2; c.position.set(p.x - p.dz * o, p.y + (c.userData.at === undefined ? 0 : 2.9), p.z + p.dx * o); c.rotation.y = Math.atan2(p.dx, p.dz) + (c.userData.at === undefined ? Math.PI : -Math.PI / 2); }); }
  }
  /** The lead engine's headlight, after dark only. */
  headlight(t) {
    const dark = this.dusk() > 0.3; if (!this.beam) { if (!dark) return; this.beam = new THREE.SpotLight(0xfff1d0, 900, 420, 0.24, 0.6, 1.1); this.group.add(this.beam, this.beam.target); }
    this.beam.visible = dark; if (!dark) return; const back = t.sim.reverser < 0, a = t.path.at(back ? t.tail : t.s), b = t.path.at(back ? t.tail - 90 : t.s + 90); this.beam.position.set(a.x, a.y + 3.9, a.z); this.beam.target.position.set(b.x, b.y, b.z);
  }
  /** Puts the camera where the chosen view wants it. look: yaw and pitch the player has dragged. Returns where the train's front is. */
  aim(dt, look) {
    const t = this.player; if (!t) return null; this.headlight(t); const cam = this.camera, p = t.path.at(t.s - 3), q = t.path.at(Math.max(t.path.start, t.s - 24)), h = Math.atan2(p.x - q.x, p.z - q.z), back = t.sim.reverser < 0 ? Math.PI : 0, V = new THREE.Vector3(); let snap = !cam.userData.rail; cam.userData.rail = true;
    if (!this.cab) { this.cab = cabFrame(); this.scene.add(this.cab); } this.cab.visible = this.view === 1;
    if (this.view === 4) { // walking the train
      const me = this.me, pace = (this.stride || 0) * 1.9 * dt; if (pace) { const fwd = Math.cos(look.yaw) >= 0 ? 1 : -1; me.z += pace * fwd; this.walked = (this.walked || 0) + Math.abs(pace); const lim = Math.max(13, (t.cars[me.car]?.L || 26) / 2 - 0.6); if (Math.abs(me.z) > lim) { const on = me.car - Math.sign(me.z); if (PLANS[t.cars[on]?.kind]) { me.z = -Math.sign(me.z) * 13; me.car = on; } else me.z = Math.sign(me.z) * (lim - 0.5); } }
      const C = this.carAt?.[me.car]; if (C) { cam.position.set(PLANS[t.cars[me.car].kind].aisle(me.z), FLOOR + 1.62 + Math.sin((this.walked || 0) * 8) * 0.018, me.z).applyMatrix4(C); const f = V.setFromMatrixColumn(C, 2), yaw = Math.atan2(f.x, f.z); cam.rotation.set(clamp(look.pitch, -1.2, 1.2), yaw + Math.PI + look.yaw, 0); } return { x: p.x, z: p.z, y: p.y, yaw: h, v: t.v };
    }
    if (this.view === 1) { const s = t.cars[0].kind === 'express' ? 5.1 : 5.3, f = t.path.at(t.s - s), e = -0.62; cam.position.set(f.x - f.dz * e * -1, f.y + 3.5 + Math.sin(this.clock * 9) * 0.004 * Math.min(1, Math.abs(t.v) / 15), f.z + f.dx * e * -1); cam.rotation.set(look.pitch - 0.04, h + Math.PI + look.yaw, 0); this.cab.position.copy(cam.position); this.cab.rotation.set(0, h + Math.PI, 0); }
    else if (this.view === 2) { if (snap || !this.post || Math.hypot(this.post.x - p.x, this.post.z - p.z) > 190 + Math.min(300, t.length * 0.3)) { const f = t.path.at(Math.min(t.path.end, t.s + 110 + Math.abs(t.v) * 3)), o = (Math.floor(t.s / 300) % 2 ? 1 : -1) * 13, x = f.x - f.dz * o, z = f.z + f.dx * o; this.post = { x, z, y: Math.max(f.y, this.ground(x, z) ?? f.y) + 2.4 }; } cam.position.set(this.post.x, this.post.y, this.post.z); cam.lookAt(p.x, p.y + 2.4, p.z); }
    else { const up = this.view === 3, yaw = h + Math.PI + look.yaw + back + (up ? 0 : -0.42), pitch = clamp((up ? 1.15 : 0.24) + look.pitch * -1, 0.05, 1.5), d = up ? 130 : 40, mid = up ? t.path.at(t.s - Math.min(60, t.length / 2)) : t.path.at(t.s - (back ? t.length : 9)); V.set(mid.x + Math.sin(yaw) * Math.cos(pitch) * d, mid.y + 2 + Math.sin(pitch) * d, mid.z + Math.cos(yaw) * Math.cos(pitch) * d); const g = this.ground(V.x, V.z); if (g !== null) V.y = Math.max(V.y, g + 1.6); cam.position.copy(V); cam.lookAt(mid.x, mid.y + 3, mid.z); }
    return { x: p.x, z: p.z, y: p.y, yaw: h, v: t.v };
  }

  /* ---------- screens ---------- */
  ui() {
    const pick = (this.pickTrain = el('div', { className: 'rr-list' })); this.chosen = 'grand';
    for (const [k, v] of Object.entries(TRAINS)) pick.append(el('button', { type: 'button', ariaPressed: String(k === this.chosen), on: { click: (e) => { this.chosen = k; for (const b of pick.children) b.ariaPressed = String(b === e.currentTarget); } } }, el('b', { textContent: v.name }), el('small', { textContent: v.sub })));
    const where = el('div', { className: 'rr-places' }, button('Nearest track', 'Start on the track nearest to where you are', () => this.here()), ...STATIONS.map((s) => button(s.name, 'Start at ' + s.name, () => this.goTo(s).then(() => { const p = this.geo.toMeters(s.lat, s.lon); return this.start(this.chosen, p.x, p.z, s); }))));
    this.total = el('p', { className: 'rr-note' });
    this.bookLine = el('p', { className: 'rr-note' });
    const scStops = el('div', { className: 'rr-places' }, ...STREETCAR_STOPS.map((q) => button(`${q.name} \u2014 ${q.street}${q.interchange ? ' \u00b7 interchange: HRM main station' : ''}`, 'Board the KC Streetcar at ' + q.name, () => this.goTo({ lat: q.lat, lon: q.lon, name: 'KC Streetcar \u00b7 ' + q.name }).then(() => { const p = this.geo.toMeters(q.lat, q.lon); return this.start('streetcar', p.x, p.z); }))));
    const scBlock = el('div', {}, el('h3', { textContent: `KC Streetcar \u00b7 RideKC route ${STREETCAR.route}` }), el('p', { className: 'rr-note', textContent: `${STREETCAR.operator} \u00b7 ${STREETCAR.vehicle} \u00b7 fare-free, hop on at any of the ${STREETCAR_STOPS.length} Main Street stops \u00b7 ${STREETCAR.miles} miles, Berkley Riverfront to UMKC. No booking, and it never counts against the ${MEMBER_CAPACITY}-member train cap. The Union Station stop is the interchange with the HRM main station: step off the streetcar and into the railroad, and back. On foot beside a stopped car, press V to board; aboard, V steps off at a stop.` }), scStops);
    this.panel = el('section', { id: 'railroad', hidden: true, ariaLabel: 'Railroad' }, el('div', { className: 'rr-head' }, el('h2', { textContent: 'Railroad' }), button('\u00d7', 'Close', () => this.open(false), { className: 'rr-x' })), el('p', { textContent: 'Real track, junctions and crossings. Pick a train, then where to start.' }), pick, el('h3', { textContent: 'Start at' }), where, scBlock, button('Live rail map', '', () => this.toggleMap()), this.total, this.bookLine, el('p', { className: 'rr-note', textContent: 'Track and crossings: Federal Railroad Administration. Other trains, signals and dispatching are simulated. A game, not engineer training.' }));
    const hold = (b, f) => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); f(true); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => f(false)); return b; };
    this.f = { speed: el('b', { textContent: '0' }), limit: el('span'), lamp: el('i', { className: 'rr-lamp' }), signal: el('span'), next: el('span'), train: el('span'), notch: el('output'), air: el('output'), way: el('span') };
    const F = this.f; this.msg = el('p', { className: 'rr-msg', role: 'status' });
    this.hud = el('section', { id: 'rr-hud', hidden: true, ariaLabel: 'Train controls' },
      el('div', { className: 'rr-top' }, el('div', { className: 'rr-speed' }, F.speed, el('small', { textContent: 'mph' }), F.limit), el('div', { className: 'rr-info' }, el('div', {}, F.lamp, F.signal), F.next, F.train), this.msg),
      el('div', { className: 'rr-lever rr-power' }, button('\u25b2', 'More power', () => this.power(1)), F.notch, button('\u25bc', 'Less power, then dynamic brake', () => this.power(-1))),
      el('div', { className: 'rr-mid' }, (this.hall = el('div', { className: 'rr-hall', hidden: true }, el('div', { className: 'rr-way' }, button('\u25c0', 'Next car forward', () => this.hop(1)), (this.f.hall = el('span')), button('\u25b6', 'Next car back', () => this.hop(-1))), el('div', { className: 'rr-walk' }, hold(button('Walk', 'Walk ahead, hold', () => {}), (on) => { this.stride = on ? 1 : 0; }), hold(button('Back up', 'Walk backward, hold', () => {}), (on) => { this.stride = on ? -1 : 0; })))), (this.switcher = el('div', { className: 'rr-way' }, button('\u25c0', 'Next switch: left', () => this.route(-1)), F.way, button('\u25b6', 'Next switch: right', () => this.route(1)))), el('div', { className: 'rr-row' }, hold(button('Horn', 'Horn, hold to blow', () => {}), (on) => this.horn(on)), button('View', 'Change camera view', () => this.look()), button('Map', 'Live rail map', () => this.toggleMap()), button('More', 'More controls', () => { this.more.hidden = !this.more.hidden; this.paint(); }))),
      el('div', { className: 'rr-lever rr-brake' }, button('Brake', 'Apply the train brake, a little more each press', () => this.brake(4)), F.air, button('Release', 'Release the train brake', () => this.brake(-26))));
    this.b = { bell: button('Bell', '', () => this.bell()), rev: button('Forward', 'Change direction', () => this.reverse()), sand: button('Sand', '', () => { const s = this.player?.sim; if (s) s.sand = !s.sand; this.paint(); }), ptc: button('Train control on', '', () => { this.ptc = !this.ptc; if (!this.ptc) this.penalty = null; this.paint(); }), auto: button('Engineer', 'Let the crew\u2019s engineer drive', () => this.engineer(!this.auto)), sound: button('Sound on', '', () => { this.sound.mute(!this.sound.muted); this.paint(); }) };
    this.sheet = el('p', { className: 'rr-note' }); this.guide = el('div', { className: 'rr-list rr-guide', hidden: true });
    this.more = el('section', { id: 'rr-more', hidden: true, ariaLabel: 'More train controls' }, el('div', { className: 'rr-head' }, el('h2', { textContent: 'Train' }), button('\u00d7', 'Close', () => { this.more.hidden = true; }, { className: 'rr-x' })), el('div', { className: 'rr-places' }, this.b.auto, this.b.rev, this.b.bell, this.b.sand, this.b.ptc, this.b.sound, button('Emergency brake', '', () => this.dump(), { className: 'rr-red' }), button('Start again', 'Put the train back on the track here', () => { const p = this.player?.path.at(this.player.s); this.more.hidden = true; if (p) { this.keep(); this.start(this.kind, p.x, p.z); } }), button('Change train', '', () => { this.more.hidden = true; this.open(true); }), button('Leave the train', '', () => this.exit('You stepped off the train.'))), this.guide, this.sheet);
    this.canvas = el('canvas', { ariaLabel: 'Map of railroad track, trains and stations. Drag to move, tap track for details.' }); this.pick = el('div', { className: 'rr-pick', hidden: true });
    this.map = el('section', { id: 'rr-map', hidden: true, ariaLabel: 'Live rail map' }, el('div', { className: 'rr-head' }, el('h2', { textContent: 'Live rail map' }), el('div', {}, button('\u2212', 'Zoom out', () => this.zoom(1.5)), button('+', 'Zoom in', () => this.zoom(1 / 1.5)), button('Find me', 'Center on the train', () => { this.pan = null; this.draw(); }), button('\u00d7', 'Close map', () => this.toggleMap(false), { className: 'rr-x' }))), this.canvas, this.pick, el('p', { className: 'rr-key' }, ...[['#f5b942', 'Your route'], ['#dfe6ef', 'Main'], ['#6f7d91', 'Yard, branch'], ['#3fa9ff', 'You'], ['#ff8f4a', 'Game trains']].map(([c, n]) => { const i = el('i'); i.style.background = c; return el('span', {}, i, n); })));
    this.scale = 9; this.pan = null; this.mapDrag(); document.body.append(this.panel, this.hud, this.more, this.map);
  }
  open(on = this.panel.hidden) { this.panel.hidden = !on; if (on) { this.show(); this.map.hidden = true;
      let bookings = []; try { bookings = JSON.parse(localStorage.getItem(BOOKING_KEY) || '[]'); } catch { /* no storage here */ }
      const lines = ['grand', 'passenger'].map((k) => { const n = bookedMembers(bookings, k); return `${TRAINS[k].name}: ${n}/${MEMBER_CAPACITY} members booked${runFull(bookings, k) ? ' \u2014 FULL, bookings closed' : ''}`; });
      this.bookLine.textContent = bookings.length ? 'Member bookings (booked in the MEMBERS tab): ' + lines.join(' \u00b7 ') : 'No member bookings yet \u2014 rides, sleeper rooms and the party car are booked in the MEMBERS tab.';
      const b = this.book; this.total.textContent = b.miles > 0.05 || b.stops ? `Your logbook: ${b.miles.toFixed(1)} miles, ${b.stops} station stop${b.stops === 1 ? '' : 's'}.` : ''; } this.onOpen?.(on); }
  here() { const c = this.where(); return this.start(this.chosen, c.x, c.z); }
  note(t) { this.msg.textContent = t; this.noted = this.clock; }
  paint() {
    document.body.classList.toggle('rr-on', this.riding); const t = this.player, F = this.f, put = (e, v) => { if (e.textContent !== v) e.textContent = v; }; if (!t) return; const s = t.sim, far = (d) => d > 800 ? (d / MILE).toFixed(1) + ' mi' : Math.round(d * FT / 50) * 50 + ' ft';
    put(F.speed, String(Math.round(Math.abs(s.v) * MPH))); put(F.limit, `limit ${this.limit ?? '\u2013'}${this.listed ? '' : ' est.'}`); F.speed.parentElement.classList.toggle('over', Math.abs(s.v) * MPH > (this.limit ?? 99) + 2);
    const n = this.next; F.lamp.dataset.a = n ? n.aspect : ''; put(F.signal, n ? `${ASPECT[n.aspect]} \u00b7 ${far(n.s - t.s)}` : 'No signal ahead'); const st = this.station;
    put(F.next, st && !this.done.has(st.id) && st.s > t.s - 60 ? `${st.name} \u00b7 ${far(Math.max(0, st.s - t.s))}` : this.change ? `${this.change.mph} mph in ${far(this.change.s - t.s)}` : (() => { const c = t.near?.find((c) => c.s > t.s && !c.c.priv); return c ? `Crossing: ${c.c.street || 'road'} \u00b7 ${far(c.s - t.s)}` : ''; })());
    const g = (this.feel?.grade || 0) * 100; put(F.train, `${Math.abs(g) < 0.05 ? 'Level' : Math.abs(g).toFixed(1) + '% ' + (g > 0 ? 'up' : 'down')}${s.slip ? ' \u00b7 WHEEL SLIP' : ''}`);
    put(F.notch, s.notch > 0 ? 'Run ' + s.notch : s.notch < 0 ? 'Dyn ' + -s.notch : 'Idle'); put(F.air, s.emergency ? 'EMERG' : s.air ? Math.round(s.pipe) + ' psi' : s.pipe < 88 ? 'Filling ' + Math.round(s.pipe) : 'Off');
    const j = t.path.junctions(t.s, 6000)[0]; if (!j) put(F.way, 'No junction near'); else { const w = j.ways[j.on] || j.ways[0]; put(F.way, `${Math.abs(w.turn) < 0.09 ? 'Straight' : w.turn > 0 ? 'Right' : 'Left'} \u00b7 ${far(j.at - t.s)}${w.arc.sub ? ' \u00b7 ' + w.arc.sub.toLowerCase() : ''}`); }
    const hall = this.view === 4 && !!this.aboard; this.hall.hidden = !hall; this.switcher.hidden = hall; if (hall) { const k = t.cars[this.me.car].kind, n = this.aboard.in(this.me.car); put(F.hall, `${PLANS[k].name} \u00b7 ${n} guest${n === 1 ? '' : 's'}`); } this.b.auto.hidden = !TRAINS[this.kind].stops; put(this.b.auto, this.auto ? 'Engineer is driving' : 'Let the engineer drive'); this.b.auto.ariaPressed = String(!!this.auto);
    if (this.warn) { put(this.msg, this.warn); this.noted = this.clock; } else if (this.clock - (this.noted || 0) > 6) put(this.msg, '');
    if (this.kind === 'streetcar' && !this.warn) { const sc = this.sc; put(this.msg, sc?.exitNext ? 'Exiting at the next stop \u2014 V cancels' : Math.abs(s.v) < 0.15 && this.scStopNear(this.scPos(), 26) ? 'V \u2014 exit here' : 'V \u2014 exit at the next stop'); } this.msg.classList.toggle('bad', !!this.warn || !!this.penalty);
    put(this.b.rev, s.reverser > 0 ? 'Forward' : 'Reverse'); this.b.bell.ariaPressed = String(!!this.ringing); this.b.sand.ariaPressed = String(s.sand); put(this.b.ptc, 'Train control ' + (this.ptc ? 'on' : 'off')); put(this.b.sound, 'Sound ' + (this.sound.muted ? 'off' : 'on'));
    this.guide.hidden = !this.aboard; if (this.aboard && !this.more.hidden) { if (this.guide.owner !== this.aboard) { this.guide.owner = this.aboard; this.guide.replaceChildren(el('p', { className: 'rr-note' }), ...t.cars.flatMap((c, i) => PLANS[c.kind] ? [el('button', { type: 'button', on: { click: () => { this.me.car = i; this.me.z = 9; this.more.hidden = true; this.look(4); } } }, el('b'), el('small', { textContent: PLANS[c.kind].has }))] : [])); } const at = t.cars.map((c, i) => i).filter((i) => PLANS[t.cars[i].kind]); put(this.guide.children[0], `${this.aboard.count} passengers and ${this.aboard.crew.length} crew aboard. Tap a car to walk in.`); at.forEach((i, n) => put(this.guide.children[n + 1].firstChild, `${PLANS[t.cars[i].kind].name} \u00b7 ${this.aboard.in(i)}`)); }
    if (!this.more.hidden) { const q = this.score, a = t.path.at(t.s).arc; const engines = [...new Set(t.cars.filter((c) => c.hp).map((c) => c.name))]; put(this.sheet, `${TRAINS[this.kind].name}${engines.length ? ' \u00b7 power: ' + engines.map((n) => { const c = t.cars.find((q) => q.name === n); return `${n} \u00b7 ${c.hp.toLocaleString()} hp \u00b7 ${Math.round(c.pull / 4448).toLocaleString()} lbf starting tractive effort`; }).join(' + ') : ''}: ${Math.round(t.length * FT).toLocaleString()} ft, ${Math.round(s.mass / 907).toLocaleString()} tons. On ${a.owner || 'unnamed'} ${a.sub || ''}, ${NET_NAME[a.net] || 'track'}, ${a.tracks} track${a.tracks > 1 ? 's' : ''}. This trip: ${(Math.max(0, t.s - q.from) / MILE).toFixed(1)} mi, top ${Math.round(q.top)} mph, ${q.stops} stops, ${q.horn} crossings sounded, ${q.missed} missed, ${q.over} train-control stops, ${q.red} signals passed at stop.`); }
  }
  toggleMap(on = this.map.hidden) { this.map.hidden = !on; document.body.classList.toggle('rr-map', on); if (on) { this.panel.hidden = true; this.onOpen?.(false); this.show(); this.more.hidden = true; this.pick.hidden = true; this.draw(); } }
  zoom(k) { this.scale = clamp(this.scale * k, 0.7, 40); this.draw(); }
  centre() { if (this.pan) return this.pan; if (this.player) { const p = this.player.path.at(this.player.s); return { x: p.x, z: p.z }; } return this.where(); }
  mapDrag() {
    const c = this.canvas, f = new Map(); let moved = 0;
    c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); f.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; });
    c.addEventListener('pointermove', (e) => { const p = f.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; moved += Math.abs(dx) + Math.abs(dy); if (f.size === 2) { const o = [...f].find(([i]) => i !== e.pointerId)[1], a = Math.hypot(p.x - o.x, p.y - o.y), b = Math.hypot(e.clientX - o.x, e.clientY - o.y); if (a > 8 && b > 8) this.scale = clamp(this.scale * a / b, 0.7, 40); } else if (moved > 5) { const m = this.centre(); this.pan = { x: m.x - dx * this.scale, z: m.z - dy * this.scale }; } p.x = e.clientX; p.y = e.clientY; this.draw(); });
    for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, (e) => { f.delete(e.pointerId); if (n === 'pointerup' && moved < 6) { const r = c.getBoundingClientRect(), m = this.centre(); this.tap(m.x + (e.clientX - r.left - r.width / 2) * this.scale, m.z + (e.clientY - r.top - r.height / 2) * this.scale); } });
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
  }
  tap(x, z) { const q = this.net.nearest(x, z, 24 * this.scale); this.pick.hidden = !q; if (!q) return; const a = q.arc, l = this.net.limit(a, q.s); this.pick.replaceChildren(el('b', { textContent: [a.owner, a.sub].filter(Boolean).join(' ') || 'Unnamed track' }), el('span', { textContent: `${NET_NAME[a.net] || 'Track'} \u00b7 ${a.tracks} track${a.tracks > 1 ? 's' : ''} \u00b7 ${l.mph} mph ${l.listed ? 'timetable' : 'estimated'}${a.yard ? ' \u00b7 ' + a.yard : ''}` }), button('Start a train here', '', () => { const g = this.geo.toLatLon(q.x, q.z); this.toggleMap(false); if (this.player) this.keep(); this.goTo({ lat: g.lat, lon: g.lon, name: a.sub || 'the track' }).then(() => this.start(this.chosen, q.x, q.z)); })); }
  draw() {
    const c = this.canvas, r = c.getBoundingClientRect(); if (!r.width) return; const k = Math.min(2, devicePixelRatio || 1), W = Math.round(r.width * k), H = Math.round(r.height * k); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d'), m = this.centre(), q = k / this.scale, X = (x) => (x - m.x) * q + W / 2, Y = (z) => (z - m.z) * q + H / 2, pad = 60; g.fillStyle = '#0a0f19'; g.fillRect(0, 0, W, H); g.lineJoin = g.lineCap = 'round';
    const jump = Math.max(1, Math.round(this.scale / 2)), line = (arc) => { g.beginPath(); let on = false; for (let i = 0; ; i = Math.min(arc.n, i + jump)) { const x = X(arc.X[i]), y = Y(arc.Z[i]); on ||= x > -pad && y > -pad && x < W + pad && y < H + pad; i ? g.lineTo(x, y) : g.moveTo(x, y); if (i === arc.n) break; } if (on) g.stroke(); };
    for (const main of [false, true]) { g.strokeStyle = main ? '#dfe6ef' : '#6f7d91'; g.lineWidth = (main ? 2.2 : 1.1) * k; for (const a of this.net.arcs.values()) if ((a.net === 'M') === main) line(a); }
    const t = this.player; if (t) { g.strokeStyle = '#f5b942'; g.lineWidth = 4 * k; g.beginPath(); for (let d = t.s, i = 0; d < Math.min(t.path.end, t.s + 7000); d += 40, i++) { const p = t.path.at(d); g[i ? 'lineTo' : 'moveTo'](X(p.x), Y(p.z)); } g.stroke(); for (const s of this.ahead || []) { if (s.s < t.s) continue; const p = t.path.at(s.s); g.fillStyle = ['#ff3b2f', '#ffc02e', '#35e07a'][s.aspect]; g.beginPath(); g.arc(X(p.x), Y(p.z), 4 * k, 0, 7); g.fill(); } }
    for (const [o, color] of [...this.others.map((o) => [o, '#ff8f4a']), ...(t ? [[t, '#3fa9ff']] : [])]) { g.strokeStyle = color; g.lineWidth = 6 * k; g.beginPath(); for (let d = Math.max(o.path.start, o.tail), i = 0; ; d = Math.min(o.s, d + 30), i++) { const p = o.path.at(d); g[i ? 'lineTo' : 'moveTo'](X(p.x), Y(p.z)); if (d >= o.s) break; } g.stroke(); const p = o.path.at(o.s); g.fillStyle = color; g.beginPath(); g.arc(X(p.x), Y(p.z), 6 * k, 0, 7); g.fill(); }
    g.font = `600 ${13 * k}px system-ui, sans-serif`; g.textBaseline = 'middle'; for (const s of STATIONS) { const p = this.geo.toMeters(s.lat, s.lon), x = X(p.x), y = Y(p.z); if (x < 0 || y < 0 || x > W || y > H) continue; g.fillStyle = '#fff'; g.fillRect(x - 4 * k, y - 4 * k, 8 * k, 8 * k); g.lineWidth = 4 * k; g.strokeStyle = '#0a0f19'; g.strokeText(s.name, x + 9 * k, y); g.fillText(s.name, x + 9 * k, y); }
    if (!this.net.arcs.size) { g.fillStyle = '#b8c2d1'; g.textAlign = 'center'; g.fillText(this.trackError || 'Loading track\u2026', W / 2, H / 2); g.textAlign = 'left'; }
  }
}
function trackMaterials(reflect) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#77736c'; g.fillRect(0, 0, 256, 512); let n = 7; const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) { const v = 70 + r() * 110; g.fillStyle = `rgb(${v},${v * 0.96},${v * 0.9})`; g.fillRect(r() * 256, r() * 512, 1 + r() * 3, 1 + r() * 3); }
  for (let i = 0; i < 8; i++) { const y = i * 64 + 18; g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(64, y - 2, 128, 32); g.fillStyle = ['#4a3f35', '#54483c', '#433930'][i % 3]; g.fillRect(66, y, 124, 27); for (let j = 0; j < 26; j++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.16)' : 'rgba(255,240,220,.07)'; g.fillRect(66, y + r() * 26, 124, 1); } g.fillStyle = '#6b5646'; g.fillRect(94, y + 7, 14, 13); g.fillRect(148, y + 7, 14, 13); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  return { bed: new THREE.MeshStandardMaterial({ map: t, roughness: 1 }), iron: new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xc4cad0, roughness: 0.2, metalness: reflect ? 0.95 : 0.35 }), pier: new THREE.MeshStandardMaterial({ color: 0x8d8a83, roughness: 0.95, side: THREE.DoubleSide }) };
}
