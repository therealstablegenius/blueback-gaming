// THE UNDERGROUND HUB — the Burning Spear (motorcycle club & daiquiri bar) and the doors below it.
// Fiction; scripted agents, no LLM connected. Play credits only. Pure rules live in underground-core.js.
import * as THREE from './three.module.js';
import { loadWorld, cells } from './underground-store.js';
import { World, PLACES, LEVELS, COUNCIL, NIGHTLIFE, MANOR, APEX, roster } from './underground-core.js';

const $ = (id) => document.getElementById(id);
const CITIES = { kc: 'Kansas City', stl: 'St. Louis', como: 'Columbia', jc: 'Jefferson City', ldn: 'London' };
const cityKey = new URLSearchParams(location.search).get('city') || 'kc';
$('city').textContent = (CITIES[cityKey] || 'Kansas City') + ' · beneath the marquee district';
const world = loadWorld();

/* ---------------- 3D bar */
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a0604); scene.fog = new THREE.FogExp2(0x0a0604, 0.045);
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 80); camera.position.set(0, 1.6, 7);
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); document.body.prepend(renderer.domElement);
scene.add(new THREE.AmbientLight(0x6a4a30, 1.3));
const lamp = (x, y, z, c = 0xffa24a, i = 30) => { const l = new THREE.PointLight(c, i, 18, 1.6); l.position.set(x, y, z); scene.add(l); return l; };
lamp(0, 3.2, 0); lamp(-7, 3, -4, 0xff5a00, 22); lamp(7, 3, -4, 0x9b7bff, 22); lamp(0, 3, -9, 0xff3fc8, 18);
const wood = new THREE.MeshStandardMaterial({ color: 0x4a2a14, roughness: 0.6 }), stone = new THREE.MeshStandardMaterial({ color: 0x2a211b, roughness: 0.95 });
const box = (x, y, z, w, h, d, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); scene.add(o); return o; };
box(0, -0.05, -2, 26, 0.1, 22, stone); box(0, 4, -2, 26, 0.1, 22, stone);
box(0, 2, -13, 26, 4, 0.2, stone); box(-13, 2, -2, 0.2, 4, 22, stone); box(13, 2, -2, 0.2, 4, 22, stone); box(0, 2, 9, 26, 4, 0.2, stone);
box(0, 0.55, -5, 9, 1.1, 1.2, wood);                       // the walnut counter
for (let i = 0; i < 6; i++) box(-3.6 + i * 1.45, 0.4, -3.6, 0.5, 0.8, 0.5, wood); // stools
const shelf = box(0, 2.2, -12.7, 9, 1.8, 0.3, wood);
for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 8), new THREE.MeshStandardMaterial({ color: [0xff7a2a, 0xffd24a, 0xff3fc8, 0x5ef2ff][i % 4], emissive: [0xff7a2a, 0xffd24a, 0xff3fc8, 0x5ef2ff][i % 4], emissiveIntensity: 0.5 })); b.position.set(-3.8 + i * 0.6, 2.6, -12.4); scene.add(b); }
const neon = new THREE.Mesh(new THREE.BoxGeometry(8, 0.25, 0.1), new THREE.MeshBasicMaterial({ color: 0xff5a00 })); neon.position.set(0, 3.5, -12.5); scene.add(neon);
function sign(text, x, y, z, color = '#ffb15c', w = 5, ry = 0) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, 512, 96);
  g.font = 'bold 36px Segoe UI, sans-serif'; g.textAlign = 'center'; g.fillStyle = color; g.shadowColor = color; g.shadowBlur = 14; g.fillText(text, 256, 60);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 96 / 512), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true })); s.position.set(x, y, z); s.rotation.y = ry; scene.add(s); return s;
}
sign('THE BURNING SPEAR', 0, 3.25, -12.3, '#ffb15c', 7); sign('MOTORCYCLE CLUB & DAIQUIRI BAR', 0, 2.8, -12.3, '#ff8a3a', 5);

/* doors: each one is a real page */
const DOORS = [
  { id: 'court', name: 'THE COURTROOM', url: '/courtroom', x: -11.5, z: -9, color: 0xffd24a, ry: Math.PI / 2 },
  { id: 'dungeon', name: 'THE DUNGEON', url: '/dungeon', x: -11.5, z: -3, color: 0xff3b3b, ry: Math.PI / 2 },
  { id: 'prison', name: 'THE PRISON', url: '/prison-sim', x: -11.5, z: 3, color: 0x9bb0c8, ry: Math.PI / 2 },
  { id: 'breakout', name: 'BREAKOUT (WOLF)', url: '/prison-werewolf', x: -11.5, z: 7.5, color: 0xff7a2a, ry: Math.PI / 2 },
  { id: 'cave', name: 'THE CATHEDRAL CAVE', url: '/cave-world', x: 11.5, z: -9, color: 0x5ef2ff, ry: -Math.PI / 2 },
  { id: 'kit', name: 'CAVE EXPEDITION KIT', url: '/cave-kit', x: 11.5, z: -3, color: 0x7bffb0, ry: -Math.PI / 2 },
  { id: 'swim', name: 'THE LONG SWIM', url: '/crossing', x: 11.5, z: 3, color: 0x3fa0ff, ry: -Math.PI / 2 },
  { id: 'estates', name: 'THE ESTATES', url: '/estates', x: 11.5, z: 7.5, color: 0xc4b5fd, ry: -Math.PI / 2 },
];
const doorMeshes = [];
for (const d of DOORS) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3, 2.2), new THREE.MeshStandardMaterial({ color: 0x120a06, emissive: d.color, emissiveIntensity: 0.9 }));
  m.position.set(d.x, 1.5, d.z); m.userData = { door: d }; scene.add(m); doorMeshes.push(m);
  sign(d.name, d.x + (d.x < 0 ? 0.3 : -0.3), 3.35, d.z, '#' + d.color.toString(16).padStart(6, '0'), 3, d.ry);
}
/* the cave-mouth stairs back up to the street */
const upDoor = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3, 0.2), new THREE.MeshStandardMaterial({ color: 0x120a06, emissive: 0xffffff, emissiveIntensity: 0.6 })); upDoor.position.set(0, 1.5, 8.8); upDoor.userData = { door: { name: 'BACK UP TO THE STREET', url: '/casino-floor/truth-ave.html?city=' + cityKey } }; scene.add(upDoor); doorMeshes.push(upDoor);
sign('UP TO THE STREET', 0, 3.3, 8.7, '#ffffff', 3, Math.PI);

/* patrons and staff in the bar, drawn as simple figures, rebuilt as the clock moves them */
const figs = new THREE.Group(); scene.add(figs); let figMap = [];
const PAL = [0xe0a070, 0x8d5a3a, 0xc08050, 0x6b4028, 0xf0c090];
function rebuild() {
  figs.clear(); figMap = [];
  const here = world.here('bar').concat(world.here('mc').slice(0, 3), world.here('echo').slice(0, 2));
  here.forEach((a, i) => {
    const g = new THREE.Group(); const sk = PAL[i % PAL.length];
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 1.1, 10), new THREE.MeshStandardMaterial({ color: a.role === 'COUNCIL' ? 0x2a3a6a : a.role === 'PATRON' ? 0x6a2a2a : 0x2a5a4a })); body.position.y = 0.75; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), new THREE.MeshStandardMaterial({ color: sk })); head.position.y = 1.55; g.add(head);
    const ang = (i / Math.max(here.length, 1)) * Math.PI * 1.4 - Math.PI * 0.7; g.position.set(Math.sin(ang) * 6, 0, -1 + Math.cos(ang) * -2.5 + (i % 2) * 2.5);
    g.userData = { agent: a }; figs.add(g); figMap.push(g);
    const tag = sign(a.name, 0, 2.05, 0, '#ffe8c8', 1.6); scene.remove(tag); g.add(tag);
  });
}
rebuild();

/* ---------------- look + click */
let yaw = 0, pitch = 0, drag = null, moved = 0; const ray = new THREE.Raycaster(), mv = new THREE.Vector2();
renderer.domElement.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; moved = 0; });
addEventListener('pointerup', (e) => { if (drag && moved < 6) pick(e); drag = null; });
addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; moved += Math.abs(dx) + Math.abs(dy); yaw -= dx * 0.004; pitch = Math.max(-0.6, Math.min(0.6, pitch - dy * 0.003)); drag = { x: e.clientX, y: e.clientY }; });
addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase(), f = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), r = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)); if (k === 'w') camera.position.addScaledVector(f, 0.5); if (k === 's') camera.position.addScaledVector(f, -0.5); if (k === 'a') camera.position.addScaledVector(r, -0.5); if (k === 'd') camera.position.addScaledVector(r, 0.5); camera.position.x = Math.max(-10, Math.min(10, camera.position.x)); camera.position.z = Math.max(-10, Math.min(8, camera.position.z)); });
function pick(e) {
  mv.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(mv, camera);
  const hits = ray.intersectObjects([...doorMeshes, ...figMap.flatMap((g) => g.children.filter((c) => c.geometry && c.geometry.type !== 'PlaneGeometry'))], false);
  if (!hits.length) return; const o = hits[0].object;
  if (o.userData.door) { location.href = o.userData.door.url; return; }
  const a = o.parent?.userData?.agent; if (a) openTalk(a);
}

/* ---------------- talk */
let talkTo = null;
function openTalk(a) { talkTo = a; $('talk').hidden = false; $('talk-name').textContent = a.name + ' · ' + a.role; $('talk-text').textContent = world.talk(a.id, 'work'); }
$('talk-go').onclick = () => { if (!talkTo) return; const t = $('talk-in').value.trim(); if (!t) return; $('talk-text').textContent = world.talk(talkTo.id, t); $('talk-in').value = ''; };
$('talk-in').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('talk-go').click(); });
$('talk-x').onclick = () => { $('talk').hidden = true; talkTo = null; };

/* ---------------- panels */
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const TABS = ['Doors', 'Council', 'Roster', 'Nightlife', 'Depth', 'Manor'];
function panel(name) {
  const p = $('panel'); p.replaceChildren(); p.hidden = false; document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('on', t.dataset.t === name));
  p.append(el('h3', '', name.toUpperCase()));
  if (name === 'Doors') { for (const d of DOORS) { const a = el('a', 'go', d.name); a.href = d.url; p.append(a); } const up = el('a', 'go', 'BACK UP TO THE STREET'); up.href = upDoor.userData.door.url; p.append(up); }
  if (name === 'Council') { p.append(el('div', 'dim', 'The Mayor and the 12-seat Council. Fictional members.')); for (const c of COUNCIL) { const r = el('div', 'row'); r.append(el('b', '', c.name), el('span', 'dim', ' · District ' + c.district + ' · ' + c.focus.join(', ') + ' · ' + c.temper)); p.append(r); } }
  if (name === 'Roster') {
    const C = cells(); const grid = (label, arr) => { p.append(el('div', 'dim', label + ' · ' + arr.filter(Boolean).length + ' of ' + arr.length + ' cells held')); const g = el('div', 'cells'); arr.forEach((o, i) => { const c = el('div', o ? 'cell held' : 'cell', String(i + 1)); c.title = o ? `${o.name} · ${o.offence.name} · ${o.daysLeft} days left` : 'Empty'; c.addEventListener('click', () => { const info = $('cellinfo'); if (info) info.textContent = o ? `${label} cell ${i + 1}: ${o.name}, ${o.offence.name}, ${o.sentenced ?? '?'} day sentence, ${o.daysLeft} left` : `${label} cell ${i + 1}: empty`; }); g.append(c); }); p.append(g); };
    grid('JAIL', C.jail); grid('PRISON', C.prison); p.append(el('div', 'row dim', 'Tap a cell for who and why.')); const ci = el('div', 'row'); ci.id = 'cellinfo'; p.append(ci);
  }
  if (name === 'Roster') { const R = roster(world); p.append(el('div', 'dim', `Held: ${R.jail} in the jail, ${R.prison} in the prison. Who, why and how long.`)); for (const r of R.rows) { const row = el('div', 'row'); row.append(el('b', '', r.name), el('span', 'dim', ` · ${r.facility} cell ${r.cell} · ${r.why} · ${r.sentenceDays == null ? 'no sentence yet' : r.sentenceDays + ' days'} · ${r.daysLeft} left`)); p.append(row); } const a = el('a', 'go', 'Take a case to the Courtroom'); a.href = '/courtroom'; p.append(a); }
  if (name === 'Nightlife') for (const n of NIGHTLIFE) { const r = el('div', 'row'); r.append(el('b', '', n.id === 'bar' ? 'Burning Spear' : n.name), el('div', 'dim', n.id === 'bar' ? 'A motorcycle club and daiquiri bar with a long walnut counter, neon over the shelves and a jazz piano nobody admits to hiring.' : n.what)); p.append(r); }
  if (name === 'Depth') for (const l of LEVELS) { const r = el('div', 'row'); r.append(el('b', '', `L${l.n} · ${l.name.replace('CIGAR BAR', 'MOTORCYCLE CLUB & DAIQUIRI BAR')}`), el('span', 'dim', ` · ${l.ft} ft · ${l.role}`)); p.append(r); }
  if (name === 'Manor') { for (const m of MANOR) p.append(el('div', 'row', m)); p.append(el('div', 'row', APEX.name + ' · ' + APEX.depth + ' · ' + APEX.note)); }
}
for (const t of TABS) { const b = el('button', 'tab', t); b.dataset.t = t; b.onclick = () => { if ($('panel').hidden || !b.classList.contains('on')) panel(t); else { $('panel').hidden = true; b.classList.remove('on'); } }; $('tabs').append(b); }

/* ---------------- loop: the world clock runs 1 game minute per 0.25 s */
let acc = 0, last = performance.now(), lastHour = world.hour;
function loop(now) {
  const dt = (now - last) / 1000; last = now; acc += dt;
  while (acc >= 0.25) { acc -= 0.25; world.tick(1); }
  if (world.hour !== lastHour) { lastHour = world.hour; rebuild(); }
  $('clock').textContent = 'Day ' + world.day + ' · ' + world.clock;
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  for (const g of figMap) g.position.y = Math.sin(now / 900 + g.position.x) * 0.02;
  renderer.render(scene, camera); requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
window.UG = { world, DOORS, openTalk, panel, camera };
