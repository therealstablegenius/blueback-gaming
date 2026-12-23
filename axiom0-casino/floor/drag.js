/** DRAG HOWARD AGAINST THE WORLD — the strip. The race itself is drag-core.js. */
import { place } from './bb-campaign.js';
import { THREE, has3D, board, boxes, LOW, STILL } from './walk-kit.js';
import * as D from './drag-core.js';
import { LiveLine } from './drag-live.js';
import { buildAero } from './aero-vehicles.js';
import { makeVehicle } from './kc-vehicles.js';
import { buildHoward, animateHuman } from './truth-ave-humans.js';
import { Crowd } from './kc-people.js';
const $ = (id) => document.getElementById(id), P = new URLSearchParams(location.search), rival = D.unpack(P.get('vs')); let save = {}; try { save = JSON.parse(localStorage.getItem('bb-drag') || '{}') || {}; } catch { save = {}; }
let rung = Math.max(0, Math.min(D.LADDER.length - 1, save.rung | 0)), mine = D.carById(save.car).id, best = save.best && typeof save.best === 'object' ? save.best : {}, mode = rival ? 'link' : 'ladder', race = null; const keep = () => { try { localStorage.setItem('bb-drag', JSON.stringify({ rung, car: mine, best, name: $('name').value.trim() })); } catch { /* not saved */ } };
if (!has3D()) { $('menu').remove(); throw Error('no WebGL2 here'); }
const R = new THREE.WebGLRenderer({ canvas: $('view'), antialias: !LOW }); R.setPixelRatio(Math.min(devicePixelRatio, LOW ? 1.25 : 1.75)); R.toneMapping = THREE.ACESFilmicToneMapping; if (!LOW) { R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; }
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(56, 1, 0.1, 900), SKY = [0x35485d, 0x536277, 0xa76c51, 0x647687, 0x202b42, 0x3e6a68, 0x9e7654, 0x202637]; scene.background = new THREE.Color(); scene.fog = new THREE.Fog(0, 110, 620);
const hemi = new THREE.HemisphereLight(0xd6e6f5, 0x5f5b52, 1.7), key = new THREE.DirectionalLight(0xffe6c4, 2.6); key.castShadow = !LOW; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -9, right: 9, top: 12, bottom: -12, far: 60 }); scene.add(hemi, key, key.target);
// Original, deterministic visual assets. No random calls into the race simulation.
function stripTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'), pixels = g.createImageData(512, 512);
  let seed = 0x46ad37c1;
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    const lane = ((x / 512 * 13 - 6.5 + 6.2) % 6.2 + 6.2) % 6.2 - 3.1;
    // Two darkened tire paths per lane, feathered rather than painted stripes.
    const rubber = Math.exp(-((Math.abs(lane) - .84) ** 2) / .12);
    const grain = (seed >>> 24) / 255, base = 66 + 15 * (grain - .5) - 18 * rubber;
    const i = (y * 512 + x) * 4;
    pixels.data[i] = base; pixels.data[i + 1] = base * .98; pixels.data[i + 2] = base * .95; pixels.data[i + 3] = 255;
  }
  g.putImageData(pixels, 0, 0);
  g.fillStyle = 'rgba(26,25,24,.32)'; g.fillRect(0, 0, 3, 512); g.fillRect(509, 0, 3, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 125); t.anisotropy = LOW ? 1 : 2;
  return t;
}
function facadeTexture() {
  // Repeatable 3 m facade bay: mullions, recessed glazing, sill, warm interior.
  const b = board(128, 128), g = b.g;
  g.fillStyle = '#6c7075'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#4b4e50'; g.fillRect(0, 0, 128, 5); g.fillRect(0, 123, 128, 5);
  g.fillStyle = '#333b43'; g.fillRect(13, 13, 102, 94);
  g.fillStyle = '#161e28'; g.fillRect(17, 17, 94, 86);
  const glass = g.createLinearGradient(0, 17, 0, 103);
  glass.addColorStop(0, '#6f8490'); glass.addColorStop(.42, '#354653'); glass.addColorStop(1, '#19232d');
  g.fillStyle = glass; g.fillRect(19, 19, 90, 82);
  g.fillStyle = '#3c474f'; g.fillRect(62, 17, 4, 86); g.fillRect(17, 66, 94, 4);
  g.fillStyle = '#96938a'; g.fillRect(11, 106, 106, 5);
  g.fillStyle = '#55595e'; g.fillRect(0, 0, 4, 128); g.fillRect(124, 0, 4, 128);
  b.t.wrapS = b.t.wrapT = THREE.RepeatWrapping; b.t.anisotropy = LOW ? 1 : 2;
  return b.t;
}
function skyline(material) {
  // One indexed draw, individually scaled bays at approximately human floor height.
  const positions = [], normals = [], uvs = [], colors = [], indices = [];
  const box = new THREE.BoxGeometry(1, 1, 1);
  const p = box.attributes.position, n = box.attributes.normal, uv = box.attributes.uv;
  for (let i = 0; i < 150; i++) {
    const h = 12 + (i * 53 % 60) * (i % 5 ? 1 : 2), w = 14 + i % 9, d = 13 + i % 7;
    const x = (i % 2 ? 1 : -1) * (46 + i * 37 % 120), z = -60 + i * 6.4;
    const base = positions.length / 3;
    const tint = new THREE.Color([0xb4a89b, 0x9daab2, 0x8f9296, 0xc3bdaf][i % 4]);
    for (let j = 0; j < p.count; j++) {
      positions.push(x + p.getX(j) * w, h * (.5 + p.getY(j)), z + p.getZ(j) * d);
      normals.push(n.getX(j), n.getY(j), n.getZ(j));
      // Roof/underside sample neutral wall texture; only vertical faces have windows.
      if (Math.abs(n.getY(j)) > .5) uvs.push(.04, .04);
      else uvs.push(uv.getX(j) * Math.max(2, Math.round((n.getX(j) ? d : w) / 3.4)), uv.getY(j) * Math.round(h / 3.2));
      colors.push(tint.r, tint.g, tint.b);
    }
    for (let j = 0; j < box.index.count; j++) indices.push(base + box.index.getX(j));
  }
  box.dispose();
  const geo = new THREE.BufferGeometry();
  for (const [name, data, count] of [['position', positions, 3], ['normal', normals, 3], ['uv', uvs, 2], ['color', colors, 3]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(data, count));
  geo.setIndex(indices); geo.computeBoundingSphere();
  return new THREE.Mesh(geo, material);
}
const std = (color, roughness = 0.9, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
{ const g = new THREE.Mesh(new THREE.PlaneGeometry(700, 1500), std(0x555856)); g.rotation.x = -Math.PI / 2; g.position.set(0, -0.03, 400); g.receiveShadow = true; const r = new THREE.Mesh(new THREE.PlaneGeometry(13, 1100), std(0xffffff, 0.88, { map: stripTexture() })); r.rotation.x = -Math.PI / 2; r.position.set(0, 0, 420); r.receiveShadow = true; scene.add(g, r);
  const lines = [], posts = [], glow = []; for (let z = 0; z < 800; z += 12) { lines.push([0, 0.012, z, 0.14, 0.01, 5], [-6.3, 0.012, z, 0.12, 0.01, 12], [6.3, 0.012, z, 0.12, 0.01, 12]); if (z % 48 === 0) for (const e of [-1, 1]) { posts.push([e * 9, 4, z, 0.16, 8, 0.16]); glow.push([e * 8.4, 8, z, 1.5, 0.14, 0.4]); } } for (const z of [0, D.QUARTER]) for (let i = 0; i < 14; i++) lines.push([-6.1 + i * 0.94, 0.016, z + (i % 2) * 0.5, 0.47, 0.01, 0.5]);
  for (const e of [-1, 1]) { posts.push([e * 7.2, 0.45, 380, 0.3, 0.9, 780]); for (let k = 0; k < 4; k++) posts.push([e * (12 + k * 1.1), 0.5 + k * 0.55, 60, 1.1, 0.5, 150]); posts.push([e * 7, 4, D.QUARTER, 0.4, 8, 0.4]); } posts.push([0, 7.8, D.QUARTER, 14.4, 0.7, 0.4]);
  scene.add(boxes(lines, new THREE.MeshBasicMaterial({ color: 0xe9e4d8 })), boxes(posts, std(0x676d6d, 0.7)), boxes(glow, new THREE.MeshBasicMaterial({ color: 0xffe9bd }))); }
const town = skyline(std(0xffffff, 0.78, { map: facadeTexture(), vertexColors: true, emissive: 0x212a33, emissiveIntensity: .16 })); scene.add(town);
const bill = board(1024, 200), sign = new THREE.Mesh(new THREE.PlaneGeometry(13.6, 2.65), new THREE.MeshBasicMaterial({ map: bill.t })); sign.position.set(0, 9.6, D.QUARTER - 0.3); sign.rotation.y = Math.PI; scene.add(sign);
place(scene, cam, [[1, 160], [-1, 215], [1, 285], [-1, 350]].map(([e, z], k) => ({ x: e * 13.5, z, yaw: Math.PI + e * 0.4, w: 8, up: 3.2, k, kind: k % 2 ? 'screen' : 'board', reach: 260 }))); // campaign boards beside the strip
// Static spectator batches have conservative bounds so the GPU need not draw
// grandstands already passed, or the near stands behind the race camera.
const N = LOW ? 40 : 150, folk = Array.from({ length: N }, (_, i) => ({ i, s: (i * 2654435761 + 3) >>> 0, e: i % 2 ? 1 : -1, k: (i >> 1) % 4, z: -8 + ((i * 61.8) % 140) }));
for (const e of [-1, 1]) for (let section = 0; section < 4; section++) {
  const batch = folk.filter(f => f.e === e && Math.floor((f.z + 8) / 35) === section);
  if (!batch.length) continue;
  const crowd = new Crowd(scene, batch.length);
  batch.forEach((f, i) => crowd.dress(i, f)); crowd.dressed(batch.length);
  batch.forEach((f, i) => crowd.place(i, f, f.e * (12 + f.k * 1.1), 0.75 + f.k * 0.55, f.z, -f.e * Math.PI / 2, f.i, 0));
  crowd.placed(); crowd.mesh.computeBoundingSphere();
  crowd.mesh.boundingSphere.radius += 0.6; // shader hair/body scaling and silhouette margin
  crowd.mesh.frustumCulled = true;
}
const howard = buildHoward(); { const h = howard.userData.howard; h.halo.visible = h.aura.visible = false; h.glow.intensity = 0; } scene.add(howard); // the starter, until he is the race
const carMesh = (id) => { const c = D.carById(id), m = c.model ? buildAero(c.model) : makeVehicle('coupe', 0x0b0b0e, 0xd4a54a); m.traverse((o) => { if (o.isMesh) o.castShadow = !o.material.transparent; }); scene.add(m); return m; }, toss = (m) => { scene.remove(m); m.traverse((o) => o.isMesh && o.geometry.dispose()); };
let au = null; const engine = () => { if (au) return au; const c = new AudioContext(), o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = o2.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g).connect(c.destination); o.start(); o2.start(); return (au = { c, o, o2, f, g }); };
const foe = () => (mode === 'live' ? { city: 'Live', who: live.foe?.name || 'Another racer', car: live.foe?.car, says: '' } : mode === 'link' ? { city: 'A friend\u2019s run', who: 'Their ' + D.carById(rival.car).name, car: rival.car, says: `${rival.time.toFixed(3)} seconds, ${rival.left.toFixed(3)} off the light.` } : mode === 'two' ? { city: 'Your own street', who: 'Player two', car: mine === 'orbiter' ? 'valkyrie' : 'orbiter', says: 'Loser washes the car.' } : D.LADDER[rung]);
function menu() { race && [race.a, race.b].forEach(toss); race = null; $('end').hidden = $('dash').hidden = $('btns').hidden = $('tree').hidden = true; $('menu').hidden = false; const o = foe(); $('who').textContent = `${mode === 'ladder' ? `Race ${rung + 1} of ${D.LADDER.length}. ` : ''}${o.city}: ${o.who}. \u201c${o.says}\u201d`; $('pick').replaceChildren(...D.CARS.filter((c) => c.id !== 'coupe').map((c) => { const b = document.createElement('button'); b.textContent = c.name + (best[c.id] ? ' · ' + best[c.id].toFixed(2) + ' s' : ''); b.setAttribute('aria-pressed', c.id === mine); b.addEventListener('click', () => { mine = c.id; keep(); menu(); }); return b; })); scenery(); }
function scenery() { const i = mode === 'ladder' ? rung : 0, c = new THREE.Color(SKY[i]); scene.background.copy(c); scene.fog.color.copy(c); town.material.color.setHex(0xd1d4d3).lerp(c, 0.13); const g = bill.g; g.fillStyle = '#120b1f'; g.fillRect(0, 0, 1024, 200); g.fillStyle = '#f5b942'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 104px Georgia, serif'; g.fillText(foe().city.toUpperCase(), 512, 106, 980); bill.t.needsUpdate = true; }
/* ---------------- live: a real person in the other lane ---------------- */
const live = { state: 'off', foe: null, wins: [0, 0], code: '' }, myName = () => $('name').value.trim(), invite = () => location.origin + '/drag?room=' + live.code;
$('name').value = typeof save.name === 'string' ? save.name.slice(0, 20) : '';
const line = new LiveLine(heard), hello = (t, more = {}) => ({ t, name: myName() || undefined, car: mine, ...more });
function standing(text, copy = false) { $('line').hidden = !text; $('line-t').textContent = text; $('line-copy').hidden = !copy; document.body.classList.toggle('waiting', !!text); }
function offLive(text = '') { live.state = 'off'; live.foe = null; mode = rival ? 'link' : 'ladder'; $('names').hidden = true; standing(''); if (text) { menu(); $('who').textContent = text; } }
async function goLive(t, more) { keep(); live.state = 'calling'; standing('Getting in line…'); try { await line.connect(); } catch { offLive(); $('who').textContent = 'The live strip didn\u2019t answer. Check your connection and try again.'; return; } if (live.state !== 'calling') return line.send({ t: 'cancel' }); line.send(hello(t, more)); }
function heard(m) {
  if (m.t === 'waiting') { live.state = 'waiting'; standing('In line. Run the ladder while you wait, and you\u2019ll be pulled out when somebody shows up.'); }
  else if (m.t === 'hosting') { live.state = 'waiting'; live.code = m.code; standing('Send your friend the invite. The race starts when they open it.', true); }
  else if (m.t === 'nocode') offLive('That invite has expired. Ask your friend for a new one, or find a racer.');
  else if (m.t === 'full') offLive('The live strip is full right now. Try again in a few minutes.');
  else if (m.t === 'dropped') offLive('A racer came up while you were away, so you lost your place in line.');
  else if (m.t === 'found') { live.state = 'found'; live.foe = m.foe; standing(''); line.ping(); line.send({ t: 'ready' }); clearTimeout(live.wait); live.wait = setTimeout(() => { if (live.state === 'found') { live.foe = null; goLive('find'); } }, 7000); }
  else if (m.t === 'race') { clearTimeout(live.wait); live.state = 'racing'; live.foe = m.foe; live.wins = m.wins; mode = 'live'; scenery(); standing(''); start(line.here(m.at)); }
  else if (m.t === 'e') race?.theirs?.hear(m.k, m.n);
  else if (m.t === 'late') { $('say').textContent = 'Slow connection. That press didn\u2019t count.'; if (race) race.sayT = 2; }
  else if (m.t === 'rematch') { if (live.state === 'over') { live.foe.car = m.car; $('shared').textContent = live.foe.name + ' wants to run it back.'; } }
  else if (m.t === 'result') { live.state = 'over'; live.wins = m.wins; if (race?.theirs) { race.result = m; finish(); } }
  else if (m.t === 'gone') { const name = m.name; if (live.state === 'racing') { live.state = 'left'; race.result = { how: 'win', left: true }; finish(); } else if (live.state === 'over') { live.state = 'left'; $('shared').textContent = name + ' left the strip.'; $('next').hidden = true; } else if (live.state === 'found') goLive('find'); }
  else if (m.t === 'down' && live.state !== 'off') offLive('The connection dropped, so you\u2019re out of the line.');
}
const tell = (e) => { if (e) line.send({ t: 'e', k: e.k, n: e.n }); return e; }, tick = (at = performance.now()) => (at - race.green) / 1000 * D.HZ;
$('find').addEventListener('click', () => goLive('find')); $('host').addEventListener('click', () => goLive('host')); $('line-x').addEventListener('click', () => { line.send({ t: 'cancel' }); offLive(); if (!race) menu(); });
$('line-copy').addEventListener('click', async () => { const url = invite(); try { if (LOW && navigator.share) await navigator.share({ title: 'Race me', text: 'Quarter mile. You and me.', url }); else { await navigator.clipboard.writeText(url); $('line-t').textContent = 'Copied. Send it, and keep this page open.'; } } catch (e) { if (e.name !== 'AbortError') $('line-t').textContent = url; } });
$('other').addEventListener('click', () => { live.foe = null; mode = rival ? 'link' : 'ladder'; $('names').hidden = true; menu(); goLive('find'); });

function start(green) {
  green = typeof green === 'number' ? green : null; const o = foe(); race && [race.a, race.b].forEach(toss); engine().c.resume(); $('menu').hidden = $('end').hidden = true; for (const k of ['dash', 'btns', 'tree']) $(k).hidden = false; $('tree').className = ''; const me = new D.Racer(D.carById(mine)), you = new D.Racer(D.carById(o.car));
  race = { me, you, a: carMesh(mine), b: carMesh(o.car), bot: mode === 'ladder' ? new D.Driver(you, o.skill, o.city.length) : null, t: -3.4 - Math.random() * 1.2, over: 0, him: o.who === 'Howard', shake: 0 }; if (mode === 'link') { you.left = rival.left; you.time = null; }
  if (green !== null) { const run = new D.Run(mine), theirs = new D.Run(o.car); Object.assign(race, { green, run, theirs, me: run.racer, bot: null, shown: 0, asked: 0, t: (performance.now() - green) / 1000 }); Object.defineProperty(race, 'you', { get: () => theirs.racer }); $('names').hidden = false; $('names').textContent = `${o.who}, left lane · ${live.wins[0]}\u2013${live.wins[1]}`; }
  $('say').textContent = race.him ? 'Nobody is holding the flag.' : green !== null ? 'Live against ' + o.who : ''; if (green !== null) race.sayT = 2.5;
}
const burst = () => { if (race?.run) tell(race.run.press('fire', tick())); else race?.me.fire(); };
const press = (r, at) => { if (!race || race.over || r.time !== null) return; if (race.run) { const go = r.left === null; if (go && tick(at) < D.EARLIEST) return; const e = tell(race.run.press(go ? 'go' : 'shift', tick(at))); if (!e) return; if (go) { if (e.n < 0) { $('tree').className = 'red'; $('say').textContent = 'Red light.'; race.sayT = 0; } } else { $('say').textContent = { perfect: 'Perfect shift', good: 'Good shift', early: 'Early shift', late: 'Late shift' }[e.took]; race.sayT = 0.8; } return; } if (r.left === null) { if (race.t < -1.6) return; r.go(race.t); if (race.t < 0 && r === race.me) { $('tree').className = 'red'; $('say').textContent = 'Red light.'; } return; } const q = r.shift(); if (q && r === race.me) { $('say').textContent = { perfect: 'Perfect shift', good: 'Good shift', early: 'Early shift', late: 'Late shift' }[q]; race.sayT = 0.8; } };
addEventListener('keydown', (e) => { if (e.repeat || !race || !$('end').hidden) return; if (e.code === 'Space') { e.preventDefault(); press(race.me, e.timeStamp); } else if (e.code === 'KeyB') burst(); else if (mode === 'two' && e.code === 'Enter') { e.preventDefault(); press(race.you); } else if (mode === 'two' && e.code === 'KeyP') race.you.fire(); });
$('b-go').addEventListener('pointerdown', (e) => { e.preventDefault(); race && press(race.me, e.timeStamp); }); $('b-burst').addEventListener('pointerdown', (e) => { e.preventDefault(); burst(); });
$('race').addEventListener('click', () => { if (mode === 'two' || mode === 'live') { mode = rival ? 'link' : 'ladder'; scenery(); } start(); }); $('two').addEventListener('click', () => { mode = 'two'; scenery(); start(); }); $('back').addEventListener('click', () => { if (mode === 'live') { line.send({ t: 'cancel' }); offLive(); } menu(); }); $('next').addEventListener('click', () => { if (mode === 'live') { line.send(hello('again')); $('next').disabled = true; $('shared').textContent = 'Waiting for ' + live.foe.name + '.'; return; } if (race?.won && mode === 'ladder') menu(); else start(); });
$('share').addEventListener('click', async () => { const url = location.origin + '/drag?vs=' + D.pack(race.me); try { await navigator.clipboard.writeText(url); $('shared').textContent = 'Copied. Whoever opens it races this exact run.'; } catch { $('shared').textContent = url; } });
function finishLive() {
  const { me } = race, r = race.result, a = r.me, b = r.foe, sec = (v) => v.toFixed(3) + ' s', light = (v) => (v.left < 0 ? 'red light by ' + sec(-v.left) : sec(v.left) + ' off the light'); race.done = true;
  if (a && a.left >= 0 && (!best[me.car.id] || a.time < best[me.car.id])) best[me.car.id] = a.time; keep(); const gap = a && b && a.left >= 0 && b.left >= 0 ? Math.abs(a.left + a.time - b.left - b.time) : 0;
  $('end-t').textContent = r.left ? live.foe.name + ' left. You win.' : r.how === 'tie' ? 'Dead heat.' : r.how === 'win' ? `You beat ${live.foe.name}${gap ? ' by ' + sec(gap) : ''}.` : a && a.left < 0 ? 'Red light. You lose.' : `${live.foe.name} wins${gap ? ' by ' + sec(gap) : ''}.`;
  $('end-b').textContent = r.left ? 'The race counts as yours.' : `You: ${a ? `${sec(a.time)} at ${a.trap} mph, ${light(a)}` : 'no run'}. ${live.foe.name}: ${b ? `${sec(b.time)} at ${b.trap} mph, ${light(b)}` : 'no run'}. Series: ${r.wins[0]}\u2013${r.wins[1]}.`;
  $('fact').textContent = D.FACTS[Math.floor(Math.random() * D.FACTS.length)]; $('next').textContent = 'Rematch'; $('next').disabled = false; $('next').hidden = !!r.left; $('other').hidden = false; $('share').hidden = true; $('shared').textContent = ''; $('end').hidden = false; $('btns').hidden = $('dash').hidden = $('tree').hidden = true; (r.left ? $('other') : $('next')).focus({ preventScroll: true });
}
function finish() {
  $('next').hidden = $('next').disabled = false; $('other').hidden = true; if (race.theirs) return finishLive();
  const { me, you } = race, w = D.result(me, you), o = foe(), red = me.left < 0; race.won = w === 'win'; if (!red && (!best[me.car.id] || me.time < best[me.car.id])) best[me.car.id] = me.time; const cleared = race.won && mode === 'ladder', last = rung === D.LADDER.length - 1;
  $('end-t').textContent = cleared && last ? 'You beat Howard.' : race.won ? 'You win.' : red ? 'Red light. You lose.' : race.him ? 'Howard never lifts.' : `${o.who} wins.`;
  $('end-b').textContent = `${me.time.toFixed(3)} s at ${Math.round(me.trap)} mph, ${red ? 'left ' + Math.abs(me.left).toFixed(3) + ' s early' : me.left.toFixed(3) + ' s off the light'}.${mode === 'link' ? ` Theirs: ${rival.time.toFixed(3)} s.` : you.time ? ` ${o.who}: ${you.time.toFixed(3)} s.` : ''}${cleared && last ? ' He gets out, hands you the flag and says, \u201cSomebody has to start the next one.\u201d' : ''}`;
  $('fact').textContent = D.FACTS[(mode === 'ladder' ? rung : Math.floor(me.time * 100)) % D.FACTS.length]; if (cleared) rung = last ? 0 : rung + 1; $('next').textContent = race.won && mode === 'ladder' ? (last ? 'Run the ladder again' : 'Next city') : 'Race again'; $('share').hidden = red; $('shared').textContent = ''; keep(); $('end').hidden = false; $('btns').hidden = $('dash').hidden = $('tree').hidden = true; $('next').focus({ preventScroll: true });
}
let last = performance.now(); const look = new THREE.Vector3(0, 1, 20), eye = new THREE.Vector3(-7, 2.6, -8);
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; const r = race; howard.visible = !r?.him; howard.position.set(0, 0, 7); howard.rotation.y = Math.PI; animateHuman(howard, STILL ? 0 : dt, 0, 0.1);
  if (r) {
    const was = r.t; r.t = r.run ? (now - r.green) / 1000 : r.t + dt; const lights = $('tree').children; [-1.5, -1, -0.5, 0].forEach((at, i) => lights[i].classList.toggle('on', r.t >= at && (i < 3 ? r.t < 0 : true))); if (r.t >= 0.9 && !$('tree').hidden && r.me.left >= 0) $('tree').hidden = r.t > 1.6; if (was < 0 && r.t >= 0 && !r.him) howard.userData.up = 1;
    if (!r.him && r.t > 0) howard.position.x = -7.9 * Math.min(1, r.t * 0.7) - 0; if (r.run) {
      const n = Math.floor(r.t * D.HZ); r.run.advance(n); r.theirs.advance(n); r.shown += (r.you.s - r.shown) * Math.min(1, dt * 14) + r.you.v * dt * 0.93; if (r.you.left === null) r.shown = 0; // a late press glides into place
      if (r.me.time !== null && !r.result && now - r.asked > 900) { r.asked = now; line.send({ t: 'done' }); } if (r.me.time !== null && !r.result && now - r.green > 1000 * (r.me.left + r.me.time) + 1500) $('say').textContent = 'You\u2019re in. Waiting on ' + live.foe.name + '.';
    } else if (r.t >= 0 || r.me.left !== null) { const n = 4; for (let i = 0; i < n; i++) { const t = r.t - dt + dt * (i + 1) / n; r.me.step(dt / n, t); if (mode === 'link') { r.you.s = D.ghostAt(rival, t); r.you.v = t > rival.left ? D.QUARTER / rival.time * 1.62 * Math.max(0, Math.min(1, (t - rival.left) / rival.time)) ** 0.62 : 0; if (r.you.time === null && r.you.s >= D.QUARTER) r.you.time = rival.time; } else { if (r.t >= 0) r.bot?.step(t); r.you.step(dt / n, t); } } }
    for (const [q, m, x] of [[r.me, r.a, -3.1], [r.you, r.b, 3.1]]) { m.position.set(x, 0, (q === r.you && r.run ? r.shown : q.s) - (m.userData.L || 4.6) / 2); m.userData.aero?.update(dt, { v: q.v, boost: q.burning, ridden: true, steer: 0 }); }
    const me = r.me, rpm = me.left === null ? 0.3 + Math.sin(now / 160) * 0.03 : me.rpm; $('needle').style.transform = `scaleX(${Math.min(1, rpm / 1.08)})`; $('needle').className = rpm > 1 ? 'over' : rpm > 0.86 ? 'hot' : ''; $('mph').textContent = Math.round(me.v * D.MPH) + ' mph'; $('gear').textContent = 'Gear ' + (me.gear + 1); $('burst').textContent = me.burning ? 'Thrusters firing' : me.burst > 0 ? 'Thrusters ready' : 'Thrusters spent'; $('b-go').textContent = me.left === null ? 'GO' : 'SHIFT';
    if (r.sayT > 0 && (r.sayT -= dt) <= 0) $('say').textContent = ''; if (r.t > 1.2 && $('say').textContent === 'Nobody is holding the flag.') $('say').textContent = ''; if (r.t > 12 && me.left === null && !r.run) press(me); if (r.run && r.t > 5 && me.left === null) { $('say').textContent = 'Green light. Go!'; r.sayT = 0.3; if (now - r.asked > 1000 && r.t > 10) { r.asked = now; line.send({ t: 'done' }); } }
    if (au) { au.o.frequency.value = 38 + rpm * 118; au.o2.frequency.value = 57 + rpm * 177; au.g.gain.value = r.over || !$('end').hidden ? au.g.gain.value * 0.94 : 0.025 + rpm * 0.035; au.f.frequency.value = 500 + rpm * 1500; }
    const z = me.s, tight = Math.min(1, z / 60), tall = innerWidth < innerHeight * 0.85; /* an upright phone needs room for both lanes */ eye.lerp(tall ? new THREE.Vector3(-0.6, 5, z - 21) : new THREE.Vector3(-3.1 - 4.4 * (1 - tight) - 0.6, 2.5 + (1 - tight) * 0.5, z - 9.5 - tight * 1.5), Math.min(1, dt * 7)); eye.z = Math.max(eye.z, z - (tall ? 27 : 17)); look.set(tall ? 0 : -1.6, tall ? 0.6 : 1.1, z + 9); key.position.set(-14, 22, z - 10); key.target.position.set(0, 0, z); const fov = 56 + (STILL ? 0 : Math.min(22, me.v * 0.21)); if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = fov; cam.updateProjectionMatrix(); }
    if (r.run && !r.result && me.left !== null) { const gap = Math.round((r.shown - me.s) * 3.281); $('names').textContent = `${live.foe.name}: ${gap ? Math.abs(gap) + ' ft ' + (gap > 0 ? 'ahead' : 'behind') : 'dead even'}`; }
    if (r.run) { /* the server calls it */ } else if (me.time !== null && r.you.time !== null || (me.time !== null && r.t - me.left - me.time > 2.2)) { r.over += dt; if (r.over > 1.1 && !r.done) { r.done = true; finish(); } }
  } else { eye.set(-6 + (STILL ? 0 : Math.sin(now / 4000) * 1.5), 2.3, -6); look.set(0, 1.5, 12); }
  cam.position.copy(eye); cam.lookAt(look); const pr = R.getPixelRatio(); if (cam.aspect !== innerWidth / innerHeight || R.domElement.width !== Math.floor(innerWidth * pr)) { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); R.setSize(innerWidth, innerHeight, false); } R.render(scene, cam); requestAnimationFrame(frame);
}
menu(); requestAnimationFrame(frame); { const c = /^[A-Z2-9]{5}$/i.exec(P.get('room') || ''); if (c) { live.state = 'invited'; $('who').textContent = 'You\u2019ve been challenged. Pick your ride, then accept.'; $('race').textContent = 'Accept the race'; $('race').addEventListener('click', (e) => { if (live.state !== 'invited') return; e.stopImmediatePropagation(); $('race').textContent = 'Race'; goLive('join', { code: c[0] }); }, { capture: true }); } }
window.Drag = { live, line, burst, get race() { return race; }, press, start, D, setRung(i) { rung = i; mode = 'ladder'; menu(); } };
