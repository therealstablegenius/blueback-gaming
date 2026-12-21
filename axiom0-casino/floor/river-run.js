// RIVER RUN — KC to the Mississippi. HELM VIEW edition (Howard, 2026-12-20:
// "the real pictures you showed — all of it should look like that"). The game
// is played INSIDE the photoreal plates: the helm plate is your cockpit, legs
// crossfade through the launch / marina / barge / confluence / night plates,
// docks open on the houseboat interior, and Howard steps out of his own plate
// to fine you. The natural chart map lives where it belongs — on the GPS
// chartplotter inset in the helm. All nautical systems stay: channel + depth
// sounder, buoys, barge & pleasure traffic, fuel/dock economy at 9 real
// cities, deliveries, fog, night, no-wake zones, and Howard on patrol.
import helm from './river-plate-helm.js';
import launch from './river-plate-launch.js';
import marina from './river-plate-marina.js';
import interior from './river-plate-interior.js';
import bargePlate from './river-plate-barge.js';
import confluence from './river-plate-confluence.js';
import patrolNight from './river-plate-patrol.js';
import captain from './river-plate-captain.js';
import partyPlate from './river-plate-party.js';
import peacePlate from './river-plate-peace.js';
import bowPlate from './river-plate-bow.js';
import { createRecord } from './run-record.js';
const record = createRecord({ game: 'River Run classic', state: () => [S], playing: () => S.started && !S.over }); // counted time, full-state hash, SHA-256 seals

const $ = (id) => document.getElementById(id);
const CITIES = [
  { city: 'Kansas City', mile: 365, dock: 0, fuel: 4.10, boat: 'The Home Slip' },
  { city: 'Lexington', mile: 315, dock: 60, fuel: 4.40, boat: 'The Lexington Queen' },
  { city: 'Glasgow', mile: 245, dock: 55, fuel: 4.60, boat: 'The Glasgow Rose' },
  { city: 'Boonville', mile: 198, dock: 65, fuel: 4.35, boat: 'The Boonville Belle' },
  { city: 'Jefferson City', mile: 143, dock: 70, fuel: 4.25, boat: 'The Capitol' },
  { city: 'Hermann', mile: 97, dock: 75, fuel: 4.80, boat: 'The Hermann Vine' },
  { city: 'Washington', mile: 67, dock: 60, fuel: 4.50, boat: 'The Washington' },
  { city: 'St. Charles', mile: 28, dock: 80, fuel: 4.65, boat: 'The First Capital' },
  { city: 'St. Louis — Arch Slip', mile: 0, dock: 0, fuel: 4.20, boat: 'Journey\'s end' },
];
const MI = 40, L = 365 * MI;
const cx = (s) => 300 * Math.sin(s * 0.00042) + 150 * Math.sin(s * 0.00125 + 1.7);
const chanDepth = (s, lat) => { const base = 26 + 10 * Math.sin(s * 0.0011) + 6 * Math.sin(s * 0.0043); return Math.max(1.5, base * (1 - Math.pow(Math.abs(lat), 2.2) * 0.92) - (Math.abs(lat) > 1 ? 6 : 0)); };

const S = {
  started: false, over: false, won: false, docked: null, chase: 0, chaseFrom: null, pendingFine: null,
  s: 0, lat: 0, throttle: 0, cash: 5000, fuel: 90, tank: 90, damage: 0,
  strikes: 0, cargo: null, hour: 6.5, day: 1, fog: 0, fogTarget: 0,
  ground: false, nearBarge: 0, warnedCity: 0, patrolCD: 0, // warnedCity starts at KC: leaving your home dock is not a violation
};
const traffic = [];
(function spawn() {
  for (let s = 2400; s < L - 800; s += 950 + Math.random() * 550) traffic.push({ kind: 'barge', s, lat: 0.34, len: 300, speed: -2.6 });
  for (let i = 0; i < 26; i++) traffic.push({ kind: 'pleasure', s: 1200 + Math.random() * (L - 2400), lat: (Math.random() - 0.5) * 1.1, len: 26, speed: 9 + Math.random() * 5, ph: Math.random() * 9 });
  for (let i = 0; i < 10; i++) traffic.push({ kind: 'party', s: 1800 + Math.random() * (L - 3600), lat: (Math.random() - 0.5) * 0.9, len: 30, speed: 6 + Math.random() * 3, ph: Math.random() * 9, cheered: false });
  traffic.push({ kind: 'party', s: 750, lat: 0.3, len: 30, speed: 7, ph: 1, cheered: false });
  traffic.push({ kind: 'pleasure', s: 1150, lat: -0.4, len: 26, speed: 11, ph: 2 });
  traffic.push({ kind: 'peace', s: 1550, lat: 1.25, len: 34, speed: 0, ph: 3, blessed: false, hit: false });
  traffic.push({ kind: 'pleasure', s: 2050, lat: 0.5, len: 26, speed: 12, ph: 4 });
  traffic.push({ kind: 'party', s: 2900, lat: -0.3, len: 30, speed: 8, ph: 5, cheered: false });
  for (let i = 0; i < 12; i++) traffic.push({ kind: 'peace', s: 1500 + Math.random() * (L - 3000), lat: (i % 2 ? 1 : -1) * (1.18 + Math.random() * 0.3), len: 34, speed: 0, ph: i, blessed: false, hit: false });
  traffic.push({ kind: 'patrol', s: L * 0.45, lat: -0.3, len: 34, speed: -3.4 });
})();

const keys = {}, hold = { up: false, down: false, left: false, right: false };
addEventListener('keydown', (e) => keys[e.code] = true);
addEventListener('keyup', (e) => keys[e.code] = false);
function bindHold(id, k) { const b = $(id); if (!b) return; const on = (e) => { e.preventDefault(); hold[k] = true; }; const off = () => hold[k] = false; b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off); }
bindHold('thUp', 'up'); bindHold('thDown', 'down'); bindHold('stLeft', 'left'); bindHold('stRight', 'right');

const sog = () => 4 + S.throttle * 34;
const worldSpeed = () => (2 + S.throttle * 30) * 2.1;
const mileLeft = () => Math.max(0, 365 - S.s / MI);
const cityNear = () => { for (let i = 0; i < CITIES.length; i++) { const cs = (365 - CITIES[i].mile) * MI; if (Math.abs(S.s - cs) < 90) return i; } return -1; };
const cityAhead = () => { for (let i = 0; i < CITIES.length; i++) { const cs = (365 - CITIES[i].mile) * MI; if (cs > S.s + 40) return i; } return CITIES.length - 1; };
function say(t) { $('msg').textContent = t; }
let curPlate = '';
$('bow').src = bowPlate;
function plate(src) { if (src === curPlate) return; curPlate = src; const a = $('plateA'), b = $('plateB'); const show = a.dataset.on ? b : a; const hide = show === a ? b : a; show.src = src; show.style.opacity = '1'; show.dataset.on = '1'; hide.style.opacity = '0'; hide.dataset.on = ''; }
function charge(n, why) { S.cash -= n; say(why + ' −$' + n.toLocaleString() + '. Cash: $' + Math.max(0, Math.round(S.cash)).toLocaleString()); if (S.cash < 0 && !S.over) endGame(false, 'Out of money mid-river. The tow back to Kansas City is — of course — Howard\'s.'); }
function endGame(won, text) {
  record.end(won ? 'won' : 'lost');
  S.over = true; S.won = won;
  const b = $('banner');
  b.innerHTML = (won ? '⚓ THE ARCH SLIP — YOU MADE THE MISSISSIPPI' : '🌊 THE RUN ENDS HERE') + '<br><span style="font-size:15px">' + text + '</span><br><span style="font-size:15px">Cash left: $' + Math.max(0, Math.round(S.cash)).toLocaleString() + ' · Damage: ' + Math.round(S.damage) + '% · Strikes: ' + S.strikes + ' · Days: ' + S.day + '</span><br><button class="btn gold" onclick="location.reload()">Run it again</button>';
  b.classList.remove('hidden'); plate(won ? confluence : patrolNight);
}

// ---------- Howard ----------
function howardStop(fine, reason) { if (S.over || S.docked !== null || S.pendingFine) return; S.throttle = 0; S.pendingFine = { fine, reason }; $('fineText').textContent = reason + ' Howard writes it up slow: $' + fine + '.'; $('fineCard').classList.remove('hidden'); plate(captain); }
$('payFine').onclick = () => { $('fineCard').classList.add('hidden'); charge(S.pendingFine.fine, 'Fine paid.'); S.pendingFine = null; };
$('runFine').onclick = () => { $('fineCard').classList.add('hidden'); S.chase = 18; S.chaseFrom = S.pendingFine; S.pendingFine = null; say('You run. Behind you, a spotlight and a black hull. 18 seconds — don\'t dock, don\'t slow.'); };

// ---------- Docking ----------
function openDock(i) {
  S.docked = i; S.throttle = 0; const c = CITIES[i];
  $('dockTitle').textContent = c.city + ' — ' + c.boat;
  $('dockInfo').innerHTML = 'Fuel <b>$' + c.fuel.toFixed(2) + '/gal</b> · Dock fee <b>$' + c.dock + '</b> (to rest) · Repair <b>$12/point</b>' + (S.cargo && S.cargo.to === i ? '<br>📦 Delivery for this dock! <b>+$' + S.cargo.pay + '</b>' : '') + (S.cargo ? '<br>Carrying: ' + S.cargo.what + ' → ' + CITIES[S.cargo.to].city + ' ($' + S.cargo.pay + ')' : '');
  if (S.cargo && S.cargo.to === i) { S.cash += S.cargo.pay; say('Delivery made: +$' + S.cargo.pay + '.'); S.cargo = null; }
  $('dockCard').classList.remove('hidden'); plate(interior);
  const job = $('jobBtn');
  if (!S.cargo && i < CITIES.length - 1) { const to = i + 1 + Math.floor(Math.random() * Math.min(2, CITIES.length - 1 - i)); const pay = 120 + Math.floor(Math.random() * 180); job.classList.remove('hidden'); job.textContent = '📦 Take delivery → ' + CITIES[to].city + ' ($' + pay + ')'; job.onclick = () => { S.cargo = { to, pay, what: ['river mail', 'engine parts', 'one mysterious cooler'][Math.floor(Math.random() * 3)] }; openDock(i); }; }
  else job.classList.add('hidden');
}
$('fuelBtn').onclick = () => { if (S.docked === null) return; const c = CITIES[S.docked]; const need = S.tank - S.fuel; const cost = Math.round(need * c.fuel); if (cost <= 0) return say('Tanks already full.'); if (cost > S.cash) return say('Not enough cash to fill her.'); S.cash -= cost; S.fuel = S.tank; say('Fueled: ' + need.toFixed(0) + ' gal, −$' + cost + '.'); openDock(S.docked); };
$('fixBtn').onclick = () => { if (S.docked === null || S.damage <= 0) return; const cost = Math.round(S.damage * 12); if (cost > S.cash) return say('Repairs cost $' + cost + ' — you\'re short.'); S.cash -= cost; S.damage = 0; say('Patched and true. −$' + cost); openDock(S.docked); };
$('restBtn').onclick = () => { if (S.docked === null) return; const c = CITIES[S.docked]; if (c.dock > S.cash) return say('Can\'t cover the dock fee.'); S.cash -= c.dock; S.hour = 6.5; S.day++; S.fogTarget = Math.random() < 0.3 ? 0.75 : 0; say('Night on the ' + c.boat + '. Dawn, day ' + S.day + '.'); openDock(S.docked); };
$('departBtn').onclick = () => { if (cityNear() === CITIES.length - 1) return endGame(true, 'You tied up under the Arch with the river behind you.'); S.docked = null; $('dockCard').classList.add('hidden'); say('Lines away. Downriver she goes.'); };
$('dockBtn').onclick = () => { const i = cityNear(); if (i >= 0) openDock(i); };
$('startBtn').onclick = () => { S.started = true; MP.connect(); $('intro').classList.add('hidden'); say('Downriver from the helm. Keep her in the light water between the buoys — the sounder tells the truth.'); };
function showRefloat(cost, why) { const b = $('refloatBtn'); b.classList.remove('hidden'); b.textContent = 'REFLOAT — $' + cost + ' (' + why + ')'; b.onclick = () => { b.classList.add('hidden'); S.ground = false; S.lat *= 0.3; charge(cost, 'Refloated.'); }; }

// ---------- Scene layer (DOM over the plates) ----------
const scene = $('scene');
const buoyEls = [];
for (let i = 0; i < 14; i++) { const d = document.createElement('div'); d.className = 'buoy'; scene.appendChild(d); buoyEls.push(d); }
const vesselEl = $('vessel'), vesselKind = $('vesselKind');
const gps = $('gps').getContext('2d');

function renderScene() {
  const spd = sog(), bob = Math.sin(performance.now() / 340) * (1.5 + spd * 0.09), roll = Math.sin(performance.now() / 470) * (0.3 + spd * 0.012);
  $('bow').style.transform = 'translateX(-50%) translateY(' + bob.toFixed(1) + 'px) rotate(' + roll.toFixed(2) + 'deg)';
  const spray = Math.max(0, Math.min(0.85, (spd - 6) / 34));
  $('sprayL').style.opacity = spray; $('sprayR').style.opacity = spray;
  $('sprayL').style.transform = 'scale(' + (0.7 + spray) + ')'; $('sprayR').style.transform = 'scale(' + (0.7 + spray) + ')';
  const w = scene.clientWidth, h = scene.clientHeight, horizon = h * 0.30;
  $('ribbon').style.transform = 'translateX(calc(-50% + ' + (-S.lat * w * 0.13) + 'px))';
  $('ribbon').style.opacity = Math.abs(S.lat) > 1 ? '0.22' : '0.45';
  const spacing = 300, off = S.s % spacing;
  for (let i = 0; i < 7; i++) {
    const d = i * spacing - off, p = d / 1900, y = horizon + Math.pow(1 - p, 2.1) * (h - horizon) * 0.94;
    const spread = 26 + Math.pow(1 - p, 1.6) * w * 0.30, sway = Math.sin((S.s + d) * 0.00042) * w * 0.05 - S.lat * w * 0.05 * (1 - p);
    for (let k = 0; k < 2; k++) {
      const el = buoyEls[i * 2 + k]; if (!el) continue;
      const side = k === 0 ? -1 : 1;
      el.style.left = (w / 2 + side * spread + sway) + 'px'; el.style.top = y + 'px';
      const sc = 0.35 + (1 - p) * 1.15; el.style.transform = 'translate(-50%,-100%) scale(' + sc + ')';
      el.style.background = side > 0 ? '#d43a2a' : '#2fae5f';
      el.style.opacity = S.fog > 0.4 && p > 0.45 ? '0.15' : '1';
    }
  }
  let best = null, bestDs = 1e9;
  for (const t of traffic) { const ds = t.s - S.s; if (ds > -80 && ds < bestDs) { bestDs = ds; best = t; } }
  if (best && bestDs < 3000) {
    const p = Math.max(0, 1 - bestDs / 3000), x = 50 + (best.lat - S.lat) * 30, sc = 0.3 + p * p * 1.9;
    vesselEl.classList.remove('hidden');
    vesselEl.style.left = x + '%'; vesselEl.style.bottom = (17 + p * 20) + '%';
    vesselEl.style.transform = 'translateX(-50%) scale(' + sc + ')';
    vesselEl.className = 'vessel ' + best.kind;
    vesselKind.textContent = best.kind === 'barge' ? 'TOW — ' + Math.max(0, (bestDs / MI).toFixed(1)) + ' mi' : best.kind === 'patrol' ? 'HOWARD' : best.kind === 'party' ? '🎉 PARTY BOAT' : best.kind === 'peace' ? '☮ RAFT-UP — PEACE' : '';
    vesselEl.style.opacity = S.fog > 0.5 && bestDs > 700 ? '0.25' : '1';
  } else vesselEl.classList.add('hidden');
  let peer = null, peerDs = 1e9;
  for (const p of MP.peers.values()) { const ds = p.s - S.s; if (Math.abs(ds) < Math.abs(peerDs)) { peerDs = ds; peer = p; } }
  const pv = $('peerVessel');
  if (peer && Math.abs(peerDs) < 1500) {
    const p2 = Math.max(0, 1 - Math.abs(peerDs) / 1500), x = 50 + (peer.lat - S.lat) * 30, sc = 0.25 + p2 * p2 * 1.4;
    pv.classList.remove('hidden'); pv.style.left = x + '%'; pv.style.bottom = (17 + p2 * 19) + '%'; pv.style.transform = 'translateX(-50%) scale(' + sc + ')';
    $('peerKind').textContent = '⚓ ' + peer.name + ' · ' + Math.abs(peerDs / MI).toFixed(1) + ' mi ' + (peerDs >= 0 ? 'ahead' : 'astern');
  } else pv.classList.add('hidden');
  $('fogVeil').style.opacity = S.fog * 0.75;
  // GPS chartplotter inset — the natural map, on the dash where it belongs
  const g = gps, gw = 232, gh = 148;
  g.clearRect(0, 0, gw, gh); g.fillStyle = '#0a2f22'; g.fillRect(0, 0, gw, gh);
  g.strokeStyle = '#3f9db8'; g.lineWidth = 7; g.beginPath();
  for (let s = 0; s <= L; s += 220) { const x = 14 + (s / L) * (gw - 28) + cx(s) * 0.028, y = 12 + (s / L) * (gh - 24); s === 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
  g.stroke(); g.lineWidth = 1;
  g.fillStyle = '#ffd970'; g.font = '8px system-ui';
  for (let i = 0; i < CITIES.length; i++) { const s = (365 - CITIES[i].mile) * MI, x = 14 + (s / L) * (gw - 28) + cx(s) * 0.028, y = 12 + (s / L) * (gh - 24); g.fillRect(x - 2, y - 2, 4, 4); g.fillText(CITIES[i].city.split(' ')[0], x + 4, y + 3); }
  for (const t of traffic) { const x = 14 + (t.s / L) * (gw - 28) + cx(t.s) * 0.028, y = 12 + (t.s / L) * (gh - 24); g.fillStyle = t.kind === 'patrol' ? '#ff5a3c' : t.kind === 'barge' ? '#c9c2b4' : t.kind === 'party' ? '#ff9dc4' : t.kind === 'peace' ? '#b8ffc9' : '#9fd4e8'; g.fillRect(x - 1.5, y - 1.5, 3, 3); }
  for (const p of MP.peers.values()) { const x = 14 + (p.s / L) * (gw - 28) + cx(p.s) * 0.028, y = 12 + (p.s / L) * (gh - 24); g.fillStyle = '#d4af37'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); }
  const px = 14 + (S.s / L) * (gw - 28) + cx(S.s) * 0.028, py = 12 + (S.s / L) * (gh - 24);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(px, py, 3.2, 0, 7); g.fill(); g.strokeStyle = '#d4af37'; g.beginPath(); g.arc(px, py, 5.5, 0, 7); g.stroke();
  g.fillStyle = '#bfe6cf'; g.font = '700 8px system-ui'; g.fillText('GPS · RM ' + mileLeft().toFixed(0), 6, 10);
}


// ---------- MULTIPLAYER: the river is shared (site world socket /world/ws) ----------
// Same protocol as the floor's Presence: hello/pos with mode 'river'. Other
// captains appear as live vessels + gold GPS dots + a crew strip. Offline or
// refused, the game is exactly the solo run — multiplayer never breaks it.
const MP = { ws: null, peers: new Map(), names: new Map(), lastSent: 0, online: false, name: 'Captain' };
MP.connect = () => {
  try {
    const nm = ($('capName')?.value || '').trim();
    MP.name = /^[\p{L}\p{N} ._'-]{2,20}$/u.test(nm) ? nm : (localStorage.getItem('bb-world-name') || 'Captain ' + Math.random().toString(16).slice(2, 5).toUpperCase());
    try { localStorage.setItem('bb-world-name', MP.name); } catch { /* ignore */ }
    const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/world/ws');
    MP.ws = ws;
    ws.onopen = () => { MP.online = true; ws.send(JSON.stringify({ t: 'hello', name: MP.name, color: '#d4af37' })); };
    ws.onclose = () => { MP.online = false; MP.peers.clear(); };
    ws.onerror = () => {};
    ws.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'welcome') { for (const p of m.peers || []) MP.names.set(p.id, p.name); }
      else if (m.t === 'join') { MP.names.set(m.p.id, m.p.name); }
      else if (m.t === 'leave') { MP.peers.delete(m.id); MP.names.delete(m.id); }
      else if (m.t === 'name') { MP.names.set(m.id, m.name); const p = MP.peers.get(m.id); if (p) p.name = m.name; }
      else if (m.t === 'pos' && m.m === 'river') { MP.peers.set(m.id, { name: MP.names.get(m.id) || 'Captain', s: m.x, lat: m.z / 40 }); }
      else if (m.t === 'chat') { const p = MP.peers.get(m.id); if (p) say('\u{1F4FB} ' + p.name + ': ' + String(m.text).slice(0, 120)); }
    };
  } catch { /* solo it is */ }
};
MP.sendPos = () => { if (MP.online && MP.ws?.readyState === 1) { const now = performance.now(); if (now - MP.lastSent > 160) { MP.lastSent = now; try { MP.ws.send(JSON.stringify({ t: 'pos', x: Math.round(S.s), y: 0, z: Math.round(S.lat * 40), yaw: 0, m: 'river' })); } catch { /* ignore */ } } } };
MP.crewLine = () => { const ps = [...MP.peers.values()].sort((a, b) => a.s - b.s); return MP.online ? '⚓ ' + (ps.length + 1) + ((ps.length + 1) === 1 ? ' captain' : ' captains') + ' on the river — You RM ' + mileLeft().toFixed(0) + ps.map((p) => ' · ' + p.name + ' RM ' + (365 - p.s / MI).toFixed(0)).join('') : '⚓ Solo for now — other captains appear here live'; };
$('hailBtn').onclick = () => { if (MP.online) { try { MP.ws.send(JSON.stringify({ t: 'chat', text: 'Ahoy from RM ' + mileLeft().toFixed(0) + ' — ' + MP.name })); say('📻 You hail the river.'); } catch { /* ignore */ } } else say('No signal — you are solo on this water.'); };

// ---------- Main loop ----------
let last = performance.now(), plateT = 0;
function tick(now) {
  requestAnimationFrame(tick);
  const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; record.frame(raw, dt);
  if (S.started && !S.over && S.docked === null && !S.pendingFine) {
    if (hold.up || keys.ArrowUp) S.throttle = Math.min(1, S.throttle + dt * 0.5);
    if (hold.down || keys.ArrowDown) S.throttle = Math.max(0, S.throttle - dt * 0.6);
    const steer = (hold.right || keys.ArrowRight ? 1 : 0) - (hold.left || keys.ArrowLeft ? 1 : 0);
    if (!S.ground) {
      S.s += worldSpeed() * dt * (S.chase ? 1.05 : 1);
      S.lat += steer * dt * 0.85; S.lat = Math.max(-1.7, Math.min(1.7, S.lat));
      S.hour += dt * 0.14; if (S.hour >= 24) { S.hour -= 24; S.day++; }
      if (Math.random() < dt * 0.02) S.fogTarget = Math.random() < 0.4 ? 0.8 : 0;
      S.fog += (S.fogTarget - S.fog) * dt * 0.4;
    }
    S.fuel -= worldSpeed() * dt * (0.0003 + Math.pow(S.throttle, 2) * 0.0021);
    if (S.fuel <= 0) { S.fuel = 0; S.throttle = 0; if (!S.ground) { S.ground = true; say('Out of fuel, drifting. The tow is Howard\'s — $200 and he enjoys it.'); showRefloat(200, 'tow'); } }
    const depth = chanDepth(S.s, S.lat);
    if (!S.ground && depth < 3.5 && S.throttle > 0.05) { S.ground = true; S.damage = Math.min(100, S.damage + 9); S.throttle = 0; say('⚠ AGROUND — ' + depth.toFixed(1) + ' ft under a 3.5 ft draft. Prop\'s in the mud.'); showRefloat(250, 'prop strike'); }
    if (S.damage >= 100) return endGame(false, 'She\'s breaking up on the shoals. The river keeps what it catches.');
    S.nearBarge = 0;
    S.nearParty = 0; S.nearPeace = 0;
    for (const t of traffic) {
      t.s += t.speed * dt * ((t.kind === 'pleasure' || t.kind === 'party') ? 2.1 : 1);
      if (t.kind === 'pleasure') t.lat += Math.sin(now / 900 + t.ph) * dt * 0.25;
      if (t.kind === 'party') t.lat += Math.sin(now / 700 + t.ph) * dt * 0.4;
      if (t.s < -400) t.s = L + 400; if (t.s > L + 400) t.s = -400;
      const ds = t.s - S.s;
      if (Math.abs(ds) < 900 && t.kind === 'barge') S.nearBarge = 1;
      if (Math.abs(ds) < 420 && t.kind === 'party') S.nearParty = 1;
      if (Math.abs(ds) < 420 && t.kind === 'peace') S.nearPeace = 1;
      // The fun: slide past a party boat close (no touch) and they cheer you on
      if (t.kind === 'party' && !t.cheered && Math.abs(ds) < 55 && Math.abs(t.lat - S.lat) > 0.3 && Math.abs(t.lat - S.lat) < 0.85) { t.cheered = true; say(['🎉 The party boat erupts — cups up, music up: "SEND IT, CAPTAIN!"', '🎉 A girl on the party boat blows you a kiss and the whole boat cheers your line.', '🎉 Party boat horn salute — they are dancing as you slide past.'][Math.floor(Math.random() * 3)]); }
      if (t.kind === 'peace' && !t.blessed && Math.abs(ds) < 55 && sog() < 13) { t.blessed = true; say('☮ Peace on the river — the raft-up waves you through, slow and easy.'); }
      if (!S.ground && Math.abs(ds) < (t.kind === 'barge' ? 150 : 16) && Math.abs(t.lat - S.lat) < (t.kind === 'barge' ? 0.55 : 0.26)) {
        if (t.kind === 'peace') { if (!t.hit) { t.hit = true; S.damage = Math.min(100, S.damage + 8); S.lat += (S.lat < t.lat ? -0.5 : 0.5); S.throttle *= 0.3; charge(100, 'You bumped the raft-up. Peace disturbed — and they have photos.'); } }
        else if (t.kind !== 'patrol') { S.damage = Math.min(100, S.damage + (t.kind === 'barge' ? 26 : 12)); S.lat += (S.lat < t.lat ? -0.55 : 0.55); S.throttle *= 0.3; charge(t.kind === 'barge' ? 400 : 150, t.kind === 'barge' ? 'You kissed a barge. The barge didn\'t notice; your hull did.' : t.kind === 'party' ? 'You crashed the party — literally. The DJ felt that one.' : 'Pleasure-boat crunch at the bend.'); if (S.damage >= 100) return endGame(false, 'The last crunch opened her up. Down she goes, gently, in the mud.'); }
      }
      if (t.kind === 'patrol' && Math.abs(ds) < 260 && sog() > 30 && !S.patrolCD) { S.patrolCD = 20; howardStop(300, 'Full send in Howard\'s reach — 30+ knots with the patrol in sight.'); }
    }
    if (S.patrolCD) { S.patrolCD -= dt; if (S.patrolCD < 0) S.patrolCD = 0; }
    const nc = cityNear();
    if (nc >= 0 && nc !== S.warnedCity && sog() > 14) { S.warnedCity = nc; if (Math.random() < 0.75) howardStop(125, 'No-wake violation entering ' + CITIES[nc].city + ' — ' + Math.round(sog()) + ' knots past the dock.'); else say('⚠ No-wake zone — ' + CITIES[nc].city + '. Howard is watching from the dock.'); }
    if (nc < 0) S.warnedCity = -1;
    if (S.chase > 0) { S.chase -= dt; if (nc >= 0) { S.chase = 0; charge(S.chaseFrom.fine * 2, 'Ran to a dock — Howard was already there. Double fine.'); S.chaseFrom = null; } else if (S.chase <= 0) { S.strikes++; S.chaseFrom = null; say('You lost him in the bends. Strike ' + S.strikes + ' of 3 — unpaid.'); if (S.strikes >= 3) return endGame(false, 'Third unpaid fine. Howard impounds the boat at the next bend, smiling, fine book already open.'); } }
    $('dockBtn').classList.toggle('hidden', !(nc >= 0 && sog() < 9 && !S.ground));
    if (nc === CITIES.length - 1 && sog() < 9 && !S.ground) openDock(nc);
    if (S.s >= L) return endGame(true, '365 miles, one river, and whatever is left of the budget.');
    MP.sendPos();
    if (!MP.crewT || performance.now() - MP.crewT > 900) { MP.crewT = performance.now(); $('crew').textContent = MP.crewLine(); }
    $('cash').textContent = '$' + Math.max(0, Math.round(S.cash)).toLocaleString();
    $('fuelFill').style.width = (S.fuel / S.tank * 100) + '%'; $('fuelFill').style.background = S.fuel < 20 ? 'var(--bad)' : 'var(--good)';
    const dep = chanDepth(S.s, S.lat);
    $('depth').textContent = dep.toFixed(1) + ' ft'; $('depth').style.color = dep < 6 ? '#ff7a6b' : '';
    $('sog').textContent = Math.round(sog()) + ' kn'; $('mile').textContent = 'RM ' + mileLeft().toFixed(0); $('dmg').textContent = Math.round(S.damage) + '%';
    const ca = cityAhead();
    $('nextCity').textContent = 'Next: ' + CITIES[ca].city + ' · ' + Math.max(0, (365 - CITIES[ca].mile) - S.s / MI).toFixed(0) + ' mi' + (S.cargo ? ' · 📦' : '') + ' · Day ' + S.day + ' ' + String(Math.floor(S.hour)).padStart(2, '0') + ':00';
    plateT += dt;
    if (plateT > 0.6) { plateT = 0; const night = S.hour < 6 || S.hour > 19.5; plate(S.nearParty ? partyPlate : S.nearPeace ? peacePlate : S.nearBarge ? bargePlate : night ? patrolNight : S.s < L * 0.05 ? launch : S.s > L * 0.86 ? confluence : S.s < L * 0.12 ? marina : helm); }
  }
  renderScene();
}
plate(launch); requestAnimationFrame(tick);
