// RIVER RUN — KC to the Mississippi. A playable nautical run down the Missouri:
// chart navigation on a natural river map, channel buoys and a depth sounder,
// barge and pleasure-boat traffic, fuel and dock economics at 9 real river
// cities, delivery jobs, fog and night legs — and Howard on patrol.
// Data: ../data/river-route.json + budget-and-howard.json (mirrored below).
// Art: the pack's photoreal plates (../assets/*.js embedded modules).
import helm from '../assets/helm-gps-run.js';
import launch from '../assets/kc-speedboat-launch.js';
import marina from '../assets/houseboat-marina-dusk.js';
import interior from '../assets/houseboat-interior.js';
import bargePlate from '../assets/barge-encounter-dusk.js';
import confluence from '../assets/confluence-mississippi.js';
import patrolNight from '../assets/howard-patrol-night.js';
import captain from '../assets/howard-the-captain.js';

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
const MI = 40;                       // world units per river mile
const L = 365 * MI;                  // total run length in units
const cx = (s) => 300 * Math.sin(s * 0.00042) + 150 * Math.sin(s * 0.00125 + 1.7);
const halfW = (s) => 52 + 14 * Math.sin(s * 0.0009 + 0.6);   // channel half width
const chanDepth = (s, lat) => {      // depth sounder truth, feet
  const base = 26 + 10 * Math.sin(s * 0.0011) + 6 * Math.sin(s * 0.0043);
  return Math.max(1.5, base * (1 - Math.pow(Math.abs(lat), 2.2) * 0.92) - (Math.abs(lat) > 1 ? 6 : 0));
};

const cv = $('chart'), ctx = cv.getContext('2d');
let W = 0, H = 0;
function fit() { W = cv.width = cv.clientWidth * devicePixelRatio; H = cv.height = cv.clientHeight * devicePixelRatio; }
addEventListener('resize', fit);

const S = {
  started: false, over: false, won: false, docked: null, chase: 0, chaseFrom: null,
  s: 0, lat: 0, throttle: 0, cash: 5000, fuel: 90, tank: 90, damage: 0,
  strikes: 0, cargo: null, hour: 6.5, day: 1, fog: 0, fogTarget: 0,
  msg: 'Dawn at the Home Slip, Kansas City. Throttle up — the Mississippi is 365 miles downriver.',
  ground: false, nearBarge: 0, warnedCity: -1,
};
const traffic = [], buoys = [];
for (let s = 500; s < L; s += 620) buoys.push({ s, side: (s / 620) % 2 ? 1 : -1 });
function spawnTraffic() {
  traffic.length = 0;
  for (let s = 2600; s < L - 800; s += 1500 + Math.random() * 900)
    traffic.push({ kind: 'barge', s, lat: 0.34, len: 300, w: 0.5, speed: -2.6, name: 'tow' });
  for (let i = 0; i < 14; i++)
    traffic.push({ kind: 'pleasure', s: 1200 + Math.random() * (L - 2400), lat: (Math.random() - 0.5) * 1.1, len: 26, w: 0.2, speed: 9 + Math.random() * 5, ph: Math.random() * 9 });
  traffic.push({ kind: 'patrol', s: L * 0.45, lat: -0.3, len: 34, w: 0.24, speed: -3.4, name: 'HOWARD' });
}
spawnTraffic();

const keys = {}, hold = { up: false, down: false, left: false, right: false };
addEventListener('keydown', (e) => keys[e.code] = true);
addEventListener('keyup', (e) => keys[e.code] = false);
function bindHold(id, k) { const b = $(id); if (!b) return; const on = (e) => { e.preventDefault(); hold[k] = true; }; const off = () => hold[k] = false; b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off); }
bindHold('thUp', 'up'); bindHold('thDown', 'down'); bindHold('stLeft', 'left'); bindHold('stRight', 'right');

const sog = () => 4 + S.throttle * 34;                       // knots over ground (current helps)
const worldSpeed = () => (2 + S.throttle * 30) * 2.1;         // units per second
const mileLeft = () => Math.max(0, 365 - S.s / MI);
const cityNear = () => { for (let i = 0; i < CITIES.length; i++) { const cs = (365 - CITIES[i].mile) * MI; if (Math.abs(S.s - cs) < 90) return i; } return -1; };
const cityAhead = () => { for (let i = 0; i < CITIES.length; i++) { const cs = (365 - CITIES[i].mile) * MI; if (cs > S.s + 40) return i; } return CITIES.length - 1; };

function say(t) { S.msg = t; $('msg').textContent = t; }
function plate(src) { const img = $('plate'); if (img && img.dataset.k !== src) { img.dataset.k = src; img.src = src; } }

function charge(n, why) {
  S.cash -= n; say(why + ' −$' + n.toLocaleString() + '. Cash: $' + Math.max(0, Math.round(S.cash)).toLocaleString());
  if (S.cash < 0 && !S.over) endGame(false, 'Out of money mid-river. The tow back to Kansas City is — of course — Howard\'s.');
}
function endGame(won, text) {
  S.over = true; S.won = won;
  const b = $('banner');
  b.innerHTML = (won ? '⚓ THE ARCH SLIP — YOU MADE THE MISSISSIPPI' : '🌊 THE RUN ENDS HERE') + '<br><span style="font-size:15px">' + text + '</span>' +
    '<br><span style="font-size:15px">Cash left: $' + Math.max(0, Math.round(S.cash)).toLocaleString() + ' · Damage: ' + Math.round(S.damage) + '% · Strikes: ' + S.strikes + ' · Days: ' + S.day + '</span>' +
    '<br><button class="btn gold" onclick="location.reload()">Run it again</button>';
  b.style.display = 'block'; plate(won ? confluence : patrolNight);
}

// ---------- Howard ----------
function howardStop(fine, reason) {
  if (S.over || S.docked !== null) return;
  S.throttle = 0; S.pendingFine = { fine, reason };
  $('fineText').textContent = reason + ' Howard writes it up slow: $' + fine + '.';
  $('fineCard').style.display = 'block'; plate(captain);
}
$('payFine').onclick = () => { $('fineCard').style.display = 'none'; charge(S.pendingFine.fine, 'Fine paid.'); S.pendingFine = null; };
$('runFine').onclick = () => {
  $('fineCard').style.display = 'none'; S.chase = 18; S.chaseFrom = S.pendingFine; S.pendingFine = null;
  say('You run. Behind you, a spotlight and a black hull. 18 seconds — don\'t dock, don\'t slow.');
};

// ---------- Docking ----------
function openDock(i) {
  S.docked = i; S.throttle = 0;
  const c = CITIES[i];
  $('dockTitle').textContent = c.city + ' — ' + c.boat;
  $('dockInfo').innerHTML = 'Fuel <b>$' + c.fuel.toFixed(2) + '/gal</b> · Dock fee <b>$' + c.dock + '</b> (to rest) · Repair <b>$12/point</b>' +
    (S.cargo && S.cargo.to === i ? '<br>📦 Delivery for this dock! <b>+$' + S.cargo.pay + '</b>' : '') +
    (S.cargo ? '<br>Carrying: ' + S.cargo.what + ' → ' + CITIES[S.cargo.to].city + ' ($' + S.cargo.pay + ')' : '<br>Dockmaster has a delivery run posted — see below.');
  if (S.cargo && S.cargo.to === i) { S.cash += S.cargo.pay; say('Delivery made: +$' + S.cargo.pay + '.'); S.cargo = null; }
  $('dockCard').style.display = 'block'; plate(interior);
  const job = $('jobBtn');
  if (!S.cargo && i < CITIES.length - 1) {
    const to = i + 1 + Math.floor(Math.random() * Math.min(2, CITIES.length - 1 - i));
    const pay = 120 + Math.floor(Math.random() * 180);
    job.style.display = ''; job.textContent = '📦 Take delivery → ' + CITIES[to].city + ' ($' + pay + ')';
    job.onclick = () => { S.cargo = { to, pay, what: ['river mail', 'engine parts', 'one mysterious cooler'][Math.floor(Math.random() * 3)] }; openDock(i); };
  } else job.style.display = 'none';
}
$('fuelBtn').onclick = () => { if (S.docked === null) return; const c = CITIES[S.docked]; const need = S.tank - S.fuel; const cost = Math.round(need * c.fuel); if (cost <= 0) return say('Tanks already full.'); if (cost > S.cash) return say('Not enough cash to fill her.'); S.cash -= cost; S.fuel = S.tank; say('Fueled: ' + need.toFixed(0) + ' gal, −$' + cost + '.'); openDock(S.docked); };
$('fixBtn').onclick = () => { if (S.docked === null || S.damage <= 0) return; const cost = Math.round(S.damage * 12); if (cost > S.cash) return say('Repairs cost $' + cost + ' — you\'re short.'); S.cash -= cost; S.damage = 0; say('Patched and true. −$' + cost); openDock(S.docked); };
$('restBtn').onclick = () => { if (S.docked === null) return; const c = CITIES[S.docked]; if (c.dock > S.cash) return say('Can\'t cover the dock fee.'); S.cash -= c.dock; S.hour = 6.5; S.day++; S.fogTarget = Math.random() < 0.3 ? 0.75 : 0; say('Night on the ' + c.boat + '. Dawn, day ' + S.day + '.'); openDock(S.docked); };
$('departBtn').onclick = () => { if (cityNear() === CITIES.length - 1) return endGame(true, 'You tied up under the Arch with the river behind you.'); S.docked = null; $('dockCard').style.display = 'none'; say('Lines away. Downriver she goes.'); };

// ---------- Main loop ----------
let last = performance.now(), plateT = 0;
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  if (!S.started || S.over || S.docked !== null || S.pendingFine) { draw(dt); return; }

  if (hold.up || keys.ArrowUp) S.throttle = Math.min(1, S.throttle + dt * 0.5);
  if (hold.down || keys.ArrowDown) S.throttle = Math.max(0, S.throttle - dt * 0.6);
  const steer = (hold.right || keys.ArrowRight ? 1 : 0) - (hold.left || keys.ArrowLeft ? 1 : 0);
  if (!S.ground) {
    S.s += worldSpeed() * dt * (S.chase ? 1.05 : 1);
    S.lat += steer * dt * 0.85;
    S.lat = Math.max(-1.7, Math.min(1.7, S.lat));
    S.hour += dt * 0.14; if (S.hour >= 24) { S.hour -= 24; S.day++; }
    if (Math.random() < dt * 0.02) S.fogTarget = Math.random() < 0.4 ? 0.8 : 0;
    S.fog += (S.fogTarget - S.fog) * dt * 0.4;
  }
  // Fuel: 1.2 gal/mi at cruise, 3.8 at full send — speed is a budget decision.
  const galPerUnit = (0.012 + Math.pow(S.throttle, 2) * 0.083) / MI * MI; // per unit below
  S.fuel -= worldSpeed() * dt * (0.0003 + Math.pow(S.throttle, 2) * 0.0021);
  if (S.fuel <= 0) { S.fuel = 0; S.throttle = 0; if (!S.ground) { S.ground = true; say('Out of fuel, drifting. Call the tow — Howard charges $200 and enjoys it.'); showRefloat(200, 'tow'); } }

  // Depth + grounding
  const depth = chanDepth(S.s, S.lat);
  if (!S.ground && depth < 3.5 && S.throttle > 0.05) {
    S.ground = true; S.damage = Math.min(100, S.damage + 9); S.throttle = 0;
    say('⚠ AGROUND — depth ' + depth.toFixed(1) + ' ft under a ' + '3.5 ft draft. Prop\'s in the mud.'); showRefloat(250, 'prop strike');
  }
  if (S.damage >= 100) return endGame(false, 'She\'s breaking up on the shoals. The river keeps what it catches.');

  // Traffic
  S.nearBarge = 0;
  for (const t of traffic) {
    t.s += t.speed * dt * (t.kind === 'pleasure' ? 2.1 : 1);
    if (t.kind === 'pleasure') t.lat += Math.sin(now / 900 + t.ph) * dt * 0.25;
    if (t.s < -400) t.s = L + 400; if (t.s > L + 400) t.s = -400;
    const ds = t.s - S.s;
    if (Math.abs(ds) < 900 && t.kind === 'barge') S.nearBarge = 1;
    if (!S.ground && Math.abs(ds) < t.len / 2 + 8 && Math.abs(t.lat - S.lat) < (t.w / 2 + 0.13)) {
      if (t.kind === 'patrol') { if (S.chase) { /* handled below */ } }
      else {
        S.damage = Math.min(100, S.damage + (t.kind === 'barge' ? 26 : 12));
        S.lat += (S.lat < t.lat ? -0.55 : 0.55); S.throttle *= 0.3;
        charge(t.kind === 'barge' ? 400 : 150, t.kind === 'barge' ? 'You kissed a barge. The barge didn\'t notice; your hull did.' : 'Pleasure-boat crunch at the bend.');
        if (S.damage >= 100) return endGame(false, 'The last crunch opened her up. Down she goes, gently, in the mud.');
      }
    }
    // Howard's moving patrol: speeding within his reach
    if (t.kind === 'patrol' && Math.abs(ds) < 260 && sog() > 30 && !S.patrolCD) {
      S.patrolCD = 20; howardStop(300, 'Full send in Howard\'s reach — 30+ knots with the patrol in sight.');
    }
  }
  if (S.patrolCD) { S.patrolCD -= dt; if (S.patrolCD < 0) S.patrolCD = 0; }

  // No-wake zones near cities
  const nc = cityNear();
  if (nc >= 0 && nc !== S.warnedCity && sog() > 14) {
    S.warnedCity = nc;
    if (Math.random() < 0.75) howardStop(125, 'No-wake violation entering ' + CITIES[nc].city + ' — ' + Math.round(sog()) + ' knots past the dock.');
    else say('⚠ No-wake zone — ' + CITIES[nc].city + '. Howard is watching from the dock.');
  }
  if (nc < 0) S.warnedCity = -1;

  // The chase
  if (S.chase > 0) {
    S.chase -= dt;
    if (nc >= 0) { S.chase = 0; charge(S.chaseFrom.fine * 2, 'Ran to a dock — Howard was already there. Double fine.'); S.chaseFrom = null; }
    else if (S.chase <= 0) { S.strikes++; S.chaseFrom = null; say('You lost him in the bends. Strike ' + S.strikes + ' of 3 — unpaid.'); if (S.strikes >= 3) return endGame(false, 'Third unpaid fine. Howard impounds the boat at the next bend, smiling, fine book already open.'); }
  }

  // Dock prompt + finish
  $('dockBtn').style.display = (nc >= 0 && sog() < 9 && !S.ground) ? '' : 'none';
  if (nc === CITIES.length - 1 && sog() < 9 && !S.ground) { openDock(nc); }
  if (S.s >= L) return endGame(true, '365 miles, one river, and whatever is left of the budget.');

  // HUD
  $('cash').textContent = '$' + Math.max(0, Math.round(S.cash)).toLocaleString();
  $('fuelFill').style.width = (S.fuel / S.tank * 100) + '%';
  $('fuelFill').style.background = S.fuel < 20 ? 'var(--bad)' : 'var(--good)';
  $('depth').textContent = depth.toFixed(1) + ' ft';
  $('depth').style.color = depth < 6 ? '#ff7a6b' : '';
  $('sog').textContent = Math.round(sog()) + ' kn';
  $('mile').textContent = 'RM ' + mileLeft().toFixed(0);
  $('dmg').textContent = Math.round(S.damage) + '%';
  const ca = cityAhead();
  $('nextCity').textContent = 'Next: ' + CITIES[ca].city + ' · ' + Math.max(0, (365 - CITIES[ca].mile) - S.s / MI).toFixed(0) + ' mi' + (S.cargo ? ' · 📦' : '') + ' · Day ' + S.day + ' ' + String(Math.floor(S.hour)).padStart(2, '0') + ':00';

  // Plates by situation
  plateT += dt;
  if (plateT > 0.6) { plateT = 0; const night = S.hour < 6 || S.hour > 19.5; plate(S.nearBarge ? bargePlate : night ? patrolNight : S.s < L * 0.06 ? launch : S.s > L * 0.86 ? confluence : S.docked !== null ? interior : helm); }
  draw(dt);
}
function showRefloat(cost, why) {
  const b = $('refloatBtn'); b.style.display = ''; b.textContent = 'REFLOAT — $' + cost + ' (' + why + ')';
  b.onclick = () => { b.style.display = 'none'; S.ground = false; S.lat *= 0.3; charge(cost, 'Refloated.'); };
}
$('dockBtn').onclick = () => { const i = cityNear(); if (i >= 0) openDock(i); };
$('startBtn').onclick = () => { S.started = true; $('intro').style.display = 'none'; say('Downriver. Mind the buoys: red right returning — you\'re going the other way. Keep her in the deep water.'); };

// ---------- Chart rendering ----------
function draw(dt) {
  if (!W) fit();
  const w = W / devicePixelRatio, h = H / devicePixelRatio;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  const night = S.hour < 6 || S.hour > 19.5;
  ctx.fillStyle = night ? '#0d2c1e' : '#2e5d3a'; ctx.fillRect(0, 0, w, h);          // banks
  const midY = h * 0.62, scale = w / 900;
  const X = (s, lat) => w / 2 + (cx(s) - cx(S.s)) * scale + lat * halfW(s) * scale;
  const Y = (s) => midY - (s - S.s) * scale;
  // water body
  ctx.beginPath();
  for (let s = S.s - 300; s <= S.s + 1400; s += 40) { const x = X(s, -1.75), y = Y(s); s === S.s - 300 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  for (let s = S.s + 1400; s >= S.s - 300; s -= 40) ctx.lineTo(X(s, 1.75), Y(s));
  ctx.closePath();
  const wg = ctx.createLinearGradient(0, 0, 0, h); wg.addColorStop(0, night ? '#0a2e44' : '#1d5f86'); wg.addColorStop(1, night ? '#061c2c' : '#14486a');
  ctx.fillStyle = wg; ctx.fill();
  // channel (navigable water, lighter)
  ctx.beginPath();
  for (let s = S.s - 300; s <= S.s + 1400; s += 40) { const x = X(s, -1), y = Y(s); s === S.s - 300 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  for (let s = S.s + 1400; s >= S.s - 300; s -= 40) ctx.lineTo(X(s, 1), Y(s));
  ctx.closePath(); ctx.fillStyle = night ? 'rgba(90,160,200,.20)' : 'rgba(140,210,240,.28)'; ctx.fill();
  // centerline dashes
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.setLineDash([8, 10]); ctx.beginPath();
  for (let s = S.s - 300; s <= S.s + 1400; s += 40) { const x = X(s, 0), y = Y(s); s === S.s - 300 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  ctx.stroke(); ctx.setLineDash([]);
  // bank texture: tree dots
  ctx.fillStyle = night ? '#0a2417' : '#26512f';
  for (let i = 0; i < 60; i++) { const s = S.s - 200 + ((i * 173) % 1500); const side = i % 2 ? 1 : -1; const x = X(s, side * (1.95 + (i % 5) * 0.22)), y = Y(s); if (y > -20 && y < h + 20) { ctx.beginPath(); ctx.arc(x, y, 5 + (i % 4), 0, 7); ctx.fill(); } }
  // buoys: green cans / red nuns on the channel edges
  for (const b of buoys) { const y = Y(b.s); if (y < -30 || y > h + 30) continue; const x = X(b.s, b.side * 1.0); ctx.fillStyle = b.side > 0 ? '#d43a2a' : '#2fae5f'; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(x - 0.7, y - 7, 1.4, 3); }
  // cities: dock + houseboat + label
  ctx.textAlign = 'left';
  for (let i = 0; i < CITIES.length; i++) { const cs = (365 - CITIES[i].mile) * MI, y = Y(cs); if (y < -40 || y > h + 40) continue; const x = X(cs, 1.85); ctx.fillStyle = '#d9b36a'; ctx.fillRect(x, y - 7, 26, 10); ctx.fillStyle = '#7a4a22'; ctx.fillRect(x + 3, y - 12, 20, 6); ctx.fillStyle = '#fff'; ctx.font = '600 12px system-ui'; ctx.fillText(CITIES[i].city + ' · RM ' + CITIES[i].mile, x + 32, y + 2); }
  // traffic
  for (const t of traffic) {
    const y = Y(t.s); if (y < -340 || y > h + 340) continue; const x = X(t.s, t.lat);
    if (t.kind === 'barge') { ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#3a3230'; const bw = t.w * halfW(t.s) * scale, bl = t.len * scale; ctx.fillRect(-bw / 2, -bl / 2, bw, bl); ctx.fillStyle = '#5a4a42'; ctx.fillRect(-bw / 2 + 2, -bl / 2 + 14, bw - 4, bl - 60); ctx.fillStyle = '#e8e2d4'; ctx.fillRect(-7, bl / 2 - 16, 14, 14); ctx.restore(); }
    else if (t.kind === 'patrol') { ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#0c0c0e'; ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(6, 9); ctx.lineTo(-6, 9); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#f5d58a'; ctx.fillRect(-1, -5, 2, 6); ctx.fillStyle = '#fff'; ctx.font = '700 10px system-ui'; ctx.textAlign = 'center'; ctx.fillText('HOWARD', 0, 22); ctx.restore(); }
    else { ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#e8e6df'; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(5, 8); ctx.lineTo(-5, 8); ctx.closePath(); ctx.fill(); ctx.restore(); }
  }
  // player: the Blueback Runner + wake
  const px = X(S.s, S.lat), py = Y(S.s);
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(px, py + 16 + S.throttle * 10, 5 + S.throttle * 5, 14 + S.throttle * 22, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(px, py); ctx.fillStyle = '#123a5e'; ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(6.5, 10); ctx.lineTo(-6.5, 10); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#d4af37'; ctx.fillRect(-1.2, -9, 2.4, 13); ctx.restore();
  // fog + night vignette
  if (S.fog > 0.03) { const fg = ctx.createLinearGradient(0, 0, 0, h); fg.addColorStop(0, 'rgba(210,220,225,' + (S.fog * 0.92) + ')'); fg.addColorStop(0.55, 'rgba(210,220,225,' + (S.fog * 0.25) + ')'); fg.addColorStop(1, 'rgba(210,220,225,0)'); ctx.fillStyle = fg; ctx.fillRect(0, 0, w, h); }
  if (night) { ctx.fillStyle = 'rgba(2,8,20,.28)'; ctx.fillRect(0, 0, w, h); const lg = ctx.createRadialGradient(px, py, 8, px, py, 190); lg.addColorStop(0, 'rgba(255,240,190,.20)'); lg.addColorStop(1, 'rgba(255,240,190,0)'); ctx.fillStyle = lg; ctx.fillRect(0, 0, w, h); }
}
fit(); plate(launch); requestAnimationFrame(tick);
