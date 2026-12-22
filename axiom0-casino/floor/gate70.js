/**
 * THE LAST EXIT · I-70 UNDEAD — the 3D drive. Rules live in gate70-core.js; this file draws, listens and plays sound.
 * World: x = lateral (road centre bends with `bend(s)`), z = -s, so forward is -z.
 */
import * as THREE from './three.module.js';
import { Gate70, ROUTES, CITY_GPS, legMission, PERIOD, grade } from './gate70-core.js';
import { GPSMapper, LiveGPS } from './gps-mapper.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const coarse = matchMedia('(pointer: coarse)').matches || params.get('touch') === '1';
const SAVE = 'bb-gate70-v1';
function load() { try { return JSON.parse(localStorage.getItem(SAVE) || '{}'); } catch { return {}; } }
function save(o) { try { localStorage.setItem(SAVE, JSON.stringify(o)); } catch { /* private mode */ } }
let prog = load(); prog.stars = prog.stars || {}; prog.voice = prog.voice !== false;

/* ---------------- renderer */
const renderer = new THREE.WebGLRenderer({ antialias: !coarse, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
$('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.3, 1400);
const hemi = new THREE.HemisphereLight(0xaab8d8, 0x4a505a, 1.5), moon = new THREE.DirectionalLight(0xc5d4f0, 1.1); moon.position.set(-200, 400, 100);
scene.add(hemi, moon);
const head = new THREE.SpotLight(0xfff0cc, 3.5, 160, 0.5, 0.5, 1); scene.add(head, head.target);

const bend = (s, k) => k * (16 * Math.sin(2 * Math.PI * s / PERIOD) + 9 * Math.sin(2 * Math.PI * 3 * s / PERIOD + 1));
const bendD = (s, k) => k * (16 * 2 * Math.PI / PERIOD * Math.cos(2 * Math.PI * s / PERIOD) + 9 * 6 * Math.PI / PERIOD * Math.cos(2 * Math.PI * 3 * s / PERIOD + 1));
const BEND_K = [1, 0.5, 1.2, 0.6, 0.25, 0.7, 0.2, 0.8, 1];
let K = 1, mission = 0, G = null, camS = 0, route = ['eu', 'uk'].includes(params.get('route')) ? params.get('route') : 'us', signs = [], legMode = false;
const live = new LiveGPS(), compass = (b) => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(b / 45) % 8];
const SET = () => ROUTES[route].missions, key = (id) => (route === 'us' ? id : route + id);
const wx = (s, d) => d + bend(s, K), wz = (s) => -s;

/* ---------------- road ribbon (re-laid every frame around the player) */
const SEG = 150, SEG_LEN = 6, HALF = 7.4;
const roadGeo = new THREE.BufferGeometry(), rp = new Float32Array((SEG + 1) * 2 * 3), ru = new Float32Array((SEG + 1) * 2 * 2), ri = [];
for (let i = 0; i < SEG; i++) { const a = i * 2; ri.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
roadGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3)); roadGeo.setAttribute('uv', new THREE.BufferAttribute(ru, 2)); roadGeo.setIndex(ri);
const rn = new Float32Array((SEG + 1) * 2 * 3); for (let i = 0; i < (SEG + 1) * 2; i++) rn.set([0, 1, 0], i * 3); roadGeo.setAttribute('normal', new THREE.BufferAttribute(rn, 3));
function roadTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#2b2d33'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${90 + Math.random() * 60 | 0},${90 + Math.random() * 60 | 0},${95 + Math.random() * 60 | 0},.09)`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  g.fillStyle = '#e8e8e8'; g.fillRect(2, 0, 5, 256); g.fillRect(249, 0, 5, 256);
  g.fillStyle = '#d9d9d9'; for (let y = 0; y < 256; y += 64) g.fillRect(126, y, 4, 32);
  g.fillStyle = '#d9d9d9'; for (const x of [64, 192]) for (let y = 0; y < 256; y += 64) g.fillRect(x - 2, y, 4, 32);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const rtex = roadTex(), roadMat = new THREE.MeshStandardMaterial({ map: rtex, emissive: 0xffffff, emissiveMap: rtex, emissiveIntensity: 0.55, roughness: 0.85 });
const road = new THREE.Mesh(roadGeo, roadMat); road.frustumCulled = false; scene.add(road);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ color: 0x1c2a18, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.06; scene.add(ground);
function layRoad(s0) {
  const base = Math.floor(s0 / SEG_LEN) * SEG_LEN - 12 * SEG_LEN;
  for (let i = 0; i <= SEG; i++) {
    const s = base + i * SEG_LEN, c = bend(s, K), v = s / 12; const o = i * 2;
    rp.set([c - HALF, 0, -s, c + HALF, 0, -s], o * 3); ru.set([0, v, 1, v], o * 2);
  }
  roadGeo.attributes.position.needsUpdate = true; roadGeo.attributes.uv.needsUpdate = true; roadGeo.computeBoundingSphere();
}

/* ---------------- scenery (a ring of recycled props either side of the road) */
const PROPS = 90; let propSet = [], propKind = 'tree';
const mats = { trunk: new THREE.MeshStandardMaterial({ color: 0x3a2a1a }), leaf: new THREE.MeshStandardMaterial({ color: 0x1f3a1c }), corn: new THREE.MeshStandardMaterial({ color: 0x8a9a2a }), lamp: new THREE.MeshStandardMaterial({ color: 0x222 , emissive: 0xffc860, emissiveIntensity: 1 }), stone: new THREE.MeshStandardMaterial({ color: 0x57606a }), steel: new THREE.MeshStandardMaterial({ color: 0x3a4048, metalness: 0.6, roughness: 0.5 }), cross: new THREE.MeshStandardMaterial({ color: 0xd8d4c8 }) };
function mkProp(kind) {
  const g = new THREE.Group();
  if (kind === 'corn') { const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 6.5, 0.7), mats.corn); m.position.y = 3.2; g.add(m); }
  else if (kind === 'lamp') { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 7), mats.steel); p.position.y = 3.5; const l = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 0.5), mats.lamp); l.position.set(0.6, 7, 0); g.add(p, l); }
  else if (kind === 'cross') { const a = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.2, 0.25), mats.cross), b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.25, 0.25), mats.cross); a.position.y = 1.1; b.position.y = 1.7; g.add(a, b); }
  else if (kind === 'wall') { const m = new THREE.Mesh(new THREE.BoxGeometry(2, 8, 10), mats.stone); m.position.y = 4; g.add(m); }
  else if (kind === 'pylon') { const m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 16, 1.4), mats.steel); m.position.y = 8; g.add(m); }
  else { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 3), mats.trunk); t.position.y = 1.5; const c = new THREE.Mesh(new THREE.ConeGeometry(2.4, 7, 7), mats.leaf); c.position.y = 6; g.add(t, c); }
  return g;
}
function buildProps(kind) { for (const p of propSet) scene.remove(p.o); propSet = []; propKind = kind; for (let i = 0; i < PROPS; i++) { const o = mkProp(kind); scene.add(o); propSet.push({ o, i, side: i % 2 ? 1 : -1 }); } }
function layProps(s0) {
  const gap = propKind === 'corn' ? 4 : propKind === 'wall' ? 10 : propKind === 'pylon' ? 60 : propKind === 'lamp' ? 30 : 14, tunnel = G.m.dark;
  propSet.forEach((p, i) => {
    const row = Math.floor(i / 2), s = Math.floor(s0 / gap) * gap - 40 + row * gap, jitter = propKind === 'corn' ? 0 : ((s * 7919) % 5) - 2, off = (tunnel ? 9.2 : propKind === 'corn' ? 9 + ((s * 31) % 4) : 12 + ((s * 17) % 6)) + (propKind === 'lamp' ? -3 : 0);
    p.o.position.set(wx(s, p.side * (off + jitter)), 0, wz(s)); p.o.rotation.y = (s * 13) % 6;
    if (propKind === 'lamp' && p.side > 0) p.o.rotation.y = Math.PI;
  });
}
let ceil = null;
function buildTunnel() { // roof slab, follows the player; lamps overhead
  ceil = new THREE.Mesh(new THREE.BoxGeometry(24, 1, 160), new THREE.MeshStandardMaterial({ color: 0x15171c })); ceil.position.y = 7; scene.add(ceil);
}

/* ---------------- vehicles and monsters */
const paint = (c, m = 0.5, r = 0.4) => new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: r });
const glow = (c) => new THREE.MeshStandardMaterial({ color: 0x110000, emissive: c, emissiveIntensity: 2 });
const wheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 12); wheelGeo.rotateZ(Math.PI / 2);
function carBody(color, len = 4.6, h = 0.7, cab = true) {
  const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(1.9, h, len), paint(color)); b.position.y = 0.65; g.add(b);
  if (cab) { const c = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.6, len * 0.5), paint(0x111318, 0.2, 0.2)); c.position.set(0, 1.25, -len * 0.04); g.add(c); }
  for (const [x, z] of [[-0.95, len * 0.32], [0.95, len * 0.32], [-0.95, -len * 0.32], [0.95, -len * 0.32]]) { const w = new THREE.Mesh(wheelGeo, paint(0x0a0a0a, 0.1, 0.9)); w.position.set(x, 0.4, z); g.add(w); }
  const tl = glow(0xff1010); for (const x of [-0.7, 0.7]) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.18, 0.1), tl); t.position.set(x, 0.8, len / 2); g.add(t); }
  return g;
}
function build(kind) {
  const g = new THREE.Group();
  if (kind === 'player') { const c = carBody(0xb4121a, 4.7); const st = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 4.7), paint(0xffffff, 0.2, 0.3)); st.position.set(0, 1.01, 0); c.add(st); g.add(c); }
  else if (kind === 'thrall') { const c = carBody(0x2c3a30, 4.4); const eye = glow(0x66ff66); for (const x of [-0.6, 0.6]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.08), eye); e.position.set(x, 0.8, -2.22); c.add(e); } g.add(c); }
  else if (kind === 'hearse') { const c = carBody(0x0b0b10, 5.8, 0.9); const r = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.9, 3.4), paint(0x16161c, 0.3, 0.3)); r.position.set(0, 1.3, 0.6); c.add(r); const e = glow(0xff2020); for (const x of [-0.6, 0.6]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.08), e); m.position.set(x, 0.85, -2.92); c.add(m); } g.add(c); }
  else if (kind === 'civilian') { const cols = [0x3a68a8, 0xd0d0c8, 0xd0a030, 0x60a060, 0xa05050]; g.add(carBody(cols[Math.floor(Math.random() * cols.length)], 4.3)); }
  else if (kind === 'ally') { const b = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.8, 9), paint(0xe8e2c8, 0.2, 0.5)); b.position.y = 2; g.add(b); const s = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.5, 8), glow(0x3a9aff)); s.position.y = 2.3; s.scale.set(1.001, 0.4, 1); g.add(s); for (const [x, z] of [[-1.2, 3], [1.2, 3], [-1.2, -3], [1.2, -3]]) { const w = new THREE.Mesh(wheelGeo, paint(0x0a0a0a)); w.position.set(x, 0.5, z); g.add(w); } }
  else if (kind === 'boss') { const c = carBody(0x050509, 8, 1.2); const r = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.4, 5), paint(0x120912, 0.4, 0.2)); r.position.set(0, 1.9, 0.8); c.add(r); const e = glow(0xff0000); for (const x of [-0.8, 0.8]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), e); m.position.set(x, 1.1, -4.05); c.add(m); } const cape = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 0.2), paint(0x300010, 0.1, 0.8)); cape.position.set(0, 2.6, 3.2); cape.rotation.x = -0.3; c.add(cape); g.add(c); g.scale.set(1.1, 1.1, 1.1); }
  else if (kind === 'wolf') { const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 1.9), paint(0x15110f, 0.0, 0.9)); b.position.y = 0.75; const h = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.7), paint(0x15110f, 0, 0.9)); h.position.set(0, 1.1, -1.2); const e = glow(0xffcc00); for (const x of [-0.18, 0.18]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.06), e); m.position.set(x, 1.2, -1.56); g.add(m); } g.add(b, h); }
  else if (kind === 'bat') { const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.6), paint(0x08060a, 0, 1)); const wm = paint(0x0a0810, 0, 1); const l = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.6), wm), r = l.clone(); l.position.x = -0.9; r.position.x = 0.9; g.add(b, l, r); g.userData.w = [l, r]; g.position.y = 2; }
  else if (kind === 'garlic') { const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 1.2), glow(0xeeeeaa)); b.position.y = 1; g.add(b); const l = new THREE.PointLight(0xffffaa, 3, 14); l.position.y = 2; g.add(l); }
  else if (kind === 'coffee') { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.4, 1.1, 12), glow(0xff9a40)); b.position.y = 1; g.add(b); }
  return g;
}
const meshes = new Map(); let playerMesh = null, poolMeshes = [];
const headLamp = new THREE.PointLight(0xfff0cc, 0, 60);

/* ---------------- audio: engine drone, stake, horn, growl (all synthesised; no files, no network) */
let ac = null, eng = null, engG = null, master = null;
function audioStart() {
  if (ac) return; try {
    ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    master = ac.createGain(); master.gain.value = 0.8; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -6; lim.ratio.value = 12; lim.attack.value = 0.003;
    const low = ac.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 80; low.gain.value = 6; const pres = ac.createBiquadFilter(); pres.type = 'peaking'; pres.frequency.value = 3000; pres.gain.value = 2.5;
    master.connect(low); low.connect(pres); pres.connect(lim); lim.connect(ac.destination);
    eng = ac.createOscillator(); eng.type = 'sawtooth'; engG = ac.createGain(); engG.gain.value = 0.0; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; eng.connect(lp); lp.connect(engG); engG.connect(master); eng.start();
  } catch { ac = null; }
}
function tone(f, t, type = 'square', v = 0.15, f2 = null) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, ac.currentTime); if (f2) o.frequency.exponentialRampToValueAtTime(f2, ac.currentTime + t); g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + t); o.connect(g); g.connect(master); o.start(); o.stop(ac.currentTime + t); }
const sfx = { stake: () => tone(900, 0.12, 'sawtooth', 0.12, 120), horn: () => { tone(220, 0.9, 'square', 0.14); tone(277, 0.9, 'square', 0.1); }, hit: () => tone(140, 0.2, 'sawtooth', 0.18, 50), kill: () => { tone(90, 0.35, 'sawtooth', 0.22, 40); tone(600, 0.1, 'square', 0.08, 100); }, hurt: () => tone(70, 0.3, 'square', 0.3, 30), pick: () => tone(660, 0.18, 'sine', 0.14, 1100), growl: () => { tone(55, 0.9, 'sawtooth', 0.3, 38); tone(82, 0.9, 'square', 0.12, 50); }, holy: () => tone(300, 0.5, 'sine', 0.14, 900), win: () => { tone(523, 0.25, 'sine', 0.15); setTimeout(() => tone(784, 0.4, 'sine', 0.15), 200); } };
function speak(who, text) { if (!prog.voice || !('speechSynthesis' in window)) return; try { const u = new SpeechSynthesisUtterance(text); u.rate = who === 'COUNT' ? 0.8 : 1.02; u.pitch = who === 'COUNT' ? 0.4 : who === 'ODESSA' ? 1.15 : 0.8; u.volume = 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* no voice */ } }

/* ---------------- input */
const keys = {}, tbtn = {};
addEventListener('keydown', (e) => { if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (!keys[e.code]) pressed[e.code] = true; keys[e.code] = true; if (e.code === 'KeyP') togglePause(); });
addEventListener('keyup', (e) => { keys[e.code] = false; });
const pressed = {};
document.querySelectorAll('#g-touch button').forEach((b) => { const k = b.dataset.k; const on = (e) => { e.preventDefault(); if (!tbtn[k]) pressed['T' + k] = true; tbtn[k] = true; }, off = (e) => { e.preventDefault(); tbtn[k] = false; }; b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off); });
function readInput() {
  const l = keys.KeyA || keys.ArrowLeft || tbtn.left, r = keys.KeyD || keys.ArrowRight || tbtn.right;
  const i = { steer: (r ? 1 : 0) - (l ? 1 : 0), gas: keys.KeyW || keys.ArrowUp || tbtn.gas ? 1 : 0, brake: keys.KeyS || keys.ArrowDown || tbtn.brake ? 1 : 0, nitro: !!(keys.ShiftLeft || keys.ShiftRight || tbtn.nitro), stake: !!(pressed.Space || pressed.Ttstake || pressed.Tstake), horn: !!(pressed.KeyQ || pressed.Thorn), holy: !!(pressed.KeyE || pressed.Tholy) };
  if (keys.Space && !i.stake && stakeHeld > 0.28) i.stake = true; stakeHeld = keys.Space ? stakeHeld + 0.016 : 0; if (i.stake) stakeHeld = 0;
  for (const k in pressed) delete pressed[k]; return i;
}
let stakeHeld = 0;

/* ---------------- flow: menu → briefing → drive → debrief */
const menu = $('g-menu'), card = $('g-card'), hud = $('g-hud'); let phase = 'menu', paused = false, last = 0, shake = 0, flashT = 0, endTimer = 0, bg = null;
function renderMenu() {
  document.querySelectorAll('.g-routes .g-m').forEach((b) => { b.classList.toggle('on', b.dataset.route === route); b.onclick = () => { route = b.dataset.route; renderMenu(); setWorld(SET()[0]); }; });
  const list = $('g-list'); list.textContent = '';
  SET().forEach((m, i) => {
    const open = i === 0 || prog.stars[key(i)] || params.get('unlock') === '1', b = document.createElement('button'); b.type = 'button'; b.className = 'g-m'; b.disabled = !open;
    const st = prog.stars[key(i + 1)] || 0; const em = document.createElement('em'); em.textContent = st ? '★'.repeat(st) : (open ? '' : 'LOCKED');
    const t = document.createElement('b'); t.textContent = m.id + '. ' + m.title; const s = document.createElement('small'); s.textContent = m.city + ' · ' + m.place;
    b.append(em, t, s); b.addEventListener('click', () => { audioStart(); briefing(i); }); list.appendChild(b);
  });
}
function para(who, text) { const p = document.createElement('p'); const w = document.createElement('span'); w.className = 'who'; w.textContent = who; p.append(w, document.createTextNode(text)); return p; }
function showCard(kick, title, nodes, go, goLabel = 'GO ▸') {
  menu.hidden = true; hud.hidden = true; card.hidden = false; $('c-kick').textContent = kick; $('c-title').textContent = title; const body = $('c-body'); body.textContent = ''; nodes.forEach((n) => body.appendChild(n));
  const gb = $('c-go'); gb.textContent = goLabel; gb.onclick = go; $('c-menu').onclick = toMenu;
}
function toMenu() { phase = 'menu'; card.hidden = true; hud.hidden = true; menu.hidden = false; renderMenu(); speechSynthesis?.cancel?.(); }
function briefing(i) {
  mission = i; legMode = false; const m = SET()[i]; phase = 'brief'; setWorld(m);
  const nodes = m.intro.map(([w, t]) => para(w, t)); const cue = document.createElement('p'); cue.className = 'g-fine'; cue.textContent = 'Stage mood: ' + m.cue + '.'; nodes.push(cue);
  showCard('MISSION ' + m.id + ' OF 9 · ' + m.city, m.title, nodes, () => start(i), 'HIT THE ROAD ▸');
  if (m.intro[0]) speak(m.intro[0][0], m.intro[0][1]);
}
const PROPS_US = [null, 'tree', 'tree', 'pylon', 'corn', 'lamp', 'lamp', 'lamp', 'cross', 'pylon'];
function setWorld(m) {
  K = m.leg ? 0.8 : BEND_K[(m.id | 0) - 1] ?? 1; scene.background = new THREE.Color(m.sky); scene.fog = new THREE.Fog(m.fog, m.fogThick ? 12 : 60, m.fogThick ? 90 : m.dark ? 150 : 420);
  ground.material.color.setHex(m.ground); ground.material.color.multiplyScalar(2.2); hemi.intensity = m.dark ? 0.35 : 1.5; moon.intensity = m.dark ? 0.1 : 1.1;
  const kind = m.leg ? 'tree' : (m.props || PROPS_US[m.id | 0] || 'tree'); buildProps(m.dark ? 'lamp' : kind); if (ceil) { scene.remove(ceil); ceil = null; } if (m.dark) buildTunnel();
  scene.remove(headLamp); for (const sg of signs) scene.remove(sg); signs = [];
}
function start(i, def) {
  mission = i; G = new Gate70({ rng: Math.random, mission: i, carry: { hp: 100, stakes: 6 }, def: def || null, set: SET() }); phase = 'drive'; paused = false; camS = 0;
  setWorld(G.m); if (def && def.highlights) def.highlights.forEach((h) => addSign(h.s, h.name)); card.hidden = true; menu.hidden = true; hud.hidden = false; $('g-touch').hidden = !coarse; $('l-gate').hidden = $('l-boss').hidden = G.m.goal !== 'boss';
  $('h-title').textContent = G.m.leg ? G.m.title : G.m.id + '. ' + G.m.title; $('h-city').textContent = G.m.city; for (const [, mesh] of meshes) scene.remove(mesh); meshes.clear();
  if (playerMesh) scene.remove(playerMesh); playerMesh = build('player'); scene.add(playerMesh); scene.add(headLamp);
  for (const l of G.m.intro) say(l[0], l[1], true); if (G.m.leg) say('ROAD', G.m.place + ' · ' + G.m.title.split(' · ')[1], true); last = performance.now(); audioStart();
}
function startLeg(i) { // the real highway between mission i and i+1
  const R = ROUTES[route], pts = CITY_GPS[route]; legMode = true; const m = legMission(R.legs[i], 'ROAD', pts[i], pts[i + 1]); m.id = 'L' + (i + 1); legIdx = i; start(i, m);
}
let legIdx = 0;
function legHud() {
  const m = G.m, a = m.from, b = m.to; if (!a || !b) return; const f = Math.min(1, G.p.s / m.length), lat = a[0] + (b[0] - a[0]) * f, lon = a[1] + (b[1] - a[1]) * f;
  const r = GPSMapper.downrangeAndBearing(lat, lon, b[0], b[1]), unit = route === 'eu' ? 'km' : 'mi', left = Math.round(m.roadKm * (1 - f) * (route === 'eu' ? 1 : 0.621371));
  $('h-city').textContent = m.city + ' · ' + left + ' ' + unit + ' to go · heading ' + String(Math.round(r.bearing)).padStart(3, '0') + '° ' + compass(r.bearing);
}
function signTex(text) { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#0b5d2a'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(6, 6, 500, 116); g.fillStyle = '#fff'; g.font = 'bold 38px sans-serif'; g.textAlign = 'center'; g.fillText('HIGHLIGHT', 256, 44); g.font = 'bold 34px sans-serif'; g.fillText(text.length > 26 ? text.slice(0, 25) + '…' : text, 256, 94); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function addSign(s, name) { const m = new THREE.Mesh(new THREE.PlaneGeometry(12, 3), new THREE.MeshBasicMaterial({ map: signTex(name), fog: true })); const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.5, 0.2), mats.steel); const g = new THREE.Group(); m.position.y = 6.5; post.position.y = 3; g.add(m, post); g.position.set(wx(s, 10.5), 0, wz(s)); g.rotation.y = 0.0; g.userData.s = s; scene.add(g); signs.push(g); }
function say(who, text, quiet) { const el = $('g-say'); el.hidden = false; el.querySelector('b').textContent = who; el.querySelector('span').textContent = text; clearTimeout(say.t); say.t = setTimeout(() => { el.hidden = true; }, 5200 + text.length * 40); if (!quiet) speak(who, text); }
function togglePause() { if (phase !== 'drive') return; paused = !paused; say('PAUSED', paused ? 'P to resume.' : '', true); if (!paused) $('g-say').hidden = true; }
function finish() {
  phase = 'end'; const m = G.m, won = G.won; ac && engG && (engG.gain.value = 0);
  if (m.leg) { if (won) { sfx.win(); briefing(legIdx + 1); } else showCard('ROAD CLOSED', m.title, [para('ODESSA', G.why || 'Try that stretch again, baby.')], () => startLeg(legIdx), 'DRIVE IT AGAIN ▸'); return; }
  if (won) { const st = grade(G); prog.stars[m.id] = Math.max(prog.stars[m.id] || 0, st); prog.best = prog.best || {}; save(prog); sfx.win(); }
  const nodes = []; if (won) { nodes.push(para('ODESSA', m.outro)); const tw = document.createElement('p'); tw.className = 'twist'; tw.textContent = m.twist; nodes.push(tw); }
  else nodes.push(para('ODESSA', G.why || 'Try it again, baby.'));
  const stats = document.createElement('p'); stats.className = 'g-fine'; stats.textContent = `Kills ${G.kills} · innocents hit ${G.innocents} · car ${Math.round(G.p.hp)}% · score ${Math.max(0, Math.round(G.score))}` + (won ? ' · ' + '★'.repeat(grade(G)) : ''); nodes.push(stats);
  const next = won && mission < 8; showCard(won ? 'MISSION COMPLETE' : 'MISSION FAILED', m.title, nodes, () => (next ? startLeg(mission) : won ? toMenu() : briefing(mission)), next ? 'DRIVE ON ' + (ROUTES[route].legs[mission].hwy.split(',')[0]) + ' ▸' : won ? 'MISSIONS' : 'TRY AGAIN ▸');
  if (won) speak('ODESSA', m.outro);
}

/* ---------------- frame */
function handle(events) {
  for (const e of events) {
    if (e.t === 'say') say(e.who, e.text);
    else if (e.t === 'stake') sfx.stake(); else if (e.t === 'horn') sfx.horn(); else if (e.t === 'holy') sfx.holy();
    else if (e.t === 'hit') sfx.hit(); else if (e.t === 'kill') { sfx.kill(); if (e.kind === 'boss' || e.kind === 'hearse') sfx.growl(); }
    else if (e.t === 'hurt') { sfx.hurt(); shake = 0.5; flashT = 0.35; } else if (e.t === 'innocent') { shake = 0.9; flashT = 0.6; } else if (e.t === 'pickup') sfx.pick();
    else if (e.t === 'phase' || e.t === 'summon') sfx.growl(); else if (e.t === 'lap') say('LAP', e.n + ' of 3', true);
    else if (e.t === 'win' || e.t === 'fail') endTimer = 1.4;
  }
}
function syncMeshes() {
  const seen = new Set();
  for (const e of G.ents) {
    seen.add(e.id); let m = meshes.get(e.id); if (!m) { m = build(e.kind); scene.add(m); meshes.set(e.id, m); }
    m.position.set(wx(e.s, e.d), e.kind === 'bat' ? 2.2 + Math.sin(e.age * 9) * 0.4 : 0, wz(e.s)); const dir = bendD(e.s, K); m.rotation.y = -Math.atan(dir) * 1; // face along the road
    if (e.kind === 'bat') { const w = m.userData.w; if (w) { w[0].rotation.z = Math.sin(e.age * 25) * 0.6; w[1].rotation.z = -Math.sin(e.age * 25) * 0.6; } }
    if (e.kind === 'garlic' || e.kind === 'coffee') m.rotation.y += 0.05;
    if (e.stun > 0 && m.rotation) m.rotation.y += 0.3;
  }
  for (const [id, m] of meshes) if (!seen.has(id)) { scene.remove(m); meshes.delete(id); }
  poolMeshes.forEach((m) => scene.remove(m)); poolMeshes = [];
  for (const q of G.pools) { const m = new THREE.Mesh(new THREE.CircleGeometry(2.6, 16), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.5 })); m.rotation.x = -Math.PI / 2; m.position.set(wx(q.s, q.d), 0.04, wz(q.s)); scene.add(m); poolMeshes.push(m); }
}
function frame(now) {
  if (G && phase === 'drive' && G.m.leg) legHud();
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
  if (phase === 'drive' && G && !paused) {
    handle(G.update(dt, readInput())); syncMeshes();
    if (G.over) { endTimer -= dt; if (endTimer <= 0 && phase === 'drive') finish(); }
  }
  if (G && (phase === 'drive' || phase === 'end')) {
    const p = G.p, targetS = p.s - 9; camS += (targetS - camS) * Math.min(1, dt * 8);
    layRoad(p.s); layProps(p.s);
    playerMesh.position.set(wx(p.s, p.d), 0, wz(p.s)); playerMesh.rotation.y = -Math.atan(bendD(p.s, K)) - (p.spin > 0 ? p.spin * 8 : 0);
    const sh = shake > 0 ? (Math.random() - 0.5) * shake : 0; shake = Math.max(0, shake - dt * 2);
    camera.position.set(wx(camS, p.d * 0.85) + sh, 3.5 + sh * 0.4, wz(camS)); camera.lookAt(wx(p.s + 30, p.d * 0.6), 1.4, wz(p.s + 30));
    camera.fov = 68 + Math.min(14, p.v * 0.18); camera.updateProjectionMatrix();
    head.position.set(playerMesh.position.x, 1.2, playerMesh.position.z - 1.5); head.target.position.set(wx(p.s + 40, p.d), 0, wz(p.s + 40)); head.intensity = G.m.dark ? 9 : 2;
    headLamp.position.set(playerMesh.position.x, 2, playerMesh.position.z - 4); headLamp.intensity = G.m.dark ? 6 : 0;
    if (ceil) { ceil.position.set(wx(p.s + 40, 0), 7.5, wz(p.s + 40)); }
    ground.position.set(playerMesh.position.x, -0.06, playerMesh.position.z);
    if (ac && engG) { eng.frequency.value = 38 + p.v * 1.8; engG.gain.value = phase === 'drive' && !paused ? 0.07 + (keys.KeyW || keys.ArrowUp ? 0.03 : 0) : 0; }
    updateHud();
  } else { camera.position.set(0, 4, 8); camera.lookAt(0, 2, -40); }
  $('g-vig').style.opacity = flashT > 0 ? String(Math.min(0.9, flashT * 2)) : '0'; flashT = Math.max(0, flashT - dt);
  renderer.render(scene, camera);
}
function updateHud() {
  const p = G.p, m = G.m; $('b-hp').style.transform = `scaleX(${Math.max(0, p.hp / 100)})`; $('b-ni').style.transform = `scaleX(${p.nitro / 100})`;
  $('b-prog').style.transform = `scaleX(${G.progress()})`;
  $('h-obj').textContent = m.goal === 'kills' ? `STAKE THE HEARSES ${G.kills}/${m.n}` : m.goal === 'hold' ? `HOLD THE LOT ${Math.max(0, Math.ceil(m.seconds - G.holdT))}s` : m.goal === 'escort' ? `ESCORT ${m.ally.name} · ${Math.round(Math.max(0, G.ally ? G.ally.hp : 0) / m.ally.hp * 100)}%` : m.goal === 'boss' ? 'STOP THE COUNT' : (m.laps ? `LAP ${G.lap}/${m.laps}` : 'REACH THE EXIT');
  $('h-stakes').textContent = 'STAKES ' + p.stakes; $('h-horn').textContent = p.horn > 0 ? `HORN ${Math.ceil(p.horn)}s` : 'HORN READY'; $('h-holy').textContent = 'HOLY ' + p.holy; $('h-con').textContent = '♥'.repeat(Math.max(0, p.conscience)) + '♡'.repeat(3 - Math.max(0, p.conscience));
  $('g-speed').textContent = Math.round(p.v * 2.237) + ' mph'; $('g-dark').style.opacity = String(Math.min(0.95, p.blind * 0.95 + (m.fogThick ? 0.15 : 0)));
  if (m.goal === 'boss') { $('b-gate').style.transform = `scaleX(${Math.min(1, G.gate / 100)})`; $('b-boss').style.transform = `scaleX(${G.boss ? Math.max(0, G.boss.hp / m.boss.hp) : 0})`; }
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
window.GATE70 = { get g() { return G; }, get phase() { return phase; }, start, startLeg, briefing, toMenu, get K() { return K; } };
renderMenu(); setWorld(0); requestAnimationFrame(frame);
