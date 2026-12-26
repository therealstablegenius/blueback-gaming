/**
 * The Kansas City History Tour, led by Howard, on the real 3D map. Buy a seat on the Starliner-25, the tour bus Howard designed, and ride with whoever is on
 * it, anywhere in the world; or go your own way in one of Howard's cars with a friend beside you, on a bicycle, a recumbent,
 * a motorcycle, under a paraglider, in the VTOL, or on foot. Howard is at every stop, because he's the only one who works here;
 * Ezmerelda does the talking (kc-voice.js). Tours leave every hour on the hour and can be reserved a day ahead.
 * The bus runs by the clock (tour-core.js). Other people come over the live line (src/tour-hub.ts); without it the tour still
 * runs, just without company. Tickets are play credits from the shared Blueback save: no money, no AfroKoin on a chain.
 */
import * as THREE from './three.module.js';
import * as T from './tour-core.js';
import { HISTORY, HISTORY_THEMES, GUIDE, GUIDE_THEMES } from './kc-tour-data.js';
import { LiveLine } from './drag-live.js';
import { Narrator } from './kc-voice.js';
import { AT, NEXT, SAY, PAID_FOR, placeLine } from './kc-tour-lines.js';
import { buildHoward, animateHuman } from './truth-ave-humans.js';
import { makeVehicle } from './kc-vehicles.js';
import { buildCraft } from './aero-vehicles.js';
import { KernelTrack } from './kc-flight.js';
import { rideMesh, sitter, walkerMesh, buildBus, Passengers, seatAt } from './kc-rides.js';
import { bookings, credits, icsLink, invite, keepBookings, save, saved, spend, when } from './kc-tour-book.js';
import { findPlace } from './kc-live.js';
import { nearestOnStreets } from './kc-grid.js';

const MI = 1609.34, el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x !== undefined) n.textContent = x; return n; };

const seedOf = (id) => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 9973; return h + 1; };
const clockText = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };


export class Tour {
  /** g: what the map lends us { scene, camera, cam, geo, city, ground, go, setMode, say, drive, garage, craft, low, wall, stopOthers }. */
  constructor(host, g) {
    Object.assign(this, g, { host, open: false, mode: null, peers: new Map(), buses: new Map(), riders: [], tallyOf: {}, online: 0, sent: 0, age: 0, seen: new Set(), chat: [], muted: new Set(), look: 0 }); host.hidden = true;
    const r = T.route(); this.at = r.at; this.pts = r.pts.map(([lat, lon]) => this.geo.toMeters(lat, lon)); this.stops = T.STOPS.map((s) => ({ ...s, ...this.geo.toMeters(s.lat, s.lon) }));
    this.cap = el('div'); this.cap.id = 'tour-cap'; this.cap.hidden = true; this.cap.setAttribute('role', 'status'); this.hud = el('div'); this.hud.id = 'tour-hud'; this.hud.hidden = true; document.body.append(this.cap, this.hud);
    this.speaker = new Narrator({ caption: (t) => { this.cap.hidden = !t; if (t) this.cap.replaceChildren(el('b', '', 'Ezmerelda'), document.createTextNode(t)); }, quiet: (on) => { this.hushed = on; this.tune(); this.duck?.(on); } }); this.speaker.setSound(saved().sound !== false); this.booked = {}; this.bookings = bookings();
    this.line = new LiveLine((m) => this.heard(m), location.origin.replace(/^http/, 'ws') + '/tour/ws'); this.name = saved().name || ''; this.build(); setTimeout(() => this.live(true), 2500); // so people know who else is here
  }
  now() { return this.line.open && this.line.best < Infinity ? performance.now() + this.line.offset : Date.now(); }
  send(m) { this.line.send(m); }
  async live(quiet = false) { if (this.line.open) return true; try { await this.line.connect(); this.send({ t: 'hello', name: this.name }); return true; } catch { if (!quiet) this.note('The live line didn\u2019t answer, so you\u2019re touring on your own for now.'); return false; } }

  /* ---------------- the bus ---------------- */
  /** Where the route is, s metres along: on the right-hand side, facing the way it goes. */
  along(s) {
    const one = (q) => { q = ((q % T.LENGTH) + T.LENGTH) % T.LENGTH; let a = 0, b = this.at.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (this.at[m] <= q) a = m; else b = m; } const k = (q - this.at[a]) / ((this.at[b] - this.at[a]) || 1), p = this.pts[a], n = this.pts[b]; return { x: p.x + (n.x - p.x) * k, z: p.z + (n.z - p.z) * k }; };
    const p = one(s), a = one(Math.max(0, s - 5)), b = one(Math.min(T.LENGTH - 0.01, s + 7)), d = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / d, uz = (b.z - a.z) / d; return { x: p.x - uz * 1.9, z: p.z + ux * 1.9, yaw: Math.atan2(ux, uz) };
  }
  bus(n) { let b = this.buses.get(n); if (!b) { b = { g: buildBus('STARLINER-25 \u00b7 KANSAS CITY HISTORY TOUR'), yaw: null, y: null, s: null }; b.g.rotation.order = 'YXZ'; b.folk = new Passengers(b.g); this.scene.add(b.g); this.buses.set(n, b); this.fill(n); } return b; }
  /** Real riders in their own seats, and made-up ones in the rest so the bus never feels empty. */
  fill(n) { const b = this.buses.get(n); if (!b) return; const real = n === this.dep ? this.riders : [], taken = new Map(real.map((r) => [r.seat, r])); if (n === this.dep && this.mode === 'bus') taken.set(this.seat, { id: 'me' }); const list = []; for (let i = 0; i < T.SEATS; i++) { const r = taken.get(i); if (r) { if (r.id !== 'me') list.push({ seat: i, seed: seedOf(r.id) }); } else if ((i * 7 + n * 3) % 5 < 3) list.push({ seat: i, seed: i * 13 + n % 97 + 2 }); } b.folk.seat(list); b.g.userData.lights(new Set(taken.keys()), new Set(list.map((q) => q.seat).filter((i) => !taken.has(i)))); for (const t of b.tags || []) { b.g.remove(t); t.material.map.dispose(); t.material.dispose(); } b.tags = real.filter((r) => r.id !== this.id).map((r) => { const t = this.tag(r.name), s = seatAt(r.seat); t.position.set(s.x, s.y + 0.95, s.z); t.scale.multiplyScalar(0.2); b.g.add(t); return t; }); }
  drive_buses(dt, me) {
    const now = this.now(), on = T.buses(now), keepers = new Set(); if (this.mode === 'bus' && this.my && T.busAt(this.dep, now).state === 'done') { this.my.at = T.busAt(this.dep, now); keepers.add(this.dep); }
    for (const n of on) {
      const at = T.busAt(n, now); if (at.state === 'done') continue;  const p = this.along(at.s), mine = this.mode === 'bus' && n === this.dep; if (!mine && Math.hypot(p.x - me.x, p.z - me.z) > (this.low ? 500 : 900)) continue;
      const b = this.bus(n); keepers.add(n); const y = this.ground(p.x, p.z) ?? b.y ?? me.y ?? 0, f = this.ground(p.x + Math.sin(p.yaw) * 4, p.z + Math.cos(p.yaw) * 4) ?? y, r = this.ground(p.x - Math.sin(p.yaw) * 4, p.z - Math.cos(p.yaw) * 4) ?? y;
      const first = b.yaw === null; if (first) { b.yaw = p.yaw; b.y = y; b.pitch = 0; } let d = p.yaw - b.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); b.yaw += d * Math.min(1, dt * 3.2); b.y += (y - b.y) * (first ? 1 : Math.min(1, dt * 6)); b.pitch += (Math.atan2(r - f, 8) - b.pitch) * Math.min(1, dt * 3);
      b.g.position.set(p.x, b.y + 0.05, p.z); b.g.rotation.set(b.pitch, b.yaw, 0); if (b.s !== null) b.g.userData.roll(Math.max(0, at.s - b.s)); b.s = at.s; b.g.userData.show(dt, { hyper: mine && performance.now() < (this.warp || 0), bass: this.bass, calm: this.calm, cutaway: mine && this.view === 3 }); if (mine) this.my = { at, b };
    }
    for (const [n, b] of this.buses) if (!keepers.has(n)) { this.scene.remove(b.g); b.g.traverse((o) => { o.geometry?.dispose(); }); for (const t of b.tags || []) { t.material.map.dispose(); t.material.dispose(); } this.buses.delete(n); }
  }
  async board(n) {
    if (this.busy) return; this.busy = true; const live = await this.live(); this.busy = false; const fare = !this.bookingFor(n) && credits() >= T.FARE;
    if (live) { this.asked = { n, fare }; this.send({ t: 'board', dep: n, seat: 8 + Math.floor(Math.random() * 12), code: this.bookingFor(n)?.code }); setTimeout(() => { if (this.asked?.n === n) { this.asked = null; this.note('No answer from the ticket window. Try again.'); } }, 6000); } else this.aboard(n, 10, fare);
  }
  aboard(n, seat, fare) {
    if (fare) spend(T.FARE); this.leave(true); this.stopTalk(); this.dep = n; this.seat = seat; this.riders = []; this.mode = 'bus'; this.told = -1; this.saidPromo = false; this.view = 0; this.warp = 0; this.cam.yaw = 0; this.cam.pitch = -0.04; this.setMode('ride'); this.bus(n); this.fill(n); this.show(false);
    const at = T.busAt(n, this.now()); this.say(`Seat ${seat + 1}. ${fare ? 'Ticket: ' + T.FARE + ' play credits.' : this.bookingFor(n) ? 'Your reservation is checked in.' : 'Standby seat, on the house.'}`); this.talk(at.state === 'boarding' ? SAY.board : SAY.late); if (at.state !== 'boarding') this.talk(at.stop === null ? NEXT[at.next] : AT[at.stop]); this.told = at.state === 'boarding' ? -1 : at.stop === null ? 'to' + at.next : 'at' + at.stop; if (at.state !== 'boarding') this.saidPromo = at.next > 7; this.draw();
  }
  /* ---------------- reservations ---------------- */
  bookingFor(n) { return this.bookings.find((b) => b.dep === n); }
  keepBookings() { keepBookings(this.bookings); this.busKey = ''; this.draw(); }
  async book(n) { if (credits() < T.FARE) return this.note(`A reservation is ${T.FARE} play credits. You can still ride standby for free when the doors open.`); if (!(await this.live())) return; this.send({ t: 'book', dep: n, seat: 8 + Math.floor(Math.random() * 12) }); }
  async cancel(n) { const b = this.bookingFor(n); if (b && (await this.live())) this.send({ t: 'cancel', dep: n, code: b.code }); }

  /* ---------------- getting on and off things ---------------- */
  /** Leave the bus, the passenger seat or the wing. quiet: another ride follows right away. */
  leave(quiet = false) {
    const was = this.mode; if (!was) return; if ((was === 'bus' || was === 'pass') && this.line.open) this.send({ t: 'off' }); if (was === 'bus') { this.hum(false); const b = this.buses.get(this.dep); if (b && this.guideOn === b) { b.g.remove(this.howard); this.guideOn = null; } this.my = null; const n = this.dep; this.dep = null; this.riders = []; this.fill(n); }
    if (was === 'glide') this.scene.remove(this.wing); this.mode = null; this.driver = null; if (!quiet) this.stopTalk(); this.draw();
  }
  off() { const p = { x: this.cam.px, z: this.cam.pz }; this.leave(); this.cam.px = p.x; this.cam.pz = p.z; this.setMode('walk'); this.say('You stepped off. Howard will be around.'); }
  async take(id) {
    const ride = T.RIDES.find((r) => r.id === id), i = this.garage.findIndex((c) => c.kind === id); this.leave(true); if (this.see) this.live();
    if (id === 'walk') this.setMode('walk'); else if (id === 'vtol') { if (this.cam.mode === 'fly') this.setMode('orbit'); this.setMode('fly'); }
    else if (id === 'glide') this.lift(); else { this.drive.choose(i); if (this.cam.mode !== 'drive') this.setMode('drive'); this.onCar?.(); }
    this.show(false); this.stopTalk(); this.talk(ride.car ? SAY.car : SAY[{ cycle: 'bike', recumbent: 'bike', valkyrie: 'bike' }[id] || id]); this.draw();
  }
  lift() { const p = this.cam.mode === 'orbit' ? { x: this.cam.x, z: this.cam.z } : { x: this.cam.px, z: this.cam.pz }, y = this.ground(p.x, p.z) ?? this.cam.y; this.air = { x: p.x, z: p.z, y: y + 140, yaw: this.cam.yaw + Math.PI, v: 11, vy: 0, bank: 0 }; this.floor = y; (this.airTrack ||= new KernelTrack({ mass: 110 })).place(p.x, y + 140, p.z, 0, 0, 0, -this.cam.yaw); this.wing ||= rideMesh('glide', { low: this.low, seed: 4 }); this.scene.add(this.wing); this.mode = 'glide'; this.look = 0; this.setMode('ride'); }
  /** One frame of whatever is carrying you. input: { ahead, turn, up, brake }. Moves the camera; returns where you are. */
  ride(dt, input) {
    const c = this.cam, V = this.camera;
    if (this.mode === 'bus') { this.drive_buses(dt, { x: c.px, z: c.pz }); this.moved = true; } // move the bus before the camera, or the seat trails behind it
    if (this.mode === 'bus' && this.my) {
      const { b } = this.my, s = seatAt(this.seat), q = b.g.position; c.px = c.x = q.x; c.pz = c.z = q.z; c.py = q.y + 1.9;
      if (this.view) { const cut = this.view === 3, bass = this.view === 2, a = b.yaw + (bass ? Math.PI : 0) + (bass ? 0 : 0.7) + c.yaw; if (bass) { V.position.set(0, 1.75, 0.6).applyEuler(b.g.rotation).add(q); V.rotation.set(c.pitch, b.yaw + c.yaw, 0); } else { const e = Math.max(0.05, Math.min(1.4, (cut ? 0.85 : 0.24) - c.pitch)), d = 15; V.position.set(q.x + Math.sin(a) * d * Math.cos(e), q.y + 1.2 + Math.sin(e) * d, q.z + Math.cos(a) * d * Math.cos(e)); V.lookAt(q.x, q.y + 1.2, q.z); } return { x: c.px, y: b.y, z: c.pz, yaw: V.rotation.y }; }
      const p = new THREE.Vector3(s.x, s.y + 0.98, s.z + 0.05).applyEuler(b.g.rotation).add(b.g.position); V.position.copy(p); V.rotation.set(c.pitch, b.yaw + Math.PI + c.yaw, 0); c.px = c.x = b.g.position.x; c.pz = c.z = b.g.position.z; c.py = p.y; return { x: c.px, y: b.y, z: c.pz, yaw: b.yaw + Math.PI + c.yaw };
    }
    if (this.mode === 'pass' && this.driver) { // the cars have no insides to look out of, so ride along just behind
      const d = this.driver, y = d.g ? d.g.position.y : d.y, x = d.g ? d.g.position.x : d.x, z = d.g ? d.g.position.z : d.z, yaw = d.g ? d.g.rotation.y : d.r, a = yaw + Math.PI + c.yaw, e = Math.max(0.05, Math.min(1.2, 0.24 - c.pitch)); V.position.set(x + Math.sin(a) * 8.5 * Math.cos(e), Math.max((this.ground(x, z) ?? y) + 0.8, y + 1 + Math.sin(e) * 8.5), z + Math.cos(a) * 8.5 * Math.cos(e)); V.lookAt(x, y + 1.2, z); c.px = c.x = x; c.pz = c.z = z; c.py = y + 1.2; return { x, y, z, yaw: yaw + Math.PI + c.yaw };
    }
    if (this.mode === 'glide') {
      const f = this.ground(this.air.x, this.air.z); if (f !== null) this.floor = f; const was = this.air, n = T.stepGlide(was, dt, input, this.floor), k = this.airTrack;
      // the wing's numbers are what it feels (indicated); the aerospace kernel flies it at true airspeed for the air at its height, on its RK4 solver
      if (k && dt > 0) { const tas = 1 / Math.sqrt(k.air(was.y).sigma) / dt, p = k.move(dt, was.x, was.y, was.z, (n.x - was.x) * tas, (n.y - was.y) * tas, (n.z - was.z) * tas, Math.PI - n.yaw, 0, n.bank); n.x = p[0]; n.z = p[2]; n.y = Math.max(this.floor, p[1]); }
      if (this.wall(n.x, n.y + 1, n.z)) { n.x = was.x; n.z = was.z; n.v = 0; n.y = was.y + dt * 2; n.yaw = was.yaw + dt * 1.2; } this.air = n; if (!this.onMap(n.x, n.z)) { this.air = { ...was, yaw: was.yaw + Math.PI }; this.say('That is the edge of the Kansas City map.'); }
      const g = this.wing; g.position.set(n.x, n.y, n.z); g.rotation.y = n.yaw; g.userData.aero.update(dt, { bank: n.bank, motor: input.up }); this.look *= 1 - Math.min(1, dt * 0.8); const yaw = n.yaw + Math.PI + this.look + c.yaw, e = 0.28 - c.pitch * 0.5; V.position.set(n.x + Math.sin(yaw) * 18 * Math.cos(e), Math.max(this.floor + 1.5, n.y + 3 + Math.sin(e) * 18), n.z + Math.cos(yaw) * 18 * Math.cos(e)); V.lookAt(n.x, n.y + 2, n.z);
      c.px = c.x = n.x; c.pz = c.z = n.z; c.py = n.y + 1.7; return { x: n.x, y: n.y, z: n.z, yaw };
    }
    return { x: c.px, y: c.py, z: c.pz, yaw: c.yaw };
  }
  /** Back on this place in whatever you were riding. */
  async travel(lat, lon, label) { const m = this.cam.mode, glide = this.mode === 'glide'; if (this.mode && !glide) this.leave(); if (m === 'drive' || m === 'ride') { this.leave(true); this.setMode('orbit'); } await this.go(lat, lon, label); if (m !== 'drive' && !glide) { if (m === 'ride') this.setMode('walk'); return; } const p = this.geo.toMeters(lat, lon), t0 = performance.now(); while (this.ground(p.x, p.z) === null && performance.now() - t0 < 15000) await new Promise((r) => setTimeout(r, 150)); this.cam.x = p.x; this.cam.z = p.z; if (glide) this.lift(); else this.setMode('drive'); }
  async visit(place) {
    let at = place.at; if (typeof at === 'string') { this.say(`Looking up ${place.name}\u2026`); try { const h = (await findPlace(at))[0]; at = h ? [h.lat, h.lon] : null; } catch (e) { return this.say(e.message); } if (!at) return this.say(`The address search didn\u2019t find ${place.name}.`); this.found ||= new Map(); this.found.set(place, at); }
    this.target = { ...place, lat: at[0], lon: at[1], ...this.geo.toMeters(at[0], at[1]) }; this.seen.delete(place.name); this.show(false); await this.travel(at[0], at[1], place.name);
  }

  /* ---------------- Howard ---------------- */
  talk(text) { this.speaker.say(text); }
  stopTalk() { this.speaker.stop(); this.cap.hidden = true; }
  guide() { if (!this.howard) { this.howard = buildHoward(); const h = this.howard.userData.howard; h.halo.visible = h.aura.visible = false; h.glow.intensity = 0; h.suit.emissiveIntensity = 0.03; h.suit.metalness = 0.1; h.suit.roughness = 0.75; h.suit.color.set(0x232838); } return this.howard; }
  /** On the bus he stands up front, facing you. Anywhere else he is waiting at the nearest stop. */
  lead(dt, me) {
    if (this.mode === 'bus' && this.my) {
      const { at, b } = this.my, h = this.guide(); if (this.guideOn !== b) { h.removeFromParent(); b.g.add(h); h.position.set(0, 0.64, 4); h.rotation.set(0, Math.PI, 0); h.visible = true; this.guideOn = b; } animateHuman(h, dt, 0, 0);
      if (at.state === 'done') { const bye = SAY.end; this.off(); this.talk(bye); return; }
      const key = at.stop === null ? 'to' + at.next : 'at' + at.stop; if (at.state === 'rolling' && this.told !== key) { this.told = key; if (at.stop !== null && at.into < 25_000) { this.speaker.stop(); this.talk(AT[at.stop]); } else if (at.stop === null) { this.talk(NEXT[at.next]); if (at.next === 7 && !this.saidPromo) { this.saidPromo = true; this.talk(SAY.promo); } } } return;
    }
    if (this.guideOn) this.guideOn = null; if (!this.host.dataset.started) return; this.gAge = (this.gAge || 0) + dt; if (this.gAge > 0.5) { this.gAge = 0; const near = [...(this.target ? [this.target] : []), ...this.stops, ...this.placed()].map((s) => ({ s, d: Math.hypot(s.x - me.x, s.z - me.z) })).sort((a, b) => a.d - b.d)[0], here = near && near.d < 260 && this.cam.mode !== 'orbit' ? near.s : null;
      if (here !== this.here) { this.here = here; if (here) { const h = this.guide(), n = nearestOnStreets(this.city.near(here.x, here.z, 140).flatMap((t) => t.streets.filter((q) => q.cls <= 3)), here.x, here.z), k = n ? Math.min(1, (n.street.width / 2 + 2) / (n.d || 1)) : 0; const x = n ? n.x + (here.x - n.x) * k : here.x, z = n ? n.z + (here.z - n.z) * k : here.z; h.removeFromParent(); this.scene.add(h); h.position.set(x, this.ground(x, z) ?? me.y, z); this.spot = { x, z }; h.visible = true; } else if (this.howard) this.howard.visible = false; } }
    if (!this.here) return; const h = this.howard, y = this.ground(this.spot.x, this.spot.z); if (y !== null) h.position.y = y; h.rotation.y = Math.atan2(me.x - this.spot.x, me.z - this.spot.z); animateHuman(h, dt, 0, 0);
    const d = Math.min(Math.hypot(me.x - this.spot.x, me.z - this.spot.z), Math.hypot(me.x - this.here.x, me.z - this.here.z)); if (d < (this.mode === 'glide' || this.cam.mode === 'fly' ? 140 : 55) && !this.seen.has(this.here.name)) { this.seen.add(this.here.name); this.speaker.stop(); const i = this.stops.indexOf(this.here); this.talk(i >= 0 ? AT[i] : placeLine(this.here)); if (this.target && this.target.name === this.here.name) this.target = this.next(this.here); }
  }
  placed() { return this.spots ||= HISTORY.filter((p) => Array.isArray(p.at)).map((p) => ({ ...p, ...this.geo.toMeters(p.at[0], p.at[1]) })).filter((p) => !this.stops.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < 90)); }
  next(p) { const list = this.stops.includes(p) ? this.stops : (p.guide ? GUIDE : HISTORY).filter((q) => q.theme === p.theme && Array.isArray(q.at)), i = list.findIndex((q) => q.name === p.name), n = list[(i + 1) % list.length]; return !n || n.name === p.name ? null : n.x !== undefined ? n : { ...n, lat: n.at[0], lon: n.at[1], ...this.geo.toMeters(n.at[0], n.at[1]) }; }

  /* ---------------- everybody else ---------------- */
  tag(text) { const c = document.createElement('canvas'); c.width = 256; c.height = 56; const g = c.getContext('2d'); g.font = '650 30px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = 'rgba(11,15,24,.9)'; g.strokeText(text, 128, 29, 244); g.fillStyle = '#ffe9b0'; g.fillText(text, 128, 29, 244); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false })); s.scale.set(2.6, 0.57, 1); return s; }
  drop(id) { const p = this.peers.get(id); if (!p) return; if (p.g) { this.scene.remove(p.g); p.g.traverse((o) => o.geometry?.dispose()); p.tag?.material.map.dispose(); } this.peers.delete(id); }
  meet(m) {
    let p = this.peers.get(m.id); if (p && (p.m !== m.m || p.name !== m.name)) { this.drop(m.id); p = null; }
    if (!p) { const seed = seedOf(m.id), g = m.m === 'walk' ? walkerMesh(seed) : m.m === 'vtol' ? buildCraft() : m.m === 'car' ? makeVehicle('coupe', 0x64748b) : m.m === 'valkyrie' || m.m === 'interceptor' ? makeVehicle(m.m) : rideMesh(m.m, { low: true, seed }); if (T.RIDES.some((r) => r.id === m.m && r.car) || m.m === 'car') sitter(g, 'driver', seed); p = { g, m: m.m, name: m.name, x: m.x, y: m.y, z: m.z, r: m.r, v: 0 }; g.position.set(m.x, m.y, m.z); g.rotation.y = m.r; p.tag = this.tag(m.name); p.tag.position.y = m.m === 'glide' ? 3 : m.m === 'escalade' ? 3 : 2.5; g.add(p.tag); this.scene.add(g); this.peers.set(m.id, p); }
    Object.assign(p, { x: m.x, y: m.y, z: m.z, r: m.r, open: m.open, with: m.with, at: performance.now() }); if (m.with && !p.mate) p.mate = sitter(p.g, 'seat', seedOf(m.with)); if (!m.with && p.mate) { p.g.remove(p.mate); p.mate = null; }
  }
  heard(m) {
    if (m.t === 'welcome') this.id = m.id; else if (m.t === 'you') { this.name = m.name; }
    else if (m.t === 'tally') { this.online = m.online; this.tallyOf = m.buses || {}; this.booked = m.booked || {}; this.onCount?.(m.online); this.draw(); }
    else if (m.t === 'here') { this.line_(`${m.name} just came to Kansas City.`); if (performance.now() - (this.told_ || -1e9) > 8000) { this.told_ = performance.now(); this.say(`${m.name} just came to Kansas City. ${m.online} people are here.`); } }
    else if (m.t === 'booked') { spend(T.FARE); this.bookings.push({ dep: m.dep, seat: m.seat, code: m.code }); this.keepBookings(); this.note(`Reserved: ${when(m.dep)}, seat ${m.seat + 1}. Doors open ten minutes before.`); }
    else if (m.t === 'nobook') this.note({ full: 'That tour is full. Pick another hour.', enough: 'That’s three reservations, the most you can hold.', gone: 'That tour isn’t taking reservations.' }[m.why]);
    else if (m.t === 'canceled') { const had = this.bookings.find((b) => b.dep === m.dep); if (had) { this.bookings = this.bookings.filter((b) => b !== had); this.keepBookings(); if (m.ok) spend(-T.FARE); this.note(m.ok ? `Canceled. Your ${T.FARE} credits are back.` : 'That reservation was already gone.'); } }
    else if (m.t === 'boarded') { const a = this.asked; this.asked = null; this.aboard(m.dep, m.seat, a ? a.fare : false); }
    else if (m.t === 'nobus') { this.asked = null; this.note(m.why === 'full' ? 'That bus is full. You can reserve the next one.' : m.why === 'early' ? 'Doors open ten minutes before the hour. You can reserve a seat now.' : 'That bus has gone. Pick another one.'); }
    else if (m.t === 'riders' && m.dep === this.dep) { const had = new Set(this.riders.map((r) => r.id)); this.riders = m.list.filter((r) => !this.muted.has(r.id)); for (const r of this.riders) if (!had.has(r.id) && r.id !== this.id && had.size) this.line_(`${r.name} got on.`); this.fill(this.dep); this.draw(); }
    else if (m.t === 'pos') { if (m.id !== this.id && !this.muted.has(m.id)) { this.meet(m); if (this.mode === 'pass' && this.driverId === m.id) this.driver = this.peers.get(m.id); } }
    else if (m.t === 'riding') { this.leave(true); this.mode = 'pass'; this.driverId = m.id; this.driver = this.peers.get(m.id) || { x: m.x, y: m.y, z: m.z, r: m.r }; this.cam.yaw = 0; this.cam.pitch = 0; this.setMode('ride'); this.show(false); this.say(`You\u2019re riding with ${m.name}.`); this.draw(); }
    else if (m.t === 'noseat') this.note('That seat was just taken, or the driver closed it.');
    else if (m.t === 'passenger') { this.mate = m.id ? { id: m.id, name: m.name } : null; this.say(m.id ? `${m.name} got in.` : 'Your passenger got out.'); this.draw(); }
    else if (m.t === 'out') { if (this.mode === 'pass') { this.mode = null; this.driver = null; this.setMode('walk'); this.say('The ride is over. You\u2019re on foot.'); this.draw(); } }
    else if (m.t === 'gone') this.drop(m.id);
    else if (m.t === 'hyper') { if (!this.muted.has(m.id)) this.punch(m.id === this.id ? '' : m.name); }
    else if (m.t === 'say' || m.t === 'wave') { if (this.muted.has(m.id)) return; this.line_(m.t === 'wave' ? `${m.id === this.id ? 'You wave' : m.name + ' waves'}.` : m.text, m.t === 'say' ? m : null); }
    else if (m.t === 'full') this.note('The tour has all the guests it can hold right now. You can still tour on your own.');
    else if (m.t === 'down') { for (const id of [...this.peers.keys()]) this.drop(id); this.online = 0; this.tallyOf = {}; this.mate = null; if (this.mode === 'pass') { this.mode = null; this.setMode('walk'); } this.riders = []; if (this.dep) this.fill(this.dep); this.note('The live line dropped. You\u2019re on your own until it\u2019s back.'); }
  }
  line_(text, from = null) { this.chat.push({ text, from }); if (this.chat.length > 30) this.chat.shift(); this.drawChat(); if (!this.open && from && from.id !== this.id) this.say(`${from.name}: ${text}`); }

  /** Eight seconds of light show. The bus keeps to its timetable: everybody has to see it in the same place. */
  punch(who = '') { this.warp = performance.now() + 8000; this.say(who ? `${who} hit the hyperdrive.` : 'Hyperdrive.'); }
  hyper() { if (this.line.open) this.send({ t: 'hyper' }); else this.punch(); }
  /** The bass wall's own sound: a low throb, off until you ask for it. */
  hum(on = !this.bassOn) {
    if (on === !!this.bassOn) return; this.bassOn = on; this.bassB.textContent = on ? 'Bass sound: on' : 'Bass sound: off'; this.bassB.setAttribute('aria-pressed', on);
    if (on && !this.au) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const x = new A(), sub = x.createOscillator(), top = x.createOscillator(), tg = x.createGain(), lfo = x.createOscillator(), lg = x.createGain(), out = x.createGain(), amp = x.createGain(); top.type = 'triangle'; tg.gain.value = 0.22; lfo.frequency.value = 2.1; lg.gain.value = 0.35; amp.gain.value = 0.65; sub.connect(amp); top.connect(tg); tg.connect(amp); lfo.connect(lg); lg.connect(amp.gain); amp.connect(out); out.connect(x.destination); for (const o of [sub, top, lfo]) o.start(); this.au = { x, sub, top, out }; }
    if (this.au) { this.tune(); on ? this.au.x.resume() : this.au.x.suspend(); }
  }
  tune() { if (!this.au) return; const { x, sub, top, out } = this.au, t = x.currentTime; sub.frequency.setTargetAtTime(this.hz, t, 0.04); top.frequency.setTargetAtTime(this.hz * 2, t, 0.04); out.gain.setTargetAtTime(this.bass * (this.hushed ? 0.1 : 0.4), t, 0.08); }

  /* ---------------- every frame ---------------- */
  update(dt, me, yaw) {
    if (!this.moved) this.drive_buses(dt, me); this.moved = false; this.lead(dt, me); const now = performance.now();
    for (const [id, p] of this.peers) { if (now - p.at > 9000) { this.drop(id); continue; } const g = p.g, k = Math.min(1, dt * 7), ox = g.position.x, oz = g.position.z; g.position.x += (p.x - ox) * k; g.position.z += (p.z - oz) * k; const y = p.m === 'glide' || p.m === 'vtol' ? null : this.ground(g.position.x, g.position.z); g.position.y += ((y ?? p.y) - g.position.y) * k; let d = p.r - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.rotation.y += d * k; p.v += (Math.hypot(g.position.x - ox, g.position.z - oz) / Math.max(dt, 1e-3) - p.v) * Math.min(1, dt * 4); if (p.m !== 'vtol') g.userData.aero?.update(dt, { v: p.v, bank: 0, ridden: true }); }
    const car = this.drive.car; if (car && this.mate && !car.getObjectByName('sitter-seat')) sitter(car, 'seat', seedOf(this.mate.id)); if (car && !this.mate) car.getObjectByName('sitter-seat')?.removeFromParent();
    if (this.line.open && this.see) { const d = this.cam.mode === 'drive' ? this.drive.state : null, spec = this.drive.spec, kind = this.mode === 'glide' ? 'glide' : this.mode ? null : d ? (T.RIDES.some((r) => r.id === spec.kind) || spec.kind === 'interceptor' ? spec.kind : 'car') : { walk: 'walk', fly: 'vtol' }[this.cam.mode];
      if (kind) { const f = this.craft(), q = d ? { x: d.x, z: d.z, y: car?.position.y ?? me.y, r: d.yaw } : kind === 'glide' ? { ...this.air, r: this.air.yaw } : kind === 'vtol' ? { x: f.x, y: f.y, z: f.z, r: f.yaw } : { x: this.cam.px, y: this.cam.py - 1.75, z: this.cam.pz, r: this.cam.yaw + Math.PI }, w = this.was, moved = !w || w.m !== kind || Math.hypot(q.x - w.x, q.z - w.z) > 0.15 || Math.abs(q.y - w.y) > 0.3 || Math.abs(q.r - w.r) > 0.04; if (now - this.sent > (moved ? 250 : 3000)) { this.sent = now; this.was = { ...q, m: kind }; q.r = Math.atan2(Math.sin(q.r), Math.cos(q.r)); this.send({ t: 'pos', o: !!this.offer, m: kind, x: q.x, y: q.y, z: q.z, r: q.r }); } }
      else if (this.mode === 'bus' && now - this.sent > 5000) { this.sent = now; this.send({ t: 'at', x: me.x, z: me.z }); } }
    this.age += dt; if (this.age > 0.4) { this.age = 0; this.tick(me, yaw); }
  }
  /** The strip across the top, and the clock in the panel. */
  tick(me, yaw) {
    const parts = []; let go = null;
    if (this.mode === 'bus' && this.my) { const a = this.my.at; parts.push(a.state === 'boarding' ? `Leaves in ${clockText(a.left)}` : a.stop !== null ? T.STOPS[a.stop].name : `Next: ${T.STOPS[a.next].name}`, `Seat ${this.seat + 1}`, `${Math.max(1, this.riders.length)} aboard`); }
    else if (this.mode === 'pass') parts.push('Passenger seat', this.driver?.name || ''); else if (this.target) { const dx = this.target.x - me.x, dz = this.target.z - me.z, d = Math.hypot(dx, dz), a = Math.atan2(-dx, -dz) - yaw, i = Math.round(((a / (Math.PI / 4)) % 8 + 8) % 8) % 8; parts.push(`Next: ${this.target.name}`, d < 200 ? Math.round(d * 3.281) + ' ft' : (d / MI).toFixed(1) + ' mi', '\u2191\u2196\u2190\u2199\u2193\u2198\u2192\u2197'[i]); go = this.target; }
    if (this.mode === 'glide') parts.push(`${Math.round(this.air.v * 2.237)} mph`, `${Math.max(0, Math.round((this.air.y - this.floor) * 3.281))} ft up`);
    const due = this.mode === 'bus' ? null : this.bookings.find((b) => T.doors(b.dep, this.now())); if (due) { parts.unshift(`Your tour is boarding, seat ${due.seat + 1}`); if (this.called !== due.dep) { this.called = due.dep; this.talk(SAY.soon); this.say('Your tour is boarding now.'); } } this.hudBoard.hidden = !due; this.hudBoard.onclick = () => this.board(due.dep);
    this.hud.hidden = !parts.length || this.open; this.hudT.textContent = parts.filter(Boolean).join(' \u00b7 '); this.hud.querySelector('.wide').hidden = this.mode === 'bus'; this.hudOff.hidden = this.mode !== 'bus' && this.mode !== 'pass'; this.hudWave.hidden = !this.line.open; this.hudView.hidden = this.hudHyper.hidden = this.mode !== 'bus'; this.hudGo.hidden = !go; if (this.open) this.drawBuses();
  }

  /* ---------------- the panel ---------------- */
  build() {
    const btn = (x, f, c) => { const b = el('button', c, x); b.type = 'button'; b.addEventListener('click', f); return b; }, H = this.host; this.hudT = el('span'); this.hudWave = btn('Wave', () => this.send({ t: 'wave' })); this.hudOff = btn('Get off', () => this.off()); this.hudGo = btn('Take me there', () => { const t = this.target; if (t) this.travel(t.lat, t.lon, t.name); }); this.hudBoard = btn('Board', () => {}, 'hot'); this.hud.append(this.hudT, this.hudBoard, this.hudGo, this.hudWave, this.hudView = btn('View', () => { this.view = ((this.view || 0) + 1) % 4; this.cam.yaw = 0; this.cam.pitch = 0; this.say(['Your seat', 'Outside', 'The bass wall', 'Cutaway'][this.view]); }, 'view'), this.hudHyper = btn('Hyperdrive', () => this.hyper(), 'hot'), btn('Tour', () => this.show(true), 'wide'), this.hudOff); this.bass = 0.65; this.hz = 55; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; this.busExtra = el('div', 'tr-x'); this.crew = el('p'); this.bassB = btn('Bass sound: off', () => this.hum()); const dial = (label, min, max, v, f) => { const l = el('label', '', label), i = el('input'); i.type = 'range'; i.min = min; i.max = max; i.value = v; i.addEventListener('input', () => { f(+i.value); this.tune(); }); l.append(i); return l; }; this.busExtra.append(el('h3', '', 'On this bus'), this.crew, this.bassB, dial('Bass level', 0, 100, 65, (v) => { this.bass = v / 100; }), dial('Bass pitch', 32, 110, 55, (v) => { this.hz = v; })); this.busExtra.hidden = true;
    const head = el('div', 'tr-h'); head.append(el('b', '', 'History Tour with Howard')); const x = btn('\u00d7', () => this.show(false)); x.setAttribute('aria-label', 'Close the tour panel'); head.append(x); this.msg = el('p', 'tr-m', ''); this.msg.setAttribute('role', 'status');
    const who = el('form', 'tr-n'), name = el('input'); name.maxLength = 20; name.placeholder = 'Your name on the tour'; name.value = this.name; name.setAttribute('aria-label', 'Your name on the tour'); const setName = () => { const n = name.value.trim(); if (n && !/^[\p{L}\p{N} ._'-]{2,20}$/u.test(n)) return this.note('Use 2 to 20 letters or numbers for your name.'); this.name = n; save({ name: n }); if (n && this.line.open) this.send({ t: 'hello', name: n }); this.note(n ? `You\u2019re ${n} on the tour.` : ''); }; who.append(name, el('button', '', 'Save')); who.addEventListener('submit', (e) => { e.preventDefault(); setName(); name.blur(); });
    this.busBox = el('div', 'tr-b'); const rides = el('div', 'tr-r'); for (const r of T.RIDES) rides.append(btn(r.name, () => this.take(r.id)));
    this.seatB = btn('Offer the passenger seat', async () => { if (!(await this.live())) return; this.offer = !this.offer; this.send({ t: 'open', on: this.offer }); this.sent = 0; this.draw(); }); this.near = el('div', 'tr-p');
    const see = el('label', 'tr-c'), box = el('input'); box.type = 'checkbox'; box.checked = this.see = saved().see !== false; box.addEventListener('change', () => { this.see = box.checked; save({ see: this.see }); }); see.append(box, 'Let other guests see me'); const snd = el('label', 'tr-c'), sb = el('input'); sb.type = 'checkbox'; sb.checked = saved().sound !== false; sb.addEventListener('change', () => { this.speaker.setSound(sb.checked); save({ sound: sb.checked }); }); snd.append(sb, 'Ezmerelda narrates out loud');
    const sel = el('select'); sel.setAttribute('aria-label', 'Choose a list of places'); for (const [k, themes, label] of [['h', HISTORY_THEMES, 'History'], ['g', GUIDE_THEMES, 'City guide']]) { const o = el('optgroup'); o.label = label; themes.forEach((t, i) => { const q = el('option', '', t); q.value = k + i; o.append(q); }); sel.append(o); } this.places = el('ol', 'tr-l'); sel.addEventListener('change', () => this.list(sel.value));
    const say = el('form', 'tr-n'), text = el('input'); text.maxLength = 140; text.placeholder = 'Say something to people near you'; text.setAttribute('aria-label', 'Chat message'); say.append(text, el('button', '', 'Say')); say.addEventListener('submit', async (e) => { e.preventDefault(); const t = text.value.trim(); if (!t || !(await this.live())) return; this.send({ t: 'say', text: t }); text.value = ''; }); this.log = el('div', 'tr-g');
    H.append(head, this.msg, el('h3', '', 'Reserve your ride'), this.busBox, this.busExtra, el('h3', '', 'Or go your own way'), rides, this.seatB, this.near, el('h3', '', 'Talk to people'), who, this.log, say, see, snd, el('h3', '', 'Places'), sel, this.places, el('small', '', 'Other guests see your name and where you are in the game, never where you really are. Chat isn\u2019t saved. Credits are play credits, not money. Ezmerelda\u2019s voice is computer-made. A tour by Howard Rice. ' + PAID_FOR + '. Bus route: \u00a9 OpenStreetMap contributors, OSRM.')); this.list('h0');
  }
  list(v) { const guide = v[0] === 'g', all = guide ? GUIDE : HISTORY; this.places.replaceChildren(...all.filter((p) => p.theme === +v.slice(1)).map((p) => { const li = el('li'), b = el('button'); b.type = 'button'; b.append(el('b', '', p.name), el('small', '', p.note + (p.at ? '' : ' (Not placed on the map yet.)'))); b.disabled = !p.at; b.addEventListener('click', () => this.visit({ ...p, guide })); li.append(b); return li; })); }
  note(t) { this.msg.textContent = t; if (!this.open && t) this.say(t); }
  show(on = !this.open) { if (on === this.open) return; this.open = on; this.host.hidden = !on; if (on) { this.host.dataset.started = '1'; this.speaker.setSound(saved().sound !== false); this.live().then(() => this.draw()); this.draw(); } this.onShow?.(on); }
  draw() { if (!this.host) return; this.busExtra.hidden = this.mode !== 'bus'; if (this.mode === 'bus') this.crew.textContent = this.riders.length ? this.riders.map((r) => `${r.id === this.id ? 'You' : r.name} (seat ${r.seat + 1})`).join(', ') + '. Green headrest lights are real people. Amber ones are made-up riders.' : 'Just you and some made-up riders.'; const car = this.cam.mode === 'drive' && (T.RIDES.some((r) => r.id === this.drive.spec.kind && r.car) || !this.drive.spec.bike && !this.drive.spec.small); if (!car) this.offer = false; this.seatB.hidden = !car; this.seatB.textContent = this.mate ? `${this.mate.name} is riding with you. Let them out` : this.offer ? 'Your passenger seat is open. Close it' : 'Offer the passenger seat'; this.drawBuses(); }
  drawBuses() {
    const now = this.now(), on = T.buses(now), rolling = on.filter((n) => T.busAt(n, now).state === 'rolling'), list = [...rolling, ...T.departures(now).slice(0, this.more ? T.AHEAD : 4)];
    const row = (n) => { const a = T.busAt(n, now), mine = this.mode === 'bus' && this.dep === n, b = this.bookingFor(n), open = T.doors(n, now), full = Math.max(this.booked[n] || 0, this.tallyOf[n] || 0); return { n, mine, b, open, top: mine ? 'You\u2019re on this bus' : a.state === 'rolling' ? (a.stop !== null ? `On the road, at ${T.STOPS[a.stop].name}` : `On the road to ${T.STOPS[a.next].name}`) : when(n), sub: [a.state === 'boarding' && a.left < T.EVERY ? `Leaves in ${clockText(a.left)}` : '', b ? `Your seat: ${b.seat + 1}` : '', open ? `${this.tallyOf[n] || 0} aboard` : `${T.SEATS - Math.min(T.SEATS, this.booked[n] || 0)} of ${T.SEATS} seats open`].filter(Boolean).join(' \u00b7 '), full: full >= T.SEATS }; };
    const rows = list.map(row), key = JSON.stringify([rows.map((q) => [q.n, q.mine, !!q.b, q.open, q.full]), credits(), this.online, !!this.more]);
    if (key !== this.busKey) { this.busKey = key; const add = (d, label, f, c) => { const b = el('button', c, label); b.type = 'button'; b.addEventListener('click', f); d.append(b); }; this.busBox.replaceChildren(el('p', '', `Tours leave every hour on the hour and take ${Math.round(T.TRIP / 60_000)} minutes. A seat is ${T.FARE} play credits; you have ${credits()}.${this.online > 1 ? ` ${this.online} people are here right now.` : ''}`), ...rows.map((q) => { const d = el('div', 'tr-t'), t = el('span'); t.append(el('b'), el('small')); d.append(t); if (q.mine) add(d, 'Get off', () => { this.show(false); this.off(); }); else if (q.open) add(d, q.b ? 'Board' : T.busAt(q.n, now).state === 'rolling' ? 'Hop on' : credits() < T.FARE ? 'Ride standby, free' : 'Board now', () => this.board(q.n), 'main'); else if (!q.b) add(d, q.full ? 'Full' : 'Reserve', () => (q.full ? this.note('That tour is full. Pick another hour.') : this.book(q.n))); if (q.b && !q.mine) { const x = el('div', 'tr-k'); add(x, 'Add to calendar', () => icsLink(q.b)); add(x, 'Invite a friend', () => invite(q.n).then((x) => x && this.note(x))); if (!q.open) add(x, 'Cancel', () => this.cancel(q.n)); d.append(x); } return d; })); add(this.busBox, 'Share the tour', () => invite().then((x) => x && this.note(x))); add(this.busBox, this.more ? 'Fewer times' : 'More times', () => { this.more = !this.more; this.drawBuses(); }); }
    rows.forEach((q, i) => { const e = this.busBox.children[i + 1]?.firstChild; if (e) { e.firstChild.textContent = q.top; e.lastChild.textContent = q.sub; } });
    const near = [...this.peers].filter(([, p]) => p.open).slice(0, 4), nk = near.map(([id, p]) => id + p.name).join(); if (nk !== this.nearKey) { this.nearKey = nk; this.near.replaceChildren(...near.map(([id, p]) => { const b = el('button', '', `Ride with ${p.name} in the ${T.RIDES.find((r) => r.id === p.m)?.name || 'car'}`); b.type = 'button'; b.addEventListener('click', () => this.send({ t: 'seat', of: id })); return b; })); }
  }
  drawChat() { this.log.replaceChildren(...this.chat.slice(-8).map((c) => { const p = el('p'); if (c.from) { p.append(el('b', '', c.from.id === this.id ? 'You' : c.from.name), ' ' + c.text); if (c.from.id !== this.id) { const m = el('button', '', 'Mute'); m.type = 'button'; m.setAttribute('aria-label', 'Mute ' + c.from.name); m.addEventListener('click', () => { this.muted.add(c.from.id); this.drop(c.from.id); this.chat = this.chat.filter((q) => q.from?.id !== c.from.id); this.drawChat(); }); p.append(m); } } else p.textContent = c.text; return p; })); this.log.scrollTop = 1e6; }
}
