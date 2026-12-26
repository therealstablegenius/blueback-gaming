/**
 * MISFITS THEATER STORY ENGINE — plays any of Howard Rice's game scripts (made into data by tools/script-book.mjs) in his order:
 * scene headings set the scene (the real Kansas City streets when the scene is in Kansas City, a built set when it is inside),
 * camera notes become shots, every line is a spoken card, cues are cues, and every objective under PLAYER CONTROL, PLAYABLE
 * SEQUENCE, ACTION SEQUENCE (and the rest) becomes something the player does. His choices are the player's choices, and they
 * are kept in one saga save so the games carry each other's story. The city around the story is today's (misfits-world.js).
 */
import { THREE, LOW, STILL, $, W, eye, keys, g, lerp, scene, ground, rain, NIGHT, DAWN, UNDER, weather, snd, say, goal, until, pause, talk, ask, extra, fade, stage, at, chase, stand, walkable, touch, start, ending, hooks, always, road } from './story-kit.js';
import { buildHuman, animateHuman, buildHoward } from './truth-ave-humans.js';
import { makeGeodesic } from './truth-ave-core.js';
import { LiveCity, kcMaterials, KC_CREDIT } from './kc-live.js';
import { Wheels } from './ales-core.js';
import { sedan, horse, helicopter } from './ales-models.js';
import { KCLife, todayAir } from './misfits-world.js';

/* ---------------- the saga: what each game leaves for the next ---------------- */
export const SAGA = 'misfits.saga';
export const saga = { get() { try { const s = JSON.parse(localStorage.getItem(SAGA)) || {}; const x = JSON.parse(localStorage.getItem('crossroads.choice') || 'null'); if (x && !s.crossroads) s.crossroads = x; return s; } catch { return {}; } }, set(id, v) { try { const s = saga.get(); s[id] = { ...v, at: Date.now() }; localStorage.setItem(SAGA, JSON.stringify(s)); } catch { /* private window */ } } };
/** The anthology, in order, with where each game lives. Every end screen offers the next one and the rest. */
export const SHELF = Object.freeze([
  { id: 'keeper', name: 'Keeper of the Rage', href: '/keeper' }, { id: 'crossroads', name: 'Crossroads: The Ninth Frequency', href: '/crossroads' },
  { id: 'slaughterhaus-8', name: 'Slaughterhaus 8: The Eighth Door', href: '/slaughterhaus-8' }, { id: 'slaughterhouse-9', name: 'Slaughterhouse 9', href: '/slaughterhouse9/' },
  { id: 'alone', name: 'ALONE', href: '/alone' }, { id: 'magic-girl-black', name: 'Magic Girl Black: The Analog System', href: '/magic-girl-black' },
  { id: 'doobeflunkin', name: 'Mr. DooBeFlunkin: The Third-Grade Challenge', href: '/doobeflunkin' }, { id: 'the-gay-area', name: 'The Gay Area', href: '/the-gay-area' },
  { id: 'things-we-keep', name: 'The Things We Keep', href: '/the-things-we-keep' },
]);

/* ---------------- Kansas City ---------------- */
export const KC = Object.freeze({ // real places a scene heading can name; lat, lon
  crossroads: [39.0888, -94.5818], '19th': [39.0888, -94.5818], vine: [39.0912, -94.5634], troost: [39.0703, -94.5715], armour: [39.0640, -94.5714], prospect: [39.0771, -94.5525],
  independence: [39.1101, -94.5577], downtown: [39.0998, -94.5783], 'city hall': [39.0998, -94.5783], 'river market': [39.1095, -94.5830], 'west bottoms': [39.1030, -94.6010],
  'southwest boulevard': [39.0868, -94.5960], plaza: [39.0420, -94.5930], 'country club': [39.0420, -94.5930], westport: [39.0530, -94.5920], 'union station': [39.0849, -94.5857], paseo: [39.0700, -94.5640], '27th': [39.0773, -94.5525], 'kansas city': [39.0998, -94.5783],
});
const geo = makeGeodesic(), night = { value: 1 }, colliders = [];
const city = new LiveCity(scene, geo, { materials: kcMaterials(night), ring: LOW ? 1 : 2, shadows: false, detail: !LOW, onTile: (t) => { for (const c of t.colliders) { c.live = t; colliders.push(c); } }, offTile: (t) => { for (let i = colliders.length - 1; i >= 0; i--) if (colliders[i].live === t) colliders.splice(i, 1); } });
const life = new KCLife(scene, city, W.camera, { low: LOW, night }); let today = null; todayAir().then((t) => { today = t; const e = $('today'); if (t && e) e.textContent = t.line; });
let outside = false; city.group.visible = false;
always((dt) => { if (outside) { city.update(eye.x, eye.z); life.update(dt, eye.x, eye.z); } });
const solid = (x, z) => { if (!outside) return false; for (const c of colliders) if ((c.maxY ?? 9) > 1 && x > c.minX - 0.35 && x < c.maxX + 0.35 && z > c.minZ - 0.35 && z < c.maxZ + 0.35) return true; return false; };
let plain = null; const unplain = () => { if (!plain) return; scene.remove(plain); for (let i = colliders.length - 1; i >= 0; i--) if (colliders[i].live === 'plain') colliders.splice(i, 1); plain = null; };
function plainStreet(x, z, yaw) { plain = new THREE.Group(); plain.position.set(x, 0, z); plain.rotation.y = yaw; plain.add(road(300, -300, 12)); const c = Math.cos(yaw), sn = Math.sin(yaw);
  for (let i = -14; i <= 14; i++) for (const side of [-1, 1]) { if (i % 5 === 0) continue; const h = 6 + ((i * 7 + side * 3) % 5 + 5) % 5 * 3; box(9, h, 10, std([0x6a3a2a, 0x5a4a3a, 0x4a3a34, 0x7a4a32][(i + 20) % 4], 0.9), side * 13, h / 2, i * 11, plain); const wx = x + side * 13 * c + i * 11 * sn, wz = z - side * 13 * sn + i * 11 * c; colliders.push({ minX: wx - 6, maxX: wx + 6, minZ: wz - 6, maxZ: wz + 6, maxY: h, live: 'plain' }); }
  for (let i = -14; i <= 14; i += 5) { const l = new THREE.PointLight(0xffd8a0, 4, 18); l.position.set(7, 5, i * 11); plain.add(l); } scene.add(plain); }
async function arrive([lat, lon], { quiet = false } = {}) {
  outside = true; city.group.visible = true; ground.visible = true; life.show(true, { quiet }); let s;
  try { s = await Promise.race([city.arrive(lat, lon), new Promise((_, no) => setTimeout(() => no(Error('slow')), 9000))]); } catch { const m = geo.toMeters(lat, lon); s = { x: m.x, z: m.z, along: 0 }; }
  stand(s.x, s.z, s.along || 0); const t0 = g.t; await until(() => city.live.size > 0 || g.t - t0 > 6); unplain(); if (!city.live.size) { plainStreet(s.x, s.z, s.along || 0); say('The street atlas didn\u2019t load here, so the street is drawn plain. The story goes on.', 5); }
  $('veil').classList.remove('on'); return s;
}
const inside = () => { outside = false; city.group.visible = false; life.show(false); unplain(); $('veil').classList.remove('on'); };

/* ---------------- sets: every inside place, built from what the heading names ---------------- */
const std = (color, r = 0.8, m = 0.05, e = {}) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: m, ...e });
const box = (w, h, d, mat, x, y, z, to) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); to?.add(m); return m; };
function label(text, h = 0.35, bg = '#e8e0cc', fg = '#111') { const c = document.createElement('canvas'), k = c.getContext('2d'); k.font = '700 52px Georgia, serif'; c.width = Math.max(64, Math.ceil(k.measureText(text).width) + 40); c.height = 80; k.fillStyle = bg; k.fillRect(0, 0, c.width, c.height); k.fillStyle = fg; k.font = '700 52px Georgia, serif'; k.textBaseline = 'middle'; k.fillText(text, 20, 42); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(h * c.width / c.height, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); }
function glowSpot(color = 0xffe6a8, s = 0.9) { const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), G = k.createRadialGradient(32, 32, 0, 32, 32, 32); G.addColorStop(0, 'rgba(255,255,255,1)'); G.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = G; k.fillRect(0, 0, 64, 64); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.set(s, s, 1); return sp; }
const SETS = [ // keyword in the heading → the set it builds: size, wall, floor, light colour, props
  [/RADIO|STUDIO/, { w: 10, d: 8, wall: 0x2a2430, floor: 0x3a2a22, light: 0xffc890, props: 'studio' }], [/CLASSROOM|ART ROOM|ART CORNER/, { w: 14, d: 11, wall: 0xd8d0a8, floor: 0x8a7a5a, light: 0xfff4dc, props: 'class' }],
  [/LIBRARY/, { w: 16, d: 12, wall: 0x6a4a32, floor: 0x5a4030, light: 0xffe8c0, props: 'library' }], [/CAFETERIA/, { w: 20, d: 14, wall: 0xc8c4b0, floor: 0xa8a090, light: 0xfffaf0, props: 'cafeteria' }],
  [/GYM|PLAYGROUND/, { w: 24, d: 18, wall: 0x9a6a3a, floor: 0xc89a5a, light: 0xffffff, props: 'gym' }], [/GARAGE|SHOP/, { w: 14, d: 12, wall: 0x5a5650, floor: 0x3a3836, light: 0xfff0d0, props: 'garage' }],
  [/BASEMENT/, { w: 12, d: 10, wall: 0x4a4440, floor: 0x3a3632, light: 0xd8c8a0, props: 'basement' }], [/HOME|HOUSE|KITCHEN|LIVING|BEDROOM|APARTMENT/, { w: 13, d: 10, wall: 0x7a6a58, floor: 0x5a4434, light: 0xffd8a8, props: 'home' }],
  [/HOSPITAL|CARE|CLINIC|MEDICAL|REHAB/, { w: 14, d: 11, wall: 0xc8d4d0, floor: 0xb8beb8, light: 0xf0fbff, props: 'clinic' }], [/FACILITY|INSTITUTE|CENTER/, { w: 18, d: 14, wall: 0xb8b8b0, floor: 0x8a8a86, light: 0xe8f0ff, props: 'facility' }],
  [/OFFICE|CIVIC|COUNCIL|CITY HALL|TESTIMONY|HEARING|COURT/, { w: 16, d: 12, wall: 0x8a7a68, floor: 0x5a4a3c, light: 0xfff0d8, props: 'office' }],
  [/LIMESTONE|CHAMBER|CAVE|UNDERGROUND|TUNNEL|COMPLEX|SERVICE ACCESS/, { w: 22, d: 34, wall: 0x8a8270, floor: 0x5a5448, light: 0xfff0d0, props: 'cave', h: 6 }],
  [/ESTATE|TOWER|STUDY|PORCH/, { w: 16, d: 12, wall: 0x4a3a2e, floor: 0x3a2a1e, light: 0xffd8a0, props: 'estate' }], [/THEATER|THEATRE|STAGE/, { w: 20, d: 16, wall: 0x1a1418, floor: 0x3a2a20, light: 0xffe8c0, props: 'theater' }],
  [/CHURCH|SANCTUARY|FUNERAL HOME/, { w: 16, d: 20, wall: 0xd8ccb8, floor: 0x6a4a32, light: 0xfff0d8, props: 'church' }], [/BAR|CLUB|LOUNGE/, { w: 14, d: 11, wall: 0x3a1a14, floor: 0x2a1810, light: 0xffa860, props: 'club' }],
];
function setFor(heading) { for (const [re, s] of SETS) if (re.test(heading)) return s; return { w: 14, d: 11, wall: 0x6a5e52, floor: 0x4a4038, light: 0xfff0d8, props: 'room' }; }
// Original classroom furniture, metres. Scoped to DooBeFlunkin: other story sets are unchanged.
 // All desk parts remain inside the existing 0.9 x 0.6 m footprint; gameplay and walkable bounds stay untouched.
let classroomMaterials;
function classroomDetails(to, back) {
  if (!classroomMaterials) {
    // Deterministic, locally authored laminate grain; one reused mipmapped texture (no remote assets).
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const ctx = c.getContext('2d'); ctx.fillStyle = '#c5a473'; ctx.fillRect(0, 0, 256, 128);
    for (let y=0; y<128; y++) {
      const wave = Math.sin(y*0.39 + Math.sin(y*0.09)*2);
      ctx.fillStyle = wave > 0 ? 'rgba(84,53,24,0.10)' : 'rgba(255,245,204,0.14)';
      ctx.fillRect(0,y,256,1);
      for (let j=0;j<3;j++) {
        const x=(y*73+j*97)%256; ctx.fillStyle='rgba(95,61,32,0.075)'; ctx.fillRect(x,y,3+(y+j)%19,1);
      }
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    classroomMaterials = {
      top: std(0xffffff,0.52,0,{map:tex}), rubber: std(0x342f2b,0.83,0),
      frame: std(0x737f83,0.45,0.12), seat: std(0x435e61,0.76,0),
      board: std(0x23463a,0.9,0), chalk: std(0xeee9d8,0.95,0),
    };
  }
  const parts = Object.fromEntries(Object.keys(classroomMaterials).map(k=>[k,[]]));
  const add = (mat,x,y,z,w,h,d)=>parts[mat].push([x,y,z,w,h,d]);
  for(let r=0;r<3;r++) for(let j=0;j<4;j++){
    const x=-3+j*2,z=-1+r*1.8;
    // Rounded-edge appearance from inset laminate and protective ABS edging. The open
    // steel underframe and tucked seat visibly replace the solid placeholder block.
    add('rubber',x,0.68,z,0.90,0.04,0.60);
    add('top',x,0.704,z,0.88,0.012,0.58);
    for(const dx of [-0.40,0.40]) for(const dz of [-0.245,0.245]){
      add('frame',x+dx,0.335,z+dz,0.038,0.63,0.038);
      add('rubber',x+dx,0.02,z+dz,0.058,0.04,0.058);
    }
    for(const dx of [-0.40,0.40]) add('frame',x+dx,0.59,z,0.038,0.038,0.49);
    add('frame',x,0.59,z-0.245,0.8,0.038,0.038);
    add('frame',x,0.49,z-0.11,0.62,0.022,0.21);
    // Seat tucked under the desktop, no new obstruction or interaction.
    add('seat',x,0.41,z+0.10,0.34,0.035,0.32);
    for(const dx of [-0.14,0.14]) for(const dz of [-0.025,0.225]) add('frame',x+dx,0.20,z+dz,0.030,0.4,0.030);
    add('seat',x,0.66,z+0.28,0.34,0.17,0.035);
    for(const dx of [-0.135,0.135]) add('frame',x+dx,0.50,z+0.28,0.025,0.18,0.025);
  }
  const z=back-0.45;
  add('board',0,1.7,z,5,1.6,0.05);
  for(const x of [-2.52,2.52]) add('frame',x,1.7,z+0.02,0.04,1.66,0.065);
  for(const y of [0.88,2.52]) add('frame',0,y,z+0.02,5.08,0.04,0.065);
  add('frame',0,0.86,z+0.10,5.08,0.025,0.20);
  add('rubber',1.65,0.91,z+0.12,0.12,0.06,0.06);
  add('chalk',1.43,0.89,z+0.12,0.095,0.018,0.018);
  // Six material batches, with geometries owned by each set (story-kit.stage disposes them).
  const dummy = new THREE.Object3D();
  for(const [key,items] of Object.entries(parts)){
    const batch=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),classroomMaterials[key],items.length);
    batch.name='doobe-classroom-'+key;
    items.forEach(([x,y,z,w,h,d],i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);});
    batch.instanceMatrix.needsUpdate=true; batch.computeBoundingSphere();to.add(batch);
  }
}

function buildSet(s) {
  const h = s.h || 3.4, g0 = new THREE.Group(); box(s.w, 0.1, s.d, std(s.floor, 0.7), 0, -0.05, 0, g0); box(s.w, 0.1, s.d, std(0x18161a, 0.9), 0, h, 0, g0);
  for (const [x, z, sw, sd] of [[0, -s.d / 2, s.w, 0.2], [0, s.d / 2, s.w, 0.2], [-s.w / 2, 0, 0.2, s.d], [s.w / 2, 0, 0.2, s.d]]) box(sw, h, sd, std(s.wall, 0.9), x, h / 2, z, g0);
  const L = new THREE.PointLight(s.light, 14, Math.max(s.w, s.d) * 1.4, 1.2); L.position.set(0, h - 0.3, 0); g0.add(L, new THREE.AmbientLight(s.light, 0.35));
  const wood = std(0x4a3020, 0.7), dark = std(0x1c1a1e, 0.5), P = s.props, back = -s.d / 2 + 0.6;
  if (P === 'studio') { box(3.2, 0.9, 1.1, wood, 0, 0.45, -1.2, g0); box(2.2, 0.12, 0.7, dark, 0, 0.96, -1.2, g0); const on = label('ON AIR', 0.4, '#6a0a0a', '#ffdada'); on.position.set(0, 2.6, -s.d / 2 + 0.12); g0.add(on); }
  if (P === 'class' && config.id === 'doobeflunkin') classroomDetails(g0, back);
  else if (P === 'class') { for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { box(0.9, 0.7, 0.6, std(0xc8a050), -3 + c * 2, 0.35, -1 + r * 1.8, g0); } box(5, 1.6, 0.05, std(0x1e3a2a, 0.9), 0, 1.7, back - 0.45, g0); }
  if (P === 'library') for (let i = 0; i < 6; i++) { box(2.2, 2.4, 0.5, wood, -6 + i * 2.4, 1.2, back - 0.2, g0); for (let k = 0; k < 4; k++) box(2, 0.3, 0.3, std([0x8a2a2a, 0x2a4a8a, 0x2a6a3a, 0x8a6a2a][(i + k) % 4]), -6 + i * 2.4, 0.4 + k * 0.55, back, g0); }
  if (P === 'cafeteria') for (let i = 0; i < 4; i++) { box(5, 0.08, 1.2, std(0xd0c8b8), -5 + (i % 2) * 10, 0.76, -3 + Math.floor(i / 2) * 5, g0); }
  if (P === 'garage') { box(4, 1.4, 2, std(0x2a3a5a, 0.4, 0.5), 0, 0.7, 0, g0); box(3, 1, 0.6, std(0xb83a2a), -4, 0.5, back, g0); }
  if (P === 'home' || P === 'basement') { box(2.4, 0.6, 0.9, std(0x5a2e2e, 0.95), -3, 0.3, back + 0.6, g0); box(1.4, 0.75, 0.9, wood, 2.5, 0.37, -0.5, g0); box(0.8, 1.6, 0.6, std(0xd8d4c8), 4.5, 0.8, back, g0); }
  if (P === 'clinic' || P === 'facility') { box(2, 0.6, 0.9, std(0xe8e8e8), -3, 0.5, back + 0.5, g0); box(1.2, 1.8, 0.5, std(0x9ab0b8), 3, 0.9, back, g0); box(s.w - 2, 0.05, 0.05, std(0x3a8a6a), 0, 1.0, back - 0.45, g0); }
  if (P === 'office') { box(3, 0.8, 1.2, wood, 0, 0.4, -2, g0); for (let i = 0; i < 6; i++) box(0.5, 0.5, 0.5, std(0x3a3a4a), -3 + i * 1.2, 0.25, 1.5, g0); box(1.6, 1, 0.05, std(0x2a4a8a), 0, 2.2, back - 0.45, g0); }
  if (P === 'cave') { for (let i = 0; i < 30; i++) box(0.5, 0.32, 0.25, std([0x5a3a22, 0x3a3a3a, 0x7a5a3a][i % 3], 0.6, 0.3), (i % 2 ? 1 : -1) * (s.w / 2 - 0.4), 0.6 + (i % 5) * 0.5, -s.d / 2 + 2 + Math.floor(i / 2) * 2, g0); L.intensity = 12; g0.add(new THREE.AmbientLight(0x6a6250, 0.6)); }
  if (P === 'estate') { box(3, 0.8, 1.4, wood, 0, 0.4, -1.5, g0); box(1.8, 2.6, 0.5, wood, -5, 1.3, back, g0); const f = new THREE.PointLight(0xff8a40, 4, 8); f.position.set(5, 0.8, back); g0.add(f); }
  if (P === 'theater') { box(s.w - 2, 0.8, 6, std(0x3a2a1e), 0, 0.4, back + 3, g0); const sp = new THREE.SpotLight(0xffe8c0, 60, 20, 0.4, 0.5); sp.position.set(0, h - 0.2, 2); sp.target.position.set(0, 0.8, back + 3); g0.add(sp, sp.target); L.intensity = 3; }
  if (P === 'church') for (let r = 0; r < 6; r++) for (const sd of [-1, 1]) box(5, 0.9, 0.6, wood, sd * 4, 0.45, -5 + r * 2.4, g0);
  if (P === 'club') { box(5, 0.5, 2.4, std(0x4a2a18), 0, 0.25, back + 1.2, g0); for (let i = 0; i < 4; i++) box(1, 0.75, 1, wood, -4 + i * 2.6, 0.37, 1.5, g0); }
  if (P === 'gym') { box(s.w - 2, 0.02, 0.1, std(0xffffff), 0, 0.01, 0, g0); }
  return { group: g0, ok: (x, z) => Math.abs(x) < s.w / 2 - 0.5 && Math.abs(z) < s.d / 2 - 0.5, w: s.w, d: s.d };
}
const OUTSETS = [ // outdoor places that aren't real streets: built, lit, and walkable
  [/CEMETERY|GRAVE/, { kind: 'cemetery', ground: 0x2a3a24 }], [/RIVER|BASIN|WATERFRONT|LAKE/, { kind: 'water', ground: 0x3a3a30 }], [/FIELD|FLIGHT|AIRFIELD|FARM/, { kind: 'field', ground: 0x4a5a30 }],
  [/ESTATE/, { kind: 'estate', ground: 0x3a4a2a }], [/PLAZA|PARKING|LOT/, { kind: 'lot', ground: 0x4a4a48 }],
];
function buildOutset(o) {
  const g0 = new THREE.Group(); const gd = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), std(o.ground, 0.95)); gd.rotation.x = -Math.PI / 2; g0.add(gd); g0.add(new THREE.AmbientLight(0x8a8aa0, 0.5));
  if (o.kind === 'cemetery') for (let i = 0; i < 60; i++) box(0.6, 0.9 + (i % 3) * 0.2, 0.15, std(0x8a8a88, 0.9), -20 + (i % 10) * 4, 0.45, -24 + Math.floor(i / 10) * 4, g0);
  if (o.kind === 'water') { const w = new THREE.Mesh(new THREE.PlaneGeometry(200, 100), std(0x0e1a22, 0.08, 0.5)); w.rotation.x = -Math.PI / 2; w.position.set(0, 0.03, -60); g0.add(w); }
  if (o.kind === 'field') for (let i = 0; i < 2; i++) { const c = helicopter(); c.position.set(-10 + i * 16, 0, -20); g0.add(c); }
  if (o.kind === 'estate') { for (const [x, h] of [[-14, 22], [0, 28], [14, 22]]) box(8, h, 8, std(0x5a5650, 0.8), x, h / 2, -40, g0); box(20, 6, 9, std(0x5a2a1a, 0.9), 30, 3, -20, g0); for (let i = 0; i < 3; i++) { const hs = horse(); hs.position.set(26 + i * 4, 0, -14); g0.add(hs); } for (let i = 0; i < 2; i++) { const c = helicopter(); c.position.set(-34 - i * 14, 0, -16); g0.add(c); } }
  if (o.kind === 'lot') for (let i = 0; i < 8; i++) { const c = sedan([0x2a2f3c, 0x6d1518, 0xd8dadd, 0x23392e][i % 4]); c.position.set(-14 + i * 4, 0, -10); g0.add(c); }
  return { group: g0, ok: (x, z) => Math.abs(x) < 90 && Math.abs(z) < 90, w: 60, d: 60 };
}
const TIME = (h) => /NIGHT|MIDNIGHT/.test(h) ? NIGHT : /PREDAWN|DAWN/.test(h) ? DAWN : /EVENING|SUNSET|DUSK/.test(h) ? { ...DAWN, fog: 0x6a4a3a, lo: 0x8a5a3a, hi: 0x2a1a2a, amb: 2.2 } : { ...DAWN, fog: 0x9aa8b8, thick: 0.006, lo: 0xa8c0d8, hi: 0x5a7aa8, amb: 3, moon: 1.8, ground: 0x5a6a48 };

/* ---------------- people ---------------- */
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const SKIN = [0x3f281c, 0x4a2e22, 0x5a3727, 0x6b4430, 0x7a5038, 0x8a5b40], CLOTH = [0x2e3440, 0x5a3a5a, 0x3a4a3a, 0x7a2a3a, 0x2a4a6a, 0x6a5a3a, 0x3a3a3a, 0x8a6a4a, 0x1c1c22, 0x4a6a5a];
const crowd = []; always((dt) => { for (const h of crowd) if (h.parent) animateHuman(h, dt, h.userData.speed || 0, h.userData.stress || 0); });
function personFor(name, over = {}) {
  if (/^HOWARD\b/i.test(name)) { const h = buildHuman({ height: 1.9, build: 'strong', skin: 0x7a4a30, top: 0x14161f, jacket: 0x14161f, legs: 0x101014, shoes: 0x0b0b0e, hair: 0x0c0c0c, face: true, ...over }); const r = h.userData.rig, add = () => { if (!r?.head || r.head.getObjectByName('howard-mole')) return; const mole = new THREE.Mesh(new THREE.SphereGeometry(0.0038 * r.s, 10, 8), new THREE.MeshStandardMaterial({ color: 0x2a170d, roughness: 0.95 })); mole.scale.z = 0.5; mole.position.set(-0.046 * r.s, 0.072 * r.s, 0.0985 * r.s); mole.name = 'howard-mole'; r.head.add(mole); }; add(); h.userData.humanReady?.then?.(add); h.userData.speed = 0; crowd.push(h); return h; } // his mole stays on the right side of his face, always
  const k = hash(name.toUpperCase().replace(/,.*$/, '')), kid = /CHILD|STUDENT|KID|BOY|GIRL|SON|DAUGHTER|LARRY|THIRD/i.test(name) && !/MR\./.test(name);
  const h = buildHuman({ height: kid ? 1.25 : 1.6 + (k % 30) / 100, build: ['lean', 'sturdy', 'lanky', 'strong'][k % 4], skin: SKIN[k % SKIN.length], top: CLOTH[k % CLOTH.length], jacket: CLOTH[(k >> 3) % CLOTH.length], legs: 0x22222a, shoes: 0x161616, hair: (k >> 5) % 6 ? 0x0c0c0c : 0x9a9a9a, ...over }); h.userData.speed = 0; crowd.push(h); return h;
}
const face = (h, x, z) => { h.rotation.y = Math.atan2(x - h.position.x, z - h.position.z); };

/* ---------------- shots, cards, cues ---------------- */
let shotJob = null; always((dt) => shotJob?.(dt));
async function shot(secs, f) { W.held = true; const was = g.mode; g.mode = null; const t0 = g.t; shotJob = () => f(Math.min(1, (g.t - t0) / secs)); await until(() => g.t - t0 >= secs); shotJob = null; g.mode = was; W.held = false; }
const ease = (k) => k * k * (3 - 2 * k);
const look = (x, y, z, tx, ty, tz) => { Object.assign(eye, { x, y, z }); eye.yaw = Math.atan2(-(tx - x), -(tz - z)); eye.pitch = Math.atan2(ty - y, Math.hypot(tx - x, tz - z)); };
let tilt = 0; always(() => { W.camera.rotation.z = tilt; });
/** His camera notes, read for what kind of shot they ask for. The note itself shows under the picture. */
async function camera(note) {
  const t = note.toLowerCase(), x = eye.x, z = eye.z, yaw = eye.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw), who = cast.find((h) => h.parent), tx = who ? who.position.x : x + fx * 5, tz = who ? who.position.z : z + fz * 5, n = STILL ? 0.8 : 3.4;
  $('camnote').textContent = note; $('camnote').classList.remove('on'); void $('camnote').offsetWidth; $('camnote').classList.add('on');
  if (/aerial|skyline|overhead|establishing/.test(t)) await shot(n * 1.6, (k) => { const e = ease(k); look(x - fx * (60 - e * 55), 120 - e * 118.3, z - fz * (60 - e * 55), x + fx * 10, 0, z + fz * 10); });
  else if (/orbit|circular|360/.test(t)) await shot(n * 1.5, (k) => { const a = k * Math.PI * 1.6; look(tx + Math.cos(a) * 6, 1.9, tz + Math.sin(a) * 6, tx, 1.5, tz); });
  else if (/low.angle|low dolly/.test(t)) await shot(n, (k) => look(tx - fx * 3, 0.45, tz - fz * 3, tx, 2 + k * 0.2, tz));
  else if (/pull.?back|pullback|crane/.test(t)) await shot(n * 1.4, (k) => look(tx - fx * (3 + ease(k) * 30), 2 + ease(k) * 25, tz - fz * (3 + ease(k) * 30), tx, 1.5, tz));
  else if (/handheld|tilt|dutch/.test(t)) { for (let i = 0; i < 30 && !STILL; i++) { tilt = Math.sin(i / 5) * 0.05; await pause(0.05); } tilt = 0; }
  else if (/close|push|dolly|rack|insert/.test(t)) await shot(n, (k) => look(tx - fx * (3.2 - ease(k) * 2.2), 1.6, tz - fz * (3.2 - ease(k) * 2.2), tx, 1.55, tz));
  else if (/track|follow/.test(t)) await shot(n, (k) => look(x + fx * k * 4 - fz * 3, 1.7, z + fz * k * 4 + fx * 3, x + fx * (k * 4 + 3), 1.4, z + fz * (k * 4 + 3)));
  else await pause(STILL ? 0.3 : 1.2);
  Object.assign(eye, { x, z, yaw, y: 1.62, pitch: 0 });
}
async function slug(text, opening = false) {
  const s = $('slug'); s.textContent = text; s.classList.remove('on');
  // The prepared opening is a readable, steady card for the authored wait.
  // In reduced motion the ordinary animation ends transparent after .01s.
  if (opening) {
    s.classList.add('doobe-opening');
    try { await pause(STILL ? 0.5 : 2.2); }
    finally { s.classList.remove('doobe-opening'); }
    return;
  }
  void s.offsetWidth; s.classList.add('on'); await pause(STILL ? 0.5 : 2.2);
}
async function cueCard(text) { const c = $('cue'); c.textContent = text; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); snd.hit(70, 0.2, 1.2); await pause(STILL ? 0.4 : 1.6); }
const VOICE = { NARRATOR: [0.9, 0.88] }; let who = 'NARRATOR';
function speak(text, w = 'NARRATOR') { const s = globalThis.speechSynthesis; if (!s || !snd.on) return Promise.resolve(false); return new Promise((ok) => { const u = new SpeechSynthesisUtterance(text); const k = hash(w); [u.rate, u.pitch] = VOICE[w] || [0.88 + (k % 15) / 100, 0.75 + (k % 40) / 100]; u.onend = () => ok(true); u.onerror = () => ok(false); s.speak(u); }); }
hooks.line = (t) => speak(t, who);
const meter = (v, txt = '') => { const m = $('meter'); m.hidden = v == null; if (v != null) { m.firstChild.style.transform = `scaleX(${Math.max(0, Math.min(1, v))})`; m.lastChild.textContent = txt; } };
const aim = (x, z) => { globalThis.misfits.target = x == null ? null : { x, z }; };

/* ---------------- the scene now playing ---------------- */
let cast = [], here = null, sceneOk = () => true; const castGroup = new THREE.Group(); scene.add(castGroup);
async function setScene(heading) {
  const H = heading.toUpperCase(), ext = /^EXT/.test(H), key = Object.keys(KC).find((k) => H.includes(k.toUpperCase())), out = OUTSETS.find(([re]) => re.test(H));
  cast = []; castGroup.clear(); tilt = 0; weather(TIME(H)); rain.visible = ext && (/RAIN/.test(H) || !!today?.rain); night.value = /NIGHT|EVENING|DAWN|DUSK/.test(H) ? 1 : 0;
  if (ext && key && !/FICTIONAL/.test(H)) { const s = await arrive(KC[key], { quiet: /MIDNIGHT|DESERTED|EMPTY/.test(H) }); here = { outside: true, x: s.x, z: s.z }; sceneOk = (x, z) => !solid(x, z); stage(new THREE.Group()); }
  else if (ext && !out) { const anchor = config.home || KC.downtown; const s = await arrive(anchor); here = { outside: true, x: s.x, z: s.z }; sceneOk = (x, z) => !solid(x, z); stage(new THREE.Group()); }
  else { inside(); const b = ext ? buildOutset(out[1]) : buildSet(setFor(H)); stage(b.group); here = { outside: false, x: 0, z: 0, set: b }; sceneOk = b.ok; stand(0, Math.min(b.d / 2 - 1.2, 3.5), 0); if (ext) weather(TIME(H)); }
  g.mode = walkable(sceneOk);
}
/** A speaker steps into the scene the first time they speak in it, facing the player. */
function bring(name) {
  if (name === 'NARRATOR' || /OVER RADIO|RECORDING|V\.O\.|VOICE|PHONE|ON SCREEN/i.test(name)) return; const base = name.replace(/[,(].*$/, '').trim();
  let h = cast.find((q) => q.userData.who === base); if (!h) { h = personFor(base); h.userData.who = base; const i = cast.length, a = eye.yaw + (i % 2 ? 0.5 : -0.5) * (1 + Math.floor(i / 2) * 0.4); at(h, eye.x - Math.sin(a) * 3, 0, eye.z - Math.cos(a) * 3); castGroup.add(h); cast.push(h); }
  face(h, eye.x, eye.z);
}

/* ---------------- objectives: each of his bullets becomes something to do ---------------- */
const NUM = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const count = (t) => { const m = /\b(\d+|two|three|four|five|six|seven|eight|nine|ten)\b/i.exec(t); return m ? Math.min(9, +m[1] || NUM[m[1].toLowerCase()]) : 1; };
function spotAround(i, n, r = 9) { const a = eye.yaw + Math.PI + ((i + 1) / (n + 1) - 0.5) * 2.4; let x = eye.x - Math.sin(a) * r, z = eye.z - Math.cos(a) * r; if (here && !here.outside) { const w = here.set.w / 2 - 1.2, d = here.set.d / 2 - 1.2; x = Math.max(-w, Math.min(w, x)); z = Math.max(-d, Math.min(d, z)); } return { x, z }; }
async function objective(text) {
  const t = text.toLowerCase(), marks = [];
  const mark = (x, z, color) => { const sp = glowSpot(color, 1.1); sp.position.set(x, 1.3, z); scene.add(sp); marks.push(sp); return sp; }, done = () => marks.forEach((m) => scene.remove(m));
  if (/\b(drive|ride|fly|flight|swim|boat|travel|commute|cross the city|race)\b/.test(t)) { // go somewhere, by the vehicle the line names
    const r = here?.outside ? 90 : Math.min(here.set.d, here.set.w) / 2 - 1.5, a = eye.yaw, dest = { x: eye.x - Math.sin(a) * r, z: eye.z - Math.cos(a) * r }; mark(dest.x, dest.z, 0x8ad8ff); aim(dest.x, dest.z);
    if (/drive|ride|race/.test(t) && here?.outside) { const car = sedan(0x1a1e26), w = new Wheels({ x: eye.x, z: eye.z, yaw: eye.yaw, top: 18, pull: 6, grip: 1.1 }); scene.add(car); marks.push(car); g.fresh = true;
      g.mode = { update(dt) { const go = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0), st = (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) - (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0), px = w.x, pz = w.z; w.step(dt, W.held ? -1 : go, st); if (solid(w.x, w.z)) { w.x = px; w.z = pz; w.v *= 0.3; } car.position.set(w.x, 0, w.z); car.rotation.y = w.yaw; chase(w, 7, 2.6, dt); snd.motor(38 + w.v * 3, 0.05 + w.v * 0.0016, 0.01, 420); if (g.auto) { w.x = dest.x; w.z = dest.z; } } };
      await until(() => Math.hypot(dest.x - w.x, dest.z - w.z) < 8); stand(w.x, w.z, w.yaw); g.mode = walkable(sceneOk); }
    else await until(() => Math.hypot(dest.x - eye.x, dest.z - eye.z) < 3);
    snd.hit(500, 0.1, 0.5);
  } else if (/\b(chase|escape|evade|outrun|pursu|flee|run from|survive)\w*/.test(t)) { // something comes after you; reach the way out first
    const r = here?.outside ? 70 : Math.min(here.set.d, here.set.w) / 2 - 1.5, a = eye.yaw, dest = { x: eye.x - Math.sin(a) * r, z: eye.z - Math.cos(a) * r }; mark(dest.x, dest.z, 0x9aff8a); aim(dest.x, dest.z);
    const p = personFor('PURSUER'); p.traverse((q) => { if (q.isMesh) q.material = new THREE.MeshBasicMaterial({ color: 0x050507, transparent: true, opacity: 0.85 }); }); at(p, eye.x + Math.sin(a) * 9, 0, eye.z + Math.cos(a) * 9); scene.add(p); marks.push(p); p.userData.speed = 1.2;
    const home = { x: eye.x, z: eye.z }; let caught = false;
    g.mode = walkable(sceneOk, { update(dt) { if (g.auto) return; const dx = eye.x - p.position.x, dz = eye.z - p.position.z, d = Math.hypot(dx, dz); p.position.x += dx / d * 3.6 * dt; p.position.z += dz / d * 3.6 * dt; face(p, eye.x, eye.z); meter(Math.min(1, d / 12), 'distance'); if (d < 0.9) { caught = true; } } });
    await until(() => { if (caught) { caught = false; stand(home.x, home.z, a); at(p, home.x + Math.sin(a) * 9, 0, home.z + Math.cos(a) * 9); say('It caught you. Again, faster.', 3); snd.hit(55, 0.4, 0.9); } return Math.hypot(dest.x - eye.x, dest.z - eye.z) < 3; }); meter(null); g.mode = walkable(sceneOk);
  } else if (/\b(find|collect|recover|gather|locate|search|retrieve|pick up|restore|rescue|free|clean|fix)\b/.test(t) && count(t) > 1) { // several things to get
    const n = count(t); const pts = Array.from({ length: n }, (_, i) => spotAround(i, n)); pts.forEach((p) => mark(p.x, p.z, 0xffe6a8)); let got = 0;
    for (const [i, p] of pts.entries()) { aim(p.x, p.z); await touch(`${text} (${i + 1} of ${n})`, p.x, p.z, 2.2); marks[i].visible = false; got++; snd.hit(420 + got * 40, 0.1, 0.4); say(`${got} of ${n}.`, 2); }
  } else if (/\b(talk|interview|listen|meet|visit|ask|help|comfort|call|contact|greet|speak|convince|question|testify)\b/.test(t)) { // somebody to go to
    const n = Math.min(3, count(t)); for (let i = 0; i < n; i++) { const p = spotAround(i, n, 6), h = personFor('CITIZEN ' + text + i); at(h, p.x, 0, p.z); face(h, eye.x, eye.z); scene.add(h); marks.push(h); aim(p.x, p.z); await touch(n > 1 ? `${text} (${i + 1} of ${n})` : text, p.x, p.z, 2.4); h.userData.speed = 0.2; say(text + (n > 1 ? ` — ${i + 1} of ${n}` : ''), 3); await pause(0.6); }
  } else if (/\b(solve|puzzle|minigame|diagnos|decode|separate|isolate|count|match|sort|answer|quiz|repair|build|assemble|read|write|calculate|measure|compare|tune|trace|examine|document|map|analy)\w*/.test(t)) { // hands-on work at a station: hold USE until it's done
    const p = spotAround(0, 1, 5); mark(p.x, p.z, 0xb070ff); aim(p.x, p.z); let held = 0; await touch(text, p.x, p.z, 2.4); W.held = true; say('Hold USE (E) to work it through.', 3);
    await until(() => { const on = keys.has('KeyE') || g.auto || $('use').matches(':active'); held = Math.min(2.4, held + (on ? 1 / 60 * 2 : 0)); meter(held / 2.4, text); return held >= 2.4; }); W.held = false; meter(null); snd.hit(700, 0.12, 0.5);
  } else { const p = spotAround(0, 1, 7); mark(p.x, p.z, 0xffe6a8); aim(p.x, p.z); await touch(text, p.x, p.z, 2.4); snd.hit(500, 0.08, 0.4); } // go and do it
  done(); aim(null);
}

/* ---------------- one chapter, in his order ---------------- */
let config = {}, choices = {};
function branch(text) { // "If the Crossroads save carried Remember, ... If Forget, ... If Cross, ..." → the one that is true for this player
  const m = /^If the (\w+) save carried/i.exec(text); if (!m) return text; const prev = saga.get()[m[1].toLowerCase()], pick = prev?.choice;
  const parts = text.split(/(?=If (?:the \w+ save carried )?(?:Remember|Forget|Cross)\b)/); const hit = parts.find((p) => new RegExp('\\b' + pick + '\\b', 'i').test(p.slice(0, 60)));
  return hit ? hit.replace(/^If (?:the \w+ save carried )?\w+, ?/i, '').replace(/^./, (c) => c.toUpperCase()).trim() : text;
}
async function chapter(c, i) {
  $('act').textContent = (c.level ? 'Level ' + c.level + ' \u2014 ' : 'Act ' + c.act + ' \u2014 ') + c.title; goal(''); meter(null); $('tasks').hidden = true; tilt = 0;
  // DooBeFlunkin opens on an authored indoor classroom, not a streaming city.
  // Prepare that exact first set before the act card: avoid an opaque curtain
  // while waiting on the capped simulation clock, especially on slow renderers.
  // No other story or later scene changes its choreography.
  let openingMode = null;
  if (config.id === 'doobeflunkin' && i === 0 && c.beats[0]?.k === 'place' && /^INT\./i.test(c.beats[0].text)) {
    try {
      await setScene(c.beats[0].text);
      openingMode = g.mode;
      g.mode = null; // movement still starts at the originally scripted place beat
    } catch (e) {
      console.error('classroom opening preparation failed; using normal scene transition:', e);
    }
  }
  if (c.level && (c.level - 1) % 3 === 0 && c.actTitle) await slug('ACT ' + c.act + ' \u2014 ' + c.actTitle, !!openingMode);
  if (!c.beats.some((b) => b.k === 'place')) await setScene(i ? 'EXT. KANSAS CITY' : 'EXT. KANSAS CITY — NIGHT');
  const B = c.beats; for (let k = 0; k < B.length; k++) {
    const b = B[k];
    if (b.k === 'place') {
      if (k === 0 && openingMode) { g.mode = openingMode; openingMode = null; }
      else await fade(() => setScene(b.text));
      await slug(b.text);
    }
    else if (b.k === 'title') await slug(b.text);
    else if (b.k === 'camera') await camera(b.text);
    else if (b.k === 'line') { bring(b.who); who = b.who; await talk([[b.who === 'NARRATOR' ? '' : b.who, b.text]]); }
    else if (b.k === 'stage') { const t = branch(b.text); who = 'NARRATOR'; say(t, 5); await Promise.race([speak(t), pause(Math.min(6, 1.3 + t.length / 24))]); }
    else if (b.k === 'cue') { await cueCard(b.text); if (/CUT TO BLACK|FADE TO/.test(b.text)) { $('veil').classList.add('on'); await pause(1.2); $('veil').classList.remove('on'); } }
    else if (b.k === 'list') { const ul = $('tasks'); ul.replaceChildren(...b.items.map((t) => { const li = document.createElement('li'); li.textContent = t; return li; })); ul.hidden = false;
      for (const [j, item] of b.items.entries()) { ul.children[j].classList.add('now'); goal(item); await objective(item); ul.children[j].classList.replace('now', 'done'); } goal(''); }
    else if (b.k === 'choice') { const run = [b]; while (B[k + 1]?.k === 'choice') run.push(B[++k]); const prompt = [...B.slice(0, k)].reverse().find((q) => q.k === 'stage')?.text || 'Choose.';
      const pick = await ask('', prompt, run.map((q) => q.name + (q.text ? ': ' + q.text : ''))); choices[c.level ?? c.act] = run[pick].name; saga.set(config.id, { choices, choice: run[pick].name.toLowerCase() }); }
  }
}

/* ---------------- start ---------------- */
export function run(cfg) {
  config = cfg; const { book } = cfg; choices = saga.get()[cfg.id]?.choices || {};
  const castList = $('cast'); if (castList) castList.replaceChildren(...book.cast.map((c) => { const li = document.createElement('li'); li.innerHTML = '<b></b> <span></span>'; li.firstChild.textContent = c.name; li.lastChild.textContent = c.about; return li; }));
  const prev = saga.get(); if (cfg.reads && prev[cfg.reads]?.choice && $('carried')) $('carried').textContent = `Carried from ${SHELF.find((s) => s.id === cfg.reads)?.name || cfg.reads}: you chose ${prev[cfg.reads].choice[0].toUpperCase() + prev[cfg.reads].choice.slice(1)}.`;
  if ($('credit')) $('credit').textContent = KC_CREDIT;
  const CH = book.chapters.map((c, i) => () => chapter(c, i));
  CH.push(async () => { // the finale as written, then the end screen with the rest of the shelf
    for (const b of book.finale) { if (b.k === 'title') { $('title-card').hidden = false; $('title-card').querySelector('h2').textContent = b.text; await pause(STILL ? 1 : 3); $('title-card').hidden = true; } else if (b.k === 'line') { bring(b.who); who = b.who; await talk([[b.who === 'NARRATOR' ? '' : b.who, b.text]]); } else if (b.k === 'stage') { say(b.text, 5); await Promise.race([speak(b.text), pause(4)]); } else if (b.k === 'cue') await cueCard(b.text); else if (b.k === 'list') for (const t of b.items) { say(t, 4); await pause(2); } }
    saga.set(cfg.id, { choices, done: true, choice: Object.values(choices).pop()?.toLowerCase() });
    const i = SHELF.findIndex((s) => s.id === cfg.id), next = cfg.next ? SHELF.find((s) => s.id === cfg.next) : SHELF[(i + 1) % SHELF.length];
    const row = $('shelf'); if (row) row.replaceChildren(...SHELF.filter((s) => s.id !== cfg.id).map((s) => { const a = document.createElement('a'); a.className = 'b' + (s === next ? ' go' : ''); a.href = s.href; a.textContent = (s === next ? 'Next: ' : '') + s.name; return a; }));
    ending({ title: book.title, text: (book.about.tagline || '') + ' ' + (Object.keys(choices).length ? 'Your choices: ' + Object.values(choices).join(', ') + '. ' : '') }, G.memo, ' Story by Howard Rice. Misfits Theater.');
  });
  const names = book.chapters.map((c) => (c.level ? 'Level ' + c.level + ' \u2014 ' : 'Act ' + c.act + ' \u2014 ') + c.title).concat(['The end']);
  const G = start({ key: cfg.id + '.chapter', chapters: CH, names, preview() { const m = geo.toMeters(...(cfg.home || KC.downtown)); outside = true; city.group.visible = true; life.show(true); stand(m.x, m.z, 0.6); eye.y = 45; eye.pitch = -0.4; } });
  globalThis.misfits = { g, eye, W, scene, saga, config, target: null };
  return G;
}
