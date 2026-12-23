/**
 * Troy Robertson and Team Honk, on the corner: him with his sign, a crowd around him, and a billboard behind playing his
 * videos. Two real corners only: 35th & Prospect from 8 to 4, 51st & Prospect from 4 to midnight, Kansas City time; the
 * rest of the night he is home. His billboard at 35th & Prospect stays up and playing around the clock. That is the game's schedule, not a claim about where he is.
 * Used by Kansas City in 3D and Truth Ave. No other sign shares his corner. ON = false takes all of it down.
 */
import * as THREE from './three.module.js';
import { buildHuman, animateHuman } from './truth-ave-humans.js';
import { walkerMesh } from './kc-rides.js';
const SHOP = typeof document !== 'undefined' && !!document.querySelector('meta[name="bb-store"]'); // app-store editions leave it out, like the campaign signs
export const ON = !SHOP, VIDEOS = ['7nFrM4F_hs4', 'nP2UM7Ooszc', 'yQI3trYT5Lg'], CROWD = 14, NEAR = 70;
/** Corner positions: 3500 and 5100 Prospect from the Census address search, moved to the nearest mapped corner. */
export const CORNERS = [{ name: '35th & Prospect', lat: 39.062572, lon: -94.55328, from: 8, to: 16, always: true }, { name: '51st & Prospect', lat: 39.033704, lon: -94.554811, from: 16, to: 24 }];
const clock = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', hourCycle: 'h23' });
/** Where he is at this moment, or null when he has gone home. */
export function onCorner(now = Date.now()) { const h = +clock.format(now) % 24; return CORNERS.find((c) => h >= c.from && h < c.to) || null; }
/** The corner to build for someone standing at x, z: where he is now, or 35th & Prospect, whose billboard never goes dark. */
export function cornerNear(toMeters, x, z, now = Date.now(), reach = 420) { const here = onCorner(now); return CORNERS.filter((c) => c === here || c.always).map((c) => { const p = toMeters(c.lat, c.lon); return { c, staffed: c === here, d: Math.hypot(p.x - x, p.z - z) }; }).filter((q) => q.d < reach).sort((a, b) => a.d - b.d)[0] || null; }
/** Where to find him when he isn't at this corner. */
export const whereIsHe = (now = Date.now()) => (onCorner(now) ? `Troy is at ${onCorner(now).name} right now` : 'Troy is back at 8 AM');
const YT = 'https://www.youtube-nocookie.com', W = 7.2, H = W * 9 / 16, PW = 640, PH = 360;
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
/** CSS matrix3d that lays a w × h box onto four screen points (top left, top right, bottom right, bottom left). */
export function onto(w, h, [a, b, c, d]) {
  const sx = a.x - b.x + c.x - d.x, sy = a.y - b.y + c.y - d.y, x1 = b.x - c.x, x2 = d.x - c.x, y1 = b.y - c.y, y2 = d.y - c.y, k = x1 * y2 - x2 * y1 || 1e-9, g = (sx * y2 - x2 * sy) / k, f = (x1 * sy - sx * y1) / k;
  return `matrix3d(${[(b.x - a.x + g * b.x) / w, (b.y - a.y + g * b.y) / w, 0, g / w, (d.x - a.x + f * d.x) / h, (d.y - a.y + f * d.y) / h, 0, f / h, 0, 0, 1, 0, a.x, a.y, 0, 1].map((n) => +n.toFixed(9)).join(',')})`;
}
export class HonkCorner {
  /** near(x, z, r): the loaded map squares around a point. signs: the campaign signs, kept off his corner. */
  constructor(scene, camera, { geo, near, ground, signs = null, canvas: view, now = () => Date.now() }) { Object.assign(this, { view, scene, camera, geo, near, ground, signs, now }); this.group = new THREE.Group(); this.group.name = 'TEAM_HONK'; this.group.visible = false; scene.add(this.group); this.age = 9; this.cheer = 0; this.v = new THREE.Vector3(); }
  build() {
    if (this.man) return; const M = (c, r = 0.8) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
    this.man = buildHuman({ height: 1.83, build: 'lean', skin: 0x5a3825, jacket: 0x17181c, top: 0xf1f3f5, legs: 0x17181c, shoes: 0x0b0b0e, sleeves: true }); this.group.add(this.man);
    const paper = canvas(768, 512, (g) => { g.fillStyle = '#f7f4ea'; g.fillRect(0, 0, 768, 512); g.textAlign = 'center'; g.textBaseline = 'middle'; const row = (t, y, px, c) => { g.font = `900 ${px}px "Comic Sans MS", "Marker Felt", system-ui, sans-serif`; g.fillStyle = c; g.fillText(t, 384, y, 700); }; row('HONK', 120, 190, '#c8202c'); row('FOR', 260, 100, '#1f5fb8'); row('CHANGE', 400, 180, '#c8202c'); });
    this.sign = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.77, 0.02), [M(0xf7f4ea), M(0xf7f4ea), M(0xf7f4ea), M(0xf7f4ea), new THREE.MeshStandardMaterial({ map: paper, emissiveMap: paper, emissive: 0xffffff, emissiveIntensity: 0.22, roughness: 0.9 }), M(0xf7f4ea)]); this.group.add(this.sign);
    this.crowd = Array.from({ length: CROWD }, (_, i) => { const g = walkerMesh(i * 17 + 5); this.group.add(g); return g; });
    const b = this.board = new THREE.Group(), pole = M(0x3d434b, 0.45); for (const e of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 5, 10), pole); p.position.set(e * W * 0.32, 2.5, -0.25); b.add(p); } const back = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, H + 1.5, 0.3), M(0x15171b)); back.position.set(0, 5 + H / 2, -0.2); b.add(back);
    const head = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.85), new THREE.MeshBasicMaterial({ map: canvas(1024, 120, (g) => { g.fillStyle = '#c8202c'; g.fillRect(0, 0, 1024, 120); g.fillStyle = '#fff'; g.font = '900 72px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TROY ROBERTSON \u00b7 TEAM HONK', 512, 64, 980); }) })); head.position.set(0, 5 + H + 0.15, 0); b.add(head);
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: canvas(640, 360, (g) => { g.fillStyle = '#10203a'; g.fillRect(0, 0, 640, 360); g.fillStyle = '#fff'; g.font = '800 58px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('HONK FOR CHANGE', 320, 170, 600); g.font = '500 30px system-ui, sans-serif'; g.fillText('Come closer to watch', 320, 230); }) })); this.screen.position.set(0, 4.62 + H / 2, 0); b.add(this.screen); this.group.add(b);
    const box = this.box = document.createElement('div'); box.id = 'honk-tv'; box.hidden = true; const bar = this.bar = document.createElement('div'); bar.id = 'honk-bar'; bar.hidden = true; const btn = (t, f) => { const q = document.createElement('button'); q.type = 'button'; q.textContent = t; q.addEventListener('click', f); bar.append(q); return q; }; this.note = document.createElement('p'); this.note.hidden = true; bar.append(this.note); btn('Honk', () => this.honk()); this.snd = btn('Video sound on', () => { this.loud = !this.loud; this.cmd(this.loud ? 'unMute' : 'mute'); this.cmd('playVideo'); this.snd.textContent = this.loud ? 'Video sound off' : 'Video sound on'; }); btn('Next video', () => { this.cmd('nextVideo'); this.cmd('playVideo'); }); this.view.after(box); document.body.append(bar); // the player sits on the 3D picture, under every button
  }
  cmd(func, args = []) { this.frame?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args, id: 'honk' }), YT); }
  /** The crowd answers a honk. */
  honk() { this.cheer = 3; try { const x = this.au ||= new (window.AudioContext || window.webkitAudioContext)(), t = x.currentTime; x.resume(); for (const [at, len] of [[0, 0.16], [0.24, 0.5]]) for (const f of [392, 494]) { const o = x.createOscillator(), g = x.createGain(); o.type = 'sawtooth'; o.frequency.value = f; g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(0.05, t + at + 0.02); g.gain.setValueAtTime(0.05, t + at + len); g.gain.linearRampToValueAtTime(0, t + at + len + 0.05); o.connect(g); g.connect(x.destination); o.start(t + at); o.stop(t + at + len + 0.1); } } catch { /* no sound here */ } }
  /** Stand everyone up on the emptiest side of the corner. */
  place(c) {
    const p = this.geo.toMeters(c.lat, c.lon), tiles = this.near(p.x, p.z, 160); if (!tiles.length || this.ground(p.x, p.z) === null) return false; let at = null, arms = []; for (const t of tiles) for (const k of t.corners || []) { const d = Math.hypot(k.x - p.x, k.z - p.z); if (d < 70 && (!at || d < at.d)) { at = { x: k.x, z: k.z, d }; arms = k.arms || []; } } at ||= p;
    const wide = Math.max(9, ...arms.map((a) => a.width || 0)) / 2, homes = tiles.flatMap((t) => t.buildings), trees = tiles.flatMap((t) => (t.colliders || []).filter((q) => q.tree)), gap = (x, z) => Math.min(30, ...homes.flatMap((b) => b.pts.map((q) => Math.hypot(q.x - x, q.z - z))), ...trees.map((q) => Math.hypot((q.minX + q.maxX) / 2 - x, (q.minZ + q.maxZ) / 2 - z) + 2)); let best = null;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const o = wide + 3.2, x = at.x + sx * o, z = at.z + sz * o, bx = at.x + sx * (o + 6), bz = at.z + sz * (o + 6), score = Math.min(gap(x, z), gap(bx, bz)); if (!best || score > best.score) best = { x, z, bx, bz, yaw: Math.atan2(-sx, -sz), score }; }
    this.build(); const y = (x, z) => this.ground(x, z) ?? 0, f = { x: Math.sin(best.yaw), z: Math.cos(best.yaw) }; best.x += f.z * 1.6; best.z -= f.x * 1.6; this.at = best; // a step aside, so the street sign's pole isn't in front of him
     this.man.position.set(best.x, y(best.x, best.z), best.z); this.man.rotation.y = best.yaw; this.sign.rotation.y = best.yaw; this.board.position.set(best.bx, y(best.bx, best.bz), best.bz); this.board.rotation.y = best.yaw;
    this.crowd.forEach((g, i) => { const e = i % 2 ? 1 : -1, n = Math.floor(i / 2), side = e * (1.5 + (n % 4) * 1.05 + (i * 7 % 5) * 0.08), behind = 0.5 + Math.floor(n / 4) * 1.3 + (i * 3 % 4) * 0.2, x = best.x + f.z * side - f.x * behind, z = best.z - f.x * side - f.z * behind; g.position.set(x, y(x, z), z); g.rotation.y = best.yaw - e * 0.35; g.userData.y = g.position.y; g.userData.n = i; }); return true;
  }
  hide() { this.group.visible = false; this.where = null; if (this.box) { this.box.hidden = this.bar.hidden = true; this.frame?.remove(); this.frame = null; this.loud = false; this.snd.textContent = 'Video sound on'; } }
  update(dt, x, z) {
    if (!ON) return; this.age += dt; if (this.age > 1) { this.age = 0; const q = cornerNear((a, b) => this.geo.toMeters(a, b), x, z, this.now()), here = q?.c || null; if (q && this.man) { this.man.visible = this.sign.visible = q.staffed; for (const g of this.crowd) g.visible = q.staffed; this.note.hidden = q.staffed; this.note.textContent = whereIsHe(this.now()); } if (!here) { if (this.where) this.hide(); } else if (this.where !== here) { this.hide(); if (this.place(here)) { this.where = here; this.group.visible = true; this.age = 9; } } }
    if (!this.where) return; const b = this.at; for (const q of this.signs?.pool || []) if (q.g.visible && Math.hypot(q.g.position.x - b.x, q.g.position.z - b.z) < 45) q.g.visible = false;
    const d = Math.hypot(b.x - x, b.z - z); this.cheer = Math.max(0, this.cheer - dt); this.t = (this.t || 0) + dt; if (d < 160) { animateHuman(this.man, dt, 0, 0); const wave = Math.sin(this.t * 2.4), f = 0.42; this.sign.position.set(b.x + Math.sin(b.yaw) * f, this.man.position.y + 1.18 + wave * 0.04, b.z + Math.cos(b.yaw) * f); this.sign.rotation.z = wave * 0.05; for (const a of this.man.userData.rig.arms) { a.sh.rotation.set(-0.75, 0, a.side * 0.35); a.elbow.rotation.x = -0.75; } for (const g of this.crowd) g.position.y = g.userData.y + (this.cheer ? Math.abs(Math.sin(this.t * 7 + g.userData.n)) * 0.22 : 0); }
    this.tv(d);
  }
  /** Lays the YouTube player over the board while you can see it; the 3D screen itself shows a card. */
  tv(d) {
    this.bar.hidden = d > NEAR; let ok = d < NEAR; const pts = []; if (ok) { this.camera.updateMatrixWorld(); this.board.updateMatrixWorld(true); this.v.setFromMatrixPosition(this.camera.matrixWorld); if (this.board.worldToLocal(this.v).z < 1) ok = false; for (const [px, py] of [[-W / 2, H / 2], [W / 2, H / 2], [W / 2, -H / 2], [-W / 2, -H / 2]]) { this.v.set(px, py, 0.02).applyMatrix4(this.screen.matrixWorld).project(this.camera); if (this.v.z > 1 || Math.abs(this.v.x) > 3 || Math.abs(this.v.y) > 3) ok = false; pts.push({ x: (this.v.x + 1) / 2 * innerWidth, y: (1 - this.v.y) / 2 * innerHeight }); } }
    this.box.hidden = !ok; if (!ok) return; if (!this.frame) { const f = this.frame = document.createElement('iframe'); f.title = 'Troy Robertson and Team Honk on YouTube'; f.allow = 'autoplay; encrypted-media'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.src = `${YT}/embed/${VIDEOS[0]}?autoplay=1&mute=1&loop=1&playlist=${VIDEOS.slice(1).concat(VIDEOS[0]).join(',')}&controls=0&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`; this.box.append(f); f.addEventListener('load', () => { for (const t of [300, 1200, 3000, 6000]) setTimeout(() => { if (this.frame !== f) return; f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'honk', channel: 'widget' }), YT); this.cmd('playVideo'); }, t); }); }
    this.box.style.transform = onto(PW, PH, pts);
  }
}
