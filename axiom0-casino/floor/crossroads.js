/** CROSSROADS: The Ninth Frequency — the game. Story: crossroads-book.js (Howard's script, word for word). Rules: crossroads-core.js.
 * Shared parts: story-kit.js (cards, saves, cameras). The streets: kc-live.js, the shared Blueback Kansas City atlas (real streets,
 * real buildings). Every scene heading, line, camera note and objective comes from the book in his order. */
import { THREE, LOW, STILL, $, W, eye, keys, g, lerp, scene, ground, rain, NIGHT, DAWN, UNDER, weather, snd, say, goal, until, pause, talk, ask, extra, fade, stage, at, chase, stand, walkable, touch, start, ending, hooks, always, road } from './story-kit.js';
import { buildHuman, animateHuman, buildHoward } from './truth-ave-humans.js';
import { makeGeodesic } from './truth-ave-core.js';
import { LiveCity, kcMaterials, KC_CREDIT } from './kc-live.js';
import { Wheels } from './ales-core.js';
import { sedan, horse, helicopter } from './ales-models.js';
import { BOOK, ACTS } from './crossroads-book.js';
import * as C from './crossroads-core.js';
import { buildStudioConsole, buildStudioReel, consoleTier } from './crossroads-console.js';
import { KCLife, todayAir } from './misfits-world.js';

/* ---------------- the voice: every card and every narrated line is spoken (narrator.js plays the recordings it has) ---------------- */
const VOICE = { NARRATOR: [0.9, 0.88], MALCOLM: [0.95, 0.86], IMANI: [1.02, 1.08], GABRIEL: [0.92, 0.8], HOWARD: [0.9, 0.78], 'THE UNREMEMBERED': [0.7, 0.55], 'UNKNOWN VOICE': [0.78, 0.6], CALLER: [0.85, 0.7] };
let speaking = null;
function speak(text, who = 'NARRATOR') {
  const s = globalThis.speechSynthesis; if (!s || !snd.on) return Promise.resolve(false);
  return new Promise((ok) => { const u = new SpeechSynthesisUtterance(text); const key = Object.keys(VOICE).find((k) => who.startsWith(k)) || 'NARRATOR'; [u.rate, u.pitch] = VOICE[key]; u.onend = () => ok(true); u.onerror = () => ok(false); speaking = u; s.speak(u); });
}
let who = 'NARRATOR'; hooks.line = (t) => speak(t, who); hooks.drop = () => {};
const line = async (w, text) => { who = w; await talk([[w === 'NARRATOR' ? '' : w, text]]); };

/* ---------------- Kansas City: the shared atlas, loaded around you ---------------- */
const geo = makeGeodesic(), night = { value: 1 }, colliders = [];
const city = new LiveCity(scene, geo, { materials: kcMaterials(night), ring: LOW ? 1 : 2, shadows: false, detail: !LOW,
  onTile: (t) => { for (const c of t.colliders) { c.live = t; colliders.push(c); } }, offTile: (t) => { for (let i = colliders.length - 1; i >= 0; i--) if (colliders[i].live === t) colliders.splice(i, 1); } });
let outside = false, focus = null, quietStreet = false; city.group.visible = false;
const life = new KCLife(scene, city, W.camera, { low: LOW, night }); // today's Kansas City around the story: corners, people, traffic, shops, billboards
let today = null; todayAir().then((t) => { today = t; if (t) $('today').textContent = t.line; });
const solid = (x, z) => { if (!outside) return false; for (const c of colliders) if ((c.maxY ?? 9) > 1 && x > c.minX - 0.35 && x < c.maxX + 0.35 && z > c.minZ - 0.35 && z < c.maxZ + 0.35) return true; return false; };
always((dt) => { if (!outside) return; const x = focus ? focus.x : eye.x, z = focus ? focus.z : eye.z; city.update(x, z); life.update(dt, x, z); });
const toM = (p) => geo.toMeters(p.lat, p.lon);
/** Go outside at a real place: the middle of its nearest real street. If the atlas can't load, the street is drawn plain and the story goes on. */
async function arrive(p, { yawTo, quiet = false } = {}) {
  outside = true; city.group.visible = true; ground.visible = true; life.show(true, { quiet }); let s;
  try { s = await Promise.race([city.arrive(p.lat, p.lon), new Promise((_, no) => setTimeout(() => no(Error('slow')), 9000))]); } catch { const m = toM(p); s = { x: m.x, z: m.z, yaw: 0, along: 0 }; say('The street atlas didn\u2019t load here, so the street is drawn plain. The story goes on.', 6); }
  stand(s.x, s.z, yawTo ?? s.along ?? 0); const t0 = g.t; await until(() => city.live.size > 0 || g.t - t0 > 6); unplain(); if (!city.live.size) plainStreet(s.x, s.z, yawTo ?? s.along ?? 0); $('veil').classList.remove('on'); return s;
}
/** When the atlas can't load: a plain street, both sides lined with brick, so the scene still reads and walls still stop you. */
let plain = null; const unplain = () => { if (!plain) return; scene.remove(plain); for (let i = colliders.length - 1; i >= 0; i--) if (colliders[i].live === 'plain') colliders.splice(i, 1); plain = null; };
function plainStreet(x, z, yaw) {
  plain = new THREE.Group(); plain.position.set(x, 0, z); plain.rotation.y = yaw; const r = road(300, -300, 12); plain.add(r); const c = Math.cos(yaw), sn = Math.sin(yaw);
  for (let i = -14; i <= 14; i++) for (const side of [-1, 1]) { if (i % 5 === 0) continue; const h = 6 + ((i * 7 + side * 3) % 5 + 5) % 5 * 3, b = box(9, h, 10, std([0x6a3a2a, 0x5a4a3a, 0x4a3a34, 0x7a4a32][(i + 20) % 4], 0.9), side * 13, h / 2, i * 11, plain); const wx = x + side * 13 * c + i * 11 * sn, wz = z - side * 13 * sn + i * 11 * c; colliders.push({ minX: wx - 6, maxX: wx + 6, minZ: wz - 6, maxZ: wz + 6, maxY: h, live: 'plain' }); }
  for (let i = -14; i <= 14; i += 5) { const l = new THREE.PointLight(0xffd8a0, 4, 18); l.position.set(7, 5, i * 11); plain.add(l); }
  scene.add(plain);
}
const inside = () => { outside = false; city.group.visible = false; life.show(false); focus = null; unplain(); $('veil').classList.remove('on'); };

/* ---------------- people ---------------- */
const LOOKS = {
  malcolm: { height: 1.8, build: 'sturdy', skin: 0x5a3a28, top: 0x2e3440, jacket: 0x3b2f26, legs: 0x1d1f24, shoes: 0x141414, hair: 0x101010 },
  imani: { height: 1.66, build: 'lean', skin: 0x6b4430, top: 0x5a3a5a, jacket: 0x2a2a34, legs: 0x22222a, shoes: 0x1a1a1a, hair: 0x0c0c0c },
  gabriel: { height: 1.84, build: 'lanky', skin: 0x3f281c, top: 0x1c1c1c, jacket: 0x262019, legs: 0x16161a, shoes: 0x0d0d0d, hair: 0x080808 },
  holloway: { height: 1.7, build: 'sturdy', skin: 0x5a3727, top: 0xb8b4ac, jacket: 0x3a3f4a, legs: 0x23252b, shoes: 0x141414, hair: 0x2a2a2a },
  evelyn: { height: 1.6, build: 'lean', skin: 0x4a2e22, top: 0x5a1e2a, jacket: 0x3a1420, legs: 0x2a1418, shoes: 0x1a1210, hair: 0xd0ccc4 },
  isaiah: { height: 1.76, build: 'lean', skin: 0x7a5038, top: 0x3a4a3a, jacket: 0x2a3a2a, legs: 0x1f242a, shoes: 0x161616, hair: 0x0d0d0d },
  mother: { height: 1.62, build: 'lean', skin: 0x5a3a28, top: 0x9a8a78, jacket: 0x6a5a4a, legs: 0x3a3030, shoes: 0x2a2020, hair: 0x9a9a9a },
  passer: { height: 1.74, build: 'lean', skin: 0x5a3727, top: 0x3a3a4a, jacket: 0x2a2a34, legs: 0x22222a, hair: 0x101010 },
};
const crowd = []; // everyone who should breathe and walk this frame
function person(look, over = {}) { const h = buildHuman({ ...LOOKS[look], ...over }); h.userData.speed = 0; h.userData.a = h.rotation.y; return h; }
always((dt) => { for (const h of crowd) if (h.parent) animateHuman(h, dt, h.userData.speed || 0, h.userData.stress || 0); });
function ghost(h, color = 0x0a0a10, o = 0.86) { const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, depthWrite: false }); const go = () => h.traverse((q) => { if (q.isMesh) q.material = m; }); go(); h.userData.humanReady?.then?.(go); return m; }
const face = (h, x, z) => { h.rotation.y = Math.atan2(x - h.position.x, z - h.position.z); };

/* ---------------- shared props ---------------- */
const std = (color, r = 0.8, m = 0.05, e = {}) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: m, ...e });
const box = (w, h, d, mat, x, y, z, to) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); to?.add(m); return m; };
function label(text, h = 0.35, bg = '#e8e0cc', fg = '#111') { const c = document.createElement('canvas'), k = c.getContext('2d'); k.font = '700 52px Georgia, serif'; c.width = Math.ceil(k.measureText(text).width) + 40; c.height = 80; k.fillStyle = bg; k.fillRect(0, 0, c.width, c.height); k.fillStyle = fg; k.font = '700 52px Georgia, serif'; k.textBaseline = 'middle'; k.fillText(text, 20, 42); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(h * c.width / c.height, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); return m; }
function room(w, d, h, wall, floor) { const g0 = new THREE.Group(); box(w, 0.1, d, std(floor, 0.7), 0, -0.05, 0, g0); box(w, 0.1, d, std(0x141216, 0.9), 0, h, 0, g0); for (const [x, z, sw, sd] of [[0, -d / 2, w, 0.2], [0, d / 2, w, 0.2], [-w / 2, 0, 0.2, d], [w / 2, 0, 0.2, d]]) box(sw, h, sd, std(wall, 0.9), x, h / 2, z, g0); return g0; }
const inRoom = (w, d) => (x, z) => Math.abs(x) < w / 2 - 0.5 && Math.abs(z) < d / 2 - 0.5;
function glowSpot(color = 0x9ad8ff, s = 0.8) { const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), G = k.createRadialGradient(32, 32, 0, 32, 32, 32); G.addColorStop(0, 'rgba(255,255,255,1)'); G.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = G; k.fillRect(0, 0, 64, 64); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.set(s, s, 1); return sp; }
function signal3(x, z, yaw = 0) { const g0 = new THREE.Group(); box(0.14, 4.2, 0.14, std(0x2a2e34, 0.4, 0.6), 0, 2.1, 0, g0); const head = box(0.4, 1.1, 0.35, std(0x1c1e22, 0.5), 0, 4.0, 0.2, g0); const lights = [0xff2222, 0xffb020, 0x22ff66].map((c, i) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0x222222 })); l.position.set(0, 4.32 - i * 0.32, 0.38); g0.add(l); l.userData.c = c; return l; }); g0.position.set(x, 0, z); g0.rotation.y = yaw; g0.userData.set = (i) => lights.forEach((l, k) => l.material.color.setHex(k === i ? l.userData.c : 0x222222)); g0.userData.set(2); return g0; }

/* ---------------- cameras: his camera notes, played as shots ---------------- */
let shotJob = null; always((dt) => shotJob?.(dt));
/** f(k) sets eye for k in 0..1 over secs; the player watches. */
async function shot(secs, f) { W.held = true; const was = g.mode; g.mode = null; const t0 = g.t; shotJob = () => f(Math.min(1, (g.t - t0) / secs)); await until(() => g.t - t0 >= secs); shotJob = null; g.mode = was; W.held = false; }
const ease = (k) => k * k * (3 - 2 * k);
const look = (x, y, z, tx, ty, tz) => { Object.assign(eye, { x, y, z }); eye.yaw = Math.atan2(-(tx - x), -(tz - z)); eye.pitch = Math.atan2(ty - y, Math.hypot(tx - x, tz - z)); };
function roll(a) { W.camera.rotation.z = a; } always(() => { if (Math.abs(tilt) > 1e-4) W.camera.rotation.z = tilt; }); let tilt = 0;

/** Scene headings show the way a film's slug line would, and the narrator stays quiet for them. */
async function slug(text) { const s = $('slug'); s.textContent = text; s.classList.remove('on'); void s.offsetWidth; s.classList.add('on'); await pause(STILL ? 0.5 : 2.4); }
/** Plays beats a..b of an act in his order. Lines are cards; stage directions are read; camera notes call cam(text). */
async function play(beats, cam = async () => {}, on = {}) {
  for (const b of beats) {
    if (b.k === 'place') { await (on.place?.(b.text)); await slug(b.text); }
    else if (b.k === 'camera') await cam(b.text);
    else if (b.k === 'line') { await on.before?.(b); await line(b.who, b.text); }
    else if (b.k === 'stage') { await on.stage?.(b.text); who = 'NARRATOR'; say(b.text, 5); const heard = speak(b.text, 'NARRATOR'); await Promise.race([heard, pause(Math.min(6, 1.4 + b.text.length / 22))]); }
    else if (b.k === 'title') await slug(b.text);
  }
}
const split = (act) => { const i = act.beats.findIndex((b) => b.k === 'cue' && /PLAYER CONTROL|ACTION SEQUENCE/.test(b.text)); if (i < 0) return { open: act.beats, cue: null, list: [], close: [] }; const after = act.beats.slice(i + 1), li = after.findIndex((b) => b.k === 'list'); return { open: act.beats.slice(0, i), cue: act.beats[i], list: li >= 0 ? after[li].items : [], pre: li >= 0 ? after.slice(0, li) : [], close: li >= 0 ? after.slice(li + 1) : after }; };
/** The objectives, from his list, ticked off as they happen. */
function tasks(items) { const ul = $('tasks'); ul.replaceChildren(...items.map((t) => { const li = document.createElement('li'); li.textContent = t; return li; })); ul.hidden = !items.length; let i = 0; const next = () => { ul.children[i]?.classList.add('done'); i++; ul.children[i]?.classList.add('now'); goal(items[i] || ''); }; ul.children[0]?.classList.add('now'); goal(items[0] || ''); return next; }
const cueCard = async (text) => { const c = $('cue'); c.textContent = text; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); snd.hit(70, 0.2, 1.2); await pause(STILL ? 0.4 : 1.6); };
/** Where the story wants you next (the tests walk there). */
const aim = (x, z) => { if (globalThis.crossroads) globalThis.crossroads.target = x == null ? null : { x, z }; };
const near = (o, r) => Math.hypot(o.x - eye.x, o.z - eye.z) < r;
const meter = (v, txt = '') => { const m = $('meter'); m.hidden = v == null; if (v != null) { m.firstChild.style.transform = `scaleX(${v})`; m.lastChild.textContent = txt; } };

/* ---------------- ACT I — Dead Air ---------------- */
function studioSet(late = false) {
  const g0 = room(10, 8, 3.2, 0x2a2430, 0x3a2a22); const desk = box(3.2, 0.9, 1.1, std(0x2a1d14, 0.6), 0, 0.45, -1.2, g0);
  g0.add(buildStudioConsole(THREE, consoleTier(LOW, new URLSearchParams(location.search).get('quality')))); const leds = []; for (let i = 0; i < 16; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.06), new THREE.MeshBasicMaterial({ color: 0x1a3a1a })); l.position.set(-1 + i * 0.133, 1.04, -1.05); g0.add(l); leds.push(l); }
  box(0.05, 0.4, 0.05, std(0x111111, 0.3, 0.8), -0.4, 1.2, -1.4, g0); box(0.12, 0.18, 0.12, std(0x222222, 0.3, 0.7), -0.4, 1.45, -1.35, g0); // the microphone
  const onair = label('ON AIR', 0.4, '#6a0a0a', '#ffdada'); onair.position.set(0, 2.6, -3.85); g0.add(onair);
  const clock = new THREE.Group(); clock.position.set(2.6, 2.3, -3.88); g0.add(clock); clock.add(new THREE.Mesh(new THREE.CircleGeometry(0.35, 32), std(0xe8e4d8, 0.5))); const hand = box(0.02, 0.3, 0.01, std(0x111111), 0, 0.15, 0.01); const hp = new THREE.Group(); hp.add(hand); hp.position.z = 0.01; clock.add(hp);
  const phone = box(0.25, 0.08, 0.18, std(0x7a1414, 0.5), 1.2, 0.95, -1.0, g0); const { reel, support } = buildStudioReel(THREE, consoleTier(LOW, new URLSearchParams(location.search).get('quality'))); g0.add(support, reel); box(1.2, 1.8, 0.4, std(0x3a2a1e, 0.8), -3.6, 0.9, -3.4, g0); // tape shelf
  box(0.9, 0.1, 0.6, std(0x2a1d14), 3.6, 0.8, 1.8, g0); const door = box(1.1, 2.2, 0.1, std(0x3a2416, 0.6), 4.9, 1.1, 2.6, g0); door.rotation.y = Math.PI / 2;
  const lamp = new THREE.PointLight(0xffc890, 16, 16, 1.2); lamp.position.set(0, 2.9, 0.5); g0.add(lamp); g0.add(new THREE.AmbientLight(0x6a5a70, 0.8)); const red = new THREE.PointLight(0xff3a3a, 1.2, 6); red.position.set(0, 2.6, -3.4); g0.add(red);
  const malcolm = person('malcolm'), imani = person('imani'); at(malcolm, -0.4, 0, -0.5, Math.PI); at(imani, 0.9, 0, -0.5, Math.PI); crowd.push(malcolm, imani); g0.add(malcolm, imani);
  g0.userData = { leds, hp, clock, phone, reel, door, malcolm, imani, lamp }; return g0;
}
async function act1(A) {
  const P = split(A); weather(NIGHT); rain.visible = true;
  const s = await arrive(C.PLACES.studio);
  await play(P.open.slice(0, 4), async () => { const top = { x: s.x, z: s.z }; await shot(STILL ? 1 : 7, (k) => { const e = ease(k); look(top.x - 60 + e * 55, 160 - e * 158.3, top.z + 80 - e * 75, top.x, 0, top.z - 30 + e * 25); }); }); // aerial descent toward 19th Street, into a street-level track
  inside(); const S = studioSet(); stage(S); stand(0.2, 2.6, 0); rain.visible = false; let clockGo = true, lit = false;
  always((dt) => { if (clockGo && S.parent) S.userData.hp.rotation.z -= dt * 0.6; if (S.parent) S.userData.leds.forEach((l, i) => l.material.color.setHex(lit || Math.sin(g.t * 6 + i) > 0.6 ? 0x5aff6a : 0x1a3a1a)); });
  await play(P.open.slice(4), async (cam) => { if (/Extreme close-up/.test(cam)) { lit = true; snd.hit(220, 0.3, 1.4, 'square'); await shot(STILL ? 1 : 3, (k) => look(0, 1.6 - k * 0.4, 0.6 - k * 1.1, 0, 0.98, -1.2)); stand(0.2, 2.6, 0); } }, { stage: async (t) => { if (/telephone rings/.test(t)) for (let i = 0; i < 3; i++) snd.hit(880, 0.12, 0.25, 'square'); if (/clock stops/.test(t)) clockGo = false; } });
  await cueCard(P.cue.text); const next = tasks(P.list); g.mode = walkable(inRoom(10, 8));
  const found = [['The soundboard', 0, -0.4], ['The tape shelf', -3.4, -2.6]]; for (const [n, x, z] of found) { await touch('Search ' + n.toLowerCase(), x, z, 1.6); say(n === 'The tape shelf' ? 'One reel has no label. It is warm.' : 'Every channel still reads hot.', 4); }
  next(); await touch('Take the unlabeled reel', -3.6, -2.6, 1.6); S.userData.reel.visible = false; say('The recording. Somebody wanted it found.', 4); snd.hit(300, 0.15, 0.6);
  next(); await touch('Out the door to 19th Street', 4.4, 2.6, 1.6);
  // into the Crossroads streets, after a moving shadow
  const st = await arrive(C.PLACES.studio); const shade = person('passer'); ghost(shade, 0x020204, 0.88); crowd.push(shade); stage(shade); const dir = { x: -Math.sin(st.along || 0), z: -Math.cos(st.along || 0) };
  let gone = 0; const sp = { x: st.x + dir.x * 12, z: st.z + dir.z * 12 }; at(shade, sp.x, 0, sp.z); g.mode = walkable((x, z) => !solid(x, z), { update(dt) { const d = Math.hypot(shade.position.x - eye.x, shade.position.z - eye.z); const go = d < 16 ? 1.9 : d > 30 ? 0 : 0.6; if (gone < 150) { shade.position.x += dir.x * go * dt * 1.4; shade.position.z += dir.z * go * dt * 1.4; gone += go * dt * 1.4; } shade.userData.speed = go; face(shade, shade.position.x + dir.x, shade.position.z + dir.z); if (d > 40) say('It\u2019s getting away. Keep it close.', 2); } });
  always(() => { if (shade.visible && gone < 150) aim(shade.position.x - dir.x * 6, shade.position.z - dir.z * 6); });
  await until(() => gone >= 150); shade.visible = false; next();
  // the handheld frequency detector
  const src = { x: shade.position.x + dir.x * 35, z: shade.position.z + dir.z * 35 }; let tickT = 0;
  g.mode = walkable((x, z) => !solid(x, z), { update(dt) { const d = Math.hypot(src.x - eye.x, src.z - eye.z), v = C.signal(d); meter(v, Math.round(d) + ' m · ' + (v > 0.6 ? 'LOUD' : v > 0.2 ? 'stronger' : 'faint')); tickT -= dt; if (tickT <= 0 && v > 0) { snd.hit(1200 + v * 900, 0.04 + v * 0.06, 0.05, 'square'); tickT = 1 / C.ticks(v); } } });
  aim(src.x, src.z); await until(() => Math.hypot(src.x - eye.x, src.z - eye.z) < 7); meter(null); aim(null);
  const sig = [0, 1, 2, 3].map((i) => signal3(src.x + Math.cos(i * Math.PI / 2) * 7, src.z + Math.sin(i * Math.PI / 2) * 7, i * Math.PI / 2)); stage(...sig); next();
  await play(P.close, async () => {}, { stage: async (t) => { if (/traffic signal/.test(t)) sig.forEach((q) => q.userData.set(0)); } }); await pause(1.5);
}

/* ---------------- ACT II — The Man in the Photograph ---------------- */
function photo(year, body, w = 0.8, h = 1.0, turned = false) { const c = document.createElement('canvas'); c.width = 160; c.height = 200; const k = c.getContext('2d'); k.fillStyle = '#d8ccb0'; k.fillRect(0, 0, 160, 200); k.fillStyle = '#6a5a44'; k.fillRect(10, 10, 140, 160); if (body) { k.fillStyle = '#2a2018'; k.beginPath(); k.ellipse(80, 75, 20, 25, 0, 0, 7); k.fill(); k.fillRect(52, 100, 56, 70); if (turned) { k.fillStyle = '#fff'; k.fillRect(70, 70, 6, 4); k.fillRect(84, 70, 6, 4); } else { k.fillStyle = '#d8ccb0'; k.fillRect(66, 70, 4, 3); } k.fillStyle = '#c8b8a0'; k.fillRect(88, 58, 10, 2); } k.fillStyle = '#2a2018'; k.font = '700 18px Georgia'; k.fillText(year, 56, 192); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); return m; }
async function act2(A) {
  const P = split(A); inside(); weather({ ...NIGHT, amb: 0.5, moon: 0.2, fog: 0x050507, thick: 0.05 });
  const L = 34, Wd = 7, G = room(Wd, L, 3.4, 0x3a3634, 0x2a2420); G.position.z = 0; const lamp = new THREE.PointLight(0xffe0b0, 6, 22, 1.3); lamp.position.set(0, 3, L / 2 - 3); G.add(lamp); G.add(new THREE.AmbientLight(0x2a2a34, 0.35));
  const photos = []; for (let i = 0; i < 44; i++) { const side = i % 2 ? 1 : -1, z = -L / 2 + 2 + Math.floor(i / 2) * 1.4, y = 1.2 + (i % 3) * 0.6; const p = photo(String(1920 + ((i * 7) % 60)), i % 4 !== 0); p.position.set(side * (Wd / 2 - 0.12), y, z); p.rotation.y = -side * Math.PI / 2; G.add(p); photos.push(p); }
  const key = photo('1956', true, 1.0, 1.3); key.position.set(0, 1.7, L / 2 - 0.12 - 9); const keyWall = box(2.4, 3, 0.2, std(0x3a3634), 0, 1.5, L / 2 - 9 - 0.1, G); keyWall.position.z = L / 2 - 9 - 0.25; key.position.z = L / 2 - 9 - 0.13; key.rotation.y = Math.PI; G.add(key);
  const isaiah = person('isaiah'); at(isaiah, 0.8, 0, L / 2 - 4.5, Math.PI); crowd.push(isaiah); G.add(isaiah); stage(G); stand(-0.5, L / 2 - 1.5, 0);
  await play(P.open, async (cam) => { if (/Slow push/.test(cam)) { await shot(STILL ? 1 : 3.5, (k) => look(0, 1.7, L / 2 - 12 - (1 - ease(k)) * 3 + 0.0, 0, 1.7, L / 2 - 9 - 0.13)); key.material.map = photo('1956', true, 1, 1.3, true).material.map; snd.hit(90, 0.3, 2); await pause(1.2); } }, { stage: async (t) => { if (/doors slam/.test(t)) { snd.hit(60, 0.5, 0.8, 'square'); lamp.intensity = 0.05; } if (/Malcolm touches/.test(t)) {} } });
  await cueCard(P.cue.text); const next = tasks(P.list);
  // the figures: out of their frames, moving only when nobody is looking
  const gal = new C.Gallery(), figs = []; for (let i = 0; i < gal.figures; i++) { const f = person('passer'); ghost(f, 0x0c0b09, 0.92); const z = -L / 2 + 5 + i * 4.2; at(f, (i % 2 ? 1 : -1) * 2.2, 0, z); G.add(f); figs.push(f); f.userData.home = { x: f.position.x, z }; }
  isaiah.position.set(0, 0, -L / 2 + 1.6); face(isaiah, 0, 0); isaiah.userData.stress = 1;
  const flashL = new THREE.PointLight(0xffffff, 0, 30, 1.2); G.add(flashL);
  extra([{ label: 'Camera flash', show: 'F', key: 'KeyF', go: () => { if (gal.fire()) { flashL.position.set(eye.x, 1.7, eye.z); snd.hit(2400, 0.08, 0.15, 'square'); } } }]);
  const spots = [[2.9, -L / 2 + 8], [-2.9, -L / 2 + 15], [2.9, -L / 2 + 23]]; const glow = spots.map(([x, z]) => { const sp = glowSpot(0xffe6a8, 0.6); sp.position.set(x * 0.95, 1.4, z); G.add(sp); return sp; });
  let got = 0, rescued = false; const ok = inRoom(Wd, L);
  g.mode = walkable(ok, { update(dt) { gal.step(dt); flashL.intensity = gal.lit ? 40 * gal.flash : 0; meter(gal.charge, gal.charge >= 1 ? 'flash ready' : 'charging');
    for (const f of figs) { if (g.auto) break; const see = C.seen(eye.x, eye.z, eye.yaw, f.position.x, f.position.z, 0.62, gal.lit); if (!see) { const dx = eye.x - f.position.x, dz = eye.z - f.position.z, d = Math.hypot(dx, dz); f.position.x += dx / d * 2.6 * dt; f.position.z += dz / d * 2.6 * dt; face(f, eye.x, eye.z); f.userData.speed = 0; } if (Math.hypot(eye.x - f.position.x, eye.z - f.position.z) < 0.9) { gal.caught++; snd.hit(55, 0.4, 0.9); say('Cold hands on your collar. You are back at the doors.', 4); stand(0, L / 2 - 1.5, 0); for (const q of figs) at(q, q.userData.home.x, 0, q.userData.home.z); } }
    for (let i = 0; i < spots.length; i++) if (glow[i].visible && Math.hypot(eye.x - spots[i][0], eye.z - spots[i][1]) < 1.6) { glow[i].visible = false; got++; gal.left--; say('Photograph ' + got + ' of 3.', 3); snd.hit(500, 0.12, 0.4); if (got === 1 || got === 3) next(); }
    if (got === 3 && !rescued && Math.hypot(eye.x - isaiah.position.x, eye.z - isaiah.position.z) < 1.8) { rescued = true; gal.isaiah = true; isaiah.userData.stress = 0; isaiah.userData.speed = 1; say('Isaiah grabs your arm. \u201cGo. Go.\u201d', 3); next(); }
    if (rescued) { isaiah.position.x = lerp(isaiah.position.x, eye.x + 0.8, dt * 3); isaiah.position.z = lerp(isaiah.position.z, eye.z + 1, dt * 3); face(isaiah, eye.x, eye.z - 3); } } });
  aim(isaiah.position.x, isaiah.position.z + 1); always(() => { if (got < 3) { const i = glow.findIndex((q) => q.visible); if (i >= 0) aim(spots[i][0] * 0.85, spots[i][1]); } else if (!rescued) aim(isaiah.position.x, isaiah.position.z + 1); });
  await until(() => rescued); aim(null); const exit = box(1.6, 2.4, 0.1, new THREE.MeshBasicMaterial({ color: 0x9a1010 }), 0, 1.2, -L / 2 + 0.15, G); say('The rear exhibition corridor. Behind you.', 4);
  await touch('Through the rear exhibition corridor', 0, -L / 2 + 1, 1.8); gal.out = true; extra(); meter(null); next();
  await arrive(C.PLACES.gallery); const isa = person('isaiah'); crowd.push(isa); stage(isa); at(isa, eye.x - 1.2 * Math.sin(eye.yaw), 0, eye.z - 1.6 * Math.cos(eye.yaw)); face(isa, eye.x, eye.z);
  await play(P.close);
}

/* ---------------- ACT III — Echoes of 18th and Vine ---------------- */
let year1956 = false; const setYear = (on) => { year1956 = on; document.body.classList.toggle('y1956', on); weather(on ? { ...NIGHT, fog: 0x3a2c1a, lo: 0x5a4428, hi: 0x1a1208, amb: 2.2 } : NIGHT); };
async function act3(A) {
  const P = split(A); weather(NIGHT); const from = await arrive(C.PLACES.gallery), to = toM(C.PLACES.vine);
  const car = sedan(0x1a1e26), w = new Wheels({ x: from.x, z: from.z, yaw: Math.atan2(-(to.x - from.x), -(to.z - from.z)), top: 19, pull: 6, grip: 1.1 }); stage(car); focus = w; g.fresh = true;
  const radio = P.open.findIndex((b) => b.k === 'line'); let hood = true;
  g.mode = { update(dt) { const { go, steer } = W.held ? { go: -1, steer: 0 } : { go: (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0), steer: (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) - (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) }; const px = w.x, pz = w.z; w.step(dt, go, steer); if (solid(w.x, w.z)) { w.x = px; w.z = pz; w.v *= 0.3; } car.position.set(w.x, 0, w.z); car.rotation.y = w.yaw; car.userData.roll?.(w.v * dt); snd.motor(38 + w.v * 3.1, 0.05 + w.v * 0.0016, 0.01, 420);
    if (hood) { eye.x = w.x - Math.sin(w.yaw) * 0.6; eye.z = w.z - Math.cos(w.yaw) * 0.6; eye.y = 1.5; if (!g.look) eye.yaw = w.yaw; eye.pitch = -0.04; } else chase(w, 7, 2.6, dt);
    const d = Math.hypot(to.x - w.x, to.z - w.z), a = Math.atan2(-(to.x - w.x), -(to.z - w.z)); let rel = (a - w.yaw) % (2 * Math.PI); if (rel > Math.PI) rel -= 2 * Math.PI; if (rel < -Math.PI) rel += 2 * Math.PI; $('arrow').hidden = false; $('arrow').style.transform = `rotate(${-rel}rad)`; $('arrow').dataset.d = Math.round(d) + ' m to 18th and Vine'; }, use() { hood = !hood; } };
  extra([{ label: 'Camera', show: 'V', key: 'KeyV', go: () => { hood = !hood; } }]);
  await play(P.open.slice(0, 1)); say('Drive east to 18th and Vine. W to drive, A and D to steer.', 6); goal('Drive east to 18th and Vine');
  await pause(4); await play(P.open.slice(1, radio + 1)); // the dashboard radio, and his announcer
  if (g.auto) { w.x = to.x + 30; w.z = to.z + 30; } await until(() => Math.hypot(to.x - w.x, to.z - w.z) < 45); $('arrow').hidden = true; extra();
  // Hood-mounted driving camera, followed by a wide shot of the historic district; for several seconds, 1956
  await play(P.open.slice(radio + 1, P.open.findIndex((b) => b.k === 'place' && /JAZZ/.test(b.text))), async () => { await shot(STILL ? 1 : 4, (k) => look(w.x + 30 - k * 10, 18 - k * 8, w.z + 30, to.x, 2, to.z)); }, { stage: async (t) => { if (/transforms into a historical/.test(t)) setYear(true); } });
  await pause(STILL ? 0.5 : 3); setYear(false); focus = null;
  // INT. JAZZ CLUB
  inside(); const J = room(12, 10, 3.6, 0x3a1a14, 0x2a1810); const warm = new THREE.PointLight(0xffa860, 14, 18, 1.2); warm.position.set(0, 3, -1); J.add(warm); J.add(new THREE.AmbientLight(0x6a4a3a, 0.7)); const stageL = new THREE.SpotLight(0xffd8a0, 30, 14, 0.6, 0.5); stageL.position.set(0, 3.4, -2); stageL.target.position.set(0, 0, -4); J.add(stageL, stageL.target); box(1.2, 0.08, 1.2, std(0x2a1a10), 0, 0.75, -1.5, J); box(0.08, 0.75, 0.08, std(0x1a1010), 0, 0.37, -1.5, J); box(5, 0.5, 2.4, std(0x4a2a18), 0, 0.25, -4, J); const ev = person('evelyn'); at(ev, 0, 0, -2.2, 0); ev.userData.sit = true; crowd.push(ev); J.add(ev);
  const keyM = box(0.06, 0.02, 0.2, std(0xc8a040, 0.3, 0.9), 0.3, 0.8, -1.3, J); stage(J); setYear(true); stand(0, 2.5, 0);
  await play(P.open.slice(P.open.findIndex((b) => b.k === 'place' && /JAZZ/.test(b.text))), async () => {}, { stage: async (t) => { if (/brass key/.test(t)) { keyM.visible = false; $('key9').hidden = false; snd.hit(660, 0.1, 0.8); } } });
  setYear(false);
  // move between present-day and historical versions of the district, reconstructing a missing person's final memories
  await cueCard(P.cue.text); goal(P.list[0] || P.pre?.map((b) => b.text).join(' ')); for (const b of P.pre || []) { say(b.text, 6); await pause(2); }
  const base = await arrive(C.PLACES.vine), L = new C.Layers(); const marks = C.MEMORIES.map((m) => { const sp = glowSpot(m.layer === 1956 ? 0xffc070 : 0x8ad8ff, 1.1); sp.position.set(base.x + m.dx, 1.4, base.z + m.dz); return sp; }); stage(...marks);
  extra([{ label: 'Cross the years', show: 'Q', key: 'KeyQ', go: () => { setYear(L.flip() === 1956); snd.hit(180, 0.2, 1.1); } }]);
  for (const b of P.close) { say(b.text, 6); }
  g.mode = walkable((x, z) => !solid(x, z), { update() { C.MEMORIES.forEach((m, i) => { marks[i].visible = L.can(m); }); g.spots = C.MEMORIES.filter((m) => L.can(m)).map((m, i) => ({ label: m.label, x: base.x + m.dx, z: base.z + m.dz, r: 2.2, act: () => { if (L.take(m)) { say(m.label + '. Piece ' + L.pieces + ' of the hidden street map.', 5); $('map').hidden = false; $('map').dataset.n = L.pieces; snd.hit(420, 0.12, 0.7); } } })); $('hint').textContent = ''; } });
  goal('Cross the years (Q) and recover the four memories'); always(() => { if (!L.done && globalThis.crossroads && g.auto) { let m = C.MEMORIES.find((q) => L.can(q)); if (!m) { setYear(L.flip() === 1956); m = C.MEMORIES.find((q) => L.can(q)); } if (m) aim(base.x + m.dx, base.z + m.dz); } }); await until(() => L.done); aim(null); extra(); setYear(false); say('The hidden street map runs south, to Troost.', 5); await pause(3);
}

/* ---------------- ACT IV — G in Yo Troost ---------------- */
async function act4(A) {
  const P = split(A); weather(NIGHT); rain.visible = !!today?.rain; const s = await arrive(C.PLACES.troost31); const fwd = { x: -Math.sin(eye.yaw), z: -Math.cos(eye.yaw) };
  const G = person('gabriel'); crowd.push(G); const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 40), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.75, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; const lamp = new THREE.PointLight(0xffe0a8, 8, 16); 
  const gp = { x: s.x + fwd.x * 8, z: s.z + fwd.z * 8 }; at(G, gp.x, 0, gp.z); face(G, eye.x, eye.z); shadow.position.set(gp.x + fwd.x * 20, 0.04, gp.z + fwd.z * 20); shadow.rotation.z = Math.atan2(fwd.x, fwd.z); lamp.position.set(gp.x, 5, gp.z); stage(G, shadow, lamp);
  always(() => { if (lamp.parent) lamp.intensity = Math.random() > 0.93 ? 1 : 8; });
  const mal = person('malcolm');
  await play(P.open, async (cam) => { if (/Low-angle/.test(cam)) await shot(STILL ? 1 : 3.5, (k) => look(gp.x - fwd.x * 3, 0.5, gp.z - fwd.z * 3, gp.x, 1.9 + k * 0.2, gp.z)); }, { stage: async (t) => { if (/steps into the roadway/.test(t)) { G.userData.speed = 1; } if (/buildings on both sides change/.test(t)) { document.body.classList.add('other'); await pause(1.5); document.body.classList.remove('other'); } } });
  await cueCard(P.cue.text); for (const b of P.pre) say(b.text, 4);
  // For the first time, the player controls G. Malcolm walks with him.
  stand(G.position.x, G.position.z, eye.yaw); G.visible = false; at(mal, eye.x + 1, 0, eye.z + 1); crowd.push(mal); stage(mal, lamp);
  $('abil').replaceChildren(...P.list.map((t) => { const li = document.createElement('li'); li.textContent = t; return li; })); $('abil').hidden = false; document.body.classList.add('as-g');
  let sight = false; extra([{ label: 'G\u2019s sight', show: 'G', key: 'KeyG', go: () => { sight = !sight; document.body.classList.toggle('gsight', sight); } }, { label: 'Cross over', show: 'X', key: 'KeyX', go: () => crossTo?.() }]);
  let crossTo = null;
  for (const [i, d] of C.DISTURBANCES.entries()) {
    const p = toM(C.PLACES[d.at]); const mark = glowSpot(0xb070ff, 1.4); mark.position.set(p.x, 1.4, p.z); const falses = [0, 1, 2].map((k) => { const h = person('passer', { top: [0x4a3a2a, 0x2a3a4a, 0x3a2a3a][k] }); at(h, p.x + (k - 1) * 4, 0, p.z + 6); crowd.push(h); h.userData.false = k === 1; return h; }); stage(mal, mark, ...falses);
    goal(`Follow Troost south: ${C.PLACES[d.at].name}`); crossTo = async () => { await fade(async () => { const r = await arrive(C.PLACES[d.at]); stand(r.x + 6, r.z + 6, eye.yaw); }); say('You crossed through the other Kansas City. It\u2019s faster. It costs something.', 4); };
    g.mode = walkable((x, z) => !solid(x, z), { update(dt) { mark.visible = sight || near({ x: p.x, z: p.z }, 30); for (const h of falses) { h.traverse((q) => { if (q.isMesh && h.userData.false) q.material.emissive?.setHex(sight ? 0x5a0000 : 0x000000); }); } mal.position.x = lerp(mal.position.x, eye.x + 1.2, dt * 2); mal.position.z = lerp(mal.position.z, eye.z + 1.2, dt * 2); mal.userData.speed = 0.8; face(mal, eye.x, eye.z - 3); } });
    await touch('Enter the residual memory: ' + d.label, p.x, p.z, 3); say(d.label + '.', 5); snd.hit(140, 0.2, 1.5);
    const k = await ask('G', 'One of these folks ain\u2019t who they look like. Which one?', ['The one on the left', 'The one in the middle', 'The one on the right']); // GAME TEXT: G asks the player to detect the false version
    if (k === 1) { say('In G\u2019s sight the false one casts no shadow. It comes apart like smoke.', 5); falses[1].visible = false; } else say('G shakes his head. "Look again, with my eyes." The false one walks off laughing.', 5);
    if (i === 0) await play(P.close.filter((b) => b.k === 'line').slice(0, 0));
  }
  crossTo = null; extra(); document.body.classList.remove('gsight', 'as-g'); $('abil').hidden = true;
  await play(P.close, async () => {}, { before: async () => {}, stage: async (t) => { if (/deceased mother/.test(t) || /calls Malcolm/.test(t)) { const m = person('mother'); ghost(m, 0xb8c4d8, 0.4); at(m, eye.x - Math.sin(eye.yaw) * -6, 0, eye.z - Math.cos(eye.yaw) * -6); face(m, eye.x, eye.z); crowd.push(m); stage(mal, m); } } });
}

/* ---------------- ACT V — The Other Kansas City ---------------- */
const INCIDENTS = { crossroads: 'A gallery window shows tomorrow\u2019s rain', downtown: 'City Hall\u2019s clock runs backward for nine seconds', bottoms: 'Stockyard gates swing with no wind', market: 'A streetcar stops for a passenger no one can see', swblvd: 'A neon sign spells a name it never had', troost: 'Both sides of Troost show different weather', prospect: 'A porch light answers your footsteps', independence: 'A pharmacy sign flickers with a price from 1956', i70: 'Headlights come on in a lane that isn\u2019t paved' }; // GAME TEXT: one supernatural incident per district
async function act5(A) {
  const P = split(A); weather(today?.fog ? { ...NIGHT, thick: 0.03 } : NIGHT); rain.visible = !!today?.rain; const s = await arrive(C.DISTRICTS[1]);
  const sign = label('MALCOLM REED', 0.32, '#1a6a3a', '#ffffff'); sign.position.set(s.x + 3, 2.8, s.z - 3); const post = box(0.08, 2.8, 0.08, std(0x7b848d, 0.4, 0.7), s.x + 3, 1.4, s.z - 3); stage(sign, post); $('gps').hidden = false;
  await play(P.open, async (cam) => { if (/360-degree orbit/.test(cam)) { await shot(STILL ? 1 : 6, (k) => { const a = k * Math.PI * 2; look(s.x + Math.cos(a) * 9, 3, s.z + Math.sin(a) * 9, s.x, 1.6, s.z); }); document.body.classList.add('other'); await pause(1); document.body.classList.remove('other'); } }, { stage: async (t) => { if (/street sign/.test(t)) look(eye.x, 1.62, eye.z, sign.position.x, 2.8, sign.position.z); } });
  await cueCard(P.cue.text); const left = new Set(C.DISTRICTS.map((d) => d.id)), recs = [];
  goal('Travel the nine districts. Find the incident and the witness recording in each.'); for (const b of P.close.filter((q) => q.k === 'stage')) say(b.text, 6);
  const map = $('travel'); const draw = () => { map.replaceChildren(...C.DISTRICTS.map((d) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = (left.has(d.id) ? '' : '\u2713 ') + d.name; b.disabled = !left.has(d.id); b.onclick = () => go(d); return b; })); map.hidden = false; };
  let busy = false; async function go(d) { if (busy) return; busy = true; map.hidden = true; await fade(async () => { const r = await arrive(d); const sp = glowSpot(0xb070ff, 1.3); sp.position.set(r.x + 5, 1.4, r.z - 5); stage(sp); }); say(d.name + '. ' + INCIDENTS[d.id] + '.', 6); await touch('Record the witness: ' + INCIDENTS[d.id].toLowerCase(), eye.x + 5, eye.z - 5, 3); left.delete(d.id); recs.push(d.id); snd.hit(500, 0.1, 0.5); say('Recorded. ' + recs.length + ' of 9.', 3); busy = false; if (left.size) { draw(); } }
  g.mode = walkable((x, z) => !solid(x, z)); draw(); await until(() => left.size === 0 && !busy); map.hidden = true; $('gps').hidden = true;
  await play(P.close.filter((b) => b.k === 'line'));
}

/* ---------------- ACT VI — Everybody Knows Your Name ---------------- */
let wit = new C.Witnesses();
async function act6(A) {
  const P = split(A); weather(DAWN); const s = await arrive(C.PLACES.prospect); const fwd = { x: -Math.sin(eye.yaw), z: -Math.cos(eye.yaw) };
  const hol = person('holloway'); crowd.push(hol);
  await play(P.open, async (cam) => { if (/handheld/.test(cam)) { for (let i = 0; i < 40 && !STILL; i++) { tilt = Math.sin(i / 6) * 0.06 * (i / 40); await pause(0.05); } } }, { stage: async (t) => { if (/Holloway arrives/.test(t)) { at(hol, eye.x + fwd.x * 4, 0, eye.z + fwd.z * 4); face(hol, eye.x, eye.z); stage(hol); } if (/funeral/.test(t)) $('funeral').hidden = false; } });
  $('funeral').hidden = true; tilt = 0.04; await cueCard(P.cue.text); for (const b of P.pre) say(b.text, 5);
  const ws = C.WITNESSES.map((q, i) => { const h = person('passer', { top: [0x5a3a2a, 0x2a4a5a, 0x4a4a2a, 0x3a2a4a, 0x2a5a3a, 0x5a2a3a, 0x4a3a5a, 0x3a5a5a, 0x5a5a3a][i], height: 1.6 + (i % 4) * 0.07 }); const a = (i / 9) * Math.PI * 2; at(h, s.x + Math.cos(a) * (18 + (i % 3) * 8), 0, s.z + Math.sin(a) * (18 + (i % 3) * 8)); crowd.push(h); return h; });
  stage(hol, ...ws); g.mode = walkable((x, z) => !solid(x, z), { update() { ws.forEach((h) => face(h, eye.x, eye.z)); g.spots = ws.map((h, i) => wit.heard.has(i) ? null : { label: 'Hear ' + C.WITNESSES[i].who.toLowerCase(), x: h.position.x, z: h.position.z, r: 2.4, act: async () => { const k = await ask(C.WITNESSES[i].who, C.WITNESSES[i].memory, ['Keep this memory', 'Let it go']); wit.judge(i, k === 0); goal(`Witnesses: ${wit.heard.size} of 9`); } }).filter(Boolean); } });
  goal('Witnesses: 0 of 9 · some remember you true, some are trying to rewrite you'); await until(() => wit.done); tilt = 0;
  await play(P.close);
}

/* ---------------- ACT VII — The Voice Beneath the City ---------------- */
async function act7(A) {
  const P = split(A); inside(); weather({ ...UNDER, fog: 0x1a1810, thick: 0.03, amb: 0.8 });
  const K = room(24, 40, 6, 0x8a8270, 0x5a5448); const dim = new THREE.PointLight(0xfff0d0, 1.5, 40, 1.2); dim.position.set(0, 5, 0); K.add(dim); K.add(new THREE.AmbientLight(0x4a4436, 0.6));
  const radios = []; for (let i = 0; i < 120; i++) { const r = box(0.5, 0.32, 0.25, std([0x5a3a22, 0x3a3a3a, 0x7a5a3a][i % 3], 0.6, 0.3), -11.5 + (i % 4) * 0.3, 0.6 + Math.floor(i / 24) * 0.9, -18 + ((i / 4) % 6) * 6.5, K); r.position.x = (i % 2 ? 11.5 : -11.5); r.position.z = -18 + Math.floor(i / 2) % 60 * 0.6; radios.push(r); }
  const shape = new THREE.Mesh(new THREE.SphereGeometry(6, 18, 12), new THREE.MeshBasicMaterial({ color: 0x050505, transparent: true, opacity: 0.0 })); shape.position.set(0, 4, -24); K.add(shape);
  const breakers = [[-11, -10], [11, 0], [-11, 12]].map(([x, z]) => { const b = box(0.6, 1, 0.3, std(0x3a3a40, 0.5, 0.6), x, 1.4, z, K); return { b, x, z }; });
  stage(K); stand(0, 18, 0); let hum = 0;
  always((dt) => { if (!K.parent) return; hum += dt; radios.forEach((r, i) => { r.material.emissive?.setHex(Math.sin(hum * 3 + i) > 0.7 ? 0x2a1a00 : 0); }); });
  await play(P.open, async () => {}, { stage: async (t) => { if (/radios fall silent/.test(t)) snd.quiet(true); if (/massive shape/.test(t)) { snd.quiet(false); for (let i = 0; i < 30; i++) { shape.material.opacity = Math.min(0.85, i / 25); shape.position.x = Math.sin(i / 5) * 6; await pause(0.05); } } } });
  await cueCard(P.cue.text); const next = tasks(P.list), ch = new C.Chamber();
  const ok = inRoom(24, 40); g.mode = walkable(ok);
  for (const [i, q] of breakers.entries()) { await touch('Throw breaker ' + (i + 1) + ' of 3', q.x * 0.9, q.z, 2); ch.throwBreaker(i); dim.intensity = 1.5 + ch.power * 12; snd.hit(90, 0.3, 0.6, 'square'); }
  next(); $('dial').hidden = false; goal('Decode seven intercepted transmissions: tune ◀ ▶ onto each and hold'); extra([{ label: 'Tune down', show: '◀', key: 'KeyA', hold: true }, { label: 'Tune up', show: '▶', key: 'KeyD', hold: true }]);
  g.mode = { update(dt) { const d = ((keys.has('KeyD') || keys.has('ArrowRight')) ? 1 : 0) - ((keys.has('KeyA') || keys.has('ArrowLeft')) ? 1 : 0); if (ch.tune(d * dt * 2.4, dt) === 'decoded') { snd.hit(700, 0.15, 0.6); say('Transmission ' + ch.decoded + ' of 7 decoded.', 3); } const n = ch.ready ? 1 : C.Chamber.near(ch.dial, ch.target); $('dial').dataset.f = ch.dial.toFixed(1) + ' MHz · ' + ch.decoded + '/7'; $('dial').style.setProperty('--n', n); snd.motor(80 + n * 400, ch.ready ? 0 : 0.02 + n * 0.03, 0.03 * (1 - n), 900); } };
  if (g.auto) ch.decoded = 7; await until(() => ch.ready); extra(); $('dial').hidden = true; snd.motor(40, 0, 0, 300); next();
  // shifting limestone corridors, trapped memories, and the flood
  const walls = [0, 1, 2, 3].map((i) => box(10, 6, 0.6, std(0x9a9280, 0.95), (i % 2 ? 7 : -7), 3, 10 - i * 8, K)); const mems = [[-8, 6], [8, -2], [-8, -10]].map(([x, z]) => { const sp = glowSpot(0x8ad8ff, 1); sp.position.set(x, 1.4, z); K.add(sp); return { sp, x, z }; });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(24, 40), new THREE.MeshStandardMaterial({ color: 0x2a3a3a, roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.85 })); water.rotation.x = -Math.PI / 2; K.add(water); const door = box(2, 3, 0.2, new THREE.MeshBasicMaterial({ color: 0xffe6a8 }), 0, 1.5, -19.8, K);
  let saved = 0; const wallOK = (x, z) => ok(x, z) && !walls.some((w) => Math.abs(x - w.position.x) < 5.3 && Math.abs(z - w.position.z) < 0.6);
  g.mode = walkable(wallOK, { update(dt) { walls.forEach((w, i) => { w.position.x = (i % 2 ? 7 : -7) * Math.cos(g.t * 0.35 + i); }); for (const m of mems) if (m.sp.visible && Math.hypot(eye.x - m.x, eye.z - m.z) < 1.8) { m.sp.visible = false; saved++; ch.memories = saved; say('A trapped memory, freed. ' + saved + ' of 3.', 3); if (saved === 3) next(); }
    if (saved === 3) { ch.step(dt); water.position.y = ch.water * 6; if (ch.water > 0.05 && Math.floor(g.t) % 7 === 0) say('Groundwater. Get out.', 1); if (eye.y < water.position.y + 0.4 && !STILL) eye.y = 1.62; } meter(saved === 3 ? 1 - ch.water : null, saved === 3 ? 'air' : ''); if (ch.drowned) { ch.water = 0; ch.drowned = false; water.position.y = 0; stand(0, 16, Math.PI); say('The water takes the lights. You come up where you started. Again.', 5); } } });
  always(() => { if (saved < 3) { const m = mems.find((q) => q.sp.visible); if (m) aim(m.x, m.z); } }); await until(() => saved === 3); aim(null); goal('Escape as groundwater begins flooding the chamber'); await touch('Out through the far passage', 0, -18.5, 2.2); ch.out = true; meter(null); next();
  await play(P.close);
}

/* ---------------- ACT VIII — Midnight on Troost ---------------- */
let choice = null;
async function act8(A) {
  const P = split(A); weather({ ...NIGHT, amb: 0.5, moon: 0.4 }); night.value = 0; const s = await arrive(C.PLACES.troostMid, { quiet: true }); rain.visible = true;
  const fwd = { x: -Math.sin(eye.yaw), z: -Math.cos(eye.yaw) }, G = person('gabriel'), U2 = person('passer', { height: 2.6 }); ghost(U2, 0x050505, 0.8); crowd.push(G, U2);
  at(G, s.x + fwd.x * 6, 0, s.z + fwd.z * 6); face(G, eye.x, eye.z); at(U2, s.x + fwd.x * 10, 0, s.z + fwd.z * 10); face(U2, eye.x, eye.z); stage(G, U2);
  always(() => { if (U2.parent) U2.scale.setScalar(1 + 0.05 * Math.sin(g.t * 3)); });
  await play(P.open, async (cam) => { if (/circular tracking/.test(cam)) { const f0 = rain.userData.fall; rain.userData.fall = () => {}; await shot(STILL ? 1 : 7, (k) => { const a = k * Math.PI * 1.6, cx = (eye.x + G.position.x) / 2, cz = (eye.z + G.position.z) / 2; look(cx + Math.cos(a) * 7, 1.9, cz + Math.sin(a) * 7, cx, 1.6, cz); }); stand(s.x, s.z, Math.atan2(-fwd.x, -fwd.z)); rain.userData.fall = f0; } });
  const opts = P.open.filter((b) => b.k === 'choice').concat(P.close.filter((b) => b.k === 'choice')), all = A.beats.filter((b) => b.k === 'choice');
  const k = await ask('', A.beats.find((b) => b.k === 'stage' && /three choices/.test(b.text))?.text || 'The player is offered three choices:', all.map((c) => c.name + ': ' + c.text));
  choice = C.CHOICES[k]; try { localStorage.setItem(C.CHOICE, JSON.stringify(C.carry(choice, wit.self))); } catch { /* private window */ }
  const after = A.beats.slice(A.beats.lastIndexOf(all[all.length - 1]) + 1); await play(after); night.value = 1; rain.visible = false;
}

/* ---------------- ACT IX — Slaughterhowze 8, and the end credits ---------------- */
function estate() {
  const g0 = new THREE.Group(); const stone = std(0x5a5650, 0.8); for (const [x, h] of [[-14, 22], [0, 28], [14, 22]]) { box(8, h, 8, stone, x, h / 2, -30, g0); box(9, 1.2, 9, std(0x2a2826), x, h + 0.6, -30, g0); }
  box(36, 0.6, 10, std(0x3a2a1e, 0.7), 0, 0.3, -20, g0); // the waterfront porch
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(200, 120), std(0x0e1a22, 0.08, 0.5)); lake.rotation.x = -Math.PI / 2; lake.position.set(0, 0.05, 50); g0.add(lake);
  box(20, 6, 9, std(0x5a2a1a, 0.9), 40, 3, -10, g0); for (let i = 0; i < 3; i++) { const h = horse(); h.position.set(34 + i * 4, 0, -6); g0.add(h); }
  for (let i = 0; i < 2; i++) { const c = helicopter(); c.position.set(-40 - i * 14, 0, -4); g0.add(c); }
  const howard = buildHoward(); howard.position.set(0, 0.6, -17); howard.rotation.y = Math.PI; g0.add(howard); const fog = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: 0x8a8a9a, transparent: true, opacity: 0.18, depthWrite: false })); fog.rotation.x = -Math.PI / 2; fog.position.y = 2; g0.add(fog);
  const l = new THREE.PointLight(0xffd8a0, 5, 30); l.position.set(0, 5, -16); g0.add(l); g0.userData.howard = howard; return g0;
}
async function act9(A) {
  const P = { all: A.beats }; inside(); weather(NIGHT); const S = studioSet(true); stage(S); stand(0.2, 2.6, 0); S.userData.leds.forEach((l) => l.material.color.setHex(0x5aff6a));
  const cut = A.beats.findIndex((b) => b.k === 'cue' && /CUT TO:/.test(b.text)), black = A.beats.findIndex((b) => b.k === 'cue' && /CUT TO BLACK/.test(b.text));
  await play(A.beats.slice(0, cut));
  await cueCard('CUT TO:'); const E = estate(); await fade(async () => { stage(E); weather({ ...NIGHT, fog: 0x3a3a48, thick: 0.012 }); stand(6, -8, Math.PI * 0.85); });
  await play(A.beats.slice(cut + 1, black), async (cam) => { if (/Aerial pullback/.test(cam)) await shot(STILL ? 1 : 8, (k) => look(0, 4 + ease(k) * 70, -12 + ease(k) * 90, 0, 6, -24)); }, { before: async (b) => { if (/turns toward the camera/.test(b.text)) {} if (b.who === 'HOWARD') look(0, 2.1, -13.5, 0, 2.2, -17); } });
  $('veil').classList.add('on', 'black'); await cueCard('CUT TO BLACK.'); await play(A.beats.slice(black + 1), async () => {}, { stage: async (t) => { if (/goat screams/.test(t)) snd.hit(520, 0.35, 0.9, 'sawtooth'); if (/clicks off/.test(t)) snd.hit(90, 0.2, 0.08, 'square'); } });
  // CROSSROADS · Every street remembers something. · END CREDITS SCENE · TITLE REVEAL: G IN YO TROOST
  const F = BOOK.finale; $('title-card').hidden = false; $('title-card').querySelector('p').textContent = F.find((b) => b.k === 'title')?.text || BOOK.tagline; await pause(STILL ? 1 : 4); $('title-card').hidden = true; $('veil').classList.remove('on', 'black');
  const s = await arrive(C.PLACES.troostMid); const G = person('gabriel'); crowd.push(G); at(G, s.x, 0, s.z - 6); G.userData.speed = 0.7; stage(G);
  const fwd = { x: -Math.sin(eye.yaw), z: -Math.cos(eye.yaw) }; always((dt) => { if (G.parent && G.userData.speed) { G.position.x += fwd.x * dt * 1.2; G.position.z += fwd.z * dt * 1.2; face(G, G.position.x + fwd.x, G.position.z + fwd.z); } });
  W.held = true; shotJob = () => look(G.position.x - fwd.x * 5 + 1.5, 1.8, G.position.z - fwd.z * 5, G.position.x, 1.7, G.position.z);
  await play(F.filter((b) => b.k !== 'title'), async () => {}, { stage: async (t) => { if (/phone rings/.test(t)) for (let i = 0; i < 2; i++) snd.hit(1300, 0.08, 0.2, 'square'); } });
  shotJob = null; const reveal = F.find((b) => b.k === 'cue' && /TITLE REVEAL/.test(b.text)); if (reveal) await cueCard(reveal.text.replace('TITLE REVEAL: ', ''));
}

/* ---------------- start ---------------- */
const CH = ACTS.map((A, i) => async () => { $('act').textContent = 'Act ' + A.roman + ' \u2014 ' + A.title; $('tasks').hidden = true; goal(''); meter(null); aim(null); extra(); $('arrow').hidden = true; $('dial').hidden = true; $('travel').hidden = true; $('gps').hidden = true; tilt = 0; W.camera.rotation.z = 0; await [act1, act2, act3, act4, act5, act6, act7, act8, act9][i](A); });
CH.push(async () => { const c = (() => { try { return JSON.parse(localStorage.getItem(C.CHOICE)); } catch { return null; } })() || { choice: choice || 'remember', self: wit.self };
  const pick = ACTS[7].beats.find((b) => b.k === 'choice' && b.name.toLowerCase() === c.choice);
  ending({ title: BOOK.title, text: `You chose ${pick ? pick.name + ': ' + pick.text : c.choice}. ${c.self} of 9 memories Malcolm kept are his own. ` }, G0.memo, BOOK.tagline + ' Your choice carries into Slaughterhaus 8.'); });
const NAMES = ACTS.map((A) => 'Act ' + A.roman + ' \u2014 ' + A.title).concat(['The end']);
$('cast').replaceChildren(...BOOK.cast.map((c) => { const li = document.createElement('li'); li.innerHTML = '<b></b> <span></span>'; li.firstChild.textContent = c.name; li.lastChild.textContent = c.about; return li; }));
$('credit').textContent = KC_CREDIT;
const G0 = start({ key: C.SAVE, chapters: CH, names: NAMES, preview() { const m = toM(C.PLACES.studio); outside = true; city.group.visible = true; stand(m.x, m.z, 0.6); eye.y = 40; eye.pitch = -0.35; focus = { x: m.x, z: m.z }; } });
globalThis.crossroads = { g, eye, city, W, scene, get choice() { return choice; }, wit, C };
