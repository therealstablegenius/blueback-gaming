/**
 * BLUEBACK HEIST — the flagship. Howard keeps his ledger vault under the 18th & Vine casino; your crew takes it.
 *  THE PLAN: a heist board with five prep jobs played in the other Blueback games (I-70, Estates, River Run,
 *  Ozark Deep, Show-Me Bullet). Each one makes the job easier; three unlock the vault. Crews of up to five plan
 *  together under a four-letter code and see each other's jobs come in.
 *  THE JOB: down the stairs, through the security hall and its guards, crack the vault door (or walk through it
 *  with the master cipher), take Howard down — the crew shares his ledger shield — grab the gold, and get back up
 *  the stairs before the vault seals. Your gun comes from the Truth Ave armory.
 *  Howard keeps his mole on the right side of his face. AFK are Blueback test tokens: no real money.
 */
import { place } from './bb-campaign.js';
import * as THREE from './three.module.js';
import { heistDoorGeometry, heistIngotGeometry } from './heist-surfaces.js';
import { bindDisplayBook } from './heist-surfaces.js';
import { JOBS, NEED_JOBS, SAVE_KEY, newHeist, readiness, finaleSetup, share, crewCode, CREW_RE, DoorHack, GLYPHS, VAULT, walkable, GOLD_STACKS, GOLD_EACH, HOWARD_LINES } from './heist-core.js';
import { StreetCombat, BOT_ARCHETYPES } from './truth-ave-combat.js';
import { buildHoward, buildRunner, animateHuman } from './truth-ave-humans.js';
import { buildGunModel, effectiveStats, fitFor } from './truth-ave-arsenal.js';
import { RAID_WEAPONS } from './estate-raid.js';
import { pickWeapon, takeHit, rayCylinder, FIGHTER_HP } from './estate-raid-core.js';
import { createCopilot } from './ez-copilot.js';
import { createJukebox } from './bb-music.js';
import { heistJob } from './heist-hook.js';
import { createRecord } from './run-record.js';
const record = createRecord({ game: 'Blueback Heist', state: () => [me, st], playing: () => st.phase === 'job' }); // counted time, full-state hash, SHA-256 seals

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const loadSave = () => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch { return {}; } };
const patchSave = (fn) => { const v = loadSave(); fn(v); try { localStorage.setItem(SAVE_KEY, JSON.stringify(v)); } catch { /* */ } return v; };
const clamp = THREE.MathUtils.clamp, rnd = (a, b) => a + Math.random() * (b - a);
const toast = (msg, ms = 3800) => { const el = $('hx-toast'); el.textContent = msg; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, ms); };
const coarse = matchMedia('(pointer: coarse)').matches || params.has('touch');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');

/* ================= THE PLAN (the heist board) ================= */
const crew = { ws: null, id: null, code: '', members: new Map(), jobs: new Map(), loot: new Map(), boss: null };
function board() {
  const s = loadSave(), h = s.heist, R = readiness(h, [...crew.jobs.values()].flat());
  $('hx-name').textContent = h && h.active ? h.name : 'No heist planned';
  $('hx-new').hidden = !!(h && h.active); $('hx-plan').hidden = !(h && h.active);
  const list = $('hx-jobs'); list.textContent = '';
  for (const j of JOBS) {
    const mine = h && h.jobs && h.jobs[j.id], by = [...crew.jobs.entries()].filter(([, js]) => js.includes(j.id)).map(([id]) => crew.members.get(id) || 'crew');
    const li = document.createElement('li'); li.className = mine || by.length ? 'done' : '';
    const head = document.createElement('b'); head.textContent = `${mine || by.length ? '✓' : '○'} ${j.role} · ${j.game}`;
    const task = document.createElement('span'); task.textContent = `${j.task} ${mine ? '(done)' : by.length ? `(done by ${by.join(', ')})` : ''}`;
    const perk = document.createElement('em'); perk.textContent = j.perk;
    const a = document.createElement('a'); a.href = j.href; a.textContent = mine ? 'Play again ▸' : 'Do the job ▸';
    li.append(head, task, perk, a); list.append(li);
  }
  $('hx-ready').textContent = R.ready ? `READY: ${R.done.length}/${JOBS.length} jobs done. The vault is open to you.` : `${R.done.length}/${JOBS.length} jobs done. ${R.need} more to unlock the vault.`;
  $('hx-go').disabled = !R.ready; $('hx-go').textContent = R.ready ? 'HIT THE VAULT ▸' : `HIT THE VAULT (${R.need} more job${R.need === 1 ? '' : 's'})`;
  $('hx-crew-code').textContent = crew.code ? `CREW ${crew.code}` : 'Solo'; $('hx-crew-list').textContent = crew.code ? [loadSave().callsign || 'You', ...crew.members.values()].join(' · ') : 'Make a crew code and send it to your people, or join theirs.';
  $('hx-leave').hidden = !crew.code;
  const best = h && (h.runs || 0) ? `Runs: ${h.runs} · best take ${(h.best || 0).toLocaleString()} AFK.` : ''; $('hx-best').textContent = best;
}
$('hx-new').addEventListener('click', () => { patchSave((s) => { const old = s.heist || {}; s.heist = { ...newHeist($('hx-title').value.trim().slice(0, 40) || 'The Ledger Job'), runs: old.runs || 0, best: old.best || 0 }; }); board(); toast('The plan is on the board. Do the prep jobs in the other games — each one shows up here.', 6000); });
$('hx-make').addEventListener('click', () => joinCrew(crewCode()));
$('hx-join').addEventListener('click', () => { const c = $('hx-code').value.trim().toUpperCase(); if (!CREW_RE.test(c)) { toast('A crew code is four letters (no I or O).'); return; } joinCrew(c); });
$('hx-leave').addEventListener('click', () => { try { crew.ws?.close(); } catch { /* */ } crew.ws = null; crew.code = ''; crew.members.clear(); crew.jobs.clear(); board(); });
function joinCrew(code) {
  crew.code = code; crew.members.clear(); crew.jobs.clear(); try { crew.ws?.close(); } catch { /* */ }
  patchSave((s) => { if (s.heist) s.heist.crew = code; });
  try { crew.ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/truth-ave/ws?city=heist'); } catch { toast('Offline — crews need a connection.'); return; }
  crew.ws.onopen = () => { const s = loadSave(); send({ t: 'hello', name: s.callsign || 'Crew', rid: /^[a-f0-9]{24}$/.test(s.rid || '') ? s.rid : '', char: 'marcus', role: 'runner', b: false, crew: code });
    const done = Object.keys((s.heist && s.heist.jobs) || {}); for (const j of done) setTimeout(() => send({ t: 'crew-job', job: j }), 200); toast(`Crew ${code} — send this code to your people.`, 6000); };
  crew.ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } crewMsg(m); };
  crew.ws.onclose = () => { if (crew.code === code) toast('Crew connection lost.', 2500); };
  board();
}
const send = (m) => { if (crew.ws && crew.ws.readyState === 1) try { crew.ws.send(JSON.stringify(m)); } catch { /* */ } };
function crewMsg(m) {
  if (m.t === 'crew-full') { toast('That crew is full (five).'); crew.code = ''; board(); return; }
  if (m.t === 'welcome') crew.id = m.id;
  if (m.t === 'crew-roster') { for (const x of m.members) crew.members.set(x.id, x.name); if (m.boss) crew.boss = m.boss; const done = Object.keys((loadSave().heist || {}).jobs || {}); for (const j of done) send({ t: 'crew-job', job: j }); }
  if (m.t === 'crew-hi') { crew.members.set(m.id, m.name); toast(`${m.name} joined the crew.`); const done = Object.keys((loadSave().heist || {}).jobs || {}); for (const j of done) send({ t: 'crew-job', job: j }); }
  if (m.t === 'leave') { crew.members.delete(m.id); crew.jobs.delete(m.id); const r = remotes.get(m.id); if (r) { scene.remove(r.mesh); remotes.delete(m.id); } }
  if (m.t === 'crew-job') { const js = crew.jobs.get(m.id) || []; if (!js.includes(m.job)) js.push(m.job); crew.jobs.set(m.id, js); crew.members.set(m.id, m.name); }
  if (m.t === 'heist-go' && st.phase === 'board') toast(`${m.name} is going into the vault — HIT THE VAULT to go with them.`, 6000);
  if (m.t === 'heist-loot') crew.loot.set(m.id, m.amt);
  if (m.t === 'heist-out') toast(`${m.name} ${m.ok ? 'made it out' : 'went down'}.`, 3500);
  if (m.t === 'boss') { crew.boss = m; if (howard) { combat.setHp(howard, m.hp, m.max); if (m.hp <= 0 && !st.howardDown) howardDown(m.by); } }
  if (m.t === 'pos' && st.phase === 'job' && crew.members.has(m.id)) { let r = remotes.get(m.id); if (!r) { r = { mesh: buildRunner('marcus') }; scene.add(r.mesh); remotes.set(m.id, r); } Object.assign(r, { tx: m.x, tz: m.z, tyaw: m.yaw, s: m.s }); }
  if (st.phase === 'board') board();
}

/* ================= THE JOB (the vault, in 3D) ================= */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.25 : 1.75)); renderer.shadowMap.enabled = true; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
$('stage').append(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07080c); scene.fog = new THREE.Fog(0x07080c, 25, 90);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 300); scene.add(camera); camera.add(new THREE.PointLight(0xffffff, 0.6, 6)); // a little light on your gun
const resize = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();
scene.add(new THREE.HemisphereLight(0x9fb4d6, 0x1a1410, 0.55));
function canvasTex(w, h, draw, rep = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; }
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; scene.add(b); return b; };
// materials: checker terrazzo, marble walls, brass, the vault's steel and gold
// Use direct lighting on all surfaces by default; the full HDR probe/normal-map experiment failed the software frame-time gate.
const floorTex = canvasTex(512, 512, (x, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#3c3b40' : '#bcb5a7'; x.fillRect(i * 64, j * 64, 64, 64); } for (let k = 0; k < 4000; k++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, [8, 20]);
const marble = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#60564b'; x.fillRect(0, 0, w, h); for (let k = 0; k < 60; k++) { x.strokeStyle = `rgba(177,168,150,${0.04 + Math.random() * 0.13})`; x.lineWidth = .5 + Math.random() * 1.3; x.beginPath(); let vx = Math.random() * w; x.moveTo(vx, 0); for (let y = 0; y < h; y += 32) { vx += (Math.random() - .43) * 48; x.lineTo(vx, y); } x.stroke(); } }, [4, 1]);
const wallM = new THREE.MeshStandardMaterial({ map: marble, roughness: .46, metalness: 0 });
const brass = M(0xd4a54a, { metalness: .45, roughness: .35 });
const steel = M(0x9098a3, { metalness: .32, roughness: .55, emissive: 0x212832 });
const goldM = M(0xffc94a, { metalness: .55, roughness: .36, emissive: 0x241400 });
{
  const V = VAULT;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 100), new THREE.MeshStandardMaterial({ map: floorTex, roughness: .85, metalness: 0 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, 40); fl.receiveShadow = true; scene.add(fl);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(40, 100), M(0x5c5b60, { roughness: .94 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 5.2, 40); scene.add(ceil);
  // hall walls
  box(0.6, 5.2, V.hall.z1 - V.hall.z0, wallM, V.hall.x0, 2.6, (V.hall.z0 + V.hall.z1) / 2); box(0.6, 5.2, V.hall.z1 - V.hall.z0, wallM, V.hall.x1, 2.6, (V.hall.z0 + V.hall.z1) / 2);
  box((V.hall.x1 - V.hall.x0 - 7) / 2, 5.2, 0.6, wallM, V.hall.x0 + (V.hall.x1 - V.hall.x0 - 7) / 4, 2.6, V.hall.z0); box((V.hall.x1 - V.hall.x0 - 7) / 2, 5.2, 0.6, wallM, V.hall.x1 - (V.hall.x1 - V.hall.x0 - 7) / 4, 2.6, V.hall.z0);
  box((V.hall.x1 - V.hall.x0 - 5.2) / 2, 5.2, 0.6, wallM, V.hall.x0 + (V.hall.x1 - V.hall.x0 - 5.2) / 4, 2.6, V.hall.z1); box((V.hall.x1 - V.hall.x0 - 5.2) / 2, 5.2, 0.6, wallM, V.hall.x1 - (V.hall.x1 - V.hall.x0 - 5.2) / 4, 2.6, V.hall.z1);
  // the stair landing, the stairs going up to the casino floor, and the exit light
  box(0.6, 5.2, 8, wallM, -3.8, 2.6, 2); box(0.6, 5.2, 8, wallM, 3.8, 2.6, 2);
  for (let k = 0; k < 10; k++) box(7, 0.3, 0.6, M(0x3a332a), 0, 0.15 + k * 0.3, -1.6 - k * 0.55);
  const exitLight = new THREE.PointLight(0x7dd3fc, 4, 14); exitLight.position.set(0, 3.5, -2); scene.add(exitLight);
  // pillars with brass bands
  for (const [px, pz] of V.pillars) { box(1.6, 5.2, 1.6, wallM, px, 2.6, pz); box(1.7, 0.2, 1.7, brass, px, 1.2, pz); box(1.7, 0.2, 1.7, brass, px, 4.6, pz); }
  // security desks and brass rope posts for flavour
  box(4, 1.1, 1, M(0x3b2a1a, { roughness: 0.4 }), -9, 0.55, 12); box(4, 1.1, 1, M(0x3b2a1a, { roughness: 0.4 }), 9, 0.55, 12);
  // the vault room
  box(0.6, 5.2, V.vault.z1 - V.vault.z0, steel, V.vault.x0, 2.6, (V.vault.z0 + V.vault.z1) / 2); box(0.6, 5.2, V.vault.z1 - V.vault.z0, steel, V.vault.x1, 2.6, (V.vault.z0 + V.vault.z1) / 2);
  box(V.vault.x1 - V.vault.x0, 5.2, 0.6, steel, 0, 2.6, V.vault.z1);
  box((V.vault.x1 - V.vault.x0 - 5.2) / 2, 5.2, 0.6, steel, V.vault.x0 + (V.vault.x1 - V.vault.x0 - 5.2) / 4, 2.6, V.vault.z0); box((V.vault.x1 - V.vault.x0 - 5.2) / 2, 5.2, 0.6, steel, V.vault.x1 - (V.vault.x1 - V.vault.x0 - 5.2) / 4, 2.6, V.vault.z0);
  // safe-deposit walls
  const boxTex = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#33383e'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const xx=i*64, yy=j*64; x.fillStyle='#67717b'; x.fillRect(xx+3,yy+3,58,58); x.fillStyle='#9ca3af'; x.fillRect(xx+5,yy+5,54,54); x.fillStyle='#717982'; x.fillRect(xx+5,yy+58,54,1); x.fillStyle='#444b52'; x.fillRect(xx+23,yy+29,18,8); x.fillStyle='#bba375'; x.fillRect(xx+24,yy+27,16,6); } }, [6, 2]);
  for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(24, 4.4), new THREE.MeshStandardMaterial({ map: boxTex, metalness: .25, roughness: .62 })); w.position.set(sd * (V.vault.x1 - 0.35), 2.3, (V.vault.z0 + V.vault.z1) / 2); w.rotation.y = -sd * Math.PI / 2; scene.add(w); }
  // lights: fluorescent strips in the hall, gold light in the vault
  for (let z = 10; z < 46; z += 9) { const l = new THREE.PointLight(0xe8f0ff, 7, 18, 1.6); l.position.set(0, 4.8, z); scene.add(l); box(.36, .07, 3, new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, 5.15, z); }
  for (const z of [58, 70]) { const l = new THREE.PointLight(0xffc35a, 10, 22, 1.5); l.position.set(0, 4.5, z); l.castShadow = z === 58; scene.add(l); const luminaire = box(.48, .08, 3.6, new THREE.MeshBasicMaterial({ color: 0xffe4bb }), 0, 5.14, z); luminaire.castShadow = luminaire.receiveShadow = false; }
  // the ledger: Howard's book on a pedestal at the back of the vault
  box(1.2, 1.1, 0.9, brass, 0, 0.55, 77); const book = bindDisplayBook(box(0.9, 0.14, 0.65, M(0x3b0a0a, { emissive: 0x2a0000 }), 0, 1.17, 77)); book.rotation.y = 0.2;
}
place(scene, camera, [{ kind: 'poster', x: -13.66, y: 2.8, z: 22, yaw: Math.PI / 2, w: 3.4, k: 0 }, { kind: 'tv', x: 13.66, y: 2.8, z: 22, yaw: -Math.PI / 2, w: 3.4, reach: 40 }, { kind: 'poster', x: 13.66, y: 2.8, z: 34, yaw: -Math.PI / 2, w: 3.4, k: 3 }]); // campaign posters in the hall
// the vault door: a round steel door on a hinge
const door = new THREE.Group(); { const disc = new THREE.Mesh(heistDoorGeometry(VAULT.door.r), steel); disc.rotation.x = Math.PI / 2; disc.castShadow = true; door.add(disc); const faceRim = new THREE.Mesh(new THREE.RingGeometry(VAULT.door.r - .215, VAULT.door.r - .145, 48), brass); faceRim.position.z = -.455; faceRim.rotation.y = Math.PI; door.add(faceRim); for (let k = 0; k < 8; k++) { const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.1, 10), brass); const a = k / 8 * Math.PI * 2; bolt.position.set(Math.cos(a) * 2.6, Math.sin(a) * 2.6, 0); bolt.rotation.x = Math.PI / 2; door.add(bolt); } const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.08, 8, 32), brass); wheel.position.z = -0.5; door.add(wheel); for (let k = 0; k < 4; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.08), brass); sp.rotation.z = k * Math.PI / 4; sp.position.z = -0.5; door.add(sp); } }
const doorPivot = new THREE.Group(); doorPivot.position.set(-VAULT.door.r, 2.6, VAULT.door.z); door.position.set(VAULT.door.r, 0, 0); doorPivot.add(door); scene.add(doorPivot);
// gold: stacks of bars on pallets
const stacks = [], ingotGeometry = heistIngotGeometry(), palletGeometry = new THREE.BoxGeometry(1.4, .15, 1), palletMaterial = M(0x4b3621);
for (let k = 0; k < GOLD_STACKS; k++) { const g = new THREE.Group(), x = (k % 4 - 1.5) * 5, z = 60 + Math.floor(k / 4) * 6; g.add(new THREE.Mesh(palletGeometry, palletMaterial)); const bars = new THREE.InstancedMesh(ingotGeometry, goldM, 12); const transform = new THREE.Matrix4(); for (let i = 0; i < 12; i++) { transform.makeTranslation((i % 3 - 1) * 0.38, 0.14 + Math.floor(i / 6) * 0.13, (Math.floor(i / 3) % 2 - 0.5) * 0.4); bars.setMatrixAt(i, transform); } bars.instanceMatrix.needsUpdate = true; bars.computeBoundingSphere(); bars.castShadow = true; g.add(bars); g.position.set(x, 0, z); scene.add(g); stacks.push({ g, x, z, taken: false }); }
const remotes = new Map();

/* ---------------- you: first person with the Truth Ave gun ---------------- */
const combat = new StreetCombat(scene, { audio: { gunshot: (d, kind, pan) => boom(d, pan), whiz: () => {} } });
const me = { x: 0, z: 2, yaw: 0, pitch: 0, hp: FIGHTER_HP, armor: 0 };
const st = { phase: 'board', t: 0, door: false, hack: null, alarm: 0, howardDown: false, loot: 0, setup: null, practice: false, trigger: false, cool: 0, reload: 0, ammo: 0, mag: 0, said: {}, ended: false };
let weapon = null, stats = null, viewmodel = null, howard = null;
const keys = new Set(); let ez = null, jukebox = null;
const say = (text) => { if (!ez) ez = createCopilot({ name: () => loadSave().callsign || null }); ez.show(true); ez.say(text, {}, 0, true); };
const audio = { ac: null };
function boom(d = 10, pan = 0) { try { if (!audio.ac) audio.ac = new AudioContext(); const ac = audio.ac, n = ac.sampleRate * 0.22, buf = ac.createBuffer(1, n, ac.sampleRate), ch = buf.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = buf; f.type = 'lowpass'; f.frequency.value = Math.max(600, 5000 - d * 60); g.gain.value = Math.min(0.7, 6 / (d + 5)); p.pan.value = clamp(pan, -1, 1); s.connect(f).connect(g).connect(p).connect(ac.destination); s.start(); } catch { /* */ } }
function siren(on) { try { if (!audio.ac) audio.ac = new AudioContext(); const ac = audio.ac; if (on && !audio.siren) { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 620; l.frequency.value = 0.9; lg.gain.value = 180; l.connect(lg).connect(o.frequency); g.gain.value = 0.035; o.connect(g).connect(ac.destination); o.start(); l.start(); audio.siren = { o, l, g }; } if (!on && audio.siren) { audio.siren.o.stop(); audio.siren.l.stop(); audio.siren = null; } } catch { /* */ } }

function startJob(practice) {
  const s = loadSave(), h = s.heist || newHeist(), R = readiness(h, [...crew.jobs.values()].flat()), size = 1 + crew.members.size;
  if (!practice && !R.ready) { toast(`${R.need} more prep job${R.need === 1 ? '' : 's'} first.`); return; }
  st.setup = finaleSetup(practice ? [] : R.done, size); st.practice = practice;
  Object.assign(st, { phase: 'job', t: 0, door: false, hack: null, alarm: 0, howardDown: false, loot: 0, ended: false, said: {} }); crew.loot.clear();
  Object.assign(me, { x: 0, z: 2.5, yaw: Math.PI, pitch: 0, hp: FIGHTER_HP, armor: Math.min(100, (s.armory && s.armory.armor) || 0), medkits: (s.armory && s.armory.medkits) || 0 });
  for (const sk of stacks) { sk.taken = false; sk.g.visible = true; }
  doorPivot.rotation.y = 0; combat.reset(); howard = null;
  // the gun
  const A = s.armory || {}; weapon = pickWeapon(s, RAID_WEAPONS); const fit = weapon.arsenal ? fitFor(weapon, (A.att && A.att.fit) || {}, (A.att && A.att.owned) || []) : {};
  stats = effectiveStats(weapon, fit); st.mag = stats.magCapacity || weapon.ballistics.magCapacity || 8; st.ammo = st.mag; st.reload = 0; st.cool = 0;
  if (viewmodel) camera.remove(viewmodel); viewmodel = buildGunModel(weapon, fit); viewmodel.position.set(0.22, -0.2, -0.45); camera.add(viewmodel);
  // guards in the security hall
  const types = ['enforcer', 'enforcer', 'marksman', 'breacher', 'enforcer', 'juggernaut', 'enforcer', 'marksman', 'breacher', 'enforcer', 'enforcer', 'marksman', 'enforcer', 'breacher'];
  for (let k = 0; k < st.setup.guards; k++) { const x = (k % 2 ? 1 : -1) * rnd(2, 11), z = rnd(14, 44); combat.spawnBot(types[k % types.length], walkable(x, z, false) ? x : 0, z); }
  $('hx-board').hidden = true; $('hx-hud').hidden = false; $('hx-end').hidden = true; $('hx-boss').hidden = true;
  if (!jukebox) jukebox = createJukebox(); jukebox.warmUp();
  send({ t: 'heist-go' }); if (!coarse) renderer.domElement.requestPointerLock?.();
  say(practice ? 'Practice run. Nothing you take here is real — learn the hall and the door.' : `${ez?.name || 'Crew'}, we're in. Guards in the hall, Howard in the vault. ${st.setup.doorHack ? 'No master cipher — we crack the door.' : 'We have the master cipher. The door is ours.'}`);
  toast(`WASD move · mouse look · click fire · R reload · E use · C medkit · Shift run. ${st.setup.guards} guards. Escape clock ${Math.round(st.setup.escapeSec / 60)} min once the door opens.`, 8000);
}
$('hx-go').addEventListener('click', () => startJob(false));
$('hx-practice').addEventListener('click', () => startJob(true));

/* ---------------- input ---------------- */
addEventListener('keydown', (e) => {
  if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; keys.add(e.code); if (st.phase !== 'job') return;
  if (e.code === 'KeyR') reload(); if (e.code === 'KeyE') use(); if (e.code === 'KeyC') medkit();
  if (st.hack && /^Digit[1-5]$/.test(e.code)) hackPress(+e.code.slice(5) - 1);
});
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); st.trigger = false; });
renderer.domElement.addEventListener('mousedown', (e) => { if (st.phase !== 'job') return; if (!document.pointerLockElement && !coarse) { renderer.domElement.requestPointerLock?.(); return; } if (e.button === 0) st.trigger = true; });
addEventListener('mouseup', () => { st.trigger = false; });
addEventListener('mousemove', (e) => { if (st.phase !== 'job' || !document.pointerLockElement) return; me.yaw -= e.movementX * 0.0022; me.pitch = clamp(me.pitch - e.movementY * 0.0022, -1.2, 1.2); });
// touch: left half moves, right half looks; buttons for the rest
const touch = { move: null, look: null, mx: 0, mz: 0 };
renderer.domElement.addEventListener('touchstart', (e) => { for (const t of e.changedTouches) { if (t.clientX < innerWidth / 2 && !touch.move) touch.move = { id: t.identifier, x: t.clientX, y: t.clientY }; else if (!touch.look) touch.look = { id: t.identifier, x: t.clientX, y: t.clientY }; } }, { passive: true });
renderer.domElement.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) { if (touch.move && t.identifier === touch.move.id) { touch.mx = clamp((t.clientX - touch.move.x) / 60, -1, 1); touch.mz = clamp((touch.move.y - t.clientY) / 60, -1, 1); } if (touch.look && t.identifier === touch.look.id) { me.yaw -= (t.clientX - touch.look.x) * 0.006; me.pitch = clamp(me.pitch - (t.clientY - touch.look.y) * 0.006, -1.2, 1.2); touch.look.x = t.clientX; touch.look.y = t.clientY; } } }, { passive: true });
const releaseTouch = (e) => { for (const t of e.changedTouches) { if (touch.move && t.identifier === touch.move.id) { touch.move = null; touch.mx = touch.mz = 0; } if (touch.look && t.identifier === touch.look.id) touch.look = null; } };
for (const event of ['touchend', 'touchcancel']) renderer.domElement.addEventListener(event, releaseTouch, { passive: true });
$('hx-t-fire').addEventListener('pointerdown', (e) => { e.preventDefault(); st.trigger = true; }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) $('hx-t-fire').addEventListener(ev, () => { st.trigger = false; });
$('hx-t-use').addEventListener('click', () => use()); $('hx-t-reload').addEventListener('click', () => reload());
for (let k = 0; k < GLYPHS.length; k++) { const b = document.createElement('button'); b.type = 'button'; b.textContent = `${k + 1} ${GLYPHS[k]}`; b.addEventListener('click', () => hackPress(k)); $('hx-hack-keys').append(b); }

/* ---------------- actions ---------------- */
function reload() { if (st.reload > 0 || st.ammo >= st.mag) return; st.reload = stats.reloadSec || 2; }
function medkit() { if (!(me.medkits > 0) || me.hp >= FIGHTER_HP) return; me.medkits--; me.hp = Math.min(FIGHTER_HP, me.hp + 45); patchSave((s) => { if (s.armory) s.armory.medkits = me.medkits; }); }
function use() {
  if (!st.door && Math.hypot(me.x - VAULT.door.x, me.z - (VAULT.door.z - 2)) < 4) { if (combat.alive > 0) { toast(`Clear the hall first — ${combat.alive} guard${combat.alive === 1 ? '' : 's'} left.`); return; } if (!st.setup.doorHack) openDoor('The master cipher turns in the lock. The door swings.'); else startHack(); return; }
  if (st.door) { const sk = stacks.find((k) => !k.taken && Math.hypot(k.x - me.x, k.z - me.z) < 2.4); if (sk) { if (!st.howardDown) { toast('Howard is still standing over his gold.'); return; } sk.taken = true; sk.g.visible = false; st.loot += GOLD_EACH; send({ t: 'heist-loot', amt: st.loot }); toast(`+${GOLD_EACH} in gold · you're carrying ${st.loot.toLocaleString()}`, 1800); } }
}
function startHack() { st.hack = new DoorHack(); $('hx-hack').hidden = false; document.exitPointerLock?.(); showSeq(); }
function showSeq() { const h = st.hack, el = $('hx-hack-seq'); el.textContent = h.seq.map((g) => GLYPHS[g]).join(' '); $('hx-hack-msg').textContent = `ROUND ${h.round}/3 — memorise it`; clearTimeout(showSeq.t); showSeq.t = setTimeout(() => { el.textContent = h.seq.map(() => '·').join(' '); $('hx-hack-msg').textContent = 'Now enter it (1–5)'; }, 900 + h.seq.length * 450); }
function hackPress(g) {
  const h = st.hack; if (!h) return; const r = h.press(g), el = $('hx-hack-seq');
  if (r === 'wrong') { $('hx-hack-msg').textContent = 'WRONG — watch again'; boom(30); setTimeout(showSeq, 700); return; }
  if (r === 'ok') { el.textContent = h.seq.map((x, i) => (i < h.pos ? GLYPHS[x] : '·')).join(' '); return; }
  if (r === 'round') { setTimeout(showSeq, 500); return; }
  if (r === 'open') { $('hx-hack').hidden = true; st.hack = null; openDoor('Cracked. The bolts pull back.'); if (!coarse) renderer.domElement.requestPointerLock?.(); }
}
function openDoor(msg) {
  st.door = true; st.alarm = st.setup.escapeSec; siren(true); toast(`${msg} THE ALARM IS RINGING — you have ${Math.round(st.alarm / 60)} minutes.`, 6000);
  // Howard steps out from behind his ledger
  howard = combat.spawnBot('howard_boss', 0, 74, buildHoward); howard.spec = { ...howard.spec, damage: 12, fireRate: 0.7, preferredRange: 6 }; howard.puppet = false;
  combat.setHp(howard, st.setup.howardHp, st.setup.howardHp); $('hx-boss').hidden = false; send({ t: 'boss-start', max: st.setup.howardHp });
  say('There he is. Howard. Keep shooting — the whole crew shares his shield.'); jukebox?.play('devilsRejects', 45);
}
function howardDown(by) { st.howardDown = true; if (howard && !howard.down) { const i = combat.crew.indexOf(howard); if (i >= 0) combat.damage(i, 1e6); } toast(`HOWARD IS DOWN${by ? ` — ${by} got him` : ''}. Grab the gold (E) and get back up the stairs!`, 6000); say('Ledger\'s closed. Grab what you can carry and run.'); }
function shoot() {
  const o = camera.getWorldPosition(new THREE.Vector3()), fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
  const b = weapon.ballistics, pellets = b.pellets || 1, spread = (stats.hipSpread || 0.006), range = stats.rangeM || 200, botDmg = new Map(), mz = viewmodel.getWorldPosition(new THREE.Vector3());
  for (let p = 0; p < pellets; p++) {
    const d = fwd.clone().add(new THREE.Vector3(rnd(-1, 1) * spread, rnd(-1, 1) * spread, rnd(-1, 1) * spread)).normalize(); let best = range, hit = null;
    combat.crew.forEach((c, i) => { if (c.down) return; const t = rayCylinder(o, d, { x: c.x, z: c.z, y0: 0, y1: c.h, r: 0.5 * c.spec.scale }); if (t > 0 && t < best) { best = t; hit = { i, y: o.y + d.y * t, top: c.h }; } });
    // walls and pillars stop rounds
    for (let t = 0.5; t < best; t += 0.5) { const x = o.x + d.x * t, z = o.z + d.z * t; if (!walkable(x, z, st.door) && !(Math.abs(x) < 3.5 && z < 6)) { best = t; hit = null; break; } }
    const end = o.clone().addScaledVector(d, best); if (p < 3) combat.tracer(mz.x, mz.y, mz.z, end.x, end.y, end.z, weapon.accent || 0xffd27a);
    if (hit) { const head = hit.y > hit.top - 0.3; botDmg.set(hit.i, (botDmg.get(hit.i) || 0) + (stats.damage || b.damage) * (head ? (stats.headshotMult || 1.5) : 1)); }
  }
  for (const [i, dmg] of botDmg) { const c = combat.crew[i]; if (c === howard && crew.ws && crew.ws.readyState === 1 && crew.members.size) { send({ t: 'boss-hit', dmg: Math.min(400, Math.round(dmg)) }); combat.sparksAt(c.x, c.h * 0.7, c.z, 0xffd700, 6); } else { const k = combat.damage(i, Math.round(dmg), { x: c.x, y: c.h * 0.7, z: c.z }); if (c === howard && k) howardDown(); } }
  viewmodel.position.z = -0.38; boom(1, 0);
}
function end(ok, why) {
  if (st.ended) return; record.end(ok ? 'clean getaway' : 'caught'); st.ended = true; st.phase = 'end'; siren(false); jukebox?.stop(); document.exitPointerLock?.(); ez?.show(false);
  const size = 1 + crew.members.size, total = st.loot + [...crew.loot.values()].reduce((a, b) => a + b, 0), pay = ok && !st.practice ? share(total, size, st.setup.takeMult) : 0;
  send({ t: 'heist-out', ok });
  const pl = ok && !st.practice ? heistJob('heist') : '';
  const v = patchSave((s) => { s.afk = (s.afk ?? 250) + pay; if (s.heist && !st.practice) { s.heist.runs = (s.heist.runs || 0) + 1; if (ok) { s.heist.best = Math.max(s.heist.best || 0, pay); s.heist.active = false; s.heist.done = (s.heist.done || 0) + 1; } } });
  $('hx-end-title').textContent = ok ? (st.practice ? 'PRACTICE: OUT' : 'CLEAN GETAWAY') : 'BUSTED';
  $('hx-end-text').textContent = ok ? (st.practice ? `You'd have carried ${st.loot.toLocaleString()} out. Do the prep jobs and hit it for real.` : `The crew carried out ${total.toLocaleString()} in gold${st.setup.takeMult > 1 ? ' and the Captain\'s boat added 25%' : ''}. Your share: +${pay.toLocaleString()} AFK (${v.afk.toLocaleString()} AFK). The heist is done; plan another anytime.${pl ? ' ' + pl : ''}`) : `${why} Nothing leaves the vault with you. Your prep jobs are still on the board — go again.`;
  $('hx-end').hidden = false; $('hx-hud').hidden = true; $('hx-hack').hidden = true;
}
$('hx-again').addEventListener('click', () => { $('hx-end').hidden = true; st.phase = 'board'; $('hx-board').hidden = false; board(); });

/* ---------------- the frame ---------------- */
function los(ax, ay, az, bx, by, bz) { const d = Math.hypot(bx - ax, bz - az); for (let t = 0.6; t < d; t += 0.6) { const x = ax + (bx - ax) * t / d, z = az + (bz - az) * t / d; if (!walkable(x, z, st.door) && !(Math.abs(x) < 3.5 && z < 6)) return false; } return true; }
function jobFrame(dt) {
  st.t += dt;
  // move
  let f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) + touch.mz, r = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + touch.mx;
  const run = keys.has('ShiftLeft') || keys.has('ShiftRight'), sp = (run ? 6.5 : 3.8) * (stats.moveMult || 1), len = Math.hypot(f, r) || 1;
  if (Math.abs(f) + Math.abs(r) > 0.05 && me.hp > 0) { const fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw), rx = Math.cos(me.yaw), rz = -Math.sin(me.yaw); const vx = (fx * f + rx * r) / len * sp * dt, vz = (fz * f + rz * r) / len * sp * dt; if (walkable(me.x + vx, me.z, st.door)) me.x += vx; if (walkable(me.x, me.z + vz, st.door)) me.z += vz; }
  camera.position.set(me.x, 1.65 + (motionPreference.matches ? 0 : Math.sin(st.t * 9) * 0.02 * Math.min(1, Math.abs(f) + Math.abs(r))), me.z); camera.rotation.set(me.pitch, me.yaw, 0, 'YXZ');
  // the door swings open
  if (st.door && doorPivot.rotation.y > -1.7) doorPivot.rotation.y -= dt * 0.6;
  // gun
  st.cool -= dt; viewmodel.position.z += (-0.45 - viewmodel.position.z) * Math.min(1, dt * 12);
  if (st.reload > 0) { st.reload -= dt; viewmodel.rotation.x = -0.6; if (st.reload <= 0) { st.ammo = st.mag; viewmodel.rotation.x = 0; } }
  const b = weapon.ballistics, auto = b.auto ?? (b.fireRateRpm >= 300);
  if (st.trigger && st.cool <= 0 && st.reload <= 0 && me.hp > 0) { if (st.ammo <= 0) reload(); else { st.ammo--; st.cool = 60 / (b.fireRateRpm || 120); shoot(); if (!auto) st.trigger = false; } }
  // guards and Howard
  const out = combat.update(dt, { px: me.x, py: 1.7, pz: me.z, yaw: -me.yaw + Math.PI, speed: 0, inCar: false, active: false, safe: true, los, blocked: (x, z) => !walkable(x, z, st.door) });
  for (const h of out.hits) { const t = takeHit(me.hp, me.armor, h.damage); me.hp = t.hp; me.armor = t.armor; $('hx-hurt').classList.remove('on'); void $('hx-hurt').offsetWidth; $('hx-hurt').classList.add('on'); }
  for (const k of out.pickups) if (k === 'med') me.hp = Math.min(FIGHTER_HP, me.hp + 30);
  if (howard && !howard.down && Math.random() < dt * 0.08) toast(`HOWARD: “${HOWARD_LINES[Math.floor(Math.random() * HOWARD_LINES.length)]}”`, 2600);
  if (howard && howard.down && !st.howardDown) howardDown();
  // crew
  for (const r of remotes.values()) { const g = r.mesh.position; g.x += ((r.tx ?? g.x) - g.x) * Math.min(1, dt * 8); g.z += ((r.tz ?? g.z) - g.z) * Math.min(1, dt * 8); r.mesh.rotation.y = r.tyaw ?? 0; animateHuman(r.mesh, dt, r.s || 0, 0.5); }
  if ((st.posT = (st.posT || 0) - dt) <= 0) { st.posT = 0.12; send({ t: 'pos', x: +me.x.toFixed(2), y: 1.75, z: +me.z.toFixed(2), yaw: +(((me.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI)).toFixed(3), s: 0, k: 0, b: false }); }
  // the clock, the stairs, and going down
  if (st.door) { st.alarm -= dt; if (st.alarm <= 0) return end(false, 'The vault sealed with you inside.'); }
  if (me.hp <= 0) return end(false, howard && !howard.down ? 'Howard put you in his ledger.' : 'The guards dropped you.');
  if (st.door && me.z < VAULT.exit.z + 1 && Math.abs(me.x) < VAULT.exit.r) { if (st.loot > 0 || st.howardDown) return end(true); if (!st.said.exit) { st.said.exit = true; toast('Empty-handed? The gold is in the vault.', 2500); } }
  hud();
}
function hud() {
  if ((st.hudT = (st.hudT || 0) - 1) > 0) return; st.hudT = 5;
  $('hx-hp').textContent = `HEALTH ${Math.ceil(me.hp)}`; $('hx-hp').classList.toggle('low', me.hp < 35); $('hx-armor').textContent = me.armor > 0 ? `ARMOR ${Math.ceil(me.armor)}` : ''; $('hx-armor').hidden = me.armor <= 0;
  $('hx-ammo').textContent = `${weapon.name.toUpperCase()} · ${st.reload > 0 ? 'RELOADING' : `${st.ammo}/${st.mag}`}${me.medkits ? ` · MEDKITS ${me.medkits}` : ''}`;
  $('hx-loot').textContent = `GOLD ${st.loot.toLocaleString()}${crew.loot.size ? ` · CREW ${[...crew.loot.values()].reduce((a, b) => a + b, 0).toLocaleString()}` : ''}`;
  const obj = !st.door ? (combat.alive ? `CLEAR THE HALL · ${combat.alive} GUARD${combat.alive === 1 ? '' : 'S'}` : 'GET TO THE VAULT DOOR (E)') : !st.howardDown ? 'TAKE DOWN HOWARD' : 'GRAB THE GOLD (E) · GET BACK UP THE STAIRS';
  $('hx-obj').textContent = obj + (st.practice ? ' · PRACTICE' : '');
  $('hx-alarm').hidden = !st.door; if (st.door) { const s = Math.max(0, Math.ceil(st.alarm)); $('hx-alarm').textContent = `⏰ VAULT SEALS ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  if (howard) { const k = Math.max(0, howard.hp / howard.maxHp); $('hx-boss-fill').value = Math.round(k * 100); $('hx-boss-txt').textContent = `HOWARD · LEDGER SHIELD ${Math.round(k * 100)}%`; }
  const nearDoor = !st.door && Math.hypot(me.x - VAULT.door.x, me.z - (VAULT.door.z - 2)) < 4, nearGold = st.door && stacks.some((k) => !k.taken && Math.hypot(k.x - me.x, k.z - me.z) < 2.4);
  $('hx-prompt').hidden = !(nearDoor || nearGold); $('hx-prompt').textContent = nearDoor ? (st.setup.doorHack ? 'E — crack the vault door' : 'E — use the master cipher') : 'E — grab the gold';
}
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; record.frame(raw, dt);
  if (st.phase === 'job') jobFrame(dt);
  else { st.t += dt; const a = motionPreference.matches ? 0 : st.t * 0.1; camera.position.set(Math.sin(a) * 6, 2.4, 30 + Math.cos(a) * 10); camera.lookAt(0, 2.2, 55); }
  renderer.render(scene, camera);
}
requestAnimationFrame(loop);
board();
if (loadSave().heist?.crew && params.get('crew') !== 'off') joinCrew(loadSave().heist.crew);
if (CREW_RE.test((params.get('crew') || '').toUpperCase())) joinCrew(params.get('crew').toUpperCase());
window.Heist = { st, me, combat, crew, stacks, startJob, use, hackPress, openDoor, end, board, keys, get howard() { return howard; }, shoot, crewMsg };
