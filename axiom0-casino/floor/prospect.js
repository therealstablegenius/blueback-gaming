/**
 * PROSPECT — the warehouse on Prospect Avenue, Kansas City, MO. Your place, alone (or with your crew).
 *  THE GARAGE: the 1981 Trans Am, the 1983 280ZX, the 2007 Escalade ESV and two crew vans, under spotlights.
 *  THE TV LOUNGE: a wall of six TVs playing MF DOOM and Eric B. & Rakim (official uploads), designer furniture
 *  (emerald velvet, the green-red-green web stripe, marble and gold, a crystal chandelier), the pool table.
 *  SECURITY: four monitors by the board fed live by cameras outside the warehouse (prospect-outside.js).
 *  THE MISSION BOARD: a map of KCMO with every job pinned. THE VAULT: the studio. THE LOFT: kitchen, bed, armory.
 *  Take a car out on a street job (it plays in the Truth Ave streets with your own ride, KCPD and all) or take a
 *  job through any other Blueback game. Rep moves you from PROSPECT to BOSS. Crews of five share the warehouse.
 *  AFK are Blueback test tokens: no real money.
 */
import { place } from './bb-campaign.js';
import * as THREE from './three.module.js';
import { CARS, RANKS, rankOf, STREET_JOBS, WORLD_JOBS, unlocked, prospectOf, startStreetJob, WAREHOUSE, roomAt, walkable, SAVE_KEY, TV_VIDEOS } from './prospect-core.js';
import { homography } from './estate-house.js';
import { buildOutside } from './prospect-outside.js';
import { buildCoachwork, brickUV } from './prospect-render.js';
import { CREW_RE, crewCode } from './heist-core.js';
import { arriveCity } from './truth-ave-travel.js';
import { buildAero } from './aero-vehicles.js';
import { buildRunner, animateHuman } from './truth-ave-humans.js';
import { createCopilot } from './ez-copilot.js';
import { createJukebox } from './bb-music.js';
import { createRecord } from './run-record.js';
const record = createRecord({ game: 'Prospect', state: () => [me, st], playing: () => true }); // counted time, full-state hash, SHA-256 seals

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const loadSave = () => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch { return {}; } };
const patchSave = (fn) => { const v = loadSave(); fn(v); try { localStorage.setItem(SAVE_KEY, JSON.stringify(v)); } catch { /* */ } return v; };
const clamp = THREE.MathUtils.clamp;
const toast = (msg, ms = 3800) => { const el = $('pr-toast'); el.textContent = msg; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, ms); };
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(pointer: coarse)').matches || params.has('touch');

/* ---------------- renderer ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.25 : 1.75)); renderer.shadowMap.enabled = true; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
$('stage').append(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a0a0d);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 300); scene.add(camera);
const resize = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();
// Approximate warehouse strip lights in a shared prefiltered reflection probe.
// This is authored radiance, not ray-traced or scene-accurate reflection/GI.
{
  const sk = new THREE.Scene(), g = new THREE.SphereGeometry(100, 16, 8);
  sk.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x667480, side: THREE.BackSide })));
  const strip = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(2.2, 2.0, 1.75), side: THREE.DoubleSide, toneMapped: false });
  for (const x of [-38, 0, 38]) {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(14, 96), strip);
    o.position.set(x, 62, 0); o.rotation.x = Math.PI / 2; sk.add(o);
  }
  const fill = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(.8, 1.0, 1.25), side: THREE.DoubleSide, toneMapped: false });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(55, 32), fill); panel.position.set(-60, 14, -10); panel.rotation.y = Math.PI / 2; sk.add(panel);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(sk, 0.02).texture; pm.dispose();
  sk.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); strip.dispose(); fill.dispose(); sk.children[0].material.dispose();
}
scene.add(new THREE.HemisphereLight(0xb8c4d6, 0x2a2018, 0.55));
function canvasTex(w, h, draw, rep = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t; }
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const box = (g, w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
const cyl = (g, r0, r1, h, m, x, y, z, seg = 16) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); c.position.set(x, y, z); c.castShadow = true; g.add(c); return c; };
const label = (text, w, h, color = '#ffd36b', bg = null, font = 'Georgia') => { const t = canvasTex(1024, Math.round(1024 * h / w), (x, W, H) => { if (bg) { x.fillStyle = bg; x.fillRect(0, 0, W, H); } x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; let sz = H * 0.7; x.font = `900 ${sz}px ${font}`; while (x.measureText(text).width > W * 0.92 && sz > 10) { sz -= 4; x.font = `900 ${sz}px ${font}`; } x.shadowColor = color; x.shadowBlur = bg ? 0 : 24; x.fillText(text, W / 2, H / 2); }); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: !bg, toneMapped: false })); };

/* ---------------- the warehouse ---------------- */
const W = WAREHOUSE, HW = W.w / 2, HD = W.d / 2;
// Original brick and sealed-concrete surfaces, generated once from local
// seeded canvas art. Geometry UVs are in real-world wall metres.
const brick = new THREE.MeshStandardMaterial({ map: canvasTex(1024, 1024, (x,w,h) => {
  let seed=89731; const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  x.fillStyle='#51483f';x.fillRect(0,0,w,h);
  for(let r=0;r<16;r++)for(let c=-1;c<8;c++){
    const px=c*128+(r%2?64:0)+4,py=r*64+3,v=95+Math.floor(rnd()*33);
    const grad=x.createLinearGradient(0,py,0,py+58);
    grad.addColorStop(0,`rgb(${v+12},${Math.floor(v*.60)+7},${Math.floor(v*.42)+6})`);
    grad.addColorStop(.21,`rgb(${v},${Math.floor(v*.59)},${Math.floor(v*.41)})`);
    grad.addColorStop(.86,`rgb(${v-5},${Math.floor(v*.56)},${Math.floor(v*.40)})`);
    grad.addColorStop(1,`rgb(${v-14},${Math.floor(v*.46)},${Math.floor(v*.32)})`);
    x.fillStyle=grad;x.fillRect(px,py,120,58);
    for(let k=0;k<110;k++){
      const light=rnd()>.55;x.fillStyle=light?'rgba(237,197,153,.095)':'rgba(23,14,10,.12)';
      x.fillRect(px+2+rnd()*116,py+2+rnd()*54,1+rnd()*3,1+rnd()*2);
    }
  }
}),roughness:.91 });
const epoxy = new THREE.MeshStandardMaterial({map:canvasTex(512,512,(x,w,h)=>{
  let seed=97183;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  x.fillStyle='#33363a';x.fillRect(0,0,w,h);
  for(let k=0;k<80;k++){
    const px=rnd()*w,py=rnd()*h,r=12+rnd()*45,gradient=x.createRadialGradient(px,py,0,px,py,r);
    gradient.addColorStop(0,rnd()>.55?'rgba(23,22,20,.085)':'rgba(140,141,138,.08)');gradient.addColorStop(1,'rgba(0,0,0,0)');
    x.fillStyle=gradient;x.fillRect(px-r,py-r,r*2,r*2);
  }
  for(let k=0;k<9000;k++){x.fillStyle=rnd()>.45?'rgba(220,220,216,.045)':'rgba(20,20,20,.08)';x.fillRect(rnd()*w,rnd()*h,1,1);}
},[16,9]),roughness:.38,metalness:.04});
const brickBox=(g,w,h,d,m,x,y,z)=>{const b=box(g,w,h,d,m,x,y,z);brickUV(b.geometry,w,h,d);return b;};
const steel = M(0x2b2f36, { metalness: 0.8, roughness: 0.35 }), gold = M(0xd4a54a, { metalness: 0.9, roughness: 0.25 }), black = M(0x0d0e11, { roughness: 0.4 }), leather = M(0x2a1a12, { roughness: 0.5 }), wood = M(0x5a3a22, { roughness: 0.55 });
const hall = new THREE.Group(), garageShadows = []; scene.add(hall);
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W.w, W.d), epoxy); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; hall.add(fl);
  // garage floor markings
  const parking = new THREE.MeshBasicMaterial({ map: canvasTex(256,512,(x,w,h)=>{x.clearRect(0,0,w,h);x.strokeStyle='#b69b50';x.lineWidth=5;x.strokeRect(4,5,w-8,h-10);}), transparent:true, opacity:.72, depthWrite:false });
  for (const s of W.carSlots) { const ln = new THREE.Mesh(new THREE.PlaneGeometry(3.4,7),parking); ln.rotation.x=-Math.PI/2;ln.position.set(s.x,.012,s.z);hall.add(ln); }
  box(hall, W.w, 0.3, W.d, M(0x1a1b20, { roughness: 0.9 }), 0, W.h, 0);
  for (const sx of [-1, 1]) brickBox(hall, 0.5, W.h, W.d, brick, sx * HW, W.h / 2, 0);
  brickBox(hall, W.w, W.h, 0.5, brick, 0, W.h / 2, -HD);
  // the street side: roll-up doors on the garage, brick elsewhere
  brickBox(hall, 40, W.h, 0.5, brick, 12, W.h / 2, HD); brickBox(hall, 24, 3.4, 0.5, brick, -20, W.h - 1.7, HD);
  for (let k = 0; k < 3; k++) { const door = box(hall, 7.4, 5.6, 0.15, new THREE.MeshStandardMaterial({ map: canvasTex(128, 256, (x, w, h) => { x.fillStyle = '#8a9099'; x.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { x.fillStyle = '#6b7079'; x.fillRect(0, y, w, 3); } }), metalness: 0.6, roughness: 0.4 }), -28 + 4 + k * 8, 2.8, HD - 0.3); void door; }
  // steel trusses and skylights
  for (let x = -28; x <= 28; x += 8) { box(hall, 0.3, 0.6, W.d, steel, x, W.h - 0.5, 0); for (let z = -15; z <= 15; z += 6) { const d = box(hall, 0.12, 0.12, 2.4, steel, x, W.h - 1.3, z); d.rotation.x = 0.6; } }
  for (let x = -24; x <= 24; x += 16) { const sky = new THREE.Mesh(new THREE.PlaneGeometry(5, 3), new THREE.MeshBasicMaterial({ color: 0x9cc4e4 })); sky.rotation.x = Math.PI / 2; sky.position.set(x, W.h - 0.16, -6); hall.add(sky); }
  // interior walls (brick, a little lower than the roof)
  for (const [x0, z0, x1, z1] of W.walls) { const len = Math.hypot(x1 - x0, z1 - z0); brickBox(hall, x0 === x1 ? 0.3 : len, 4.2, x0 === x1 ? len : 0.3, brick, (x0 + x1) / 2, 2.1, (z0 + z1) / 2); }
  // the neon sign over the lounge
  const neon = label('PROSPECT', 12, 2.4, '#ffd36b'); neon.position.set(2, 6.6, -HD + 0.3); hall.add(neon);
  const neonL = new THREE.PointLight(0xffc35a, 6, 22, 1.6); neonL.position.set(2, 6, -HD + 2); hall.add(neonL);
  const vault = label('THE VAULT', 7, 1.4, '#7dd3fc'); vault.position.set(22, 5.2, -HD + 0.3); hall.add(vault);
  const kc = label('KCMO', 4, 1.2, '#ff5ca8'); kc.position.set(-HW + 0.3, 6.5, 6); kc.rotation.y = Math.PI / 2; hall.add(kc);
  // lights: work lights over the garage, warm light in the lounge and loft, cool in the studio
  for (const [x, z, c, i] of [[-27, -12, 0xffffff, 14], [-27, 0, 0xffffff, 14], [-27, 10, 0xffffff, 14], [-15, -10, 0xffffff, 14], [-15, 4, 0xffffff, 14], [2, -8, 0xffe0b0, 12], [2, 11, 0xffe0b0, 10], [22, -9, 0x9fd8ff, 10], [22, 9, 0xffe0b0, 10]]) { const l = new THREE.SpotLight(c, i * 30, 26, 0.75, 0.5, 1.4); l.position.set(x, W.h - 1.2, z); l.target.position.set(x, 0, z); l.castShadow = x < -10;
    if (l.castShadow) { l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; garageShadows.push(l.shadow); }
    hall.add(l, l.target); }
}
place(scene, camera, [{ kind: 'poster', x: -HW + 0.36, y: 5.2, z: -6, yaw: Math.PI / 2, w: 4.2, k: 0 }, { kind: 'tv', x: 12, y: 6.1, z: HD - 0.4, yaw: Math.PI, w: 3.6 }]); // campaign poster and screen
/* ---------------- the cars ---------------- */
function buildRide(car) {
  if (car.model) return buildAero(car.model);
  const g = buildCoachwork(car,{low:coarse});
  if (car.kind === 'van') for (const sx of [-1, 1]) {
    const lv = label('PROSPECT', 4.4, 0.7, '#' + car.trim.toString(16).padStart(6, '0'));
    lv.position.set(sx * 1.015, 1.9, -0.4); lv.rotation.y = sx * Math.PI / 2; g.add(lv);
  }
  const plate = label(car.id.toUpperCase(), 0.6, 0.18, '#111', '#f4f1ea', 'Arial');
  const back = { van: -3.34, suv: -2.87, coupe: -2.55, fastback: -2.29 }[car.kind];
  plate.position.set(0, 0.72, back); plate.rotation.y = Math.PI; g.add(plate);
  return g;
}
const rides = CARS.map((car, i) => { const g = buildRide(car), s = W.carSlots[i]; g.position.set(s.x, 0, s.z); g.rotation.y = Math.PI; scene.add(g); const tag = label(car.name.toUpperCase(), 4.2, 0.45, '#ffd36b'); tag.position.set(s.x, 3.4, s.z); scene.add(tag); return { car, g, tag, x: s.x, z: s.z }; });
// garage gear: tool chests, a two-post lift
for (let k = 0; k < 3; k++) box(scene, 1.6, 1.1, 0.6, M(0xb91c1c, { metalness: 0.5, roughness: 0.3 }), -30.5, 0.55, -16 + k * 1.8).rotation.y = Math.PI / 2;
for (const sx of [-1, 1]) box(scene, 0.25, 4.2, 0.25, M(0x2563eb, { metalness: 0.4 }), -15 + sx * 1.6, 2.1, -16.5);

/* ---------------- the lounge, the board, the studio, the loft ---------------- */
// sectional, rug, pool table, the TV wall (six screens on the back wall)
// designer lounge: emerald velvet, the green-red-green web stripe, marble and gold, a crystal chandelier
const velvet = new THREE.MeshPhysicalMaterial({ color: 0x0f4d2e, roughness: 0.85, sheen: 1, sheenColor: new THREE.Color(0x3fae74), sheenRoughness: 0.4 });
const webStripe = new THREE.MeshStandardMaterial({ map: canvasTex(256, 64, (x, w, h) => { x.fillStyle = '#0f5132'; x.fillRect(0, 0, w, h); x.fillStyle = '#b3141f'; x.fillRect(0, h * 0.36, w, h * 0.28); x.fillStyle = '#e8dcc0'; x.fillRect(0, h * 0.3, w, h * 0.04); x.fillRect(0, h * 0.66, w, h * 0.04); }), roughness: 0.75 });
const marble = new THREE.MeshPhysicalMaterial({ map: canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#f2efe9'; x.fillRect(0, 0, w, h); for (let k = 0; k < 26; k++) { x.strokeStyle = `rgba(${90 + k * 3},${90 + k * 3},${100 + k * 3},${0.15 + Math.random() * 0.25})`; x.lineWidth = 1 + Math.random() * 3; x.beginPath(); let px = Math.random() * w, py = 0; x.moveTo(px, py); while (py < h) { px += (Math.random() - 0.5) * 60; py += 20 + Math.random() * 30; x.lineTo(px, py); } x.stroke(); } }), roughness: 0.12, clearcoat: 1 });
const rug = new THREE.Mesh(new THREE.PlaneGeometry(13, 9), new THREE.MeshStandardMaterial({ map: canvasTex(1024, 712, (x, w, h) => { x.fillStyle = '#e9dcc0'; x.fillRect(0, 0, w, h); x.fillStyle = '#4a0f16'; x.fillRect(40, 40, w - 80, h - 80); x.strokeStyle = '#c9a24a'; x.lineWidth = 10; x.strokeRect(70, 70, w - 140, h - 140); x.lineWidth = 4; x.strokeRect(96, 96, w - 192, h - 192); x.fillStyle = '#0f5132'; x.beginPath(); x.ellipse(w / 2, h / 2, 210, 150, 0, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#c9a24a'; x.lineWidth = 8; x.stroke(); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; x.fillStyle = '#c9a24a'; x.beginPath(); x.arc(w / 2 + Math.cos(a) * 250, h / 2 + Math.sin(a) * 185, 12, 0, Math.PI * 2); x.fill(); } }), roughness: 1 }));
rug.rotation.x = -Math.PI / 2; rug.position.set(2, 0.02, -7); rug.receiveShadow = true; scene.add(rug);
function sofa(x, z, w, yaw) { const s = new THREE.Group(); box(s, w, 0.14, 1.2, gold, 0, 0.12, 0); box(s, w, 0.42, 1.15, velvet, 0, 0.4, 0); box(s, w, 0.85, 0.32, velvet, 0, 0.88, 0.45); box(s, w + 0.02, 0.16, 0.34, webStripe, 0, 1.22, 0.45); for (const sx of [-1, 1]) { box(s, 0.3, 0.7, 1.2, velvet, sx * (w / 2 - 0.15), 0.6, 0); box(s, 0.32, 0.08, 1.22, gold, sx * (w / 2 - 0.15), 0.96, 0); } for (let k = 0; k < Math.floor(w / 1.4); k++) { const p = box(s, 0.55, 0.5, 0.18, webStripe, -w / 2 + 0.9 + k * 1.4, 0.8, 0.22); p.rotation.x = -0.25; } s.position.set(x, 0, z); s.rotation.y = yaw; scene.add(s); }
sofa(2, -3.1, 7, 0); sofa(-2.7, -6.8, 4.2, Math.PI / 2); sofa(6.7, -6.8, 4.2, -Math.PI / 2);
// the marble coffee table on a gold base, wingback chairs in the stripe, gold side tables and floor lamps, a bar cart
{ const t = new THREE.Group(); box(t, 2.6, 0.08, 1.4, marble, 0, 0.46, 0); cyl(t, 0.35, 0.5, 0.42, gold, 0, 0.21, 0, 24); t.position.set(2, 0, -7); scene.add(t); box(scene, 0.5, 0.12, 0.35, M(0x111111), 1.6, 0.56, -7.1); }
for (const [x, z, yaw] of [[-1.6, -10.6, Math.PI * 0.82], [5.6, -10.6, -Math.PI * 0.82]]) { const c = new THREE.Group(); box(c, 1.1, 0.4, 1.0, webStripe, 0, 0.42, 0); box(c, 1.1, 1.2, 0.22, velvet, 0, 1.0, 0.42); for (const sx of [-1, 1]) box(c, 0.2, 0.75, 1.0, velvet, sx * 0.55, 0.65, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(c, 0.04, 0.03, 0.24, gold, sx * 0.45, 0.12, sz * 0.4, 8); c.position.set(x, 0, z); c.rotation.y = yaw; scene.add(c); }
for (const [x, z] of [[-2.5, -3.2], [6.5, -3.2]]) { cyl(scene, 0.32, 0.32, 0.05, marble, x, 0.62, z, 24); cyl(scene, 0.05, 0.05, 0.6, gold, x, 0.31, z, 8); cyl(scene, 0.05, 0.05, 1.8, gold, x, 0.9, z + 0.05, 8); const shade = cyl(scene, 0.32, 0.42, 0.42, new THREE.MeshStandardMaterial({ color: 0xf5e6c4, emissive: 0xffd08a, emissiveIntensity: 0.6 }), x, 1.9, z + 0.05, 20); void shade; }
{ const cart = new THREE.Group(); for (const y of [0.35, 0.85]) box(cart, 1.2, 0.04, 0.55, new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 0.6, roughness: 0.05, transparent: true, opacity: 0.5 }), 0, y, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(cart, 0.025, 0.025, 0.9, gold, sx * 0.58, 0.45, sz * 0.26, 8); for (let k = 0; k < 5; k++) cyl(cart, 0.06, 0.06, 0.32, M([0x3b1d0f, 0x14532d, 0xd4a54a, 0x7f1d1d, 0x0f172a][k], { roughness: 0.1, metalness: 0.2 }), -0.45 + k * 0.22, 1.03, 0, 12); cart.position.set(9.6, 0, -9); cart.rotation.y = -Math.PI / 2; scene.add(cart); }
// the crystal chandelier over the lounge
{ const ch = new THREE.Group(); const crystal = new THREE.MeshPhysicalMaterial({ color: 0xffffff, emissive: 0xfff1d0, emissiveIntensity: 0.8, roughness: 0.02, transmission: 0.3 }); for (const [r, y] of [[1.4, 0], [0.95, 0.45], [0.5, 0.85]]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.04, 8, 40), gold); ring.rotation.x = Math.PI / 2; ring.position.y = y; ch.add(ring); const n = Math.round(r * 16); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, c = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), crystal); c.position.set(Math.cos(a) * r, y - 0.18, Math.sin(a) * r); c.scale.y = 2; ch.add(c); } } cyl(ch, 0.03, 0.03, 2.4, gold, 0, 2.1, 0, 6); ch.position.set(2, 5.4, -7); scene.add(ch); const l = new THREE.PointLight(0xffe2b0, 40, 14, 1.6); l.position.set(2, 5.1, -7); scene.add(l); }
const pool = new THREE.Group(); box(pool, 2.8, 0.25, 1.6, M(0x14532d, { roughness: 1 }), 0, 0.85, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(pool, 0.18, 0.8, 0.18, wood, sx * 1.2, 0.4, sz * 0.65); pool.position.set(-4, 0, 1); scene.add(pool);
const TVS = [];
for (let k = 0; k < 6; k++) { const col = k % 3, row = Math.floor(k / 3), w = 3.3, h = 1.86, x = -2 + col * 4, y = 2.0 + row * 2.3, z = -HD + 0.32; TVS.push({ x, y, z, yaw: 0, w, h, v: k === 1 ? 8 : k, name: `TV ${k + 1}` }); }
TVS.push({ x: 31.6, y: 2.6, z: -9, yaw: -Math.PI / 2, w: 3.4, h: 1.9, v: 7, name: 'THE VAULT MONITOR' });
for (const tv of TVS) { const set = new THREE.Group(); set.position.set(tv.x, tv.y, tv.z); set.rotation.y = tv.yaw; scene.add(set); box(set, tv.w + 0.14, tv.h + 0.14, 0.1, black, 0, 0, 0); const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * tv.h / tv.w); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const screen = new THREE.Mesh(new THREE.PlaneGeometry(tv.w, tv.h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); screen.position.z = 0.06; set.add(screen); Object.assign(tv, { canvas: c, tex, screen }); }
// the mission board: a map of KCMO on the street-side wall, pins for every job
const boardTex = canvasTex(1024, 640, (x, w, h) => {
  x.fillStyle = '#0b1220'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(125,211,252,.25)'; x.lineWidth = 2; for (let i = 0; i < w; i += 48) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let j = 0; j < h; j += 48) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); }
  x.strokeStyle = '#d4a54a'; x.lineWidth = 8; x.beginPath(); x.moveTo(w * 0.62, h); x.lineTo(w * 0.62, 0); x.stroke(); x.fillStyle = '#d4a54a'; x.font = '900 28px system-ui'; x.fillText('PROSPECT AVE', w * 0.63, h * 0.5);
  x.strokeStyle = '#7dd3fc'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, h * 0.18); x.lineTo(w, h * 0.18); x.stroke(); x.fillStyle = '#7dd3fc'; x.fillText('INDEPENDENCE AVE', 20, h * 0.16);
  x.beginPath(); x.moveTo(w * 0.35, 0); x.lineTo(w * 0.35, h); x.stroke(); x.fillText('THE PASEO', w * 0.36, h * 0.9);
  x.fillStyle = '#fff'; x.font = '900 44px Georgia'; x.fillText('KCMO · THE BOARD', 24, h - 30);
  const pins = [[0.36, 0.84, 'DROP'], [0.38, 0.55, 'COLLECT'], [0.62, 0.8, 'SPRINT'], [0.62, 0.66, 'GETAWAY'], [0.6, 0.08, 'CLIFF'], [0.5, 0.3, 'KINGPIN']];
  for (const [px, py, t] of pins) { x.fillStyle = '#ff3b3b'; x.beginPath(); x.arc(px * w, py * h, 12, 0, Math.PI * 2); x.fill(); x.fillStyle = '#fecaca'; x.font = '800 22px system-ui'; x.fillText(t, px * w + 16, py * h + 8); }
});
const board = new THREE.Mesh(new THREE.PlaneGeometry(9, 5.6), new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false })); board.position.set(2, 3.4, HD - 0.3); board.rotation.y = Math.PI; scene.add(board);
box(scene, 5, 0.9, 1.6, wood, 2, 0.45, 13); // the planning table
// SECURITY: four monitors on the street wall by the board, each fed live by a camera outside (its own scene)
const outside = buildOutside();
const CAM_BANK = { x: 9.4, z: HD - 0.32 };
const camFeeds = outside.cams.map((c, k) => {
  const rt = new THREE.WebGLRenderTarget(448, 252, { samples: 2 }); rt.texture.colorSpace = THREE.SRGBColorSpace;
  const set = new THREE.Group(), w = 1.9, h = 1.07; set.position.set(CAM_BANK.x + 1.02 - (k % 2) * 2.04, 2.0 + (1 - Math.floor(k / 2)) * 1.25, CAM_BANK.z); set.rotation.y = Math.PI; scene.add(set);
  box(set, w + 0.1, h + 0.1, 0.08, black, 0, 0, 0); const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: rt.texture, toneMapped: false })); screen.position.z = 0.05; set.add(screen);
  const tag = label(c.name, 1.2, 0.12, '#e5e7eb', 'rgba(0,0,0,.65)', 'monospace'); tag.position.set(-w / 2 + 0.64, -h / 2 + 0.1, 0.06); set.add(tag);
  const rec = label('● REC', 0.36, 0.1, '#ff3b3b', 'rgba(0,0,0,.65)', 'monospace'); rec.position.set(w / 2 - 0.22, h / 2 - 0.09, 0.06); set.add(rec);
  return { ...c, rt, rec };
});
box(scene, 4.4, 0.85, 1.0, black, CAM_BANK.x, 0.42, CAM_BANK.z - 0.9); box(scene, 4.4, 0.06, 1.0, M(0x2b2b30, { metalness: 0.6 }), CAM_BANK.x, 0.88, CAM_BANK.z - 0.9);
{ const t = label('SECURITY · LIVE OUTSIDE', 4, 0.32, '#ff5c5c'); t.position.set(CAM_BANK.x, 4.25, CAM_BANK.z - 0.02); t.rotation.y = Math.PI; scene.add(t); }
// THE VAULT studio: desk, monitors, speakers, records, a vocal booth
box(scene, 5, 0.9, 1.8, black, 25, 0.45, -9); box(scene, 4.6, 0.1, 1.5, M(0x2b2b30, { metalness: 0.6 }), 25, 0.95, -9); for (let k = 0; k < 3; k++) box(scene, 1.0, 0.6, 0.05, M(0x0f172a, { emissive: 0x1e3a8a, emissiveIntensity: 0.8 }), 24 + k * 1.05, 1.45, -9.7);
for (const sz of [-12, -6]) box(scene, 0.9, 1.7, 0.9, black, 29.5, 0.85, sz);
const booth = box(scene, 4, 3, 0.1, new THREE.MeshPhysicalMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.25, roughness: 0.05 }), 17, 1.5, -13); void booth; box(scene, 0.08, 1.7, 0.08, steel, 17, 0.85, -15.5);
for (let k = 0; k < 24; k++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.01, 20), black); r.rotation.x = Math.PI / 2; r.position.set(13 + (k % 12) * 0.42, 2.4 + Math.floor(k / 12) * 0.5, -HD + 0.32); scene.add(r); }
// THE LOFT: the bed, the kitchen, the armory locker
box(scene, 2.4, 0.5, 2.6, M(0x2a1a10), 28, 0.25, 14); box(scene, 2.3, 0.3, 2.4, M(0xf4f1ea), 28, 0.6, 14); box(scene, 2.3, 0.15, 1.6, M(0x7c1d1d), 28, 0.8, 14.4);
box(scene, 3.6, 1.0, 1.2, M(0xe9e4d8, { roughness: 0.2 }), 18, 0.5, 8); box(scene, 1.0, 2.2, 0.9, M(0xc0c6cc, { metalness: 0.7, roughness: 0.25 }), 14, 1.1, 2.0);
const locker = new THREE.Group(); box(locker, 2.4, 2.6, 0.6, M(0x1f2937, { metalness: 0.7 }), 0, 1.3, 0); for (let k = 0; k < 4; k++) box(locker, 0.12, 1.2, 0.08, M(0x0b0b0e, { emissive: 0x16a34a, emissiveIntensity: 0.4 }), -0.8 + k * 0.53, 1.4, 0.33); locker.position.set(31.5, 0, 6); locker.rotation.y = -Math.PI / 2; scene.add(locker);

/* ---------------- you (first person) and the crew ---------------- */
const me = { x: W.spawn.x, z: W.spawn.z, yaw: 0, pitch: 0 };
const keys = new Set(); const st = { t: 0, tvOn: false, cur: null, panel: false, cam: null, camK: 0 };
let ez = null, jukebox = null;
const say = (text) => { if (!ez) ez = createCopilot({ name: () => loadSave().callsign || null }); ez.show(true); ez.say(text, {}, 0, true); };
addEventListener('keydown', (e) => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; keys.add(e.code); if (st.cam !== null) { if (!e.repeat && (e.code === 'KeyE' || e.code === 'ArrowRight' || e.code === 'Space')) camView(st.cam + 1); if (e.code === 'ArrowLeft') camView((st.cam + 3) % 4); if (e.code === 'Escape' || e.code === 'KeyQ') camView(null); return; } if (e.code === 'KeyE' && !e.repeat) use(); if (e.code === 'KeyC' && !e.repeat) nextVideo(); if (e.code === 'Escape') closePanel(); if (e.code === 'KeyM') openPanel(); });
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
renderer.domElement.addEventListener('mousedown', () => { if (!coarse && !st.panel) renderer.domElement.requestPointerLock?.(); });
addEventListener('mousemove', (e) => { if (!document.pointerLockElement) return; me.yaw -= e.movementX * 0.0022; me.pitch = clamp(me.pitch - e.movementY * 0.0022, -1.2, 1.2); });
const touch = { move: null, look: null, mx: 0, mz: 0 };
renderer.domElement.addEventListener('touchstart', (e) => { for (const t of e.changedTouches) { if (t.clientX < innerWidth / 2 && !touch.move) touch.move = { id: t.identifier, x: t.clientX, y: t.clientY }; else if (!touch.look) touch.look = { id: t.identifier, x: t.clientX, y: t.clientY }; } }, { passive: true });
renderer.domElement.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) { if (touch.move && t.identifier === touch.move.id) { touch.mx = clamp((t.clientX - touch.move.x) / 60, -1, 1); touch.mz = clamp((touch.move.y - t.clientY) / 60, -1, 1); } if (touch.look && t.identifier === touch.look.id) { me.yaw -= (t.clientX - touch.look.x) * 0.006; me.pitch = clamp(me.pitch - (t.clientY - touch.look.y) * 0.006, -1.2, 1.2); touch.look.x = t.clientX; touch.look.y = t.clientY; } } }, { passive: true });
const releaseTouch = (e) => { for (const t of e.changedTouches) { if (touch.move && t.identifier === touch.move.id) { touch.move = null; touch.mx = touch.mz = 0; } if (touch.look && t.identifier === touch.look.id) touch.look = null; } };
for (const type of ['touchend', 'touchcancel']) renderer.domElement.addEventListener(type, releaseTouch, { passive: true });
addEventListener('blur', () => { touch.move = touch.look = null; touch.mx = touch.mz = 0; });
$('pr-t-use').addEventListener('click', () => (st.cam !== null ? camView(st.cam + 1) : use())); $('pr-t-ch').addEventListener('click', () => nextVideo()); $('pr-cam-next').addEventListener('click', () => camView(st.cam + 1)); $('pr-cam-close').addEventListener('click', () => camView(null)); $('pr-t-board').addEventListener('click', () => openPanel());

/* ---------------- what's in reach ---------------- */
function nearThing() {
  const d = (x, z) => Math.hypot(me.x - x, me.z - z);
  const r = rides.find((k) => d(k.x, k.z) < 4.6); if (r) return { kind: 'car', r, label: `Take the ${r.car.name} out on a job` };
  if (d(2, 13) < 4.5) return { kind: 'board', label: 'The mission board' };
  if (d(31.5, 6) < 3.2) return { kind: 'locker', label: 'The armory locker' };
  if (d(25, -9) < 3.2) return { kind: 'studio', label: 'Studio session (music on)' };
  if (d(28, 14) < 3) return { kind: 'bed', label: 'Get some sleep (saves)' };
  if (d(CAM_BANK.x, CAM_BANK.z - 1.4) < 3.4) return { kind: 'cams', label: 'The security cameras (live outside)' };
  const tv = TVS.find((t) => d(t.x, t.z) < 8 && (t.yaw === 0 ? me.z > t.z : me.x < t.x)); if (tv) return { kind: 'tv', tv, label: st.tvOn ? `TVs off · ${coarse ? 'CH' : 'C'} next video` : 'Turn on the TVs (MF DOOM · Eric B. & Rakim)' };
  return null;
}
function use() {
  const n = nearThing(); if (!n) return;
  if (n.kind === 'car') { prospectOf_(); patchSave((s) => { prospectOf(s).car = n.r.car.id; }); openPanel(n.r.car.id); return; }
  if (n.kind === 'board') { openPanel(); return; }
  if (n.kind === 'locker') { const s = loadSave(), A = s.armory || {}; toast(A.owned && A.owned.length ? `In the locker: ${A.owned.join(', ').replaceAll('_', ' ')}${A.armor ? ` · armor ${A.armor}` : ''}${A.medkits ? ` · ${A.medkits} medkits` : ''}. Gear up at the Truth Ave armory.` : 'The locker is empty. The Truth Ave armory sells everything — your gear carries into the Heist and the ranch fights.', 6000); return; }
  if (n.kind === 'studio') { if (!jukebox) jukebox = createJukebox(); jukebox.warmUp(); const pick = ['techN9ne', 'rich', 'fatTone', 'popper'][Math.floor(Math.random() * 4)], a = jukebox.play(pick, 55); if (a) say(`Session's on. ${a.name}.`); return; }
  if (n.kind === 'bed') { patchSave((s) => { prospectOf(s); }); toast('Slept it off. Saved.', 2500); return; }
  if (n.kind === 'tv') { st.tvOn = !st.tvOn; st.cur = null; if (!st.tvOn) { tvFrame.hidden = true; tvFrame.src = 'about:blank'; } else { jukebox?.stop(); toast('MF DOOM and Eric B. & Rakim on the screens. C changes the video on the one you\'re watching.', 3500); } }
  if (n.kind === 'cams') { camView(0); }
}
function prospectOf_() { patchSave((s) => { prospectOf(s); }); }

/* Episode identification, derived from the prospect-core registry at runtime:
   an episode job's id carries its number (ep029-...) and its registry name is
   already "EP 29 · THE SECOND GIVING"; the label is rebuilt from those two so
   the format can never drift. The job entries carry no darkness field — in
   prospect-core's EPISODE records darknessLevel equals the episode number for
   every episode (verified 1-29), so darkness derives from the number itself. */
const epInfo = (j) => { const m = /^ep(\d+)-/.exec(j.id); if (!m) return null; const n = +m[1]; const title = j.name.replace(/^EP \d+ · /, ''); return { n, title, label: `EP ${n} · ${title}`, darkness: n }; };

/* ---------------- the job panel ---------------- */
function openPanel(carId) {
  st.panel = true; document.exitPointerLock?.(); const s = loadSave(), p = prospectOf(s), R = rankOf(p.rep), car = carId || p.car;
  $('pr-rank').textContent = `${R.name}${R.next ? ` · ${R.toNext} rep to ${R.next}` : ' · TOP OF KCMO'}`; $('pr-rep').value = R.next ? Math.round(100 * (p.rep - R.rep) / ((R.rep + R.toNext) - R.rep || 1)) : 100;
  const sel = $('pr-car'); sel.textContent = ''; for (const c of CARS) { const o = document.createElement('option'); o.value = c.id; o.textContent = `${c.name} — ${c.note}`; if (c.id === car) o.selected = true; sel.append(o); }
  const jobRow = (j, ep) => { const li = document.createElement('li'), ok = unlocked(j, p.rep); li.className = (ep ? 'ep' : '') + (ok ? '' : ' locked');
    const h = document.createElement('b'); h.textContent = `${ep ? `${ep.label} · DARKNESS ${ep.darkness}` : j.name} · +${j.pay} AFK · +${j.rep} rep · ${Math.round(j.time / 60)} min${p.done[j.id] ? ` · done ×${p.done[j.id]}` : ''}${ok ? '' : ` · ${RANKS[j.rank].name}+`}`; const t = document.createElement('span'); t.textContent = j.brief; li.append(h, t);
    const b = document.createElement('button'); b.type = 'button'; b.textContent = ok ? 'ROLL OUT ▸' : 'LOCKED'; b.disabled = !ok; b.addEventListener('click', () => rollOut(j.id)); li.append(b);
    if (ok && crew.code) { const c = document.createElement('button'); c.type = 'button'; c.textContent = 'CALL THE CREW'; c.className = 'ghost'; c.addEventListener('click', () => { send({ t: 'crew-mission', job: j.crewCode || j.id }); toast('The crew got the call.'); }); li.append(c); }
    return li; };
  const list = $('pr-street'); list.textContent = '';
  const eps = $('pr-episodes'); eps.textContent = '';
  for (const j of STREET_JOBS) { const ep = epInfo(j); (ep ? eps : list).append(jobRow(j, ep)); }
  const wl = $('pr-world'); wl.textContent = '';
  for (const j of WORLD_JOBS) { const li = document.createElement('li'), ok = unlocked(j, p.rep); li.className = ok ? '' : 'locked'; const h = document.createElement('b'); h.textContent = `${j.name} · ${j.game} · +${j.rep} rep${ok ? '' : ` · ${RANKS[j.rank].name}+`}${p.done[j.id] ? ` · done ×${p.done[j.id]}` : ''}`; const t = document.createElement('span'); t.textContent = j.brief; li.append(h, t); const a = document.createElement('a'); a.href = ok ? j.href : '#'; a.textContent = ok ? 'GO ▸' : 'LOCKED'; if (!ok) a.addEventListener('click', (e) => e.preventDefault()); li.append(a); wl.append(li); }
  $('pr-panel').hidden = false;
}
function closePanel() { st.panel = false; $('pr-panel').hidden = true; }
$('pr-close').addEventListener('click', closePanel);
function rollOut(id) {
  const car = CARS.find((c) => c.id === $('pr-car').value) || CARS[0], job = STREET_JOBS.find((j) => j.id === id);
  let ok = false; patchSave((s) => { ok = !!startStreetJob(s, id, car.id); }); if (!ok) { toast('That job is above your rank.'); return; }
  const ep = epInfo(job); toast(`Rolling out in the ${car.name}: ${ep ? `${ep.label} · DARKNESS ${ep.darkness}` : job.name}. Start a run in Truth Ave and your car is waiting.`, 5000);
  setTimeout(() => arriveCity('kc', { veh: car.drive, model: car.model, color: car.color, hp: 100, heat: 0 }), 900);
}

/* ---------------- the crew: same warehouse, together ---------------- */
const crew = { ws: null, code: '', members: new Map(), remotes: new Map() };
const send = (m) => { if (crew.ws && crew.ws.readyState === 1) try { crew.ws.send(JSON.stringify(m)); } catch { /* */ } };
function joinCrew(code) {
  crew.code = code; crew.members.clear(); for (const r of crew.remotes.values()) scene.remove(r.mesh); crew.remotes.clear(); try { crew.ws?.close(); } catch { /* */ }
  patchSave((s) => { prospectOf(s).crew = code; });
  try { crew.ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/truth-ave/ws?city=prospect'); } catch { toast('Offline — crews need a connection.'); return; }
  crew.ws.onopen = () => { const s = loadSave(); send({ t: 'hello', name: s.callsign || 'Crew', rid: /^[a-f0-9]{24}$/.test(s.rid || '') ? s.rid : '', char: 'marcus', role: 'runner', b: false, crew: code }); };
  crew.ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.t === 'crew-full') { toast('That crew is full (five).'); crew.code = ''; }
    if (m.t === 'crew-roster') for (const x of m.members) crew.members.set(x.id, x.name);
    if (m.t === 'crew-hi') { crew.members.set(m.id, m.name); toast(`${m.name} walked into the warehouse.`); }
    if (m.t === 'leave') { crew.members.delete(m.id); const r = crew.remotes.get(m.id); if (r) { scene.remove(r.mesh); crew.remotes.delete(m.id); } }
    if (m.t === 'crew-mission') { const j = STREET_JOBS.find((x) => (x.crewCode || x.id) === m.job); if (j) { const ep = epInfo(j); toast(`${m.name} is calling the crew: ${ep ? `${ep.label} · DARKNESS ${ep.darkness}` : j.name}. Open the board (M) and roll out.`, 7000); say(`${m.name} needs the crew. ${ep ? ep.label : j.name}.`); } }
    if (m.t === 'crew-say') toast(`${m.name}: ${m.text}`, 5000);
    if (m.t === 'pos' && crew.members.has(m.id)) { let r = crew.remotes.get(m.id); if (!r) { r = { mesh: buildRunner('marcus') }; scene.add(r.mesh); crew.remotes.set(m.id, r); } Object.assign(r, { tx: m.x, tz: m.z, tyaw: m.yaw, s: m.s }); }
    crewUI(); };
  crew.ws.onclose = () => crewUI();
  crewUI();
}
function crewUI() { $('pr-crew').textContent = crew.code ? `CREW ${crew.code} · ${[loadSave().callsign || 'You', ...crew.members.values()].join(' · ')}` : 'Solo · M for the board · make or join a crew there'; }
$('pr-make').addEventListener('click', () => joinCrew(crewCode()));
$('pr-join').addEventListener('click', () => { const c = $('pr-code').value.trim().toUpperCase(); if (!CREW_RE.test(c)) { toast('A crew code is four letters (no I or O).'); return; } joinCrew(c); });
$('pr-say').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.value.trim()) { send({ t: 'crew-say', text: e.target.value.trim().slice(0, 140) }); toast(`You: ${e.target.value.trim()}`, 2500); e.target.value = ''; } });

/* ---------------- TVs: MF DOOM, the live picture on the screen you're looking at ---------------- */
function paintProspectTV(tv, on) {
  const c = tv.canvas, x = c.getContext('2d'), w = c.width, h = c.height, v = TV_VIDEOS[tv.v % TV_VIDEOS.length], doom = v.artist === 'MF DOOM', cx = w / 2;
  const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b0b10'); gr.addColorStop(1, doom ? '#1b1206' : '#06121b'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
  if (doom) { const cy = h * 0.38, r = h * 0.2; x.fillStyle = '#9ca3af'; x.beginPath(); x.ellipse(cx, cy, r * 0.8, r, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#111'; x.fillRect(cx - r * 0.55, cy - r * 0.25, r * 0.42, r * 0.14); x.fillRect(cx + r * 0.13, cy - r * 0.25, r * 0.42, r * 0.14); x.fillRect(cx - r * 0.35, cy + r * 0.35, r * 0.7, r * 0.1); }
  else { const cy = h * 0.38, r = h * 0.22; x.fillStyle = '#1f2937'; x.fillRect(cx - r * 1.5, cy - r * 0.9, r * 3, r * 1.8); x.fillStyle = '#0b0b0e'; x.beginPath(); x.arc(cx - r * 0.35, cy, r * 0.72, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#374151'; for (let k = 2; k < 7; k++) { x.beginPath(); x.arc(cx - r * 0.35, cy, r * 0.1 * k, 0, Math.PI * 2); x.stroke(); } x.fillStyle = '#d4a54a'; x.beginPath(); x.arc(cx - r * 0.35, cy, r * 0.18, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#d1d5db'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx + r * 1.15, cy - r * 0.7); x.lineTo(cx + r * 0.9, cy + r * 0.2); x.lineTo(cx + r * 0.2, cy + r * 0.3); x.stroke(); }
  x.fillStyle = '#d4a54a'; x.font = `900 ${Math.round(h * 0.11)}px Georgia`; x.textAlign = 'center'; x.fillText(v.artist, cx, h * 0.75);
  x.fillStyle = '#e5e7eb'; x.font = `700 ${Math.round(h * 0.06)}px system-ui`; x.fillText(on ? v.title : `${v.title} — E to turn it on`, cx, h * 0.86);
  tv.tex.needsUpdate = true;
}
function nextVideo() {
  if (!st.tvOn) return; const tv = st.cur || TVS.find((t) => Math.hypot(t.x - me.x, t.z - me.z) < 10); if (!tv) return;
  tv.v = (tv.v + 1) % TV_VIDEOS.length; st.cur = null; const v = TV_VIDEOS[tv.v]; toast(`${tv.name}: ${v.artist} — ${v.title}`, 2500);
}
function camView(k) {
  st.cam = k === null || k === undefined ? null : ((k % 4) + 4) % 4; $('pr-cam').hidden = st.cam === null; document.body.classList.toggle('pr-camming', st.cam !== null);
  if (st.cam !== null) { document.exitPointerLock?.(); const c = outside.cams[st.cam]; $('pr-cam-name').textContent = c.name; $('pr-prompt').hidden = true; tvFrame.classList.add('away'); }
}
const tvFrame = document.createElement('iframe'); tvFrame.className = 'pr-tv-frame'; tvFrame.title = 'MF DOOM and Eric B. & Rakim on the TV'; tvFrame.allow = 'autoplay; encrypted-media'; tvFrame.hidden = true; document.body.append(tvFrame);
const _v = new THREE.Vector3();
function tvFrameUpdate() {
  if (!st.tvOn || st.cam !== null) return; const here = roomAt(me.x, me.z); let best = null, d0 = 1e9; for (const tv of TVS) { const d = Math.hypot(tv.x - me.x, tv.z - me.z); if (d < 18 && d < d0 && roomAt(tv.x, tv.z) === here) { d0 = d; best = tv; } } // only a TV in the room you're in (never through a wall)
  if (!best) { tvFrame.classList.add('away'); return; }
  if (st.cur !== best || st.curV !== best.v) { st.cur = best; st.curV = best.v; const v = TV_VIDEOS[best.v % TV_VIDEOS.length].id; tvFrame.src = `https://www.youtube-nocookie.com/embed/${v}?autoplay=1&playsinline=1&controls=0&rel=0&loop=1&playlist=${v}`; }
  const pts = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => { _v.set(sx * best.w / 2, sy * best.h / 2, 0); best.screen.localToWorld(_v); _v.project(camera); return { x: (_v.x + 1) / 2 * innerWidth, y: (1 - _v.y) / 2 * innerHeight, z: _v.z }; });
  const m = pts.every((q) => q.z < 1 && q.z > -1) ? homography(640, 360, pts) : null;
  if (m) { tvFrame.hidden = false; tvFrame.classList.remove('away'); tvFrame.style.transform = `matrix3d(${m.map((k) => k.toFixed(6)).join(',')})`; } else tvFrame.classList.add('away');
}

/* ---------------- the frame ---------------- */
let last = performance.now(), hadCrewShadows = false;
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; record.frame(raw, dt); st.t += dt;
  if (!st.panel && st.cam === null) {
    const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) + touch.mz, r = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + touch.mx;
    if (Math.abs(f) + Math.abs(r) > 0.05) { const sp = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 6 : 3.4) * dt, n = Math.hypot(f, r) || 1, fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw), rx = Math.cos(me.yaw), rz = -Math.sin(me.yaw), nx = me.x + (fx * f + rx * r) / n * sp, nz = me.z + (fz * f + rz * r) / n * sp; if (walkable(nx, me.z)) me.x = nx; if (walkable(me.x, nz)) me.z = nz; }
  }
  camera.position.set(me.x, 1.7, me.z); camera.rotation.set(me.pitch, me.yaw, 0, 'YXZ');
  for (const k of rides) k.tag.lookAt(camera.position.x, 3.4, camera.position.z);
  if (st.cam === null && (st.paintT = (st.paintT || 0) - dt) <= 0) { st.paintT = 0.08; for (const tv of TVS) if (Math.hypot(tv.x - me.x, tv.z - me.z) < 30) paintProspectTV(tv, st.tvOn); const room = roomAt(me.x, me.z); $('pr-where').textContent = `PROSPECT AVE · ${room ? room.name : 'THE WAREHOUSE'}`; const n = nearThing(); $('pr-prompt').hidden = !n || st.panel; if (n) $('pr-prompt').textContent = `${coarse ? 'TAP USE' : 'E'} — ${n.label}`; const s = loadSave(), p = prospectOf(s), R = rankOf(p.rep); $('pr-stat').textContent = `${R.name} · ${p.rep} REP · ${Number(s.afk ?? 250).toLocaleString()} AFK`; }
  for (const r of crew.remotes.values()) { const g = r.mesh.position; g.x += ((r.tx ?? g.x) - g.x) * Math.min(1, dt * 8); g.z += ((r.tz ?? g.z) - g.z) * Math.min(1, dt * 8); r.mesh.rotation.y = r.tyaw ?? 0; animateHuman(r.mesh, dt, r.s || 0, 0); }
  if (crew.code && (st.posT = (st.posT || 0) - dt) <= 0) { st.posT = 0.15; send({ t: 'pos', x: +me.x.toFixed(2), y: 1.75, z: +me.z.toFixed(2), yaw: +(((me.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI)).toFixed(3), s: 0, k: 0, b: false }); }
  tvFrameUpdate();
  // the security feeds: the world outside moves on; one camera re-renders per frame when you're near the bank
  outside.update(dt);
  if (st.cam !== null) {
    $('pr-cam-time').textContent = `● LIVE · ${outside.clock()}`;
    const full = outside.cams[st.cam].cam;
    // Full-screen cameras use the actual viewport ratio; restore 16:9 before
    // rendering the in-world security monitors, including on portrait phones.
    const previousAspect = full.aspect;
    full.aspect = camera.aspect; full.updateProjectionMatrix();
    renderer.render(outside.scene, full);
    full.aspect = previousAspect; full.updateProjectionMatrix();
    return;
  }
  if (Math.hypot(me.x - CAM_BANK.x, me.z - CAM_BANK.z) < 22) { const f = camFeeds[st.camK = (st.camK + 1) % camFeeds.length]; renderer.setRenderTarget(f.rt); renderer.render(outside.scene, outside.cams[st.camK].cam); renderer.setRenderTarget(null); for (const g of camFeeds) g.rec.visible = reducedMotion.matches || Math.floor(st.t * 1.5) % 2 === 0; }
  // The garage's lights/casters are static in solo play. Re-render all
  // shadow maps whenever any crew avatar is present, including one extra
  // frame after the last leaves to clear its shadow. Camera motion alone
  // does not change these fixed spot-light shadow maps.
  const crewShadows = crew.remotes.size > 0;
  if (crewShadows || hadCrewShadows) for (const shadow of garageShadows) shadow.needsUpdate = true;
  hadCrewShadows = crewShadows;
  renderer.render(scene, camera);
}
requestAnimationFrame(loop);
prospectOf_(); crewUI();
{ const p = prospectOf(loadSave()); if (p.crew && params.get('crew') !== 'off') joinCrew(p.crew); if (CREW_RE.test((params.get('crew') || '').toUpperCase())) joinCrew(params.get('crew').toUpperCase()); }
setTimeout(() => say('Home. The warehouse on Prospect. Cars are in the garage, the board has work. Pick a ride and roll out.'), 1200);
window.Prospect = { me, st, use, openPanel, closePanel, rollOut, nearThing, rides, TVS, crew, joinCrew, camView, nextVideo, outside };
