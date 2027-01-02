/**
 * THE THINGS WE KEEP in 3D, side on, like Keeper of the Rage: Chestnut walks each house room by room with his flashlight,
 * the people in the tale move through the rooms, and the thing in the house watches, stalks and strikes.
 * It reads a Run (keep-core.js) and never changes one. x is the way he walks, y is up, z comes toward the camera. Metres.
 */
import * as THREE from './three.module.js';
import { buildHuman, animateHuman } from './truth-ave-humans.js';
import { PX } from './keep-core.js';
const M = (px) => px / PX, PHONE = matchMedia('(pointer: coarse)').matches || innerWidth < 700, H = 3.3, BACK = -2.4, FRONT = 2.2;
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
export const can3D = () => { try { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return false; g.getExtension('WEBGL_lose_context')?.loseContext(); return true; } catch { return false; } };

const box = new THREE.BoxGeometry(1, 1, 1), ball = new THREE.SphereGeometry(1, 18, 12), rod = new THREE.CylinderGeometry(1, 1, 1, 14), pane = new THREE.PlaneGeometry(1, 1), cone = new THREE.ConeGeometry(1, 1, 16);
const KEEP = new Set([box, ball, rod, pane, cone]), cache = new Map();
const std = (color, roughness = 0.8, metalness = 0.02, extra = {}) => { const k = [color, roughness, metalness, JSON.stringify(extra)].join(); if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra })); return cache.get(k); };
const glowMat = (color, o = 1) => { const k = 'g' + color + o; if (!cache.has(k)) cache.set(k, new THREE.MeshBasicMaterial({ color, transparent: o < 1, opacity: o, depthWrite: o >= 1 })); return cache.get(k); };
const addMat = (color, o) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

/* ---- painted surfaces, drawn here so nothing has to be downloaded ---- */
const texCache = new Map();
function paint(kind) {
  if (texCache.has(kind)) return texCache.get(kind);
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'), R = (i) => hash(i + kind.length * 31);
  const base = { paper_rose: '#6b3f45', paper_dark: '#2e2426', paper_water: '#4c5652', paper_green: '#3f5340', paper_gold: '#7a6232', paper_blue: '#34465e', paper_stl: '#5b4a3c', paper_home: '#5a4434', tile_cream: '#bdb39c', tile_white: '#c9cbc6', tile_home: '#a89f8a', paneling: '#5a3d26', joists: '#3a2c1f', brick: '#7a3a2a', brick_stl: '#844230', concrete_wet: '#4e5250', concrete_line: '#575a55', concrete_home: '#4a4744', tank_green: '#1e3a30', paint_bare: '#8f8b80', paint_fresh: '#b9b4a6', layers: '#6d5d4e', your_room: '#6a5a48', shop_warm: '#6e4f33', boards: '#5b3e27', boards_wet: '#3f3023', boards_rot: '#4a3523', linoleum: '#8a7d60', concrete: '#5c5d58', tile: '#bfc2bc', carpet: '#4e3a3a' }[kind] || '#555';
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  if (kind.startsWith('paper')) { g.globalAlpha = 0.16; for (let x = 0; x < 512; x += 64) for (let y = 0; y < 512; y += 64) { g.fillStyle = '#000'; g.beginPath(); g.ellipse(x + 32, y + 32, 10, 18, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(x + 30, y, 2, 64); } g.globalAlpha = 1; for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(40,30,10,${0.08 + 0.12 * R(i)})`; g.beginPath(); g.ellipse(R(i * 3) * 512, R(i * 5) * 512, 30 + 60 * R(i * 7), 20 + 90 * R(i * 9), 0, 0, 7); g.fill(); } g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 440, 512, 72); }
  else if (kind.startsWith('tile')) { g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3; for (let x = 0; x <= 512; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(512, x); g.stroke(); } for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(60,40,20,${0.1 * R(i)})`; g.fillRect(R(i) * 512, R(i * 2) * 512, 64, 64); } }
  else if (kind.startsWith('brick')) { for (let y = 0, r = 0; y < 512; y += 32, r++) for (let x = (r % 2) * -32; x < 512; x += 64) { const v = 0.75 + 0.35 * R(x * 7 + y); g.fillStyle = `rgb(${Math.round(122 * v)},${Math.round(58 * v)},${Math.round(42 * v)})`; g.fillRect(x + 2, y + 2, 60, 28); } }
  else if (kind.startsWith('board') || kind === 'paneling' || kind === 'joists' || kind === 'shop_warm') { for (let y = 0; y < 512; y += 32) { g.fillStyle = `rgba(0,0,0,${0.15 + 0.15 * R(y)})`; g.fillRect(0, y, 512, 2); for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(255,220,160,${0.04 * R(y + k)})`; g.fillRect(R(y * 3 + k) * 512, y + 4, 120, 24); } } if (kind === 'boards_rot') for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(10,8,5,.55)'; g.beginPath(); g.ellipse(R(i * 11) * 512, R(i * 13) * 512, 40, 14, 0, 0, 7); g.fill(); } }
  else if (kind.startsWith('concrete')) { for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${R(i) > 0.5 ? 255 : 0},${R(i) > 0.5 ? 255 : 0},${R(i) > 0.5 ? 255 : 0},.05)`; g.fillRect(R(i * 3) * 512, R(i * 5) * 512, 3, 3); } if (kind === 'concrete_line') { g.fillStyle = 'rgba(40,30,15,.55)'; g.fillRect(0, 300, 512, 8); g.fillStyle = 'rgba(30,25,15,.3)'; g.fillRect(0, 308, 512, 204); } }
  else if (kind === 'tank_green') { const G = g.createLinearGradient(0, 0, 0, 512); G.addColorStop(0, '#0f2620'); G.addColorStop(1, '#244a3c'); g.fillStyle = G; g.fillRect(0, 0, 512, 512); }
  else if (kind === 'carpet') { for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(0,0,0,${0.1 * R(i)})`; g.fillRect(R(i * 3) * 512, R(i * 7) * 512, 2, 2); } }
  else if (kind === 'layers') { for (let y = 0; y < 512; y += 46) { g.fillStyle = ['#6d5d4e', '#5c6a5b', '#7a5a5a', '#5a5f72', '#7a6e4e'][(y / 46) % 5]; g.fillRect(0, y, 512, 46); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texCache.set(kind, t); return t;
}
const surface = (kind, rx, ry) => { const t = paint(kind).clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: kind.startsWith('tile') ? 0.35 : 0.9 }); };
let blobT = null; const blob = () => { if (blobT) return blobT; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 26; i++) { const r = 10 + 30 * hash(i), x = 64 + (hash(i * 3) - 0.5) * 70, y = 64 + (hash(i * 5) - 0.5) * 50; const G = g.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, 'rgba(255,255,255,.95)'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } return (blobT = new THREE.CanvasTexture(c)); };
let softT = null; const soft = () => { if (softT) return softT; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), G = g.createRadialGradient(32, 32, 0, 32, 32, 32); G.addColorStop(0, 'rgba(255,255,255,1)'); G.addColorStop(0.4, 'rgba(255,255,255,.3)'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.fillRect(0, 0, 64, 64); return (softT = new THREE.CanvasTexture(c)); };
const glow = (color, size, o = 0.6) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.set(size, size, 1); return s; };
const words = new Map();
function sign(text, h, bg = '#e8e0cc', fg = '#1a1410') { const k = text + bg + fg; if (!words.has(k)) { const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = '700 44px Georgia, serif'; c.width = Math.ceil(g.measureText(text).width) + 40; c.height = 70; g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.font = '700 44px Georgia, serif'; g.textBaseline = 'middle'; g.fillText(text, 20, 37); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; words.set(k, { t, a: c.width / c.height }); } const { t, a } = words.get(k), m = new THREE.Mesh(pane, new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.scale.set(h * a, h, 1); return m; }

/* ---- who walks in each tale ---- */
const LOOKS = {
  chestnut: { height: 1.8, build: 'strong', skin: 0x5a3a26, top: 0x2b3a2c, jacket: 0x3d4a36, legs: 0x22262a, shoes: 0x16171a, hair: 0x0d0908 },
  animalcontrol: { height: 1.76, build: 'sturdy', skin: 0x8a5b40, top: 0x5a6b3a, jacket: 0x4d5d31, legs: 0x2e3324, shoes: 0x1a1a1a, hair: 0x1a120c },
  neighbor: { height: 1.68, build: 'lean', skin: 0x4a2e22, top: 0x7a5a48, jacket: 0x6a4a38, legs: 0x2a2a2e, hair: 0x101010 },
  crew: { height: 1.78, build: 'strong', skin: 0x6b4430, top: 0x2f4a6a, jacket: 0x2a3e58, legs: 0x22262a, hair: 0x0d0d0d },
  crew2: { height: 1.7, build: 'lanky', skin: 0xa9795a, top: 0x2f4a6a, jacket: 0x2a3e58, legs: 0x22262a, hair: 0x3a2a1a },
  family: { height: 1.66, build: 'sturdy', skin: 0x5a3727, top: 0x5a3e5a, jacket: 0x3a2a3a, legs: 0x1f1f24, hair: 0x0d0d0d },
  family2: { height: 1.74, build: 'lean', skin: 0x4a2e22, top: 0x3a4a5e, jacket: 0x2a3444, legs: 0x23252b, hair: 0x111111 },
  family3: { height: 1.6, build: 'lean', skin: 0x6b4430, top: 0x6a5b52, jacket: 0x4f4038, legs: 0x23252b, hair: 0x1a1a1a },
  family4: { height: 1.82, build: 'strong', skin: 0x8a5b40, top: 0x4f6357, jacket: 0x3a4a40, legs: 0x23252b, hair: 0x0d0d0d },
  priest: { height: 1.75, build: 'lean', skin: 0x8a5b40, top: 0x111114, jacket: 0x111114, legs: 0x111114, hair: 0x9a9a9a },
  agent: { height: 1.7, build: 'lean', skin: 0xc49474, top: 0x7a2a3a, jacket: 0x5a1e2a, legs: 0x1a1a1e, hair: 0x6a4a2a },
  claimant: { height: 1.7, build: 'sturdy', skin: 0x5a3727, top: 0x4a5a4a, jacket: 0x3a4a3a, legs: 0x23252b, hair: 0x0d0d0d },
  claimant2: { height: 1.62, build: 'lean', skin: 0xa9795a, top: 0x6a4a6a, jacket: 0x5a3a5a, legs: 0x23252b, hair: 0x4a3a2a },
  claimant3: { height: 1.8, build: 'lanky', skin: 0x4a2e22, top: 0x3a3a5a, jacket: 0x2a2a44, legs: 0x23252b, hair: 0x111111 },
  bigmama: { height: 1.66, build: 'sturdy', skin: 0x5a3727, top: 0x8a3a4a, jacket: 0x7a2a3a, legs: 0x5a2a34, hair: 0x2a2a2a },
};
const KILLER = { serpent: 0x4a5a2a, spider: 0x2a1e18, gator: 0x3a4a2a, beetle: 0x111a14, rats: 0x4a3e34, kitchen: 0xd8cfc0, parrot: 0x2a8a3a, upright: 0x0d0b0a, fishman: 0x6a7a5a, child: 0x0a0a0c, house: 0x3a2a22, tags: 0xe8dcc0, fire: 0xff7a20 };

export class View {
  constructor(canvas, { calm = false } = {}) {
    this.cv = canvas; this.calm = calm; this.solid = true; this.time = 0; this.shake = 0; this.flash = 0;
    const R = (this.R = new THREE.WebGLRenderer({ canvas, antialias: !PHONE, powerPreference: 'high-performance' })); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.2; R.shadowMap.enabled = !PHONE; R.shadowMap.type = THREE.PCFSoftShadowMap; R.outputColorSpace = THREE.SRGBColorSpace;
    this.S = new THREE.Scene(); this.S.background = new THREE.Color(0x050506); this.S.fog = new THREE.Fog(0x050506, 12, 34);
    this.cam = new THREE.PerspectiveCamera(38, 1, 0.3, 200); this.look = new THREE.Vector3();
    this.hemi = new THREE.HemisphereLight(0xb8c4d8, 0x1a1410, 0.25); this.S.add(this.hemi);
    this.torch = new THREE.SpotLight(0xfff1d6, 40, 16, 0.55, 0.45, 1.3); this.torch.castShadow = !PHONE; this.torch.shadow.mapSize.set(1024, 1024); this.torchAim = new THREE.Object3D(); this.S.add(this.torch, this.torchAim); this.torch.target = this.torchAim;
    this.halo = new THREE.PointLight(0xffe2b0, 2.5, 5, 1.6); this.S.add(this.halo);
    this.dread = new THREE.PointLight(0xc81d25, 0, 9, 1.4); this.S.add(this.dread);
    this.set = new THREE.Group(); this.S.add(this.set);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.onlost?.(); }); this.fit();
  }
  fit() { const r = this.cv.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height); this.R.setPixelRatio(Math.min(PHONE ? 1.5 : 2, devicePixelRatio || 1)); this.R.setSize(w, h, false); this.cam.aspect = w / h; this.dist = Math.max(9, Math.min(15, 8.5 / Math.max(0.6, w / h) + 5)); this.cam.updateProjectionMatrix(); }
  add(geo, mat, x, y, z, sx, sy, sz, to = this.set) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = m.receiveShadow = !mat.transparent && !PHONE; to.add(m); return m; }
  person(look, opts = {}) { const root = buildHuman({ ...(LOOKS[look] || LOOKS.neighbor), ...opts }); root.traverse((q) => { if (q.isMesh) q.castShadow = !PHONE; }); root.userData.a = Math.PI / 2; this.set.add(root); return root; }
  ghost(root, color, o) { const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, depthWrite: false }); const go = () => root.traverse((q) => { if (q.isMesh) q.material = m; }); go(); root.userData.humanReady?.then(go); }
  pose(root, x, y, face, speed, dt, z = 0, stress = 0) { root.position.set(x, y, z); const u = root.userData, want = face > 0 ? Math.PI / 2 : face < 0 ? -Math.PI / 2 : 0; u.a += (want - u.a) * Math.min(1, dt * 12); root.rotation.y = u.a; animateHuman(root, Math.min(dt, 0.05), speed, stress); }
  reach(root, k, up, bend) { const A = root.userData.rig?.arms?.[k]; if (A) { A.sh.rotation.x = up; A.elbow.rotation.x = bend; } }

  /** Builds the house for a run. */
  open(r) {
    this.run = r; this.keptCount = r.kept || 0; const L = r.L, old = this.set; this.S.remove(old); old.traverse((o) => { if (o.geometry && !KEEP.has(o.geometry) && !o.isSprite) o.geometry.dispose(); if (o.material?.map && !texCache.has(o.material.map)) o.material.map.dispose?.(); }); this.set = new THREE.Group(); this.S.add(this.set);
    const add = this.add.bind(this), end = M(L.len); this.lamps = [];
    // rooms: back wall, floor, ceiling, door frames, a practical light
    for (const rm of L.rooms) {
      const x0 = M(rm.x0), x1 = M(rm.x1), w = x1 - x0, cx = (x0 + x1) / 2;
      add(box, surface(rm.wall, w / 2.4, 1.4), cx, H / 2, BACK - 0.1, w, H, 0.2);
      add(box, std(0x15110e, 0.9), cx, H + 0.1, (BACK + FRONT) / 2, w, 0.2, FRONT - BACK + 0.4);
      add(box, std(0x2a2018, 0.7), cx, 0.1, BACK + 0.06, w, 0.2, 0.08); // baseboard
      for (const fx of [x0]) { add(box, std(0x2a1d14, 0.6), fx, H / 2, BACK + 0.4, 0.22, H, 0.5); add(box, std(0x2a1d14, 0.6), fx, H - 0.2, BACK + 1.2, 0.18, 0.4, 2.2); }
      const sg = sign(rm.name.toUpperCase(), 0.26, 'rgba(10,8,6,.7)', '#d8ccb0'); sg.position.set(x0 + 0.4 + 0.5 * sg.scale.x, H - 0.45, BACK + 0.02); this.set.add(sg);
      const warm = rm.wall.includes('tank') ? 0x5aff9a : rm.climax ? 0xffb070 : 0xffd9a0, lamp = new THREE.PointLight(warm, rm.climax ? 7 : 4.5, 8, 1.8); lamp.position.set(cx, H - 0.35, 0.2); this.set.add(lamp); this.lamps.push({ l: lamp, base: lamp.intensity, ph: hash(rm.x0) * 9 });
      add(rod, std(0x111111, 0.4, 0.6), cx, H - 0.12, 0.2, 0.01, 0.24, 0.01); add(ball, glowMat(warm), cx, H - 0.3, 0.2, 0.09, 0.09, 0.09);
    }
    add(box, std(0x2a1d14, 0.6), end, H / 2, BACK + 0.4, 0.22, H, 0.5);
    // the floor, with holes where the tale rotted it through
    for (const [a, z] of L.floors) { const x0 = M(a), x1 = M(z), rm = L.rooms.find((q) => a < q.x1) || L.rooms[0]; add(box, surface(rm.floor, (x1 - x0) / 2, 2), (x0 + x1) / 2, -0.15, (BACK + FRONT) / 2, x1 - x0, 0.3, FRONT - BACK); }
    add(box, std(0x020203, 1), end / 2, -3, 0, end + 40, 0.2, 10);
    // platforms: the furniture he climbs
    this.plats = L.plats.map((o) => { const g = new THREE.Group(), w = M(o.w), y = M(o.y); this.set.add(g); const wood = std(o.look === 'crate' ? 0x7a5a36 : o.look === 'joist' ? 0x4a3622 : o.look === 'tankstand' ? 0x2a2e30 : 0x5a3c26, 0.75);
      if (o.look === 'sofa' || o.look === 'bed' || o.look === 'chair') { add(box, std(o.look === 'bed' ? 0xd8d0c0 : 0x5a2e2e, 0.95), w / 2, y - 0.22, -0.6, w, 0.44, 1.3, g); add(box, std(o.look === 'bed' ? 0x8a7a6a : 0x4a2424, 0.95), w / 2, y + 0.2, -1.15, w, 0.7, 0.25, g); add(box, std(0x3a2418, 0.8), w / 2, (y - 0.44) / 2, -0.6, w * 0.95, Math.max(0.05, y - 0.44), 1.1, g); }
      else if (o.look === 'joist') { add(box, wood, w / 2, y - 0.1, 0, w, 0.2, 3.6, g); for (let x = 0.2; x < w; x += 0.6) add(box, wood, x, y + 0.6, -0.2, 0.12, 1.2, 0.12, g); }
      else { add(box, wood, w / 2, y - 0.05, -0.4, w, 0.1, 1.5, g); for (const lx of [0.1, w - 0.1]) for (const lz of [-1.05, 0.25]) add(box, wood, lx, y / 2, lz, 0.08, y, 0.08, g); if (o.look === 'counter' || o.look === 'case') add(box, std(o.look === 'case' ? 0x9ab4b8 : 0x6a5a4a, o.look === 'case' ? 0.1 : 0.7, 0, o.look === 'case' ? { transparent: true, opacity: 0.45 } : {}), w / 2, y / 2, -0.4, w, y, 1.4, g); if (o.look === 'tankstand') add(box, std(0x2a6a4a, 0.1, 0, { transparent: true, opacity: 0.4, emissive: 0x0a3a20 }), w / 2, y + 0.6, -0.6, w * 0.9, 1.1, 1, g); }
      return g; });
    // the set: what the tale says is in each room
    this.anim = []; for (const p of L.props) this.prop(p, L);
    // the jobs: stains to scrub, truths to document
    this.stains = r.stains.map((s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.1), new THREE.MeshStandardMaterial({ map: blob(), color: s.danger ? 0x5a0a0c : 0x3a2a18, transparent: true, opacity: 0.92, depthWrite: false, roughness: 0.3 })); m.rotation.x = -Math.PI / 2; m.position.set(M(s.x), M(s.y) + 0.012, -0.35); this.set.add(m); const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.2), m.material.clone()); sp.position.set(M(s.x) + 0.3, 1 + M(s.y), BACK + 0.01); if (!s.y) this.set.add(sp); const ring = glow(0x9ad8ff, 0.7, 0.0); ring.position.set(M(s.x), M(s.y) + 0.4, -0.3); this.set.add(ring); return { m, sp, ring }; });
    this.truths = r.truths.map((q) => { const g = new THREE.Group(); g.position.set(M(q.x), M(q.y), -0.9); this.set.add(g); const s = glow(0xffe6a8, 0.9, 0.55); s.position.y = 1.1; g.add(s); add(box, std(0xe8dcc0, 0.6, 0, { emissive: 0x3a2a10 }), 0, 0.9, 0, 0.26, 0.34, 0.05, g); return g; });
    // the thing waiting at the end
    const th = new THREE.Group(); th.position.set(M(L.climax + 40), 0, -0.9); this.set.add(th); add(box, std(0x2a2018, 0.6), 0, 0.45, 0, 0.9, 0.9, 0.7, th); const tg = glow(0xff4a3a, 1.4, 0.0); tg.position.y = 1.3; th.add(tg); this.climaxGlow = tg; this.thingItem = this.item(L.n, th);
    this.foes = r.foes.map((f) => this.small(f.kind));
    this.drops = r.drops.map(() => { const m = this.add(new THREE.DodecahedronGeometry(0.28, 0), std(L.n === 2 ? 0x8a8478 : L.n === 13 ? 0x2a1a10 : 0x9a8a78, 0.8), 0, -50, 0, 1, 1, 1); return m; });
    this.heat = L.hot.map((h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(M(h.x1 - h.x0), 1.8), addMat(0xff6a20, 0.18)); m.rotation.x = -Math.PI / 2; m.position.set(M((h.x0 + h.x1) / 2), 0.02, -0.3); this.set.add(m); return m; });
    if (L.water) { const w = new THREE.PlaneGeometry(end + 20, FRONT - BACK, PHONE ? 40 : 120, 4); w.rotateX(-Math.PI / 2); this.water = new THREE.Mesh(w, new THREE.MeshStandardMaterial({ color: 0x3a4a3a, roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.8 })); this.water.position.set(end / 2, 0, (BACK + FRONT) / 2); this.set.add(this.water); } else this.water = null;
    // Chestnut, his bucket, his light; the people of the tale; the thing
    const k = (this.k = this.person('chestnut', { phoneBody: true })); const bucket = new THREE.Group(); add(rod, std(0xc8ccd0, 0.4, 0.6), 0, -0.18, 0, 0.13, 0.26, 0.13, bucket); add(rod, std(0x3a6a9a, 0.5), 0, -0.1, 0, 0.12, 0.05, 0.12, bucket); this.bucket = bucket; k.add(bucket); bucket.position.set(0.32, 0.62, 0.05);
    this.people = L.people.map((p, i) => ({ ...p, i, root: this.person(p.look), seed: hash(i + L.n * 7) }));
    for (const p of this.people) if (p.who === 'ghost') this.ghost(p.root, 0x9ab0c8, 0.32);
    this.beast = this.creature(r.thing.kind);
    this.parts = []; this.dust = this.motes(end);
    this.cx = M(r.p.x); this.time = 0;
  }
  item(n, at) { const add = this.add.bind(this), g = new THREE.Group(); at.add(g); g.position.y = 0.9;
    const k = [null, () => { const m = add(new THREE.PlaneGeometry(0.4, 1.4), std(0xe8e4d0, 0.4, 0, { transparent: true, opacity: 0.55, side: THREE.DoubleSide }), 0, 0.7, 0, 1, 1, 1, g); m.rotation.z = 0.08; }, () => add(ball, std(0x9a948a, 0.9, 0, { emissive: 0x2a1a10 }), 0, 0.12, 0, 0.12, 0.15, 0.12, g), () => add(cone, std(0xe8e0c8, 0.4), 0, 0.12, 0, 0.04, 0.16, 0.04, g), () => { add(rod, std(0xaacbd0, 0.1, 0, { transparent: true, opacity: 0.4 }), 0, 0.15, 0, 0.1, 0.3, 0.1, g); add(ball, std(0x050806, 0.3, 0.6), 0, 0.1, 0, 0.05, 0.04, 0.06, g); },
      () => { add(box, std(0x9a1a1a, 0.6), 0, 0.06, 0, 0.22, 0.1, 0.09, g); }, () => { add(rod, std(0xd8d0c0, 0.5), 0, 0.05, 0, 0.2, 0.1, 0.2, g); add(ball, std(0xe8e0d0, 0.5), 0, 0.12, 0, 0.2, 0.08, 0.2, g); const s = glow(0xffffff, 0.6, 0.25); s.position.y = 0.4; g.add(s); }, () => add(box, std(0x222222, 0.5), 0, 0.06, 0, 0.3, 0.1, 0.2, g), () => add(new THREE.TorusGeometry(0.14, 0.03, 8, 24), std(0x6a1a1a, 0.6), 0, 0.15, 0, 1, 1, 1, g),
      () => add(box, std(0x2a6a4a, 0.1, 0, { transparent: true, opacity: 0.5, emissive: 0x0a3a20 }), 0, 0.5, 0, 0.9, 1, 0.6, g), () => add(rod, std(0xe8e4dc, 0.3), 0, 0.05, 0, 0.14, 0.02, 0.14, g), () => { add(box, std(0x5a4a3a, 0.9), 0, 0.3, 0, 0.6, 0.6, 0.5, g); add(box, std(0xe0d8c0, 0.7), 0, 0.62, 0, 0.4, 0.02, 0.3, g); }, () => add(box, std(0x7a5a36, 0.8), 0, 0.15, 0, 0.5, 0.3, 0.4, g), () => add(ball, std(0x8a4a1a, 0.6, 0, { emissive: 0x3a1000 }), 0, 0.12, 0, 0.12, 0.1, 0.12, g)][n]; k?.(); return g; }
  small(kind) { const g = new THREE.Group(); this.set.add(g); const add = this.add.bind(this), dark = std(0x1a1210, 0.6);
    if (kind === 'spider' || kind === 'roach') { add(ball, std(kind === 'spider' ? 0x2a1e18 : 0x3a1e0e, 0.5, 0.2), 0, 0.12, 0, 0.16, 0.09, 0.12, g); for (let i = 0; i < (kind === 'spider' ? 8 : 6); i++) { const l = add(box, dark, (i % 4 - 1.5) * 0.07, 0.07, (i < 4 ? 1 : -1) * 0.14, 0.02, 0.02, 0.2, g); l.rotation.x = (i < 4 ? 1 : -1) * 0.5; } }
    else if (kind === 'rat') { add(ball, std(0x4a3e34, 0.9), 0, 0.1, 0, 0.2, 0.09, 0.09, g); add(ball, std(0x4a3e34, 0.9), 0.18, 0.11, 0, 0.07, 0.06, 0.06, g); add(box, std(0x8a6a5a, 0.8), -0.32, 0.05, 0, 0.3, 0.015, 0.015, g); }
    else if (kind === 'feather' || kind === 'tag') { for (let i = 0; i < 4; i++) { const m = add(pane, std(kind === 'tag' ? 0xe8dcc0 : 0x2a9a4a, 0.8, 0, { side: THREE.DoubleSide }), (i - 1.5) * 0.12, 0.3 + 0.1 * i, 0, 0.12, 0.22, 1, g); m.rotation.z = i; } }
    else if (kind === 'bowl') { add(rod, std(0xb8b0a0, 0.4, 0.3), 0, 0.05, 0, 0.18, 0.1, 0.18, g); add(rod, std(0x5a3a1a, 0.9), 0, 0.09, 0, 0.15, 0.02, 0.15, g); }
    else if (kind === 'splash') { const m = add(cone, std(0x6a9a8a, 0.1, 0, { transparent: true, opacity: 0.5 }), 0, 0.25, 0, 0.18, 0.5, 0.18, g); m.rotation.x = Math.PI; }
    else if (kind === 'prints') { for (let i = 0; i < 3; i++) { const m = add(new THREE.CircleGeometry(0.05, 10), glowMat(0x2a1a10, 0.8), i * 0.18, 0.015, (i % 2) * 0.12, 1, 1.6, 1, g); m.rotation.x = -Math.PI / 2; } }
    else if (kind === 'chair') { add(box, std(0x5a3a22, 0.7), 0, 0.45, 0, 0.45, 0.06, 0.45, g); add(box, std(0x5a3a22, 0.7), -0.2, 0.75, 0, 0.05, 0.6, 0.45, g); for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) add(box, std(0x4a2a18, 0.7), x, 0.22, z, 0.04, 0.45, 0.04, g); }
    else if (kind === 'ember') { add(ball, glowMat(0xffa040), 0, 0.2, 0, 0.1, 0.1, 0.1, g); const s = glow(0xff7020, 0.8, 0.7); s.position.y = 0.2; g.add(s); }
    return g; }
  /** The thing in the house, made for its tale. */
  creature(kind) {
    const g = new THREE.Group(); this.set.add(g); const add = this.add.bind(this), skin = std(KILLER[kind] || 0x222222, 0.55, 0.05), eye = glowMat(0xffd23a), parts = { g, kind, seg: [], wings: [], jaw: null, eyes: [] };
    const eyes = (x, y, z, s = 0.05, c = 0xffd23a) => { for (const dz of [-1, 1]) { const e = add(ball, glowMat(c), x, y, z + dz * s * 2.2, s, s, s, g); parts.eyes.push(e); } };
    if (kind === 'serpent') { for (let i = 0; i < 26; i++) parts.seg.push(add(ball, std(i % 3 ? 0x4a5a2a : 0x6a6a34, 0.45, 0.05), -i * 0.22, 0.2, 0, 0.2 - i * 0.004, 0.18 - i * 0.004, 0.2 - i * 0.004, g)); eyes(0.12, 0.3, 0, 0.035); }
    else if (kind === 'spider') { add(ball, skin, 0, 0.55, 0, 0.5, 0.32, 0.42, g); add(ball, skin, 0.55, 0.5, 0, 0.26, 0.2, 0.24, g); for (let i = 0; i < 8; i++) { const l = add(box, skin, 0.25 * ((i % 4) - 1.5), 0.45, (i < 4 ? 1 : -1) * 0.55, 0.06, 0.06, 0.9, g); l.rotation.x = (i < 4 ? 1 : -1) * 0.7; parts.seg.push(l); } eyes(0.78, 0.58, 0, 0.04, 0xff2a2a); }
    else if (kind === 'gator') { add(box, skin, 0, 0.3, 0, 1.8, 0.5, 0.7, g); parts.jaw = add(box, skin, 1.25, 0.32, 0, 0.9, 0.16, 0.42, g); add(box, skin, 1.25, 0.18, 0, 0.9, 0.12, 0.4, g); for (let i = 0; i < 8; i++) parts.seg.push(add(box, skin, -1 - i * 0.28, 0.25, 0, 0.3, 0.35 - i * 0.035, 0.5 - i * 0.05, g)); eyes(0.95, 0.52, 0, 0.05); }
    else if (kind === 'beetle') { add(ball, std(0x101812, 0.2, 0.6), 0, 0.45, 0, 0.7, 0.4, 0.5, g); add(ball, std(0x0a100c, 0.2, 0.6), 0.65, 0.4, 0, 0.25, 0.2, 0.28, g); for (let i = 0; i < 6; i++) { const l = add(box, std(0x050806, 0.4), 0.3 * ((i % 3) - 1), 0.25, (i < 3 ? 1 : -1) * 0.55, 0.05, 0.05, 0.6, g); l.rotation.x = (i < 3 ? 1 : -1) * 0.8; parts.seg.push(l); } eyes(0.82, 0.48, 0, 0.04, 0xff3a2a); }
    else if (kind === 'rats') { for (let i = 0; i < 14; i++) { const r = add(ball, std(0x4a3e34, 0.9), (hash(i) - 0.5) * 1.6, 0.1 + 0.05 * hash(i * 3), (hash(i * 5) - 0.5) * 0.8, 0.2, 0.09, 0.09, g); parts.seg.push(r); } eyes(0.6, 0.2, 0, 0.03, 0xff3030); }
    else if (kind === 'parrot') { add(ball, std(0x2a8a3a, 0.5), 0, 1.9, 0, 0.22, 0.3, 0.2, g); add(ball, std(0xd83a2a, 0.5), 0.15, 2.15, 0, 0.12, 0.12, 0.12, g); add(cone, std(0x2a2a2a, 0.3), 0.3, 2.12, 0, 0.05, 0.12, 0.05, g).rotation.z = -Math.PI / 2; for (const s of [-1, 1]) { const w = add(box, std(0x1a7a3a, 0.6), -0.05, 1.95, s * 0.3, 0.5, 0.04, 0.5, g); parts.wings.push(w); } eyes(0.22, 2.18, 0, 0.025); }
    else if (kind === 'kitchen' || kind === 'tags') { const r = this.person(kind === 'kitchen' ? 'bigmama' : 'claimant2'); this.ghost(r, kind === 'kitchen' ? 0xe8d8c0 : 0xd8e0e8, 0.28); r.removeFromParent(); g.add(r); parts.ghost = r; for (let i = 0; i < 10; i++) { const s = kind === 'kitchen' ? add(rod, std(0xb8b8b8, 0.3, 0.8), 0, 1, 0, 0.02, 0.4, 0.02, g) : add(pane, std(0xe8dcc0, 0.7, 0, { side: THREE.DoubleSide }), 0, 1, 0, 0.14, 0.2, 1, g); parts.seg.push(s); } }
    else if (kind === 'upright' || kind === 'child') { const r = this.person(kind === 'child' ? 'family3' : 'priest', { height: kind === 'child' ? 1.05 : 2.05, build: kind === 'child' ? 'lean' : 'lanky' }); this.ghost(r, KILLER[kind], 0.94); r.removeFromParent(); g.add(r); parts.ghost = r; eyes(0.12, kind === 'child' ? 0.95 : 1.9, 0, 0.03, kind === 'child' ? 0xd8e8ff : 0xffd23a); }
    else if (kind === 'fishman') { add(box, std(0x2a6a4a, 0.1, 0, { transparent: true, opacity: 0.35, emissive: 0x0a3a20 }), 0, 1.1, 0, 1.2, 2.2, 0.9, g); const f = add(ball, std(0x6a7a5a, 0.4), 0, 1.2, 0, 0.6, 0.28, 0.24, g); parts.seg.push(f); add(ball, glowMat(0x1a1a1a), 0.35, 1.25, 0.12, 0.05, 0.05, 0.03, g); add(ball, std(0x2a1a10, 0.6), 0.42, 1.12, 0.18, 0.025, 0.025, 0.025, g); eyes(0.45, 1.3, 0, 0.03, 0xd8e8c8); const s = glow(0x5aff9a, 2.4, 0.25); s.position.y = 1.1; g.add(s); }
    else if (kind === 'house') { for (let i = 0; i < 9; i++) parts.seg.push(add(box, std([0x5a3a22, 0x3a3a4a, 0x6a4a3a][i % 3], 0.8), (hash(i) - 0.5) * 1.4, 0.3 + 0.35 * i * 0.3, (hash(i * 3) - 0.5) * 0.6, 0.4 + 0.3 * hash(i * 7), 0.4 + 0.4 * hash(i * 9), 0.4, g)); eyes(0.4, 1.6, 0, 0.06, 0xfff0c0); }
    else if (kind === 'fire') { for (let i = 0; i < 12; i++) parts.seg.push(add(cone, addMat(i % 2 ? 0xff6a10 : 0xffb030, 0.55), (hash(i) - 0.5) * 0.8, 0.6, (hash(i * 3) - 0.5) * 0.5, 0.25, 1.2, 0.25, g)); const l = new THREE.PointLight(0xff6a20, 6, 7, 1.5); l.position.y = 1; g.add(l); parts.light = l; eyes(0.2, 1.2, 0, 0.04, 0xffffff); }
    return parts;
  }
  prop(p, L) {
    const add = this.add.bind(this), x0 = M(p.x), w = M(p.w), cx = x0 + w / 2, k = p.kind, wood = std(0x4a3020, 0.7), metal = std(0x8a8e92, 0.35, 0.6), white = std(0xd8d4c8, 0.5);
    const at = (f) => x0 + f * w, anim = (fn) => this.anim.push(fn);
    switch (k) {
      case 'door': { add(box, std(0x3a2416, 0.6), at(0.06), 1.05, BACK + 0.06, 0.95, 2.1, 0.08); add(ball, metal, at(0.06) + 0.35, 1.0, BACK + 0.12, 0.04, 0.04, 0.04); break; }
      case 'sofa': { add(box, std(0x5a2e2e, 0.95), at(0.3), 0.3, -1.6, 2.2, 0.6, 0.9); add(box, std(0x4a2424, 0.95), at(0.3), 0.75, -2.0, 2.2, 0.8, 0.25); break; }
      case 'lamp': { add(rod, metal, at(0.6), 0.7, -1.9, 0.02, 1.4, 0.02); const s = add(cone, std(0xe8d8b0, 0.8, 0, { emissive: 0x6a4a20, side: THREE.DoubleSide }), at(0.6), 1.5, -1.9, 0.25, 0.3, 0.25); s.rotation.x = Math.PI; break; }
      case 'stove': case 'stove-hot': case 'stove-roast': { add(box, white, at(0.3), 0.45, -1.9, 0.9, 0.9, 0.7); add(box, std(0x1a1a1a, 0.4), at(0.3), 0.92, -1.9, 0.86, 0.04, 0.66); if (k !== 'stove') { for (let i = 0; i < 2; i++) { const s = glow(0xff6a20, 0.5, 0.6); s.position.set(at(0.3) - 0.2 + 0.4 * i, 0.95, -1.8); this.set.add(s); } this.steam(at(0.3), 1.1, -1.8); } break; }
      case 'fridge': {
        // Original closed, two-door domestic refrigerator inside the authored 0.8 × 1.8 × 0.7 m envelope.
        // Only the decorative prop changes: preserve its center, rear clearance, room and collision.
        const x = at(0.55), cabinetZ = -2.06, footH = 0.04;
        const rubber = std(0x343330, 0.9, 0), enamel = std(0xd8d4c8, 0.32, 0.02);
        const grip = std(0x858886, 0.42, 0.6);
        for (const dx of [-0.30, 0.30]) for (const dz of [-0.21, 0.21]) {
          add(box, rubber, x + dx, footH / 2, cabinetZ + dz, 0.08, footH, 0.08);
        }
        add(box, white, x, (1.8 + footH) / 2, cabinetZ, 0.8, 1.8 - footH, 0.58);
        // Dark continuous seal backing creates a visible real gap instead of a painted stripe.
        add(box, rubber, x, (0.06 + 1.786) / 2, -1.764, 0.784, 1.786 - 0.06, 0.012);
        for (const [lo, hi, handleY, handleH] of [[0.06, 1.314, 1.12, 0.27], [1.326, 1.786, 1.48, 0.18]]) {
          add(box, enamel, x, (lo + hi) / 2, -1.724, 0.784, hi - lo, 0.068);
          // Two actual mounting pads bridge the face and each separate grip.
          for (const dy of [-handleH / 2 + 0.022, handleH / 2 - 0.022]) {
            add(box, grip, x - 0.28, handleY + dy, -1.6825, 0.038, 0.044, 0.015);
          }
          add(box, grip, x - 0.28, handleY, -1.6625, 0.032, handleH, 0.025);
        }
        break;
      }
      case 'table': case 'table-full': case 'table-six': {
        // Decorative furniture only: all authored horizontal positions and the separate climbable platforms remain unchanged.
        const x = at(0.25), z = -1.7, top = 0.76, thickness = 0.06, underside = top - thickness, plateHeight = 0.02;
        add(box, wood, x, top - thickness / 2, z, 1.6, thickness, 0.9);
        for (const dx of [-0.7, 0.7]) for (const dz of [-0.35, 0.35]) {
          add(box, wood, x + dx, underside / 2, z + dz, 0.06, underside, 0.06);
        }
        if (k !== 'table') for (let i = 0; i < 6; i++) {
          add(rod, white, x - 0.6 + 0.24 * i, top + plateHeight / 2, z + (i % 2 ? 0.2 : -0.2), 0.1, plateHeight, 0.1);
        }
        break;
      }
      case 'pots': case 'pots-full': case 'lids': for (let i = 0; i < 4; i++) { add(rod, metal, at(0.4) + i * 0.3, 1.02, -1.9, 0.12, 0.18, 0.12); if (k === 'pots-full') this.steam(at(0.4) + i * 0.3, 1.2, -1.9); } break;
      case 'closet': { add(box, std(0x2a1a12, 0.8), at(0.6), 1.2, BACK + 0.35, 1.3, 2.4, 0.5); const l = new THREE.PointLight(0xff3a10, 3, 4, 1.6); l.position.set(at(0.6), 2, BACK + 0.8); this.set.add(l); this.lamps.push({ l, base: 3, ph: 3 }); break; }
      case 'heatlamp': { add(cone, std(0x2a2a2a, 0.4, 0.5), at(0.6), 2.2, BACK + 0.8, 0.18, 0.25, 0.18); const s = glow(0xff4a10, 1.2, 0.7); s.position.set(at(0.6), 2.05, BACK + 0.85); this.set.add(s); break; }
      case 'chair': case 'chair-altar': case 'your-chair': { const cxx = at(k === 'chair' ? 0.4 : 0.5); add(box, std(k === 'your-chair' ? 0x5a4a3a : 0x6a2a22, 0.9), cxx, 0.45, -1.6, 0.8, 0.12, 0.7); add(box, std(k === 'your-chair' ? 0x4a3a2a : 0x5a2018, 0.9), cxx - 0.35, 0.9, -1.6, 0.12, 0.9, 0.7); for (const dx of [-0.3, 0.3]) for (const dz of [-0.25, 0.25]) add(box, wood, cxx + dx, 0.22, -1.6 + dz, 0.05, 0.45, 0.05); break; }
      case 'skin-curtain': { const m = add(new THREE.PlaneGeometry(0.9, 2.2, 1, 10), std(0xe8e4d0, 0.4, 0, { transparent: true, opacity: 0.45, side: THREE.DoubleSide }), at(0.85), 1.15, BACK + 0.25, 1, 1, 1); anim((t) => { m.rotation.y = 0.15 * Math.sin(t * 0.7); }); break; }
      case 'tape': { const s = sign('CONDEMNED', 0.3, '#d8b020', '#111'); s.position.set(at(0.2), 1.7, BACK + 0.02); this.set.add(s); break; }
      case 'pipes': for (let i = 0; i < 3; i++) add(rod, std(0x6a5a4a, 0.5, 0.5), at(0.3) + i * 1.5, H - 0.4, BACK + 0.3, 0.06, 2.2, 0.06).rotation.z = Math.PI / 2; break;
      case 'enclosures': case 'cases': case 'shelves-tagged': case 'tanks': case 'units-empty': { const n = Math.max(3, Math.floor(w / 1.4)); for (let i = 0; i < n; i++) for (let j = 0; j < (k === 'units-empty' ? 1 : 3); j++) { const x = x0 + 0.7 + i * (w - 1.4) / Math.max(1, n - 1), y = 0.5 + j * 0.75; if (k === 'units-empty') { add(box, std(0x3a2a1e, 0.7), x, 1.05, BACK + 0.06, 0.9, 2.1, 0.06); const s = sign(String(i + 1), 0.22, '#c8c0a8', '#111'); s.position.set(x, 2.3, BACK + 0.1); this.set.add(s); continue; } add(box, k === 'tanks' ? std(0x2a6a4a, 0.1, 0, { transparent: true, opacity: 0.45, emissive: 0x0a4020 }) : k === 'cases' ? std(0x9ab4b8, 0.1, 0, { transparent: true, opacity: 0.35 }) : std(0x7a6a5a, 0.6), x, y, BACK + 0.4, 1.1, 0.6, 0.55); if (k === 'tanks') { const f = add(ball, std(0x6a7a5a, 0.5), x, y, BACK + 0.4, 0.14, 0.06, 0.05); anim((t) => { f.position.x = x + 0.35 * Math.sin(t * 0.5 + i + j); }); } else if (k === 'cases') add(box, std(0x101010, 0.4), x, y, BACK + 0.25, 0.06, 0.03, 0.03); else if (k === 'shelves-tagged') add(box, std(0xe8dcc0, 0.8), x + 0.2, y + 0.1, BACK + 0.15, 0.12, 0.16, 0.01); } if (k === 'tanks') { const l = new THREE.PointLight(0x3aff8a, 3, 7, 1.6); l.position.set(cx, 1.2, BACK + 1); this.set.add(l); } break; }
      case 'walls-scratch': { const m = add(pane, std(0x111111, 0.9, 0, { transparent: true, opacity: 0.35 }), cx, 1.4, BACK + 0.01, w * 0.8, 1.6, 1); anim((t) => { m.material.opacity = 0.2 + 0.2 * Math.abs(Math.sin(t * 4)); }); break; }
      case 'eggsacs': for (let i = 0; i < 9; i++) { const e = add(ball, std(0x9a948a, 0.9), at(0.1 + 0.09 * i), H - 0.5 - 0.3 * hash(i), -0.6 + 0.4 * hash(i * 3), 0.16, 0.22, 0.16); anim((t) => { e.scale.y = 0.22 + 0.02 * Math.sin(t * 2 + i); }); } break;
      case 'notebook': case 'logbooks': case 'receipts': case 'lease': case 'newspaper': case 'mail': for (let i = 0; i < 5; i++) add(box, std(0xe0d8c0, 0.8), at(0.5) + i * 0.08, 0.8 + i * 0.03, -1.6, 0.3, 0.02, 0.22); break;
      case 'tv': case 'tvs': { const n = k === 'tvs' ? 6 : 1; for (let i = 0; i < n; i++) { const x = at(k === 'tvs' ? 0.1 + 0.15 * i : 0.7); add(box, std(0x1a1a1a, 0.5), x, 0.6, -2.0, 0.7, 0.5, 0.4); const s = add(pane, glowMat(0x8ab0ff, 0.9), x, 0.62, -1.79, 0.56, 0.38, 1); anim((t) => { s.material.color.setHSL(0.6, 0.3, 0.4 + 0.2 * Math.sin(t * 9 + i * 2)); }); } break; }
      case 'recliner': { add(box, std(0x6a4a2a, 0.9), at(0.4), 0.4, -1.5, 1, 0.7, 0.9); add(box, std(0x5a3a1e, 0.9), at(0.4) - 0.45, 0.95, -1.5, 0.2, 0.9, 0.9); const man = this.person('neighbor', { height: 1.7 }); man.position.set(at(0.4), 0.35, -1.5); man.rotation.y = Math.PI / 2; this.ghost(man, 0x6a6058, 0.85); break; }
      case 'slippers': for (const dz of [-0.1, 0.1]) add(box, std(0x8a6a5a, 0.9), at(0.8), 0.04, -1.2 + dz, 0.28, 0.06, 0.1); break;
      case 'grate': case 'drainglow': { add(box, std(0x2a2a2a, 0.3, 0.7), at(0.45), 0.01, -0.3, 1.1, 0.02, 1.1); if (k === 'drainglow') { const s = glow(0x6aff7a, 1.6, 0.3); s.position.set(at(0.45), -0.5, -0.3); this.set.add(s); } break; }
      case 'hole': { const s = glow(0x203018, 2.2, 0.4); s.position.set(cx, -1, -0.2); this.set.add(s); break; }
      case 'tub': { add(box, white, at(0.45), 0.3, -1.6, 1.6, 0.6, 0.8); add(box, std(0x2a2a2a, 0.8), at(0.45), 0.55, -1.6, 1.4, 0.1, 0.6); break; }
      case 'claws': for (let i = 0; i < 4; i++) add(box, std(0x2a1a10, 0.9), at(0.4) + i * 0.08, 0.5, -1.19, 0.02, 0.4, 0.01); break;
      case 'posters': { const s = sign('JAZZ TONIGHT', 0.32, '#c8a040', '#2a1a0a'); s.position.set(at(0.5), 1.8, BACK + 0.02); this.set.add(s); break; }
      case 'desk': add(box, wood, at(0.4), 0.75, -1.7, 1.6, 0.08, 0.8); add(box, wood, at(0.4), 0.37, -1.7, 1.5, 0.7, 0.7); break;
      case 'jar': case 'answering-machine': case 'dish-steam': case 'redshoe': case 'bed-made': case 'handprint': case 'box-counter': case 'furnace': case 'photo': case 'bigtank': case 'cage-covered': {
        if (k === 'bigtank') { add(box, std(0x2a6a4a, 0.08, 0, { transparent: true, opacity: 0.4, emissive: 0x0a4020 }), at(0.6), 1.2, BACK + 0.7, 2.4, 2, 0.9); const l = new THREE.PointLight(0x3aff8a, 5, 8, 1.5); l.position.set(at(0.6), 1.5, BACK + 1.4); this.set.add(l); }
        if (k === 'cage-covered') { add(box, std(0x3a2a3a, 1), at(0.5), 1.1, -1.6, 0.7, 1, 0.7); }
        if (k === 'furnace') { add(box, std(0x3a3632, 0.5, 0.4), at(0.6), 1, BACK + 0.6, 1.2, 2, 1); const f = glow(0xff6010, 1.5, 0.8); f.position.set(at(0.6), 0.6, BACK + 1.15); this.set.add(f); anim((t) => { f.material.opacity = 0.6 + 0.3 * Math.sin(t * 11); }); }
        if (k === 'handprint') { const m = add(new THREE.CircleGeometry(0.1, 12), glowMat(0x3a2418, 0.85), at(0.7), 0.9, BACK + 0.02, 1, 1.3, 1); anim((t) => { const s = 1 + 0.03 * t; m.scale.set(s, 1.3 * s, 1); }); }
        if (k === 'photo') { add(box, std(0x6a5a3a, 0.6), at(0.5), 1.9, BACK + 0.04, 0.6, 0.45, 0.04); }
        if (k === 'bed-made') { add(box, std(0xd8d0c0, 0.9), at(0.5), 0.35, -1.6, 2, 0.4, 1.2); }
        if (k === 'box-counter') { add(box, std(0x5a3a22, 0.7), at(0.4), 0.55, -1.6, 2.4, 1.1, 0.8); }
        if (k === 'dish-steam') this.steam(at(0.6), 1.2, -1.7);
        break; }
      case 'pump': { add(box, std(0xc8a020, 0.5, 0.3), at(0.35), 0.35, -1.8, 0.7, 0.7, 0.5); const h = add(rod, std(0x111111, 0.8), at(0.35) + 0.6, 0.05, -1, 0.06, 1.2, 0.06); h.rotation.z = Math.PI / 2; break; }
      case 'stairs': for (let i = 0; i < 6; i++) add(box, std(0x5a5a55, 0.9), at(0.85) + i * 0.25, 0.15 + i * 0.3, BACK + 0.8, 0.3, 0.3, 1.2); break;
      case 'bones': for (let i = 0; i < 12; i++) add(rod, std(0xd8d0b8, 0.7), at(0.2) + i * 0.12, 0.03, -1.4 - (i % 3) * 0.1, 0.02, 0.3 - i * 0.015, 0.02).rotation.z = Math.PI / 2; break;
      case 'caps': for (let i = 0; i < 40; i++) { const a = i * 0.5, r = 0.05 + i * 0.012; add(rod, std(i % 2 ? 0xc8a040 : 0x9a3a2a, 0.4, 0.6), at(0.6) + Math.cos(a) * r, 0.01, -1.3 + Math.sin(a) * r * 0.6, 0.03, 0.01, 0.03); } break;
      case 'shelf-dry': add(box, wood, at(0.25), M(64) + 1.0, BACK + 0.4, 1.5, 0.08, 0.5); break;
      case 'plates-porch': for (let i = 0; i < 4; i++) add(rod, white, at(0.3) + i * 0.4, 0.02, -0.9, 0.16, 0.02, 0.16); break;
      case 'spoons': for (let i = 0; i < 3; i++) { const s = add(rod, metal, at(0.3) + i * 0.25, 1.15, -1.9, 0.015, 0.35, 0.015); anim((t) => { s.rotation.z = 0.6 * Math.sin(t * 2 + i); }); } break;
      case 'perch': add(rod, wood, at(0.4), 1.0, -1.8, 0.03, 2, 0.03); add(rod, wood, at(0.4), 1.9, -1.8, 0.02, 0.6, 0.02).rotation.z = Math.PI / 2; break;
      case 'feathers': for (let i = 0; i < 16; i++) { const f = add(pane, std(0x2a9a4a, 0.8, 0, { side: THREE.DoubleSide }), at(hash(i)), 0.02 + 0.01 * i, -0.3 - hash(i * 3), 0.1, 0.18, 1); f.rotation.x = -Math.PI / 2; } break;
      case 'nopets': { const s = sign('NO PETS ALLOWED', 0.34, '#e8e0cc', '#7a1a1a'); s.position.set(at(0.35), 1.8, BACK + 0.02); this.set.add(s); break; }
      case 'bowls': for (let i = 0; i < 6; i++) { add(rod, std(0xb8b0a0, 0.4, 0.3), at(0.1 + 0.14 * i), 0.05, -1.2, 0.18, 0.1, 0.18); } break;
      case 'beds-closet': add(box, std(0x2a1a12, 0.8), at(0.8), 1.2, BACK + 0.35, 1.2, 2.4, 0.5); add(box, std(0xd8c8b0, 0.9), at(0.8), 0.15, BACK + 0.6, 1, 0.2, 0.5); break;
      case 'truck': { const s = sign('I-70', 0.4, '#2a5a8a', '#fff'); s.position.set(at(0.6), 2.2, BACK + 0.02); this.set.add(s); break; }
      case 'suitcases': for (let i = 0; i < 4; i++) add(box, std([0x5a3a22, 0x2a3a5a, 0x5a2a2a, 0x3a4a3a][i], 0.7), at(0.2) + i * 0.6, 0.35, -1.6, 0.5, 0.7, 0.25); break;
      case 'stocking': add(box, std(0xa82a2a, 0.9), at(0.8), 1.4, BACK + 0.05, 0.25, 0.45, 0.05); break;
      case 'prints': for (let i = 0; i < 10; i++) { const m = add(new THREE.CircleGeometry(0.05, 10), glowMat(0x3a2010, 0.7), at(0.1 + 0.08 * i), 0.012, -0.6 + (i % 2) * 0.15, 1, 1.6, 1); m.rotation.x = -Math.PI / 2; } break;
      case 'corner': add(box, std(0x101010, 0.9), x0 + w - 0.3, H / 2, BACK + 0.3, 0.6, H, 0.6); break;
      case 'forsale': { const s = sign('CHARMING · PRICED TO MOVE', 0.3, '#e8e0cc', '#7a1a1a'); s.position.set(at(0.4), 1.7, BACK + 0.02); this.set.add(s); break; }
      case 'chairs-eleven': for (let i = 0; i < 11; i++) { const x = at(0.05 + 0.085 * i); add(box, std([0x5a3a22, 0x3a3a4a, 0x6a4a3a, 0x4a5a3a][i % 4], 0.8), x, 0.45, -2.0, 0.6, 0.1, 0.5); add(box, std(0x3a2a1a, 0.8), x - 0.25, 0.8, -2.0, 0.08, 0.7, 0.5); } break;
      case 'furniture-moving': for (let i = 0; i < 4; i++) { const b = add(box, std([0x5a3a22, 0x3a3a4a][i % 2], 0.8), at(0.2 + 0.2 * i), 0.4, -2.0, 0.8, 0.8, 0.6); anim((t) => { b.position.x = at(0.2 + 0.2 * i) + 0.4 * Math.sin(t * 0.3 + i * 1.7); }); } break;
      case 'counter': add(box, std(0x5a3a22, 0.7), at(0.5), 0.55, -1.7, 2.4, 1.1, 0.7); break;
      case 'umbrellas': for (let i = 0; i < 5; i++) add(rod, std(0x1a1a1a, 0.6), at(0.85) + i * 0.1, 0.5, BACK + 0.5, 0.02, 1, 0.02); break;
      case 'glass-eye': add(ball, std(0xf0f0f0, 0.1), at(0.5), 1.0, -1.5, 0.04, 0.04, 0.04); break;
      case 'rings': for (let i = 0; i < 6; i++) add(new THREE.TorusGeometry(0.04, 0.008, 6, 16), std(0xd8b040, 0.2, 0.9), at(0.3) + i * 0.1, 1.0, -1.5, 1, 1, 1); break;
      case 'phone': add(box, std(0x1a1a1a, 0.4), at(0.4), 1.0, -1.6, 0.08, 0.15, 0.01); break;
      case 'kept-shelf': { add(box, wood, at(0.5), 1.5, BACK + 0.3, 2.4, 0.08, 0.4); const n = this.run?.kept ?? 0; for (let i = 0; i < 12; i++) { const s = glow(i < (this.keptCount || 0) ? 0xff6a3a : 0x3a3a3a, 0.3, 0.4); s.position.set(at(0.5) - 1.1 + 0.2 * i, 1.65, BACK + 0.35); this.set.add(s); } break; }
      case 'pan': add(rod, std(0x2a2a2a, 0.4, 0.6), at(0.3), 0.97, -1.8, 0.22, 0.04, 0.22); this.steam(at(0.3), 1.1, -1.8); break;
      default: break;
    }
  }
  steam(x, y, z) { const g = []; for (let i = 0; i < 5; i++) { const s = glow(0xd8d8d8, 0.4, 0.15); this.set.add(s); g.push(s); } this.anim.push((t) => g.forEach((s, i) => { const k = (t * 0.4 + i / 5) % 1; s.position.set(x + 0.1 * Math.sin(t + i), y + k * 1.2, z); s.material.opacity = 0.2 * (1 - k); s.scale.setScalar(0.3 + k * 0.6); })); }
  motes(end) { const n = PHONE ? 80 : 220, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = hash(i) * end; p[i * 3 + 1] = hash(i * 3) * H; p[i * 3 + 2] = BACK + hash(i * 5) * (FRONT - BACK); } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xd8c8a8, size: 0.025, transparent: true, opacity: 0.5 })); this.set.add(m); return m; }
  burst(x, y, color, n = 14) { for (let i = 0; i < n; i++) { const s = glow(color, 0.18, 0.9); s.position.set(x, y, 0); this.set.add(s); this.parts.push({ s, vx: (hash(i + this.time) - 0.5) * 4, vy: 1 + hash(i * 3 + this.time) * 3, t: 0 }); } }
  /** Something happened in the run (keep-core says). */
  event(name, r) {
    const p = r.p;
    if (name === 'struck') { this.shake = 0.6; this.flash = 1; this.burst(M(p.x), 1.2, 0xc81d25, 22); }
    else if (name === 'dodged') { this.shake = 0.25; this.burst(M(p.x), 1, 0xffffff, 10); }
    else if (name === 'swarm' || name === 'drop' || name === 'fell') { this.shake = 0.3; this.flash = 0.4; }
    else if (name === 'truth') this.burst(M(p.x), 1.3, 0xffe6a8, 16);
    else if (name === 'scrubbed') this.burst(M(p.x), 0.4, 0x9ad8ff, 14);
    else if (name === 'tell') this.dreadT = 1;
    else if (name === 'stir') { this.dreadT = 0.9; this.shake = 0.12; }
    else if (name === 'chill') { this.flash = 0.35; this.shake = 0.15; }
    else if (name === 'thing') { this.flash = 0.6; this.shake = 0.3; }
  }
  draw(r, dt) {
    if (this.run !== r) this.open(r); this.time += dt; const t = this.time, p = r.p, L = r.L, px = M(p.x), py = M(p.y);
    // Chestnut
    const speed = p.ground ? Math.min(1.4, Math.abs(p.vx) / 140) : 0.3; this.pose(this.k, px, py, p.face, speed, dt, 0, r.nerve < 40 ? 0.6 : 0);
    if (p.act > 0 || r.near()?.kind === 'stain' && false) { this.reach(this.k, 0, -1.2 + 0.3 * Math.sin(t * 14), -0.5); this.reach(this.k, 1, -1.0 - 0.3 * Math.sin(t * 14), -0.5); }
    if (p.still) { this.k.position.y -= 0.06; }
    this.k.visible = !(p.hurt > 0 && Math.floor(t * 16) % 2);
    // the light: the battery runs it down, the dark is hungry
    const bat = r.battery / 100, flick = r.dark ? 0 : bat < 0.15 ? (Math.sin(t * 37) > 0.2 ? 1 : 0.25) : 1;
    this.torch.position.set(px + 0.2 * p.face, py + 1.45, 0.6); this.torchAim.position.set(px + 4 * p.face, py + 0.7, -0.6); this.torch.intensity = (10 + 38 * bat) * flick; this.halo.position.set(px, py + 1.6, 1.2); this.halo.intensity = r.dark ? 0.6 : 2.2;
    const fl = r.flick > 0 ? (hash(Math.floor(t * 18)) > 0.45 ? 0.08 : 0.7) : 1; this.torch.intensity *= fl > 0.5 ? 1 : 0.2;
    this.hemi.intensity = (0.12 + 0.18 * bat) * fl; for (const q of this.lamps) q.l.intensity = q.base * (0.35 + 0.65 * bat) * (0.85 + 0.15 * Math.sin(t * 3 + q.ph) * (hash(Math.floor(t * 8) + q.ph) > 0.92 ? 4 : 1)) * fl;
    // jobs
    r.stains.forEach((s, i) => { const v = this.stains[i], left = 1 - s.done / s.work; v.m.material.opacity = 0.92 * left; v.sp.material.opacity = 0.8 * left; const here = Math.abs(s.x - p.x) < 40 && left > 0; v.ring.material.opacity = here ? 0.35 + 0.2 * Math.sin(t * 6) : 0; });
    r.truths.forEach((q, i) => { const g = this.truths[i]; g.visible = !q.got; g.children[0].material.opacity = 0.35 + 0.25 * Math.sin(t * 3 + i); g.rotation.y = 0.3 * Math.sin(t + i); });
    this.climaxGlow.material.opacity = r.ready ? 0.5 + 0.3 * Math.sin(t * 4) : 0.08; this.thingItem.rotation.y = t * 0.6;
    // small ones
    r.foes.forEach((f, i) => { const g = this.foes[i]; g.position.set(M(f.x), 0, -0.2); g.rotation.y = f.dir > 0 ? 0 : Math.PI; if (f.kind === 'feather' || f.kind === 'tag' || f.kind === 'ember') g.position.y = 0.2 + 0.15 * Math.sin(t * 6 + i); if (f.kind === 'spider' || f.kind === 'roach' || f.kind === 'rat') g.children.forEach((c, k) => { if (k) c.rotation.y = 0.4 * Math.sin(t * 22 + k); }); });
    r.drops.forEach((d, i) => { const m = this.drops[i]; m.position.set(M(d.x), d.t < 0 ? H - 0.3 : M(Math.max(-40, d.y)), -0.2); m.visible = d.y > -45; if (d.t >= 0 && d.t < 0.55) m.position.x += 0.04 * Math.sin(t * 60); });
    this.heat.forEach((m) => { m.material.opacity = 0.12 + 0.08 * Math.sin(t * 5); });
    if (this.water) { const pos = this.water.geometry.attributes.position, wl = M(Math.max(-30, r.water)); for (let i = 0; i < pos.count; i++) pos.setY(i, 0.04 * Math.sin(pos.getX(i) * 1.7 + t * 2)); pos.needsUpdate = true; this.water.position.y = wl; this.water.visible = r.water > -20; }
    // the people of the tale
    // each room's people begin their scene when Chestnut walks in, not before
    for (const q of this.people) { const room = L.rooms.findIndex((R) => q.x0 >= R.x0 - 1 && q.x0 < R.x1), t0 = r.entered[room]; this.walk(q, r, dt, t0 === undefined ? 0 : r.t - t0); }
    // the thing
    this.beastDraw(r, dt, t);
    // set pieces
    for (const fn of this.anim) fn(t);
    this.parts = this.parts.filter((q) => { q.t += dt; q.vy -= 6 * dt; q.s.position.x += q.vx * dt; q.s.position.y += q.vy * dt; q.s.material.opacity = Math.max(0, 0.9 - q.t * 1.2); if (q.t > 0.8) { q.s.removeFromParent(); return false; } return true; });
    // dread: the red light breathes with its attention
    this.dreadT = Math.max(0, (this.dreadT || 0) - dt); this.dread.position.set(M(r.thing.x), 1.4, 0.4); this.dread.intensity = (r.attention / 100) * 3 + this.dreadT * 8 + (r.woke || 0) * 1.6;
    this.flash = Math.max(0, this.flash - dt * 2); this.R.toneMappingExposure = 1.15 + this.flash * 0.8;
    // camera: a little ahead of him, shaking when the house hits back
    this.shake = Math.max(0, this.shake - dt); const sh = this.calm ? 0 : this.shake * 0.25;
    const close = r.ready && px > M(L.climax) - 6 ? 1 : 0; this.zoom = (this.zoom || 0) + (close - (this.zoom || 0)) * Math.min(1, dt * 1.6); this.close = close;
    this.cx += (px + 1.4 * p.face * (1 - this.zoom) + 0.8 * this.zoom - this.cx) * Math.min(1, dt * 2.5);
    this.cam.position.set(this.cx + sh * Math.sin(t * 71), 2.1 - 0.5 * this.zoom + py * 0.5 + sh * Math.cos(t * 53), this.dist * (1 - 0.38 * this.zoom)); this.look.set(this.cx, 1.25 + py * 0.5, -0.4); this.cam.lookAt(this.look);
    this.R.render(this.S, this.cam);
  }
  /** Each person moves the way the tale has them move. */
  walk(q, r, dt, t) {
    const x0 = M(q.x0), x1 = M(q.x1), s = q.seed, root = q.root, z = -1.1 - 0.4 * (q.i % 2);
    const loop = (period) => ((t + s * period) % period) / period;
    switch (q.act) {
      case 'carry-out': { const k = Math.min(1, t / 12); const x = x1 - (x1 - x0 - 0.6) * k - q.i * 1.2; this.pose(root, x, 0, -1, k < 1 ? 0.7 : 0, dt, z); this.reach(root, 0, -0.6, -0.3); root.visible = k < 1; break; }
      case 'fight-door': { const k = loop(5.5), x = x0 + 0.8 + (x1 - x0 - 1.6) * (k < 0.7 ? k / 0.7 : 1 - (k - 0.7) / 0.3); this.pose(root, x, 0, k < 0.7 ? -1 : 1, k < 0.7 ? 1.2 : 0.3, dt, -0.8, 1); this.reach(root, 0, -1.6, -0.3); this.reach(root, 1, -1.2 + 0.5 * Math.sin(t * 9), -0.2); break; }
      case 'listen-wall': case 'peer-grate': case 'pump': case 'wait-door': { const x = q.act === 'wait-door' ? x0 + 0.9 + 0.8 * q.i : x0 + (0.3 + 0.4 * s) * (x1 - x0); this.pose(root, x, 0, q.act === 'listen-wall' ? 0 : -1, 0, dt, z); if (q.act === 'pump') this.reach(root, 0, -0.9 + 0.5 * Math.sin(t * 4 + s * 5), -0.6); break; }
      case 'carry-cage': case 'open-doors': case 'claim': { const k = loop(q.act === 'claim' ? 14 : 18), x = x0 + 0.6 + (x1 - x0 - 1.2) * (k < 0.5 ? k * 2 : 2 - k * 2); this.pose(root, x, 0, k < 0.5 ? 1 : -1, 0.7, dt, z); break; }
      case 'leave-house': { const k = Math.min(1, Math.max(0, (t - q.i * 2.2) / 7)); const x = x0 + (x1 - x0) * 0.8 * (1 - k) + 0.3; this.pose(root, x, 0, -1, k > 0 && k < 1 ? 0.8 : 0, dt, z); root.visible = k < 1; break; }
      case 'flee-scream': { const k = Math.min(1, t / 4); this.pose(root, x1 - (x1 - x0) * k, 0, -1, k < 1 ? 1.6 : 0, dt, z, 1); root.visible = k < 1; this.reach(root, 0, -2.4, -0.3); this.reach(root, 1, -2.4, -0.3); break; }
      default: this.pose(root, (x0 + x1) / 2, 0, 0, 0, dt, z);
    }
  }
  beastDraw(r, dt, t) {
    const b = r.thing, P = this.beast, g = P.g, x = M(b.x), st = b.state, kind = P.kind, face = b.dir;
    const rear = st === 'TELL' ? Math.min(1, b.t / 0.7) : 0, lunge = st === 'LUNGE';
    g.position.set(x, 0, -0.5); g.rotation.y = face > 0 ? 0 : Math.PI;
    const watch = st !== 'WAIT', eyeOn = watch || r.attention > 40 || r.woke > 0; for (const e of P.eyes) e.visible = eyeOn;
    if (kind === 'serpent') P.seg.forEach((m, i) => { const lift = (rear * 1.4 + (lunge ? 0.6 : 0)) * Math.max(0, 1 - i / 6); m.position.set(-i * 0.2, 0.2 + lift + 0.04 * Math.sin(t * 3 - i * 0.5), 0.25 * Math.sin(t * (st === 'STALK' ? 5 : 1.5) - i * 0.45)); });
    else if (kind === 'spider' || kind === 'beetle') { P.seg.forEach((l, i) => { l.rotation.y = (st === 'STALK' || lunge ? 0.5 : 0.08) * Math.sin(t * (lunge ? 30 : 12) + i * 1.3); }); g.position.y = rear * 0.4; g.rotation.z = rear * 0.4; }
    else if (kind === 'gator') { if (P.jaw) P.jaw.rotation.z = (rear + (lunge ? 1 : 0)) * 0.5; P.seg.forEach((m, i) => { m.position.z = 0.2 * Math.sin(t * (st === 'STALK' ? 6 : 1.5) - i * 0.6); }); g.position.y = st === 'WAIT' ? -0.35 : 0; }
    else if (kind === 'rats') P.seg.forEach((m, i) => { m.position.x = (hash(i) - 0.5) * 1.6 + 0.2 * Math.sin(t * 9 + i); m.position.z = (hash(i * 5) - 0.5) * 0.8 + 0.1 * Math.cos(t * 7 + i); });
    else if (kind === 'parrot') { P.wings.forEach((w, i) => { w.rotation.x = (i ? 1 : -1) * (0.3 + 0.6 * Math.abs(Math.sin(t * (watch ? 14 : 2)))); }); g.position.y = watch ? 0.4 + 0.3 * Math.sin(t * 3) : 0; }
    else if (P.ghost) { this.pose(P.ghost, 0, 0, 1, st === 'STALK' || lunge ? 1.2 : 0, dt, 0, rear); P.ghost.rotation.y = Math.PI / 2; P.seg.forEach((m, i) => { const a = t * (watch ? 2.5 : 0.8) + i * 0.63; m.position.set(0.7 * Math.cos(a), 1 + 0.6 * Math.sin(a * 1.3), 0.5 * Math.sin(a)); m.rotation.z = a; }); }
    else if (kind === 'fishman') { P.seg[0].position.y = 1.2 + 0.15 * Math.sin(t * 1.5) + rear * 0.4; }
    else if (kind === 'house') P.seg.forEach((m, i) => { m.position.x = (hash(i) - 0.5) * 1.4 + (watch ? 0.3 * Math.sin(t * 2 + i) : 0); m.rotation.y = watch ? 0.3 * Math.sin(t + i) : 0; });
    else if (kind === 'fire') { P.seg.forEach((m, i) => { m.scale.y = 1 + 0.5 * Math.sin(t * 13 + i * 2) + rear; m.position.y = 0.6 + 0.2 * Math.sin(t * 9 + i); }); P.light.intensity = 5 + 3 * Math.sin(t * 17) + rear * 6; }
    if (lunge) g.position.x += 0.1 * face;
  }
}
