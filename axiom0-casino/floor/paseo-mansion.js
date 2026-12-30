/**
 * HOWARD'S MANSION (Paseo). Three floors, two pools (the backyard pool and the rooftop pool on the east wing),
 * the kitchen where Howard makes pancakes, the nursery, and the indoor half court in the west wing.
 * Lose the street fight and this is where she ends up. Beat Howard to 7 one-on-one to take her home.
 * Howard has super skills (paseo-core HOWARD_SKILLS): quick hands, a real jumper, he barely bites on a crossover.
 * Every game you lose, Howard and her welcome another baby, and the nursery keeps every crib.
 * Howard keeps his mole on the right side of his face.
 */
import * as THREE from './three.module.js';
import { HOOPS, shotChance, shotPoints, releaseQuality, HOWARD_SKILLS, babyName, PANCAKE_LINES, HOOPS_LINES } from './paseo-core.js';
import { buildHuman, buildHoward, buildRunner, animateHuman } from './truth-ave-humans.js';
import { createKCSky } from './kc-sky.js';

const clamp = THREE.MathUtils.clamp;
const ct = (w, h, draw, rep = [1, 1]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t; };
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const box = (g, w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
const cyl = (g, r0, r1, h, m, x, y, z, seg = 16) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); c.position.set(x, y, z); c.castShadow = true; g.add(c); return c; };
const label = (text, w, h, color = '#ffd36b', bg = null) => { const t = ct(1024, Math.max(64, Math.round(1024 * h / w)), (x, W, H) => { if (bg) { x.fillStyle = bg; x.fillRect(0, 0, W, H); } x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; let sz = H * 0.7; x.font = `900 ${sz}px Georgia`; while (x.measureText(text).width > W * 0.92 && sz > 10) { sz -= 4; x.font = `900 ${sz}px Georgia`; } x.fillText(text, W / 2, H / 2); }); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: !bg, toneMapped: false, side: THREE.DoubleSide })); };
const her = () => buildHuman({ height: 1.68, build: 'lean', skin: 0x8a5a3c, top: 0x9f1239, jacket: 0x9f1239, legs: 0x9f1239, shoes: 0x111111, hair: 0x120d0a });

export function createMansion({ renderer, herName = 'Simone', loadSave, patchSave, paseoOf, keys, caption, onWin }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 1500);
  const hemi = new THREE.HemisphereLight(0xdbe8ff, 0x3a3020, 1.0), sun = new THREE.DirectionalLight(0xfff0d8, 2.2); sun.position.set(-60, 120, 80); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70 }); scene.add(hemi, sun);
  const sky = createKCSky(THREE, { scene, sun, hemi, chip: false });
  const marble = M(0xf1ede6, { roughness: 0.25 }), stone = M(0xe8e1d3, { roughness: 0.8 }), gold = M(0xd4a54a, { metalness: 0.9, roughness: 0.25 }), dark = M(0x15161b), glassM = new THREE.MeshPhysicalMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.22, roughness: 0.05 });
  const water = new THREE.MeshPhysicalMaterial({ color: 0x2aa3c9, roughness: 0.05, transmission: 0.25, transparent: true, opacity: 0.9, emissive: 0x0b4f6c, emissiveIntensity: 0.25 });
  const win = new THREE.MeshStandardMaterial({ color: 0x1b2430, emissive: 0xffd58a, emissiveIntensity: sky.state.night ? 0.9 : 0.05 });
  // ground, the circle drive, the Trans Am out front
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), M(0x35532a, { roughness: 1 })); lawn.rotation.x = -Math.PI / 2; lawn.receiveShadow = true; scene.add(lawn);
  const drive = new THREE.Mesh(new THREE.RingGeometry(9, 15, 48), M(0xb7ad9c, { roughness: 0.9 })); drive.rotation.x = -Math.PI / 2; drive.position.set(0, 0.02, 34); scene.add(drive);
  const fz = new THREE.Group(); fz.position.set(0, 0, 34); scene.add(fz); cyl(fz, 3, 3.3, 0.7, stone, 0, 0.35, 0, 32); cyl(fz, 2.7, 2.7, 0.1, water, 0, 0.66, 0, 32); cyl(fz, 0.4, 0.6, 2.6, gold, 0, 1.3, 0, 12);
  { const ta = new THREE.Group(); box(ta, 1.85, 0.62, 4.6, M(0x0b0b0e, { metalness: 0.7, roughness: 0.28 }), 0, 0.76, 0); box(ta, 1.66, 0.55, 1.9, M(0x0b1220, { metalness: 0.5 }), 0, 1.33, -0.25); box(ta, 0.5, 0.02, 1.8, gold, 0, 1.08, 1.1); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = cyl(ta, 0.36, 0.36, 0.28, M(0x111111), sx * 0.82, 0.36, sz * 1.45, 16); w.rotation.z = Math.PI / 2; } ta.position.set(-12, 0, 30); ta.rotation.y = 0.5; scene.add(ta); }
  // the house: three floors, columns, a balcony, wings
  const H3 = 13.5, house = new THREE.Group(); scene.add(house);
  box(house, 44, H3, 22, stone, 0, H3 / 2, 0); box(house, 46, 0.8, 24, M(0x2b2d33), 0, H3 + 0.4, 0);
  for (let f = 0; f < 3; f++) for (let k = 0; k < 9; k++) box(house, 2.2, 2.6, 0.2, win, -18 + k * 4.5, 1.9 + f * 4.5, 11.05);
  for (let k = 0; k < 6; k++) cyl(house, 0.45, 0.5, 9, marble, -10 + k * 4, 4.5, 13.2, 20); box(house, 24, 1, 5, marble, 0, 9.5, 12.6); for (let k = 0; k < 24; k++) cyl(house, 0.06, 0.06, 1, gold, -11.5 + k, 10.5, 15, 6);
  const nm = label("HOWARD'S", 10, 1.4, '#ffd36b'); nm.position.set(0, 12.4, 11.2); house.add(nm);
  // west wing: the gym itself (its walls and roof are built with the court below)
  box(house, 18, 9, 18, stone, 31, 4.5, -2); // east wing; rooftop pool on top
  // pool #1: the backyard
  const pool1 = new THREE.Mesh(new THREE.BoxGeometry(24, 0.2, 10), water); pool1.position.set(0, 0.1, -24); scene.add(pool1); for (const [w, d, x, z] of [[26, 1, 0, -18.5], [26, 1, 0, -29.5], [1, 12, -12.5, -24], [1, 12, 12.5, -24]]) box(scene, w, 0.4, d, marble, x, 0.2, z);
  for (let k = 0; k < 5; k++) { const l = new THREE.Group(); box(l, 0.9, 0.3, 2.1, M(0xffffff), 0, 0.45, 0); box(l, 0.9, 0.7, 0.2, M(0xffffff), 0, 0.75, -1); l.position.set(-10 + k * 5, 0, -16.5); l.rotation.y = Math.PI; scene.add(l); }
  for (let k = 0; k < 4; k++) { const pl = new THREE.PointLight(0x38bdf8, 14, 12, 1.6); pl.position.set(-9 + k * 6, 0.3, -24); scene.add(pl); }
  // pool #2: on the roof of the east wing, glass edge
  const pool2 = new THREE.Mesh(new THREE.BoxGeometry(14, 0.9, 10), water); pool2.position.set(31, 9.6, -2); scene.add(pool2); box(scene, 14.4, 1.4, 0.15, glassM, 31, 9.8, 3.1); box(scene, 14.4, 1.4, 0.15, glassM, 31, 9.8, -7.1);
  const nightGlow = new THREE.PointLight(0x38bdf8, 18, 16, 1.5); nightGlow.position.set(31, 10.5, -2); scene.add(nightGlow);

  /* ---- the kitchen (an interior set inside the main house) ---- */
  const K = new THREE.Group(); K.position.set(8, 0, -2); scene.add(K);
  box(K, 14, 0.1, 10, M(0x3b2a20, { roughness: 0.5 }), 0, 0.05, 0); for (const [w, h, d, x, y, z] of [[14, 4.4, 0.2, 0, 2.2, -5], [0.2, 4.4, 10, -7, 2.2, 0], [0.2, 4.4, 10, 7, 2.2, 0]]) box(K, w, h, d, M(0xf5f0e8), x, y, z);
  box(K, 4.2, 0.95, 1.6, dark, 0, 0.47, 0); box(K, 4.4, 0.08, 1.8, marble, 0, 0.98, 0); box(K, 12, 0.95, 0.8, dark, 0, 0.47, -4.5); box(K, 12, 0.06, 0.9, marble, 0, 0.98, -4.5); box(K, 1.4, 2.6, 0.8, M(0xc0c6cc, { metalness: 0.8 }), 5.6, 1.3, -4.5);
  const griddle = box(K, 1.4, 0.06, 0.6, M(0x222222, { metalness: 0.6 }), -1, 1.04, -4.4); void griddle;
  for (let k = 0; k < 3; k++) { const p = cyl(K, 0.02, 0.02, 1.2, gold, -1.5 + k * 1.5, 3.8, 0, 6); void p; const sh = cyl(K, 0.08, 0.3, 0.3, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd08a, emissiveIntensity: 1.2 }), -1.5 + k * 1.5, 3.1, 0, 16); void sh; }
  const kl = new THREE.PointLight(0xffe2b0, 30, 12, 1.5); kl.position.set(0, 3.4, 0); K.add(kl);
  const stack = new THREE.Group(); stack.position.set(0.8, 1.02, 0); K.add(stack); const cake = M(0xc98a3e, { roughness: 0.7 }); for (let k = 0; k < 6; k++) cyl(stack, 0.17, 0.17, 0.035, cake, 0, 0.03 + k * 0.038, 0, 20); cyl(stack, 0.22, 0.22, 0.012, M(0xffffff), 0, 0, 0, 24);
  const flip = cyl(K, 0.16, 0.16, 0.03, cake, -1, 1.1, -4.4, 20);
  const kH = buildHoward(); kH.position.set(-1, 0, -3.6); kH.rotation.y = Math.PI; K.add(kH);
  const kHer = her(); kHer.position.set(0.6, 0.2, 1.4); kHer.rotation.y = Math.PI; K.add(kHer); for (let k = 0; k < 3; k++) cyl(K, 0.2, 0.2, 0.75, gold, -1.2 + k * 1.2, 0.38, 1.3, 12);

  /* ---- the nursery: one crib per baby, with the name on it ---- */
  const N = new THREE.Group(); N.position.set(-8, 4.5, -2); scene.add(N);
  box(N, 14, 0.1, 10, M(0xe9dcc4), 0, 0.05, 0); for (const [w, h, d, x, y, z] of [[14, 4.2, 0.2, 0, 2.1, -5], [0.2, 4.2, 10, -7, 2.1, 0], [0.2, 4.2, 10, 7, 2.1, 0]]) box(N, w, h, d, M(0xdbeafe), x, y, z);
  const nl = new THREE.PointLight(0xfff1d0, 22, 14, 1.5); nl.position.set(0, 3.4, 0); N.add(nl);
  const cribs = new THREE.Group(); N.add(cribs);
  function buildCribs(n) {
    cribs.clear(); for (let i = 0; i < Math.min(n, 18); i++) { const c = new THREE.Group(), col = i % 6, row = Math.floor(i / 6), perRow = Math.min(6, n - row * 6); c.position.set((col - (perRow - 1) / 2) * 2.2, 0, -3.4 + row * 2.6); box(c, 1.4, 0.12, 0.8, M(0xffffff), 0, 0.55, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(c, 0.06, 1.0, 0.06, M(0xffffff), sx * 0.68, 0.5, sz * 0.37); for (let b = 0; b < 8; b++) box(c, 0.03, 0.45, 0.03, M(0xffffff), -0.6 + b * 0.17, 0.85, 0.37);
      const baby = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), M(0x8a5a3c)); baby.position.set(0, 0.72, 0); c.add(baby); const blanket = box(c, 0.6, 0.1, 0.5, M([0x93c5fd, 0xf9a8d4, 0xfde68a][i % 3]), 0.25, 0.66, 0); void blanket;
      const tag = label(babyName(i + 1), 1.3, 0.22, '#1f2937', '#fef3c7'); tag.position.set(0, 1.25, 0.39); c.add(tag); cribs.add(c); }
  }

  /* ---- the gym: the half court in the west wing ---- */
  const G = new THREE.Group(); G.position.set(-31, 0, -2); scene.add(G); // court-local: baseline z = 0 under the rim, top of the key z ≈ 9
  const floorT = ct(1024, 1024, (x, w, h) => { x.fillStyle = '#c8955a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 64; i++) { x.fillStyle = `rgba(${i % 2 ? '120,70,30' : '255,220,170'},.08)`; x.fillRect(i * 16, 0, 16, h); }
    const sx = w / 16, sz = h / 16, cx = w / 2; x.strokeStyle = '#f8fafc'; x.lineWidth = 6; x.strokeRect(4, 4, w - 8, h - 8);
    x.strokeStyle = '#7f1d1d'; x.fillStyle = 'rgba(127,29,29,.75)'; x.fillRect(cx - 2.45 * sx, 0, 4.9 * sx, 5.8 * sz); x.strokeStyle = '#f8fafc'; x.strokeRect(cx - 2.45 * sx, 0, 4.9 * sx, 5.8 * sz);
    x.beginPath(); x.arc(cx, 5.8 * sz, 1.8 * sx, 0, Math.PI); x.stroke(); x.beginPath(); x.arc(cx, HOOPS.rimZ * sz, HOOPS.arc * sx, 0.12, Math.PI - 0.12); x.stroke();
    x.save(); x.translate(cx, 11 * sz); x.fillStyle = 'rgba(17,24,39,.6)'; x.font = `900 ${sx * 1.6}px Georgia`; x.textAlign = 'center'; x.fillText('SECTION8', 0, 0); x.restore(); });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.32, metalness: 0.05 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.02, 8); fl.receiveShadow = true; G.add(fl);
  for (const [w, h, d, x, y, z] of [[16.4, 8, 0.3, 0, 4, -0.9], [0.3, 8, 18, -8.2, 4, 8], [0.3, 8, 18, 8.2, 4, 8]]) box(G, w, h, d, M(0x1f2937, { roughness: 0.8 }), x, y, z);
  box(G, 16.4, 8, 0.2, glassM, 0, 4, 17); // glass wall: the backyard pool beyond
  box(G, 17, 0.4, 18.4, stone, 0, 8.2, 8); for (const [w, d, x, z] of [[17, 0.6, 0, -0.9], [0.6, 18.4, -8.5, 8], [0.6, 18.4, 8.5, 8]]) box(G, w, 1.2, d, M(0x2b2d33), x, 8.9, z);
  box(G, 0.2, 3.6, 0.2, M(0x9ca3af, { metalness: 0.7 }), 0, 1.8, -0.5); box(G, 0.2, 0.2, 1.2, M(0x9ca3af, { metalness: 0.7 }), 0, 3.5, 0.1);
  const bb = box(G, 1.8, 1.05, 0.06, glassM, 0, 3.5, 0.75); void bb; box(G, 0.59, 0.45, 0.07, new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true }), 0, 3.3, 0.77);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.02, 8, 32), M(0xea580c, { metalness: 0.5 })); rim.rotation.x = Math.PI / 2; rim.position.set(0, HOOPS.rimY, HOOPS.rimZ); G.add(rim);
  // Original fictional gym: seat the rim to the backboard without changing its scoring aperture.
  // Board front z=.78; mount spans .77–.98, crossing the rear torus while leaving 10 mm to its inner edge.
  box(G, 0.12, 0.04, 0.21, rim.material, 0, HOOPS.rimY, 0.875).name = 'paseo-rim-mount';
  const net = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.14, 0.42, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true })); net.position.set(0, HOOPS.rimY - 0.21, HOOPS.rimZ); G.add(net);
  const banner = label('HOWARD · UNDEFEATED AT HOME', 9, 1.0, '#ffd36b', '#111827'); banner.position.set(0, 6.4, -0.7); G.add(banner);
  const board = label('HOME 0 · YOU 0', 5, 1.2, '#ef4444', '#0b0b0e'); board.position.set(-8.0, 5.2, 6); board.rotation.y = Math.PI / 2; G.add(board);
  for (const [x, z] of [[-5, 4], [5, 4], [-5, 12], [5, 12]]) { const l = new THREE.SpotLight(0xffffff, 280, 20, 0.8, 0.5, 1.2); l.position.set(x, 7.6, z); l.target.position.set(x, 0, z); G.add(l, l.target); }
  const bench = box(G, 5, 0.45, 0.7, M(0x7f1d1d), 7.2, 0.23, 9); bench.rotation.y = Math.PI / 2;
  const fan = her(); fan.position.set(7.2, 0.15, 9); fan.rotation.y = -Math.PI / 2; G.add(fan);
  // the ball
  const ballT = ct(256, 128, (x, w, h) => { x.fillStyle = '#d9581f'; x.fillRect(0, 0, w, h); x.strokeStyle = '#1b1b1b'; x.lineWidth = 3; for (const p of [0.25, 0.5, 0.75]) { x.beginPath(); x.moveTo(w * p, 0); x.lineTo(w * p, h); x.stroke(); } x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke(); });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 14), new THREE.MeshStandardMaterial({ map: ballT, roughness: 0.6 })); ball.castShadow = true; G.add(ball);
  const me = buildRunner('marcus'), hw = buildHoward(); G.add(me, hw);

  /* ---- the game ---- */
  const S = { phase: 'arrive', t: 0, you: 0, him: 0, poss: 'you', meter: 0, charging: false, frozen: 0, lagBuf: [], shot: null, dead: 0, lineT: 3, contestT: -9, stealT: 0, holdT: 0, hShootAt: 3, hTarget: new THREE.Vector2(), ended: false };
  const P = { me: new THREE.Vector2(0, 9), hw: new THREE.Vector2(0, 7.6) };
  const RIM = new THREE.Vector2(0, HOOPS.rimZ);
  const hud = document.createElement('div'); hud.className = 'pm-hud'; hud.hidden = true; hud.innerHTML = '<div class="pm-score"><b class="pm-him"></b><span>FIRST TO 7</span><b class="pm-you"></b></div><div class="pm-meter"><i></i><em></em></div><div class="pm-help"></div><div class="pm-touch"><button type="button" data-k="Space">SHOOT</button><button type="button" data-k="KeyQ">CROSS</button><button type="button" data-k="KeyJ">STEAL</button></div>';
  document.body.append(hud); const $q = (s) => hud.querySelector(s);
  const babies = () => paseoOf(loadSave()).babies;
  buildCribs(babies());
  // touch: left thumb moves, buttons shoot / cross / steal
  const touch = { id: null, x: 0, y: 0, mx: 0, mz: 0 };
  const onTS = (e) => { for (const t of e.changedTouches) if (t.clientX < innerWidth * 0.5 && touch.id === null) Object.assign(touch, { id: t.identifier, x: t.clientX, y: t.clientY }); };
  const onTM = (e) => { for (const t of e.changedTouches) if (t.identifier === touch.id) { touch.mx = clamp((t.clientX - touch.x) / 50, -1, 1); touch.mz = clamp((t.clientY - touch.y) / 50, -1, 1); } };
  const onTE = (e) => { for (const t of e.changedTouches) if (t.identifier === touch.id) Object.assign(touch, { id: null, mx: 0, mz: 0 }); };
  renderer.domElement.addEventListener('touchstart', onTS, { passive: true }); renderer.domElement.addEventListener('touchmove', onTM, { passive: true }); renderer.domElement.addEventListener('touchend', onTE, { passive: true });
  hud.querySelectorAll('.pm-touch button').forEach((b) => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); keyDown(b.dataset.k); }); b.addEventListener('pointerup', () => keyUp(b.dataset.k)); b.addEventListener('pointerleave', () => keyUp(b.dataset.k)); });
  const kd = (e) => { if (!e.repeat) keyDown(e.code); }, ku = (e) => keyUp(e.code); addEventListener('keydown', kd); addEventListener('keyup', ku);
  function keyDown(k) {
    if (S.phase !== 'game' || S.shot || S.dead > 0) return;
    if (k === 'Space' && S.poss === 'you') { S.charging = true; S.meter = 0; }
    if (k === 'Space' && S.poss === 'howard') S.contestT = S.t;
    if (k === 'KeyQ' && S.poss === 'you') { if (Math.random() < HOWARD_SKILLS.crossoverBite) { S.frozen = 0.6; caption('YOU', 'Crossover! He bit.', 1200); } else caption('HOWARD', 'I invented that move.', 1500); }
    if (k === 'KeyJ' && S.poss === 'howard' && P.me.distanceTo(P.hw) < 1.0) { if (Math.random() < 0.08) { caption('YOU', 'Pickpocket!', 1200); change('you', 0.8); } else caption('HOWARD', 'Hands to yourself.', 1100); }
  }
  function keyUp(k) { if (k === 'Space' && S.charging && S.poss === 'you') { S.charging = false; shoot('you', releaseQuality(S.meter)); } }
  function change(to, pause = 1.1) { S.poss = to; S.dead = pause; S.charging = false; S.meter = 0; S.shot = null; S.holdT = 0; S.hShootAt = 2.4 + Math.random() * 2.2; P.me.set(to === 'you' ? 0 : 0.4, to === 'you' ? 9 : 7.6); P.hw.set(to === 'you' ? 0 : 0, to === 'you' ? 7.6 : 9); S.lagBuf.length = 0; }
  function shoot(who, timing) {
    const shooter = who === 'you' ? P.me : P.hw, def = who === 'you' ? P.hw : P.me, dist = shooter.distanceTo(RIM), contest = def.distanceTo(shooter);
    // blocks: Howard's long arms, or your contest if you jumped on time
    if (who === 'you' && contest < 1.0 && Math.random() < HOWARD_SKILLS.block) { caption('HOWARD', 'Get that weak stuff out of my house!', 1800); change('howard'); return; }
    if (who === 'howard' && contest < 1.2 && S.t - S.contestT < 0.35 && Math.random() < 0.22) { caption('YOU', 'BLOCKED! In his own gym!', 1800); change('you'); return; }
    const p = shotChance({ dist, contest, timing, howard: who === 'howard' }), make = Math.random() < p, pts = shotPoints(dist);
    const from = new THREE.Vector3(shooter.x, 2.3, shooter.y), to = new THREE.Vector3(make ? 0 : (Math.random() - 0.5) * 0.5, HOOPS.rimY + (make ? 0 : 0.05), HOOPS.rimZ + (make ? 0 : (Math.random() - 0.5) * 0.4));
    S.shot = { who, from, to, t: 0, dur: 0.75 + dist * 0.045, make, pts, peak: 1.6 + dist * 0.18 };
  }
  function score() {
    const s = S.shot; if (s.make) { if (s.who === 'you') S.you += s.pts; else S.him += s.pts; caption(s.who === 'you' ? 'YOU' : 'HOWARD', s.who === 'you' ? (s.pts === 2 ? 'From DEEP.' : 'Bucket.') : HOOPS_LINES[Math.floor(Math.random() * HOOPS_LINES.length)], 1700); } else caption(s.who === 'you' ? 'YOU' : 'HOWARD', s.who === 'you' ? 'Rim out.' : 'Even my misses look good.', 1300);
    board.material.map.dispose(); const nb = label(`HOME ${S.him} · YOU ${S.you}`, 5, 1.2, '#ef4444', '#0b0b0e'); board.material.map = nb.material.map; board.material.needsUpdate = true;
    if (S.you >= HOOPS.toWin || S.him >= HOOPS.toWin) return end(S.you >= HOOPS.toWin);
    change(s.who === 'you' ? 'howard' : 'you');
  }
  function end(won) {
    S.phase = won ? 'won' : 'baby'; S.t = 0; hud.hidden = true;
    if (won) { caption('EZ', `${S.you}–${S.him}. You beat Howard on his own court. ${herName} grabs her coat.`, 4200); setTimeout(() => caption('HOWARD', 'Run it back next week. And bring better shoes.', 3000), 2600); setTimeout(() => onWin?.(), 5600); return; }
    const n = (patchSave((v) => { paseoOf(v).babies++; }), babies()); buildCribs(n);
    caption('EZ', `Howard wins ${S.him}–${S.you}. Howard & ${herName} welcome baby #${n}: ${babyName(n)}.`, 5200);
  }
  function startGame() { S.phase = 'game'; S.you = S.him = 0; change('you', 1.2); hud.hidden = false; board.material.map = label('HOME 0 · YOU 0', 5, 1.2, '#ef4444', '#0b0b0e').material.map; caption('HOWARD', 'Make it, take it? Nah. My house, alternating. First to 7. Check.', 3200); }

  // cinematic shots
  const shotsSeq = [{ id: 'arrive', dur: 6 }, { id: 'kitchen', dur: 7 }, { id: 'nursery', dur: 4.5 }];
  let shotIdx = 0;
  caption('EZ', `HOWARD'S MANSION. Three floors, two pools, a half court. ${herName}'s inside.`, 5200);
  function cine(dt) {
    let cur = shotsSeq[shotIdx];
    if (cur && cur.id === 'nursery' && !babies()) { shotIdx++; cur = shotsSeq[shotIdx]; }
    if (!cur) { S.t = 0; startGame(); return; }
    S.t += dt; const k = S.t / cur.dur;
    if (cur.id === 'arrive') { const a = -0.6 + k * 1.1; camera.position.set(Math.sin(a) * 60, 14 + k * 6, 34 + Math.cos(a) * 30); camera.lookAt(0, 6, 0); }
    if (cur.id === 'kitchen') { camera.position.set(8 + 3 - k * 2, 2.1, -2 + 4.2); camera.lookAt(7, 1.3, -6.2); if (S.t - dt <= 0.05) caption('HOWARD', PANCAKE_LINES[Math.floor(Math.random() * PANCAKE_LINES.length)], 3200); if (Math.abs(S.t - 3.4) < dt) caption(herName.toUpperCase(), 'He made chocolate chip…', 2200); }
    if (cur.id === 'nursery') { camera.position.set(-8, 6.6, 1.6); camera.lookAt(-8, 4.8, -3); if (S.t - dt <= 0.05) caption('EZ', `The nursery. ${babies()} crib${babies() > 1 ? 's' : ''} so far.`, 3000); }
    if (S.t >= cur.dur) { S.t = 0; shotIdx++; if (shotIdx >= shotsSeq.length) startGame(); }
  }
  // flip the pancake, all the time
  let flipT = 0;
  function update(dt) {
    sky.update(dt, camera); win.emissiveIntensity = sky.state.night ? 0.9 : 0.05; nightGlow.intensity = sky.state.night ? 18 : 4;
    flipT += dt; const fp = flipT % 2.2; flip.position.y = 1.1 + (fp < 0.6 ? Math.sin(fp / 0.6 * Math.PI) * 0.55 : 0); flip.rotation.x = fp < 0.6 ? fp / 0.6 * Math.PI * 2 : 0;
    animateHuman(kH, dt, 0, 0); kH.userData.rig.arms[1].sh.rotation.x = -0.9 - (fp < 0.6 ? 0.5 : 0); animateHuman(kHer, dt, 0, 0); animateHuman(fan, dt, 0, 0.3);
    if (S.phase === 'arrive') { cine(dt); }
    else if (S.phase === 'baby') { S.t += dt; camera.position.set(-8, 6.6, 1.6); camera.lookAt(-8, 4.8, -3); if (S.t > 5.4) { S.phase = 'game'; startGame(); } }
    else if (S.phase === 'won') { S.t += dt; camera.position.set(-31 + Math.sin(S.t * 0.3) * 6, 3, 10); camera.lookAt(-31, 1.5, 4); animateHuman(me, dt, 0, 0); }
    else game(dt);
    renderer.render(scene, camera);
  }
  const lag = (dt) => { S.lagBuf.push([S.t, P.me.x, P.me.y]); while (S.lagBuf.length > 2 && S.t - S.lagBuf[1][0] > HOWARD_SKILLS.react) S.lagBuf.shift(); return S.lagBuf[0] || [0, P.me.x, P.me.y]; };
  function game(dt) {
    S.t += dt; S.dead = Math.max(0, S.dead - dt); S.frozen = Math.max(0, S.frozen - dt);
    const mx = ((keys.has('KeyD') || keys.has('ArrowRight')) ? 1 : 0) - ((keys.has('KeyA') || keys.has('ArrowLeft')) ? 1 : 0) + touch.mx, mz = ((keys.has('KeyS') || keys.has('ArrowDown')) ? 1 : 0) - ((keys.has('KeyW') || keys.has('ArrowUp')) ? 1 : 0) + touch.mz;
    const sp = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 6.4 : 5) * (S.charging ? 0.3 : 1);
    if (!S.shot && S.dead <= 0) { P.me.x = clamp(P.me.x + mx * sp * dt, -7.5, 7.5); P.me.y = clamp(P.me.y + mz * sp * dt, 0.4, 13.5); }
    const hsp = 5 * HOWARD_SKILLS.speed;
    if (!S.shot && S.dead <= 0) {
      if (S.poss === 'you') { // Howard guards: between you and the rim, a beat late
        const [, lx, lz] = lag(dt); if (S.frozen <= 0) { const dx = RIM.x - lx, dz = RIM.y - lz, d = Math.hypot(dx, dz) || 1; const tx = lx + dx / d * 1.05, tz = lz + dz / d * 1.05; const ddx = tx - P.hw.x, ddz = tz - P.hw.y, dd = Math.hypot(ddx, ddz); if (dd > 0.02) { const st = Math.min(dd, hsp * dt); P.hw.x += ddx / dd * st; P.hw.y += ddz / dd * st; } }
        if (P.me.distanceTo(P.hw) < 0.9) { S.stealT += dt; if (S.stealT > 1) { S.stealT = 0; if (Math.random() < HOWARD_SKILLS.steal) { caption('HOWARD', 'Thank you very much.', 1400); change('howard'); } } }
        if (S.charging) S.meter = Math.min(1.15, S.meter + dt / 0.9);
        if (P.me.distanceTo(RIM) < 1.6 && !S.charging) shoot('you', 1); // you got to the rim: layup
      } else { // Howard's ball: jab, cross, step back, or go
        S.holdT += dt; if (S.holdT > 0.7 && Math.random() < dt * 1.6) S.hTarget.set(clamp(P.hw.x + (Math.random() - 0.5) * 5, -6, 6), clamp(P.hw.y + (Math.random() - 0.5) * 3, 5.5, 9.5));
        const off = Math.abs(P.me.x - P.hw.x) > 1.6 || P.me.y > P.hw.y + 0.6; const tgt = off ? RIM : S.hTarget; const ddx = tgt.x - P.hw.x, ddz = tgt.y - P.hw.y, dd = Math.hypot(ddx, ddz); if (dd > 0.05) { const st = Math.min(dd, hsp * 0.85 * dt); P.hw.x += ddx / dd * st; P.hw.y += ddz / dd * st; }
        if (P.hw.distanceTo(RIM) < 1.5 || S.holdT > S.hShootAt) { if (S.holdT > S.hShootAt && Math.random() < 0.5) caption('HOWARD', 'Step back…', 900); shoot('howard', 1); }
        if ((S.lineT -= dt) <= 0) { S.lineT = 6 + Math.random() * 4; caption('HOWARD', HOOPS_LINES[Math.floor(Math.random() * HOOPS_LINES.length)], 2200); }
      }
    }
    // the ball
    const handler = S.poss === 'you' ? P.me : P.hw;
    if (S.shot) { const s = S.shot; s.t += dt; const k = Math.min(1, s.t / s.dur); ball.position.lerpVectors(s.from, s.to, k); ball.position.y += Math.sin(k * Math.PI) * s.peak; if (k >= 1) { if (s.make) { ball.position.y -= 0.5; net.scale.y = 1.3; } score(); } }
    else { ball.position.set(handler.x + 0.35, Math.abs(Math.sin(S.t * 7)) * 0.9 + 0.12, handler.y - 0.2); }
    net.scale.y += (1 - net.scale.y) * Math.min(1, dt * 6);
    // bodies
    me.position.set(P.me.x, 0, P.me.y); hw.position.set(P.hw.x, 0, P.hw.y); me.rotation.y = Math.atan2(RIM.x - P.me.x, RIM.y - P.me.y) + Math.PI; hw.rotation.y = S.poss === 'you' ? Math.atan2(P.me.x - P.hw.x, P.me.y - P.hw.y) : Math.atan2(RIM.x - P.hw.x, RIM.y - P.hw.y) + Math.PI;
    me.rotation.y = Math.atan2(RIM.x - P.me.x, RIM.y - P.me.y); if (S.poss === 'howard') hw.rotation.y = Math.atan2(RIM.x - P.hw.x, RIM.y - P.hw.y);
    animateHuman(me, dt, Math.hypot(mx, mz) * sp, 0.3); animateHuman(hw, dt, 3, 0.2);
    if (S.charging || (S.shot && S.shot.who === 'you' && S.shot.t < 0.25)) { const r = me.userData.rig; r.arms[0].sh.rotation.x = r.arms[1].sh.rotation.x = -2.6; me.position.y = S.shot ? 0.45 : 0; }
    if (S.shot && S.shot.who === 'howard' && S.shot.t < 0.3) { const r = hw.userData.rig; r.arms[0].sh.rotation.x = r.arms[1].sh.rotation.x = -2.7; hw.position.y = 0.6; }
    if (S.t - S.contestT < 0.4) { const r = me.userData.rig; r.arms[0].sh.rotation.x = r.arms[1].sh.rotation.x = -2.9; me.position.y = 0.5 * Math.sin((S.t - S.contestT) / 0.4 * Math.PI); }
    const halo = hw.userData.howard?.halo; if (halo) halo.material.color.setHex(S.poss === 'howard' ? 0xffd36b : 0xd8b4fe);
    // camera behind you, looking at the rim
    const cx = -31 + P.me.x * 0.55, cz = -2 + P.me.y + 7.2; camera.position.lerp(new THREE.Vector3(cx, 4.1, cz), Math.min(1, dt * 5)); camera.lookAt(-31 + P.me.x * 0.25, 2.1, -2 + HOOPS.rimZ + 2.5);
    // HUD
    $q('.pm-him').textContent = `HOWARD ${S.him}`; $q('.pm-you').textContent = `YOU ${S.you}`;
    const m = $q('.pm-meter'); m.hidden = !(S.charging); $q('.pm-meter i').style.width = `${Math.min(100, S.meter * 100)}%`;
    $q('.pm-help').textContent = S.poss === 'you' ? 'YOUR BALL · WASD move · Shift burst · hold SPACE, release in the gold · Q crossover · get to the rim for a layup' : "HOWARD'S BALL · stay in front · SPACE to contest his shot · J to steal";
  }
  return {
    scene, camera, update,
    resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); },
    dispose() { removeEventListener('keydown', kd); removeEventListener('keyup', ku); renderer.domElement.removeEventListener('touchstart', onTS); renderer.domElement.removeEventListener('touchmove', onTM); renderer.domElement.removeEventListener('touchend', onTE); hud.remove(); sky.dispose(); },
    get state() { return S; }, P,
  };
}
