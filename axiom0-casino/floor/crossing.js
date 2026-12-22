// THE LONG SWIM — Channel crossing + SS Blueback. Fiction/education; play credits only.
import * as THREE from './three.module.js';
import { youtubeId, youtubeList } from './truth-ave-radio.js';
import * as C from './crossing-core.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// ---------- scene
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8fb4cc);
scene.fog = new THREE.Fog(0x8fb4cc, 60, 520);
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.2, 900);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.prepend(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x1d4a5c, 1.15));
const sun = new THREE.DirectionalLight(0xfff1d0, 1.5); sun.position.set(80, 120, 40); scene.add(sun);

const SEG = 64, SIZE = 700;
const waterGeo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG); waterGeo.rotateX(-Math.PI / 2);
const water = new THREE.Mesh(waterGeo, new THREE.MeshStandardMaterial({ color: 0x1f6b86, roughness: 0.35, metalness: 0.15, transparent: true, opacity: 0.94 }));
scene.add(water);
const wpos = waterGeo.attributes.position, wbase = Float32Array.from(wpos.array);
function waves(t, cx, cz) {
  water.position.set(Math.round(cx / 10) * 10, 0, Math.round(cz / 10) * 10);
  for (let i = 0; i < wpos.count; i++) {
    const x = wbase[i * 3] + water.position.x, z = wbase[i * 3 + 2] + water.position.z;
    wpos.array[i * 3 + 1] = Math.sin(x * 0.07 + t * 1.3) * 0.35 + Math.cos(z * 0.05 + t * 0.9) * 0.3;
  }
  wpos.needsUpdate = true; waterGeo.computeVertexNormals();
}
const seabed = new THREE.Mesh(new THREE.PlaneGeometry(SIZE * 2, SIZE * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0b2f3d })); seabed.position.y = -14; scene.add(seabed);

// coasts
const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 });
function coast(zEnd, dir, cliffs) {
  const g = new THREE.Group();
  const land = new THREE.Mesh(new THREE.BoxGeometry(2400, 6, 300), mat(0x4c7a3a)); land.position.set(0, 1, zEnd + dir * 150); g.add(land);
  if (cliffs) { const c = new THREE.Mesh(new THREE.BoxGeometry(2400, 26, 40), mat(0xf1efe6)); c.position.set(0, 10, zEnd + dir * 20); g.add(c); }
  const beach = new THREE.Mesh(new THREE.BoxGeometry(2400, 1, 40), mat(0xdccc9a)); beach.position.set(0, 0.6, zEnd + dir * -10); g.add(beach);
  scene.add(g);
}
coast(60, 1, true);                     // England (start, behind us)
coast(-C.COURSE_U, -1, true);           // France (finish) — z negative = ahead
const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 120, 10), new THREE.MeshBasicMaterial({ color: 0x22ff88, transparent: true, opacity: 0.55 }));
beacon.position.set(0, 60, -C.COURSE_U); scene.add(beacon);

// the ship
const ship = new THREE.Group();
const hull = new THREE.Mesh(new THREE.BoxGeometry(34, 9, 150), mat(0x0f2c4a)); hull.position.y = 3; ship.add(hull);
const stripe = new THREE.Mesh(new THREE.BoxGeometry(34.2, 1.4, 150.2), mat(0xe11d48)); stripe.position.y = 6; ship.add(stripe);
for (let i = 0; i < 9; i++) {
  const deck = new THREE.Mesh(new THREE.BoxGeometry(30 - i * 1.2, 3.4, 130 - i * 6), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }));
  deck.position.set(0, 9 + i * 3.5, -4); ship.add(deck);
  const win = new THREE.Mesh(new THREE.BoxGeometry(30.4 - i * 1.2, 0.9, 126 - i * 6), new THREE.MeshBasicMaterial({ color: 0xffd98a }));
  win.position.set(0, 9.6 + i * 3.5, -4); ship.add(win);
}
[[-6, 0], [6, 0]].forEach(([fx]) => { const f = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.6, 16, 14), mat(0xe11d48)); f.position.set(fx, 48, -10); ship.add(f); });
const shipLight = new THREE.PointLight(0xffd98a, 6, 220); shipLight.position.set(0, 30, 0); ship.add(shipLight);
ship.position.set(C.SHIP_SIDE_X - 17, 0, -C.SHIP_U); scene.add(ship);
const ladder = new THREE.Mesh(new THREE.BoxGeometry(1.6, 8, 0.4), mat(0xfbbf24)); ladder.position.set(C.SHIP_SIDE_X, 4, -C.SHIP_U); ladder.rotation.y = Math.PI / 2; scene.add(ladder);

// swimmer
const swimmer = new THREE.Group();
const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.9, 4, 8), new THREE.MeshStandardMaterial({ color: 0xd6a57c })); body.rotation.x = Math.PI / 2; swimmer.add(body);
const cap = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), new THREE.MeshStandardMaterial({ color: 0xfbbf24 })); cap.position.set(0, 0.04, -0.7); swimmer.add(cap);
const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.7, 3, 6), body.material), armR = armL.clone(); armL.position.set(-0.4, 0.1, -0.3); armR.position.set(0.4, 0.1, -0.3); swimmer.add(armL, armR);
scene.add(swimmer);
const pilot = new THREE.Group();
const pb = new THREE.Mesh(new THREE.BoxGeometry(3, 1.6, 8), mat(0xf8fafc)); pb.position.y = 0.8; pilot.add(pb);
const pc = new THREE.Mesh(new THREE.BoxGeometry(2, 1.4, 2.5), mat(0x0e7490)); pc.position.set(0, 2.2, 1); pilot.add(pc); scene.add(pilot);

// hazards
let swim, hazMeshes = [];
function hazardMesh(h) {
  const g = new THREE.Group();
  if (h.kind === 'shark') { const f = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2.2, 4), mat(0x546e7a)); f.position.y = 1; f.rotation.y = Math.PI / 4; g.add(f); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.6, 3.2, 4, 8), mat(0x37474f)); b.rotation.x = Math.PI / 2; b.position.y = -0.3; g.add(b); }
  else if (h.kind === 'gator') { const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 6), mat(0x2f5d2a)); b.position.y = 0.1; g.add(b); [-0.4, 0.4].forEach((x) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffe14d })); e.position.set(x, 0.55, -2.6); g.add(e); }); }
  else if (h.kind === 'jelly') { const d = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf0abfc, transparent: true, opacity: 0.65 })); g.add(d); for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 4), new THREE.MeshBasicMaterial({ color: 0xe879f9 })); t.position.set(Math.cos(i * 1.26) * 0.6, -1.1, Math.sin(i * 1.26) * 0.6); g.add(t); } }
  else { const hu = new THREE.Mesh(new THREE.BoxGeometry(h.len, 3.4, 5), mat(h.lane ? 0x7f1d1d : 0x1e3a8a)); hu.position.y = 1.2; g.add(hu); const sup = new THREE.Mesh(new THREE.BoxGeometry(h.len * 0.35, 3, 4), mat(0xf1f5f9)); sup.position.set(0, 4, 0); g.add(sup); }
  g.position.set(h.x, 0, -h.d); scene.add(g); return g;
}
function resetWorld() {
  hazMeshes.forEach((m) => scene.remove(m));
  swim = new C.Swim(Math.floor(Math.random() * 9999) + 1);
  hazMeshes = swim.hazards.map(hazardMesh);
  shipT = 0;
}

// ---------- audio: original synth beat (no recordings)
let actx = null, beatOn = false, beatTimer = 0, step = 0;
function beatTick() {
  if (!actx || !beatOn) return;
  const t = actx.currentTime, bpm = 88, s16 = 60 / bpm / 4;
  const kick = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0], snare = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1], bass = [55, 0, 0, 55, 0, 0, 65.4, 0, 0, 0, 49, 0, 0, 49, 0, 0];
  const g = actx.createGain(); g.connect(actx.destination);
  const tone = (f, type, dur, vol) => { const o = actx.createOscillator(), e = actx.createGain(); o.type = type; o.frequency.value = f; e.gain.setValueAtTime(vol, t); e.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(e); e.connect(actx.destination); o.start(t); o.stop(t + dur); };
  const i = step % 16;
  if (kick[i]) { const o = actx.createOscillator(), e = actx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15); e.gain.setValueAtTime(0.7, t); e.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.connect(e); e.connect(actx.destination); o.start(t); o.stop(t + 0.22); }
  if (snare[i]) tone(190, 'triangle', 0.12, 0.35);
  if (i % 2 === 0) tone(7000 + (i % 4) * 300, 'square', 0.03, 0.04);
  if (bass[i]) tone(bass[i], 'sawtooth', 0.28, 0.25);
  step++; beatTimer = setTimeout(beatTick, s16 * 1000);
}
function toggleBeat() {
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  beatOn = !beatOn; clearTimeout(beatTimer); if (beatOn) { actx.resume(); beatTick(); }
  $('beat-state').textContent = 'Beat: ' + (beatOn ? 'on' : 'off') + ' (B)';
}

// ---------- state
let mode = 'menu', shipT = 0, shipBase = 9, crowdCache = null;
const passengers = C.makePassengers(7, 600);
const lifts = new C.LiftChallenge();
const keys = {};
addEventListener('keydown', (e) => {
  if (/INPUT|TEXTAREA/.test(document.activeElement && document.activeElement.tagName)) return;
  keys[e.code] = true;
  if (mode === 'swim') {
    if (e.code === 'KeyB') toggleBeat();
    if (e.code === 'KeyE' && swim.nearShip()) boardShip();
    if (e.code === 'KeyF') keys.feed = true;
  }
  if (mode === 'ship' && e.code === 'Space' && liftCtl.active) { liftCtl.press(); e.preventDefault(); }
  if (e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

function hudShow(on) { ['hud', 'compass'].forEach((i) => $(i).classList.toggle('hidden', !on)); }
$('start').onclick = () => { $('menu').classList.add('hidden'); resetWorld(); mode = 'swim'; hudShow(true); };
$('again').onclick = () => { $('end').classList.add('hidden'); resetWorld(); mode = 'swim'; hudShow(true); };
$('leave').onclick = () => { $('ship').classList.add('hidden'); liftCtl.stop(); mode = 'swim'; hudShow(true); swim.d = C.SHIP_U + 34; swim.x = C.SHIP_SIDE_X + 10; swim.say('You dive off the stern and swim on.'); };
function boardShip() { mode = 'ship'; hudShow(false); $('prompt').classList.add('hidden'); $('ship').classList.remove('hidden'); renderTabs(); openRoom('suite'); }

// ---------- ship UI
const store = (() => { let m = {}; try { m = JSON.parse(localStorage.getItem('crossing.links') || '{}'); } catch { /* ignore */ } return { get: (k) => m[k] || [], set(k, v) { m[k] = v; try { localStorage.setItem('crossing.links', JSON.stringify(m)); } catch { /* ignore */ } } }; })();
function hour() { return C.shipClock(shipT + (shipBase - 9) * 30); }
function renderTabs() {
  const tabs = $('tabs'); tabs.textContent = '';
  const items = [['suite', 'Howard’s Suite'], ['t1', 'Theater 1'], ['t2', 'Theater 2'], ['t3', 'Theater 3'], ['comedy', 'Comedy Club'], ['gym', 'Gym'], ['buffet', 'Buffet'], ['deck', 'Deck'], ['dir', 'Passengers']];
  items.forEach(([id, name]) => { const b = el('button', 'alt', name); b.onclick = () => openRoom(id); tabs.appendChild(b); });
}
function statsLine() { const c = crowd(); $('clock').textContent = 'Ship time ' + C.fmtHour(hour()) + ' · ' + passengers.length + ' passengers · 300 cabins'; $('aboard-stats').textContent = 'Stamina ' + Math.round(swim.stamina) + ' · Warmth ' + Math.round(swim.warmth) + ' · Health ' + Math.round(swim.health); return c; }
const crowd = () => C.crowd(passengers, hour());

function linkPlayer(key, search, label) {
  const box = el('div', 'player');
  box.appendChild(el('p', null, label));
  const a = el('a', null, 'Search YouTube for “' + search + '”'); a.href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(search); a.target = '_blank'; a.rel = 'noopener noreferrer'; box.appendChild(a);
  const frame = el('div'); box.appendChild(frame);
  const row = el('div'); const inp = el('input'); inp.placeholder = 'Add your own YouTube link'; const add = el('button', null, 'ADD'); const nxt = el('button', 'alt', 'NEXT ▶'); const clr = el('button', 'alt', 'CLEAR MINE'); row.append(inp, add, nxt, clr); box.appendChild(row);
  const note = el('p', 'note', ''); box.appendChild(note);
  const queue = () => (C.DEFAULT_LINKS[key] || []).concat(store.get(key));
  let idx = 0;
  const play = () => {
    frame.textContent = ''; const q = queue(); if (!q.length) { note.textContent = 'Queue empty.'; return; }
    idx = ((idx % q.length) + q.length) % q.length;
    const url = q[idx], pl = youtubeList(url), id = youtubeId(url);
    const f = el('iframe'); f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.setAttribute('allowfullscreen', '');
    if (id) {
      // rest of the queue rides along as the embed's playlist, so the screen never goes dark and loops 24/7
      const rest = []; for (let i = 1; i < q.length; i++) { const r = youtubeId(q[(idx + i) % q.length]); if (r && r !== id) rest.push(r); }
      f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&loop=1&playlist=' + [id].concat(rest).join(',');
    } else f.src = 'https://www.youtube-nocookie.com/embed/videoseries?list=' + pl + '&autoplay=1&loop=1';
    frame.appendChild(f);
    const o = el('a', null, ' Open this one on YouTube ↗'); o.href = url; o.target = '_blank'; o.rel = 'noopener noreferrer'; frame.appendChild(o);
    note.textContent = 'Queue ' + (idx + 1) + ' of ' + q.length + ' — plays through and loops on its own. If a video refuses to embed, press NEXT.';
  };
  add.onclick = () => { const v = inp.value.trim(); if (!(youtubeId(v) || youtubeList(v))) { note.textContent = 'That is not a YouTube link I can embed.'; return; } const l = store.get(key); l.push(v); store.set(key, l); inp.value = ''; idx = queue().length - 1; play(); };
  nxt.onclick = () => { idx++; play(); };
  clr.onclick = () => { store.set(key, []); idx = 0; play(); };
  play(); return box;
}

const liftCtl = (() => {
  let raf = 0, t0 = 0, pip = null, msg = null, onRep = null, active = false;
  const loop = (ts) => { if (!active) return; const ph = ((ts - t0) / 1000) * (0.6 + lifts.idx * 0.12); const pos = Math.abs(((ph % 2) + 2) % 2 - 1); pip.style.left = (pos * 97) + '%'; pip._pos = pos; raf = requestAnimationFrame(loop); };
  return {
    get active() { return active; },
    start(pipEl, msgEl, cb) { pip = pipEl; msg = msgEl; onRep = cb; active = true; t0 = performance.now(); raf = requestAnimationFrame(loop); },
    stop() { active = false; cancelAnimationFrame(raf); },
    press() { if (!active) return; onRep(pip._pos); }
  };
})();

function openRoom(id) {
  liftCtl.stop();
  const room = $('room'); room.textContent = ''; const c = statsLine();
  const head = (t) => room.appendChild(el('h3', null, t));
  const crowdLine = (k) => room.appendChild(el('p', 'note', 'People here right now: ' + c[k]));
  if (id === 'suite') {
    head('Howard’s Suite — Owner’s Deck');
    room.appendChild(el('p', null, 'A wall of high-tech screens, a rain shower, a bed bigger than the pilot boat. Rest to recover stamina, warmth and some health.'));
    ['sleep 2 h (nap)', 'sleep 8 h (full night)'].forEach((l, i) => { const b = el('button', null, l.toUpperCase()); b.onclick = () => { const h = i ? 8 : 2; shipT += h * 30; swim.rest(h); statsLine(); b.textContent = 'RESTED ✔'; }; room.appendChild(b); });
    room.appendChild(linkPlayer('suite', C.VENUES.suite.search, 'TV wall — queue MF DOOM videos you choose:'));
  } else if (/^t[123]$/.test(id)) {
    const th = C.THEATERS.find((t) => t.id === id); head(th.name + ' — 24/7 80s hip-hop'); crowdLine(id);
    room.appendChild(linkPlayer(id, th.search, 'Screen — queue the 80s hip-hop videos you choose:'));
  } else if (id === 'comedy') {
    head(C.VENUES.comedy.name); crowdLine('comedy');
    room.appendChild(el('p', null, 'Host Ollie Park keeps the crowd warm. The screen plays the Nate Jackson clips you queue.'));
    room.appendChild(linkPlayer('comedy', C.VENUES.comedy.search, 'Comedy screen:'));
  } else if (id === 'gym') gymRoom(room, head, crowdLine, c);
  else if (id === 'buffet') {
    head('The Grand Buffet'); crowdLine('buffet'); const g = el('div', 'grid');
    C.BUFFET.forEach((f) => { const d = el('div', 'card'); d.appendChild(el('b', null, f.name)); const b = el('button', null, 'EAT (+' + f.energy + ' stamina)'); b.onclick = () => { swim.stamina = Math.min(100, swim.stamina + f.energy); shipT += 6; statsLine(); b.textContent = 'MMM ✔'; }; d.appendChild(b); g.appendChild(d); });
    room.appendChild(g);
  } else if (id === 'deck') {
    head('The Promenade Deck'); crowdLine('deck');
    const on = passengers.filter((p) => C.whereIs(p, hour()) === 'deck').slice(0, 8), g = el('div', 'grid');
    if (!on.length) room.appendChild(el('p', null, 'Quiet out here at this hour.'));
    on.forEach((p) => { const d = el('div', 'card'); d.appendChild(el('p', null, C.talk(p, hour()).text)); g.appendChild(d); }); room.appendChild(g);
    room.appendChild(el('p', 'note', 'Scripted life stories, no LLM connected. Staff aboard: ' + C.STAFF.map((s) => s.name + ' (' + s.role + ')').join(' · ')));
  } else if (id === 'dir') {
    head('Passenger directory — ' + passengers.length + ' people, 300 cabins');
    const inp = el('input'); inp.placeholder = 'Search a name or cabin number'; const out = el('div', 'grid');
    inp.oninput = () => { out.textContent = ''; const q = inp.value.trim().toLowerCase(); if (!q) return; passengers.filter((p) => p.name.toLowerCase().includes(q) || String(p.cabin) === q).slice(0, 12).forEach((p) => { const d = el('div', 'card'); d.textContent = C.talk(p, hour()).text + ' Cabin ' + p.cabin + '.'; out.appendChild(d); }); };
    room.append(inp, out);
  }
}
function gymRoom(room, head, crowdLine, c) {
  head('The Iron Deck Gym — free weights up to 500 lb'); crowdLine('gym');
  const wrap = el('div'); room.appendChild(wrap);
  wrap.appendChild(el('p', 'big', 'Bar: ' + lifts.weight + ' lb'));
  wrap.appendChild(el('p', null, 'Press SPACE (or tap the button) when the gold marker sits in the green zone. 3 clean reps raise the bar. Heavier weight = tighter zone and more stamina. Best so far: ' + lifts.best + ' lb.'));
  const meter = el('div', 'meter'), zone = el('div', 'zone'), pip = el('div', 'pip'); const w = C.liftWindow(lifts.weight) * 100; zone.style.left = (50 - w / 2) + '%'; zone.style.width = w + '%'; meter.append(zone, pip); wrap.appendChild(meter);
  const msg = el('p', null, lifts.done ? 'You pulled 500 lb. The whole gym is cheering.' : 'Ready.'); wrap.appendChild(msg);
  const btn = el('button', null, 'LIFT (SPACE)'); wrap.appendChild(btn);
  const onRep = (pos) => {
    if (swim.stamina < 6) { msg.textContent = 'Too gassed — eat or rest first.'; return; }
    const r = lifts.rep(pos); swim.stamina = Math.max(0, swim.stamina - (r.cost || 6));
    if (r.fail) msg.textContent = 'Missed the groove — the spotter racks it. Streak reset.'; else if (r.levelUp) { msg.textContent = lifts.done ? 'FIVE HUNDRED POUNDS! Legend.' : 'Clean! Bar goes up to ' + lifts.weight + ' lb.'; openRoom('gym'); return; } else msg.textContent = 'Good rep (' + lifts.reps + '/3)';
    statsLine();
  };
  btn.onclick = () => liftCtl.press();
  if (!lifts.done) liftCtl.start(pip, msg, onRep);
  const tv = el('div'); tv.appendChild(el('h3', null, 'Gym TV — the ship’s staff workouts')); const g = el('div', 'grid');
  C.STAFF.forEach((s) => { const d = el('div', 'card'); d.appendChild(el('b', null, s.name)); d.appendChild(el('p', null, s.role + ' — ' + s.workout)); g.appendChild(d); }); tv.appendChild(g);
  tv.appendChild(linkPlayer('gym', C.VENUES.gym.search, 'Queue any workout video you like on the gym screen:')); room.appendChild(tv);
}

// ---------- main loop
const clock = new THREE.Clock(); let factTimer = 0, tt = 0;
function showFact(f) { $('fact-t').textContent = f.title + ' · km ' + f.km; $('fact-x').textContent = f.text; $('fact').classList.remove('hidden'); factTimer = 11; }
function endGame(win) {
  mode = 'end'; hudShow(false); $('prompt').classList.add('hidden'); $('end').classList.remove('hidden');
  $('end-t').textContent = win ? 'FRANCE!' : 'SWIM OVER';
  $('end-x').textContent = win ? 'You walked out at Cap Gris-Nez in ' + Math.round(swim.t / 60 * 10) / 10 + ' game-minutes of swimming. Health ' + Math.round(swim.health) + '. The ship’s crew is cheering from the horizon.' : swim.reason;
}
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05); tt += dt;
  if (mode === 'ship') { shipT += dt; if (Math.floor(shipT * 2) % 20 === 0) statsLine(); }
  if (mode === 'swim') {
    const stroke = (keys.KeyW || keys.ArrowUp) ? 1 : 0, steer = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const ev = swim.update(dt, { stroke, steer, sprint: keys.ShiftLeft || keys.ShiftRight, dive: keys.Space, feed: keys.feed });
    keys.feed = false;
    for (const e of ev) { if (e.type === 'fact') showFact(e.fact); if (e.type === 'end') endGame(e.win); if (e.type === 'ship-sighted') swim.say('A huge ship ahead — the SS Blueback!'); }
    $('b-st').style.width = swim.stamina + '%'; $('b-wa').style.width = swim.warmth + '%'; $('b-he').style.width = Math.max(0, swim.health) + '%'; $('b-ai').style.width = swim.air + '%';
    $('km').textContent = (swim.d * C.UNIT_M / 1000).toFixed(1) + ' / ' + C.COURSE_KM + ' km'; $('feeds').textContent = 'Feeds: ' + swim.feeds + (swim.feedCd > 0 ? ' (wait)' : ' (F)');
    $('tide').textContent = 'Drift ' + (swim.x >= 0 ? 'E ' : 'W ') + Math.abs(Math.round(swim.x)) + ' u'; $('log').textContent = swim.log.length ? swim.log[swim.log.length - 1].m : '';
    $('cmp').textContent = 'Beacon: ' + (Math.abs(swim.x) < 25 ? 'dead ahead' : swim.x > 0 ? '◀ steer left' : 'steer right ▶');
    const near = swim.nearShip(); $('prompt').classList.toggle('hidden', !near); if (near) $('prompt').textContent = 'Press E — climb the pilot ladder & board the SS Blueback';
    swimmer.position.set(swim.x, swim.diving ? -1.6 : 0.1, -swim.d); swimmer.rotation.z = Math.sin(tt * 6) * 0.08;
    armL.rotation.x = Math.sin(tt * 8) * 1.4; armR.rotation.x = -Math.sin(tt * 8) * 1.4;
    pilot.position.set(swim.x + 7, 0, -swim.d + 4);
    swim.hazards.forEach((h, i) => { const m = hazMeshes[i]; m.position.set(h.x, h.kind === 'jelly' ? -0.2 + Math.sin(tt * 2 + i) * 0.3 : 0, -h.d); m.visible = Math.abs(h.d - swim.d) < 300; if (h.kind === 'boat') m.rotation.y = h.vx > 0 ? 0 : 0; if (h.kind === 'shark' || h.kind === 'gator') m.rotation.y = Math.atan2(-h.vx, -h.vd) + Math.PI; });
  }
  if (factTimer > 0) { factTimer -= dt; if (factTimer <= 0) $('fact').classList.add('hidden'); }
  const px = swimmer.position.x, pz = swimmer.position.z;
  camera.position.lerp(new THREE.Vector3(px, 3.6, pz + 9), Math.min(1, 6 * dt)); camera.lookAt(px, 0.6, pz - 14);
  waves(tt, px, pz); seabed.position.x = px; seabed.position.z = pz;
  renderer.render(scene, camera);
}
resetWorld(); frame();
window.CROSS = { get swim() { return swim; }, C, boardShip, openRoom, lifts, setMode(m) { mode = m; } };
