/** THE YARD COURT: the basketball court you get to from the Prison Block. Rules and flight are in court-3d-core.js. Free play; the score is only for you. */
import * as THREE from './three.module.js';
import { COURT as C, Ball, rimZ, boardZ, touch, SWEET } from './court-3d-core.js';
import { buildHuman, animateHuman } from './truth-ave-humans.js';
import { EventBus, AudioEngine } from './simkit-core.js'; // SimKit: the yard's events and its audio context ride the shared runtime
const bus = new EventBus(); // 'yard' events: { kind } for every bounce, rim, board, floor and score the game already calls
const audio = new AudioEngine(); // owns the AudioContext the yard's sounds are made on (see wake())
const $ = (id) => document.getElementById(id), phone = matchMedia('(pointer: coarse)').matches, low = new URLSearchParams(location.search).get('quality') === 'low', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x8fa9bf); scene.fog = new THREE.Fog(0x8fa9bf, 45, 120);
const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 220), renderer = new THREE.WebGLRenderer({ antialias: !low }); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = !low; renderer.shadowMap.type = THREE.PCFSoftShadowMap; $('court').append(renderer.domElement); renderer.domElement.setAttribute('aria-label', 'The court in 3D');
const M = (color, roughness = 0.8, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
const mesh = (geo, mat, x, y, z, parent = scene, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; }, box = (w, h, d, mat, x, y, z, p, c) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, p, c);
// Late afternoon sun over the wall, with a soft sky.
scene.add(new THREE.HemisphereLight(0xcfe2f5, 0x7a6a55, 1.15)); const sun = new THREE.DirectionalLight(0xffe2b8, 2.6); sun.position.set(15, 17, 9); sun.castShadow = !low; Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 18, bottom: -18, near: 1, far: 55 }); sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); sun.shadow.normalBias = 0.03; scene.add(sun);
{ // something for the metal, the glass and the varnish to reflect
  const w = 64, h = 32, a = new Float32Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, up = 1 - y / h, s = Math.exp(-(((x / w - 0.62) / 0.05) ** 2) - (((y / h - 0.28) / 0.08) ** 2)) * 14, k = up > 0.5 ? 1 : 0.35; a[i] = 0.5 * k + s; a[i + 1] = 0.62 * k + s * 0.85; a[i + 2] = 0.8 * k + s * 0.6; a[i + 3] = 1; }
  const t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.needsUpdate = true; scene.environment = t; scene.environmentIntensity = 0.55;
}
const seeded = (s) => () => { s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5 | 0; return ((s ^ (s >>> 14)) >>> 0) / 4294967296; };
const canvasMap = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
/** Maple boards and FIBA lines, 64 pixels a metre (40 on a phone), 1.5 m of apron all round. */
{
  const q = phone ? 40 : 64, W = C.W + 3, L = C.L + 3, X = (m) => (m + W / 2) * q, Z = (m) => (m + L / 2) * q, r = seeded(9);
  const floor = canvasMap(W * q, L * q, (g) => {
    for (let x = 0; x < W * q; x += q * 0.057) for (let z = -r() * 2 * q; z < L * q;) { const len = (0.6 + r() * 1.6) * q, t = r(); g.fillStyle = `rgb(${188 + t * 26},${138 + t * 24},${84 + t * 22})`; g.fillRect(x, z, q * 0.057 + 1, len); g.fillStyle = 'rgba(60,30,10,.22)'; g.fillRect(x, z, q * 0.057, 1); g.fillRect(x, z, 1, len); z += len; }
    g.fillStyle = 'rgba(28,48,92,.94)'; g.fillRect(0, 0, W * q, 1.45 * q); g.fillRect(0, L * q - 1.45 * q, W * q, 1.45 * q); g.fillRect(0, 0, 1.45 * q, L * q); g.fillRect(W * q - 1.45 * q, 0, 1.45 * q, L * q);
    g.strokeStyle = '#f8f6ef'; g.lineWidth = 0.05 * q; const line = (x1, z1, x2, z2) => { g.beginPath(); g.moveTo(X(x1), Z(z1)); g.lineTo(X(x2), Z(z2)); g.stroke(); }, arc = (x, z, rad, a, b) => { g.beginPath(); g.arc(X(x), Z(z), rad * q, a, b); g.stroke(); };
    for (const s of [-1, 1]) {
      const e = s * C.L / 2, rz = rimZ(s), k = e - s * C.KEY_L, kw = C.KEY_W / 2, bend = Math.sqrt(C.ARC ** 2 - C.CORNER ** 2); g.fillStyle = 'rgba(190,72,28,.8)'; g.fillRect(X(-kw), Z(Math.min(e, k)), C.KEY_W * q, C.KEY_L * q);
      g.strokeRect(X(-kw), Z(Math.min(e, k)), C.KEY_W * q, C.KEY_L * q); arc(0, k, C.CIRCLE, 0, Math.PI * 2); for (const x of [-C.CORNER, C.CORNER]) line(x, e, x, rz - s * bend); const a = Math.atan2(bend, C.CORNER); if (s > 0) arc(0, rz, C.ARC, Math.PI + a, Math.PI * 2 - a); else arc(0, rz, C.ARC, a, Math.PI - a); arc(0, rz, 1.25, s > 0 ? Math.PI : 0, s > 0 ? Math.PI * 2 : Math.PI);
      for (const d of [1.75, 2.6, 3.45, 4.3]) for (const x of [-1, 1]) line(x * kw, e - s * d, x * (kw + 0.12), e - s * d);
    }
    g.strokeRect(X(-C.W / 2), Z(-C.L / 2), C.W * q, C.L * q); line(-C.W / 2, 0, C.W / 2, 0); arc(0, 0, C.CIRCLE, 0, Math.PI * 2); g.fillStyle = '#1c305c'; g.font = `800 ${0.62 * q}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BLUEBACK', X(0), Z(-0.55), 3 * q); g.fillText('YARD', X(0), Z(0.6), 3 * q);
  });
  const deck = mesh(new THREE.PlaneGeometry(W, L), new THREE.MeshPhysicalMaterial({ map: floor, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.3 }), 0, 0, 0, scene, false); deck.rotation.x = -Math.PI / 2; deck.name = 'deck';
}
const speck = (a, b, n, seed) => { const t = canvasMap(256, 256, (g) => { const r = seeded(seed); g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; g.globalAlpha = 0.16; for (let i = 0; i < n; i++) g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
// The yard: concrete ground, block walls with wire on top, chain-link, benches.
{ const g = speck('#7d7c76', '#2f2e2b', 5000, 3); g.repeat.set(22, 22); const y = mesh(new THREE.PlaneGeometry(90, 90), M(0xffffff, 0.95, 0, { map: g }), 0, -0.02, 0, scene, false); y.rotation.x = -Math.PI / 2; }
// Original metric running bond: two 400 mm modules by four 200 mm courses per 0.8 m tile.
// 3 px across a joint = 9.375 mm. Paint opaque mortar and wrap each half-block with
// its own colour so the repeating tile has no artificial vertical colour seam.
const masonryTileM = 0.8;
const block = canvasMap(256, 256, (g) => {
  const r = seeded(5), inset = 1.5;
  g.fillStyle = '#858078'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) {
    const v = 150 + r() * 22, left = x * 128 + (y % 2) * 64;
    g.fillStyle = `rgb(${v},${v - 4},${v - 14})`;
    for (const shift of [-256, 0, 256]) g.fillRect(left + shift + inset, y * 64 + inset, 128 - 2 * inset, 64 - 2 * inset);
  }
}); block.wrapS = block.wrapT = THREE.RepeatWrapping;
const wallX = C.W / 2 + 6, wallZ = C.L / 2 + 6, wall = (len, x, z, ry) => { const t = block.clone(); t.repeat.set(len / masonryTileM, 5 / masonryTileM); t.needsUpdate = true; const w = box(len, 5, 0.3, M(0xffffff, 0.94, 0, { map: t }), x, 2.5, z); w.rotation.y = ry; const cap = box(len, 0.12, 0.42, M(0x77756e), x, 5.05, z); cap.rotation.y = ry; const wire = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.012, 4, 14), M(0xa9b0b5, 0.35, 0.9)), n = Math.round(len / 0.34), I = new THREE.InstancedMesh(wire.geometry, wire.material, n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { const a = -len / 2 + i * 0.34; o.position.set(x + Math.cos(ry) * a, 5.38, z - Math.sin(ry) * a); o.rotation.set(0, ry + Math.PI / 2 + 0.5, 0); o.updateMatrix(); I.setMatrixAt(i, o.matrix); } scene.add(I); };
wall(wallX * 2, 0, -wallZ, 0); wall(wallX * 2, 0, wallZ, 0); wall(wallZ * 2, -wallX, 0, Math.PI / 2); wall(wallZ * 2, wallX, 0, Math.PI / 2);
{ const link = canvasMap(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.strokeStyle = '#c3cacf'; g.lineWidth = 5; for (const [a, b, c, d] of [[0, 0, 64, 64], [64, 0, 0, 64]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } }); link.wrapS = link.wrapT = THREE.RepeatWrapping; const F = (len, x, z, ry) => { const t = link.clone(); t.repeat.set(len / 0.11, 3 / 0.11); t.needsUpdate = true; const f = mesh(new THREE.PlaneGeometry(len, 3), M(0xffffff, 0.4, 0.7, { map: t, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide }), x, 1.5, z, scene, false); f.rotation.y = ry; for (let a = -len / 2; a <= len / 2 + 0.01; a += len / Math.round(len / 3)) mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.1, 10), M(0x9aa3a9, 0.4, 0.8), x + Math.cos(ry) * a, 1.55, z - Math.sin(ry) * a); }; const x = C.W / 2 + 2.75, z = C.L / 2 + 2.75; F(2 * z, -x, 0, Math.PI / 2); F(2 * z, x, 0, Math.PI / 2); F(2 * x, 0, -z, 0); F(2 * x, 0, z, 0); }
for (const s of [-1, 1]) for (const z of [-7, 0, 7]) { box(0.4, 0.07, 3.6, M(0x7a5a38, 0.7), s * (C.W / 2 + 2.1), 0.46, z); for (const e of [-1.5, 1.5]) box(0.3, 0.44, 0.08, M(0x4b5257, 0.5, 0.6), s * (C.W / 2 + 2.1), 0.22, z + e); }
/** A basket: padded post, arm, glass with its white square, a breakaway ring with chain you can see move. */
const nets = {};
function basket(s) {
  const g = new THREE.Group(); scene.add(g); const steel = M(0x39424b, 0.42, 0.75), pad = M(0x1c305c, 0.7), rz = rimZ(s), bz = boardZ(s), back = s * (C.L / 2 + 1.1);
  // The top brace must seat inside the post, rather than hang above it. Retain the existing brace angles and glass/rim placement.
  const postHeight = 3.83;
  mesh(new THREE.CylinderGeometry(0.1, 0.12, postHeight, 18), steel, 0, postHeight / 2, back, g); mesh(new THREE.CylinderGeometry(0.24, 0.24, 2, 20), pad, 0, 1, back, g); for (const y of [3.05, 3.75]) { const a = box(0.12, 0.12, Math.abs(back - bz) + 0.1, steel, 0, y, (back + bz) / 2 + s * 0.05, g); a.rotation.x = s * (y > 3.3 ? 0.06 : -0.1); }
  const y = C.BOARD_Y + C.BOARD_H / 2; const glass = mesh(new THREE.BoxGeometry(C.BOARD_W, C.BOARD_H, 0.03), new THREE.MeshPhysicalMaterial({ color: 0xdfeaf2, transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0, clearcoat: 1 }), 0, y, bz + s * 0.015, g, false); glass.renderOrder = 1;
  const white = M(0xf6f6f2, 0.5), line = (w, h, x, yy) => box(w, h, 0.034, white, x, yy, bz + s * 0.015, g); line(C.BOARD_W, 0.05, 0, C.BOARD_Y + 0.025); line(C.BOARD_W, 0.05, 0, C.BOARD_Y + C.BOARD_H - 0.025); for (const x of [-1, 1]) { line(0.05, C.BOARD_H, x * (C.BOARD_W / 2 - 0.025), y); line(0.05, 0.45, x * 0.27, C.RIM_Y + 0.225); } line(0.59, 0.05, 0, C.RIM_Y + 0.025); line(0.59, 0.05, 0, C.RIM_Y + 0.425); box(C.BOARD_W, 0.07, 0.09, pad, 0, C.BOARD_Y - 0.035, bz + s * 0.015, g);
  const orange = M(0xd9541a, 0.38, 0.55), ring = mesh(new THREE.TorusGeometry(C.RIM_R + C.TUBE, C.TUBE, 12, 48), orange, 0, C.RIM_Y, rz, g); ring.rotation.x = Math.PI / 2; box(0.16, 0.1, 0.16, orange, 0, C.RIM_Y - 0.03, (rz + s * C.RIM_R + bz) / 2, g);
  const geo = new THREE.BufferGeometry(), N = 12, R = 6; geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * R * 4 * 3), 3)); const net = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xf1f1ec })); net.frustumCulled = false; g.add(net);
  nets[s] = { geo, N, R, rz, kick: 0, t: 0, side: 0 }; drawNet(nets[s]);
}
function drawNet(n) { // diamonds of cord, swinging when the ball goes through
  const a = n.geo.attributes.position, at = (i, j) => { const f = j / n.R, w = 1 - 0.42 * Math.sin(Math.min(1, f * 1.05) * 1.45), k = n.kick, ang = ((i + (j % 2) / 2) / n.N) * Math.PI * 2, rr = C.RIM_R * (w + k * 0.35 * Math.sin(f * 3.1) * Math.cos(n.t * 16)); return [Math.cos(ang) * rr + n.side * k * f * 0.1 * Math.sin(n.t * 13), C.RIM_Y - f * C.NET * (1 - k * 0.3 * Math.sin(n.t * 11)), n.rz + Math.sin(ang) * rr]; }; let v = 0;
  for (let j = 0; j < n.R; j++) for (let i = 0; i < n.N; i++) { const o = j % 2 ? 1 : 0; for (const p of [at(i, j), at(i + o, j + 1), at(i, j), at(i + o - 1, j + 1)]) a.setXYZ(v++, ...p); } a.needsUpdate = true;
}
basket(-1); basket(1);
const skin = canvasMap(512, 256, (g) => { const r = seeded(2); g.fillStyle = '#c8602a'; g.fillRect(0, 0, 512, 256); g.fillStyle = 'rgba(70,22,4,.35)'; for (let i = 0; i < 9000; i++) g.fillRect(r() * 512, r() * 256, 1.4, 1.4); g.strokeStyle = '#1d1512'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 128); g.lineTo(512, 128); for (const x of [0, 256, 512]) { g.moveTo(x, 0); g.lineTo(x, 256); } for (const x of [128, 384]) { g.moveTo(x + 62, 0); g.quadraticCurveTo(x - 10, 128, x + 62, 256); g.moveTo(x - 62, 0); g.quadraticCurveTo(x + 10, 128, x - 62, 256); } g.stroke(); });
const ball3 = mesh(new THREE.SphereGeometry(C.BALL, 32, 22), M(0xffffff, 0.68, 0, { map: skin }), 0, 2, 0), spot = mesh(new THREE.RingGeometry(0.42, 0.5, 40), new THREE.MeshBasicMaterial({ color: 0x4fc3f7, transparent: true, opacity: 0.8 }), 0, 0.012, 0, scene, false); spot.rotation.x = -Math.PI / 2;
const man = buildHuman({ name: 'MARCUS YARD', height: 1.86, build: 'lanky', skin: 0x5a3727, jacket: 0xb8541c, top: 0xb8541c, legs: 0xb8541c, shoes: 0xe8e6e0, hair: 0x15100d, sleeves: false, phoneBody: true }); man.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); scene.add(man);

const ball = new Ball(), score = { home: 0, away: 0, shots: 0, streak: 0 }; let follow = 0, hold = -1, wait = 0, cam = 'player', view = null;
const show = () => { for (const k in score) $(k).textContent = score[k]; }, toast = (t) => { const e = $('toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), 1300); };
function stand(x, z, side) { ball.stand(x, z, side); wait = 0; follow = 0; const d = ball.dir(); man.position.set(ball.spot.x, 0, ball.spot.z); man.rotation.y = Math.atan2(d.x, d.z); spot.position.set(ball.spot.x, 0.012, ball.spot.z); if (cam === 'player') setCam('player'); }
function press() { if (ball.live || hold >= 0) return; if (wait) stand(ball.spot.x, ball.spot.z, ball.side); hold = 0; $('meter').classList.add('on'); }
function release() { if (hold < 0) return; const q = hold < 0.14 ? 0.62 : touch(hold); hold = -1; $('meter').classList.remove('on'); ball.shoot(q); follow = 1; score.shots++; show(); if (q > 0.93) toast('Perfect release'); }
// Sound: a bounce, the rim, the net. Made here, and only after your first shot.
// The context itself belongs to the SimKit AudioEngine now (audio.ctx): the
// same oscillators and envelopes as ever, on the shared engine's context.
let au = null; const hit = (f, len, vol, type = 'sine') => { if (!au) return; const o = au.createOscillator(), g = au.createGain(), t = au.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g).connect(au.destination); o.start(t); o.stop(t + len); };
const swish = () => { if (!au) return; const n = au.sampleRate * 0.22, b = au.createBuffer(1, n, au.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = au.createBufferSource(), f = au.createBiquadFilter(), g = au.createGain(); f.type = 'highpass'; f.frequency.value = 2600; g.gain.value = 0.16; s.buffer = b; s.connect(f).connect(g).connect(au.destination); s.start(); };
const wake = () => { try { audio.ctx ??= new (window.AudioContext || window.webkitAudioContext)(); au = audio.ctx; au.resume(); } catch { /* silent */ } };
const orbit = { yaw: 0, pitch: 0.35, dist: 6, at: new THREE.Vector3() }, cur = { ...orbit, at: new THREE.Vector3() };
function setCam(name) {
  cam = name; const s = ball.side, d = ball.dir(), set = (yaw, pitch, dist, x, y, z) => { Object.assign(orbit, { yaw, pitch, dist }); orbit.at.set(x, y, z); };
  if (name === 'player') set(Math.atan2(-d.x, -d.z) + 0.16, 0.13, camera.aspect < 0.8 ? 4.6 : 3.7, ball.spot.x + d.x * 1.1, 2.0, ball.spot.z + d.z * 1.1); if (name === 'broadcast') set(Math.PI / 2, 0.42, camera.aspect < 0.8 ? 30 : 21, 0, 1.2, s * 4); if (name === 'baseline') set(s > 0 ? 0.55 : Math.PI - 0.55, 0.2, 5.4, 0, 2.3, rimZ(s)); if (name === 'rim') set(s > 0 ? 0.5 : Math.PI - 0.5, 0.75, 1.9, 0, 3.0, rimZ(s)); if (name === 'top') set(0, 1.55, camera.aspect < 0.8 ? 34 : 33, 0, 0, 0);
  while (orbit.yaw - cur.yaw > Math.PI) cur.yaw += Math.PI * 2; while (cur.yaw - orbit.yaw > Math.PI) cur.yaw -= Math.PI * 2; if (!view || calm) { Object.assign(cur, orbit, { at: orbit.at.clone() }); view = true; }
}
const el = renderer.domElement, fingers = new Map(); let moved = 0, gap = 0; const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), spotAt = new THREE.Vector3();
el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 1) moved = 0; else { moved = 99; gap = 0; } $('menu').open = false; });
el.addEventListener('pointermove', (e) => { const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; if (fingers.size === 2) { const [a, b] = [...fingers.values()], g = Math.hypot(a.x - b.x, a.y - b.y); if (gap) zoom(gap / g); gap = g; return; } moved += Math.abs(dx) + Math.abs(dy); if (moved > 8) { orbit.yaw -= dx * 0.006; orbit.pitch = Math.max(-0.12, Math.min(1.55, orbit.pitch + dy * 0.005)); } });
const zoom = (k) => { orbit.dist = Math.max(1.2, Math.min(40, orbit.dist * k)); };
const up = (e) => { if (!fingers.delete(e.pointerId) || e.type !== 'pointerup' || moved > 8 || ball.live || hold >= 0) return; const r = el.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera); if (ray.ray.intersectPlane(ground, spotAt) && Math.abs(spotAt.x) < C.W / 2 + 1 && Math.abs(spotAt.z) < C.L / 2 + 1) { stand(spotAt.x, spotAt.z); if (e.shiftKey) { ball.shoot(0.62); follow = 1; score.shots++; show(); } } };
el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); }, { passive: false });
const S = $('shoot'); S.addEventListener('pointerdown', (e) => { e.preventDefault(); S.setPointerCapture(e.pointerId); wake(); press(); }); S.addEventListener('pointerup', release); S.addEventListener('pointercancel', release); S.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if (e.code !== 'Space' || e.target.closest?.('#menu')) return; e.preventDefault(); if (!e.repeat) { wake(); press(); } }); addEventListener('keyup', (e) => { if (e.code === 'Space') { if (!e.target.closest?.('#menu')) e.preventDefault(); release(); } }); addEventListener('blur', release);
for (const b of document.querySelectorAll('[data-cam]')) b.addEventListener('click', () => { setCam(b.dataset.cam); $('menu').open = false; }); $('switch').addEventListener('click', () => { stand(ball.spot.x, -ball.spot.z, -ball.side); $('menu').open = false; });
const resize = () => { camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 0.8 ? 62 : 50; camera.updateProjectionMatrix(); renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1 : 2, Math.sqrt(2.6e6 / (innerWidth * innerHeight)))); renderer.setSize(innerWidth, innerHeight); }; addEventListener('resize', () => { resize(); setCam(cam); }); resize();
function happened(k) {
  bus.emit('yard', { kind: k }); // the same call, on the shared bus, for anything that wants to listen
  if (k === 'score') { score.streak++; score[ball.side < 0 ? 'home' : 'away'] += ball.worth; show(); toast(!ball.hits.length ? `Swish! +${ball.worth}` : ball.hits.includes('board') ? `Off the glass! +${ball.worth}` : `Bucket! +${ball.worth}`); } if (k === 'net') { const n = nets[ball.p.z > 0 ? 1 : -1]; n.kick = 1; n.t = 0; n.side = Math.sign(ball.v.x) || 1; swish(); }
  if (k === 'rim') hit(410, 0.28, 0.12, 'triangle'); if (k === 'board') hit(150, 0.12, 0.2, 'triangle'); if (k === 'floor') hit(92, 0.13, 0.32); if (k === 'dead') finish();
}
function finish() { if (wait) return; if (!(ball.scored && ball.made)) { score.streak = 0; show(); } wait = 0.6; }
stand(0, -8.7, -1); setCam('player'); show();
const clock = new THREE.Clock();
// Visual backspin follows the launch plane, not the court's fixed X axis.
// Keep this world-space axis through flight; the Ball solver is untouched.
const spinAxis = new THREE.Vector3(-1, 0, 0);
function step(dt) {
  if (hold >= 0) { hold += dt; const f = hold / 0.9 % 2; $('meter').lastElementChild.style.transform = `scaleX(${Math.min(1, f > 1 ? 2 - f : f)})`; if (hold > 1.3) release(); }
  if (ball.live && ball.age === 0) {
    spinAxis.set(-ball.v.z, 0, ball.v.x);
    if (spinAxis.lengthSq() > 0) spinAxis.normalize();
    else spinAxis.set(-ball.side, 0, 0);
  }
  for (const k of ball.step(dt)) happened(k); if (ball.live && ball.age > 2.6 && ball.p.y < 1) { ball.live = false; finish(); } if (wait) { wait -= dt; if (wait <= 0) stand(ball.spot.x, ball.spot.z, ball.side); }
  const p = ball.p; if (ball.live) { ball3.rotateOnWorldAxis(spinAxis, dt * ball.spin); } follow = Math.max(0, follow - dt * 0.8); const load = hold >= 0 ? Math.min(1, hold / 0.65) : 0, r = man.userData.rig; animateHuman(man, dt, 0); // knees bend while you hold, then the arm goes up and stays up
  const air = follow > 0.55 ? Math.sin((1 - follow) / 0.45 * Math.PI) * 0.32 : 0; man.position.y = air; r.hips.position.y -= load * 0.12; for (const L of r.legs) { L.hip.rotation.x = -load * 0.55; L.knee.rotation.x = load * 1.05; L.ankle.rotation.x = -load * 0.5; } const free = !follow && !ball.live; r.arms.forEach((A) => { const main = A.side < 0; A.sh.rotation.x = follow ? -2.75 : free ? -1.5 - load * 0.75 : -0.2; A.sh.rotation.z = A.side * (follow || free ? -0.12 : 0.1); A.elbow.rotation.x = follow ? (main ? -0.15 : -0.6) : free ? -1.45 : -0.3; });
  if (free) { const d = ball.dir(); p.x = ball.spot.x + d.x * 0.27; p.z = ball.spot.z + d.z * 0.27; p.y = 1.62 + load * 0.42; } ball3.position.set(p.x, p.y, p.z); if (hold < 0 && !free && ball.live === false) ball3.position.set(p.x, p.y, p.z);
  for (const s of [-1, 1]) { const n = nets[s]; if (n.kick > 0.01) { n.t += dt; n.kick *= Math.exp(-3.2 * dt); drawNet(n); } }
  const k = calm ? 1 : 1 - Math.exp(-7 * dt); cur.yaw += (orbit.yaw - cur.yaw) * k; cur.pitch += (orbit.pitch - cur.pitch) * k; cur.dist += (orbit.dist - cur.dist) * k; cur.at.lerp(orbit.at, k); const c = Math.cos(cur.pitch); camera.position.set(cur.at.x + Math.sin(cur.yaw) * c * cur.dist, Math.max(0.3, cur.at.y + Math.sin(cur.pitch) * cur.dist), cur.at.z + Math.cos(cur.yaw) * c * cur.dist); camera.lookAt(cur.at);
}
function frame() { if (!window.YARD.freeze) requestAnimationFrame(frame); step(Math.min(0.05, clock.getDelta())); renderer.render(scene, camera); }
window.YARD = { ball, score, stand, setCam, step, press, release, SWEET, bus, audio, freeze: false, render: () => renderer.render(scene, camera) }; frame();
