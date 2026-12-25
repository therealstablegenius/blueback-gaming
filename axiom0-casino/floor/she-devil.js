/**
 * SHE DEVIL — Blueback game #18, for 18th & Vine.
 *  Delilah pulled the Kansas City shuffle and took your car, motorcycle, truck, boat and TV. Get it all back across
 *  real KCMO, one way of moving per mission: on foot through the Jazz District, the car to Westport, the bike to the
 *  West Bottoms, the truck to the Berkley Riverfront, the boat up the Missouri to Kaw Point, then fly out of the
 *  Downtown Airport and land at your mansion before her hex hits 100 and she (a crooked paralegal) files for the house.
 *  Duck past your wife. Your exes will make a scene. Your wife's brothers Cornell and Lonnie will fight you. KCPD's out.
 *  18 gems on the Vine: three on every mission. The haunting is a comedy curse: hex dolls, ghost lights, spirit fog.
 *  Original score (deep-funk.js): 70s deep funk with Silver Apples-style oscillators. Real KC time and weather (kc-sky).
 *  AFK are Blueback test tokens.
 */
import { campaign, sign as campaignSign } from './bb-campaign.js';
import * as THREE from './three.module.js';
import { DELILAH_SAYS, delilahPitch, SHE, INLAWS, MISSIONS, MODE_SPEC, hexStep, hexAdd, curseEffects, HEX, wifeSees, EX_SEE, EX_LINES, WIFE_LINES, INLAW_LINES, DELILAH_LINES, inlawSpeed, heatStep, LIMIT, finalPay, ENDINGS, gemPlaces, GEM, TOTAL_GEMS } from './she-devil-core.js';
import { MOVES, HOWARD_MOVES as BRO_MOVES, resolveHit } from './paseo-core.js';
import { buildHuman, buildRunner, animateHuman } from './truth-ave-humans.js';
import { createRunner, createFighter, createRider, nightEdge } from './she-devil-men.js';
import { createStreetLight, lampLevel } from './she-devil-light.js';
import { createDaySky } from './she-devil-sky.js';
import { createStreetKit } from './she-devil-street-kit.js';
import { makeVehicle, seated } from './kc-vehicles.js';
import { createKCSky } from './kc-sky.js';
import { createDeepFunk } from './deep-funk.js';
import { creditWorldJob, SAVE_KEY } from './prospect-core.js';
import { createVoices } from './voices.js';
const voices = createVoices();
import { PROLOGUE, CHAPTERS, VINE_PAGES, EPILOGUE, NARRATOR, CALLS, CLIENT_NUMBER, MISSION_NARRATOR, CORRECTIONS, cutUp, TONE, STREET, DELILAH_STREET, YOU_SAY } from './she-devil-story.js';
import { createRecord } from './run-record.js';
const record = createRecord({ game: 'She Devil', state: () => [run, { s: you.s, d: you.d, rel: you.rel, v: you.v, h: you.h, duck: you.duck, crash: you.crash, mode: you.mode }], playing: () => run.phase === 'play' || run.phase === 'fight' }); // counted time, full-state hash, SHA-256 seals

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const loadSave = () => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch { return {}; } };
const patchSave = (fn) => { const v = loadSave(); fn(v); try { localStorage.setItem(SAVE_KEY, JSON.stringify(v)); } catch { /* */ } return v; };
const sdOf = (s) => (s.sheDevil ||= { runs: 0, wins: 0, losses: 0, best: 0, gemsEver: [] });
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, MPH = (v) => v * 2.23694;
const recent = []; // lines said lately: skip them so nobody repeats themselves
const pick = (a) => { const fresh = a.filter((x) => !recent.includes(x)); const v = (fresh.length ? fresh : a)[Math.floor(Math.random() * (fresh.length || a.length))]; recent.push(v); if (recent.length > 24) recent.shift(); return v; };

/* ---------------- renderer, scene, sky, music ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; renderer.shadowMap.enabled = true;
$('stage').append(renderer.domElement);
let pace = null; // resolution eases down on a slow device (bb-pace.js). Looks only: without it the resolution stays as set above
Promise.all([import('./axiom-quality.js'), import('./bb-pace.js')]).then(([{ QualityGovernor, requestedTier }, { createPace }]) => {
  if (['high', 'ultra'].includes(requestedTier())) return; // ?quality= or the stored choice asked for the full picture
  pace = createPace({ QualityGovernor, full: renderer.getPixelRatio(), apply: (r) => renderer.setPixelRatio(r) });
}).catch((e) => console.warn('She Devil: resolution stays fixed.', e.message));
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a0716); scene.fog = new THREE.Fog(0x0a0716, 40, 800);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 4000);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
const hemi = new THREE.HemisphereLight(0xd8d0ff, 0x2a1a24, 1.0); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d8, 2.3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, far: 900 }); scene.add(sun, sun.target);
let night = 0, ready = false; // night: how far the lamps are on, 0 to 1
const sky = createKCSky(THREE, { scene, sun, hemi, onChange: (s) => { night = lampLevel(s.daylight); if (ready) nightLights(); } });
night = lampLevel(sky.state.daylight);
const funk = createDeepFunk({ bpm: 98 });
const PURPLE = new THREE.Color(0x3b0a4f), skyC = new THREE.Color();

const ct = (w, h, draw, rep = [1, 1]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t; };
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const box = (g, w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
const sign = (text, w, h, color = '#ffd36b', bg = null, font = 'Georgia') => { const t = ct(1024, Math.max(64, Math.round(1024 * h / w)), (x, W, H) => { if (bg) { x.fillStyle = bg; x.fillRect(0, 0, W, H); } x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; let sz = H * 0.72; x.font = `900 ${sz}px ${font}`; while (x.measureText(text).width > W * 0.92 && sz > 10) { sz -= 4; x.font = `900 ${sz}px ${font}`; } x.shadowColor = color; x.shadowBlur = bg ? 0 : 26; x.fillText(text, W / 2, H / 2); }); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: !bg, toneMapped: false, side: THREE.DoubleSide })); };
// Original procedural masonry atlas: separate sRGB albedo and emission.
// One atlas shared by every instanced building; no network assets.
// A private seeded generator keeps the gameplay's Math.random sequence intact.
const lowVisual = params.get('quality') === 'low' || (params.get('quality') !== 'high' && matchMedia('(pointer: coarse)').matches);
function facadeAtlas() {
  const size = lowVisual ? 256 : 512, scale = size / 512;
  let seed = 0x6b637364;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const make = () => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.scale(scale, scale); return g; };
  const albedo = make(), glow = make();
  const rect = (g, x, y, w, h, fill) => { if (g) { g.fillStyle = fill; g.fillRect(x, y, w, h); } };
  rect(albedo,0,0,512,512,'#877767'); rect(glow,0,0,512,512,'#000000');
  // Roof cells occupy the top 32 pixels; all faces below use the facade strip.
  rect(albedo,0,0,512,32,'#66605a');
  for (let y=34,row=0;y<512;y+=11,row++) {
    for (let x=-(row%2)*12;x<512;x+=24) {
      const q = Math.floor(rnd()*30), r=132+q,g=88+q,b=67+q;
      rect(albedo,x+1,y+1,22,9,'rgb('+r+','+g+','+b+')');
      rect(albedo,x+1,y+1,22,1,'rgba(255,224,186,.13)');
      rect(albedo,x+1,y+9,22,1,'rgba(36,20,15,.22)');
    }
  }
  for (let i=0;i<12000;i++) {
    const x=rnd()*512,y=rnd()*512,a=rnd()*.15;
    rect(albedo,x,y,1.2,1.2,rnd()<.5?'rgba(235,216,189,'+a+')':'rgba(25,20,17,'+a+')');
  }
  // Banded lintels / sills, stone trim and varied window blinds. Light
  // gradients in the glass are baked art, not actual scene reflections.
  for(let row=0;row<4;row++) for(let col=0;col<4;col++) {
    const x=col*128+22,y=43+row*116,w=84,h=83;
    const lit=(row*5+col*3)%7<3, store=row===3;
    rect(albedo,x-6,y-5,w+12,h+12,'#74665c');
    rect(albedo,x-3,y-2,w+6,h+5,'#504641');
    const glass=albedo.createLinearGradient(x,y,x+w,y+h);
    glass.addColorStop(0,'#63727a'); glass.addColorStop(.35,'#394953'); glass.addColorStop(.74,'#27353d'); glass.addColorStop(1,'#45504e');
    rect(albedo,x,y,w,h,glass);
    if(lit) {
      const g=glow.createLinearGradient(x,y,x,y+h); g.addColorStop(0,'#e8bd86'); g.addColorStop(.58,'#996b40'); g.addColorStop(1,'#322c26');
      rect(glow,x,y,w,h,g);
    }
    if((row+col)%3===1) {
      for(let j=0;j<4;j++){rect(albedo,x+1,y+j*4,w-2,2,'rgba(202,187,157,.31)'); if(lit)rect(glow,x+1,y+j*4,w-2,2,'#765238');}
    }
    rect(albedo,x+w*.49,y,3,h,'#aaa28c'); rect(glow,x+w*.49,y,3,h,'#000000');
    rect(albedo,x,y+h*(store ? .22 : .50),w,3,'#8b8174'); rect(glow,x,y+h*(store ? .22 : .50),w,3,'#000000');
    rect(albedo,x-9,y-6,w+18,5,'#c3ad91');
    rect(albedo,x-9,y+h+2,w+18,5,'#b29a7d');
  }
  for (const y of [33,151,267,383,507]) { rect(albedo,0,y,512,4,'#a58e76'); }
  const tex = g => { const t = new THREE.CanvasTexture(g.canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy=lowVisual?2:4; return t; };
  return { map:tex(albedo), emissiveMap:tex(glow) };
}
const bldMat = new THREE.MeshStandardMaterial({ ...facadeAtlas(), roughness: 0.80, emissive: 0x000000 });
function buildingBox() {
  const geo = new THREE.BoxGeometry(1,1,1), uv = geo.attributes.uv, normal=geo.attributes.normal;
  // Roofs use the flat cap strip, not sideways windows. Inset from atlas edges
  // to limit mip bleed. Single instanced mesh/material, same draw submissions.
  for(let i=0;i<uv.count;i++) uv.setXY(i,.015+uv.getX(i)*.97,Math.abs(normal.getY(i))>.5 ? .95+uv.getY(i)*.035 : .012+uv.getY(i)*.91);
  return geo;
}
const asphalt = new THREE.MeshStandardMaterial({ map: ct(512, 512, (x, w, h) => { x.fillStyle = '#2b2c30'; x.fillRect(0, 0, w, h); for (let k = 0; k < 16000; k++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.07})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }), roughness: 0.92 });
const brick = new THREE.MeshStandardMaterial({ map: ct(256, 256, (x, w, h) => { x.fillStyle = '#3a1f18'; x.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) { x.fillStyle = ['#7a3a2a', '#6b3022', '#874434'][(r + c) % 3]; x.fillRect(c * 64 + (r % 2 ? 32 : 0) + 2, r * 32 + 2, 60, 28); } }, [4, 4]), roughness: 0.9 });
const river = new THREE.MeshPhysicalMaterial({ color: 0x6a5838, roughness: 0.18, metalness: 0.1, clearcoat: 0.6, emissive: 0x2a2030, emissiveIntensity: 0.5 });
const lampHeads = new THREE.MeshStandardMaterial({ color: 0x9d9a92, emissive: 0xffd4a4, emissiveIntensity: 0 });
const street = createStreetLight({ scene, hemi, low: lowVisual }); street.wear(asphalt, 'path', { gain: 2.7 }); /* worn tarmac shines more under a lamp than its flat colour does */ street.wear(bldMat, 'wall', { gain: 0.8 });
const air = createDaySky({ scene, sun, hemi, street, low: lowVisual, forced: params.has('wx') });
const kit = createStreetKit({ light: street, hemi, low: lowVisual });

/* ---------------- one mission's world ---------------- */
const W = { group: null, P: [], T: [], N: [], NS: 0, L: 0, half: 8, step: 2.5, mi: 0, notes: [], noteS: [], rings: [], anchor: null };
function toLocal(lat, lon, sq) { const k = 111320, a = W.anchor; return new THREE.Vector3((lon - a[1]) * k * Math.cos(a[0] * Math.PI / 180) * sq, 0, -(lat - a[0]) * k * sq); }
const pose = (s, d = 0, out = new THREE.Vector3()) => { const f = clamp(s / W.step, 0, W.NS - 1.001), i = Math.floor(f), k = f - i; out.copy(W.P[i]).lerp(W.P[i + 1], k); const n = W.N[i]; out.x += n.x * d; out.z += n.z * d; return out; };
const tanAt = (s) => W.T[clamp(Math.round(s / W.step), 0, W.NS - 1)], norAt = (s) => W.N[clamp(Math.round(s / W.step), 0, W.NS - 1)];
const noteAt = (s) => { let k = 0; for (let i = 0; i < W.noteS.length; i++) if (W.noteS[i] <= s + 20) k = i; return W.notes[k]; };
const latLonAt = (pos) => { const k = 111320, a = W.anchor, sq = MISSIONS[W.mi].squeeze; return [a[0] - pos.z / sq / k, a[1] + pos.x / sq / (k * Math.cos(a[0] * Math.PI / 180))]; };
function ribbon(g, d0, d1, y, mat, vRep = 0.05) { const pos = [], uv = [], idx = [], at = []; for (let i = 0; i < W.NS; i++) { const a = pose(i * W.step, d0), b = pose(i * W.step, d1); pos.push(a.x, y, a.z, b.x, y, b.z); uv.push(0, i * W.step * vRep, 1, i * W.step * vRep); { const t = tanAt(i * W.step), s = Math.min(i * W.step, W.L); at.push(s, d0, t.x, t.z, s, d1, t.x, t.z); } if (i) { const q = i * 2; idx.push(q - 2, q, q - 1, q - 1, q, q + 1); } } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('aPath', new THREE.Float32BufferAttribute(at, 4)); geo.setIndex(idx); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; g.add(m); return m; }
// Sidewalk cross-section includes a real sloped curb filling the former
// green gap. One mesh per side exactly as before; same movement bounds.
function sidewalk(g, H, side, mat) {
  const cross = side > 0 ? [[H+7.6,.16,.82],[H+4,.16,.90],[H+.20,.16,1],[H,.025,.72]] : [[-H,.025,.72],[-H-.20,.16,1],[-H-4,.16,.90],[-H-7.6,.16,.82]]; // paved to the walls
  const pos=[], colors=[], idx=[], at=[], uv=[], n=cross.length;
  for (let i=0;i<W.NS;i++) {
    for (const [d,y,tint] of cross) {
      const p=pose(i*W.step,d), variation = (Math.sin(i*2.13)*.025+.975)*tint;
      const t=tanAt(i*W.step); pos.push(p.x,y,p.z); colors.push(variation,variation,variation); at.push(Math.min(i*W.step,W.L),d,t.x,t.z); uv.push(d/3,i*W.step/3);
    }
    if(i)for(let j=0;j<n-1;j++){const q=i*n+j;idx.push(q-n,q,q-n+1,q-n+1,q,q+1);}
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setAttribute('aPath',new THREE.Float32BufferAttribute(at,4)); geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);geo.computeVertexNormals();
  const o=new THREE.Mesh(geo,mat);o.receiveShadow=true;o.name=side>0?'sd-curb-right':'sd-curb-left';g.add(o);
}
const lm = (g, s, side, dOff) => { const p = pose(s, side * dOff), n = norAt(s); const o = new THREE.Group(); o.position.copy(p); o.rotation.y = Math.atan2(-side * n.x, -side * n.z); g.add(o); return o; };
function buildMission(mi) {
  if (W.group) { scene.remove(W.group); W.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  const m = MISSIONS[mi], spec = MODE_SPEC[m.mode]; W.mi = mi; W.half = spec.half; W.anchor = [m.pts[0][0], m.pts[0][1]];
  const wp = m.pts.map((p) => toLocal(p[0], p[1], m.squeeze));
  const curve = new THREE.CatmullRomCurve3(wp, false, 'centripetal', 0.5); W.L = curve.getLength(); W.step = m.mode === 'foot' ? 1 : 2.5; W.NS = Math.ceil(W.L / W.step) + 1;
  W.P = []; W.T = []; W.N = []; for (let i = 0; i < W.NS; i++) { const u = Math.min(1, i * W.step / W.L), p = curve.getPointAt(u), t = curve.getTangentAt(u); W.P.push(p); W.T.push(new THREE.Vector3(t.x, 0, t.z).normalize()); W.N.push(new THREE.Vector3(-t.z, 0, t.x).normalize()); }
  W.notes = m.pts.map((p) => ({ street: p[2], note: p[3] })); W.noteS = wp.map((v) => { let best = 0, bd = 1e18; for (let i = 0; i < W.NS; i++) { const d = W.P[i].distanceToSquared(v); if (d < bd) { bd = d; best = i; } } return best * W.step; });
  const g = W.group = new THREE.Group(); scene.add(g);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), M(m.mode === 'boat' ? 0x3a4a2c : 0x2f3a24, { roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.06; ground.receiveShadow = true;
  // #23: the 9 km ground sat 7 cm under the road and could depth-fight it at
  // distance or on low-precision depth buffers. Draw it first without writing
  // depth so the road, river, runway and curbs always cover it. Same height.
  ground.material.depthWrite = false; ground.renderOrder = -2; ground.name = 'sd-ground'; g.add(ground);
  const H = W.half, dummy = new THREE.Object3D(); const blds = [];
  if (m.mode === 'boat') { // the Missouri: brown water, banks, the bridges, the city up on the bluffs
    ribbon(g, H, -H, 0.02, river, 0.03); ribbon(g, H + 4, H, 0.4, M(0x7a6a50)); ribbon(g, -H, -H - 4, 0.4, M(0x7a6a50));
    for (const [f, name] of [[0.25, 'HEART OF AMERICA BRIDGE'], [0.55, 'BROADWAY BRIDGE']]) { const s = W.L * f, p = pose(s, 0), t = tanAt(s), b = new THREE.Group(); b.position.copy(p); b.rotation.y = Math.atan2(t.x, t.z); g.add(b); box(b, H * 2 + 30, 1.2, 9, M(0x5b6470, { metalness: 0.5 }), 0, 16, 0); for (const sx of [-1, 1]) box(b, 3, 16, 3, M(0x6b7280), sx * (H * 0.55), 8, 0); const tg = sign(name, 22, 1.6, '#e5e7eb'); tg.position.set(0, 18.2, 4.6); b.add(tg); }
    for (let s = 20; s < W.L; s += 22) for (const side of [1, -1]) blds.push({ s, side, d: H + 30 + Math.random() * 30, w: 14, dep: 12, h: 10 + Math.random() * 40 });
  } else if (m.mode === 'plane') { // the city under you: blocks everywhere, the runway, the rings
    for (let k = 0; k < 900; k++) { const s = Math.random() * W.L, side = Math.random() < 0.5 ? 1 : -1; blds.push({ s, side, d: 20 + Math.random() * 380, w: 14 + Math.random() * 10, dep: 14 + Math.random() * 10, h: 6 + Math.random() * (s < W.L * 0.45 ? 70 : 20) }); }
    ribbon(g, 14, -14, 0.03, asphalt, 0.04); const rw = sign('DOWNTOWN AIRPORT', 20, 3, '#ffffff'); rw.rotation.x = -Math.PI / 2; rw.position.copy(pose(40, 0)); rw.position.y = 0.06; g.add(rw);
  } else { // streets: asphalt, paint, sidewalks, the block both sides
    ribbon(g, H, -H, 0.01, asphalt, 0.08).name = 'sd-asphalt'; if (m.mode !== 'foot') { const paint = street.wear(new THREE.MeshBasicMaterial({ color: 0xf2c94c, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 'path', { flat: true }); ribbon(g, 0.28, 0.12, 0.025, paint); ribbon(g, -0.12, -0.28, 0.025, paint); }
    const walk = kit.walk(street.wear(lowVisual ? new THREE.MeshLambertMaterial({ color: 0xa69c8e, vertexColors: true }) : M(0xa69c8e, { roughness: .9, vertexColors: true }), 'path'));
    sidewalk(g, H, 1, walk); sidewalk(g, H, -1, walk);
    for (let s = 6; s < W.L; s += m.mode === 'foot' ? 9 : 13) for (const side of [1, -1]) blds.push({ s, side, d: H + 5 + 6, w: m.mode === 'foot' ? 8 : 10, dep: 12, h: 7 + Math.random() * (m.mode === 'foot' ? 8 : 22) });
  }
  const inst = new THREE.InstancedMesh(buildingBox(), bldMat, blds.length), bAt = new Float32Array(blds.length * 4); inst.geometry.setAttribute('aPath', new THREE.InstancedBufferAttribute(bAt, 4)); inst.name = "sd-building-blocks"; inst.receiveShadow = true;
  blds.forEach((b, i) => { const p = pose(b.s, b.side * b.d), t = tanAt(b.s); bAt.set([b.s, b.side * b.d, t.x, t.z], i * 4); dummy.position.set(p.x, b.h / 2, p.z); dummy.rotation.set(0, Math.atan2(t.x, t.z), 0); dummy.scale.set(b.w, b.h, b.dep); dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix); inst.setColorAt(i, new THREE.Color().setHSL(0.045 + Math.random() * 0.1, 0.10, 0.79 + Math.random() * 0.15)); }); g.add(inst);
  if (m.mode !== 'plane' && m.mode !== 'boat') { const poles = [], pAt = []; for (let s = 10; s < W.L; s += 28) for (const side of [1, -1]) { poles.push(pose(s, side * (H + 0.8))); const t = tanAt(s); pAt.push(s, side * (H + 0.8), t.x, t.z); } const pm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.16, 7, 6), M(0x3a3f47), poles.length), hm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.4, 8, 6), lampHeads, poles.length); poles.forEach((p, i) => { dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.position.set(p.x, 3.5, p.z); dummy.updateMatrix(); pm.setMatrixAt(i, dummy.matrix); dummy.position.y = 7.1; dummy.updateMatrix(); hm.setMatrixAt(i, dummy.matrix); }); pm.geometry.setAttribute('aPath', new THREE.InstancedBufferAttribute(new Float32Array(pAt), 4)); pm.castShadow = true; g.add(pm, hm); W.posts = pm; W.heads = hm; street.glow(g, poles); W.lamps = poles; } else W.lamps = [];
  street.street(H, W.L, W.lamps.length > 0);
  if (W.lamps.length) kit.build(g, { mission: m, H, L: W.L, blds, pose, tanAt, norAt, own: { ribbons: g.children.filter((o) => o.geometry?.attributes.aPath?.count >= W.NS * 2 && !o.isInstancedMesh), walls: inst, posts: W.posts, heads: W.heads } }); // shopfronts, sidewalk furniture, trees: looks only
  // landmarks
  if (m.mode !== 'plane') { campaign.camera = camera; const boat = m.mode === 'boat', w = boat ? 12 : 3.4; for (let s = 24, k = 0; s < W.L - 16; s += m.mode === 'foot' ? 55 : boat ? 260 : 130, k++) { const side = k % 2 ? 1 : -1, o = lm(g, s, side, H + (boat ? 12 : 2)), b = campaignSign({ kind: k % 4 === 1 ? 'screen' : 'board', w, up: boat ? 5 : 3.4, k, both: true }); b.rotation.y = side * -0.9; o.add(b); } } // campaign signs
  if (m.id === 'keys') { const a = lm(g, 4, -1, 15); box(a, 16, 9, 10, brick, 0, 4.5, -4); const t = sign('AMERICAN JAZZ MUSEUM', 12, 1.4, '#7dd3fc'); t.position.set(0, 7, 1.1); a.add(t); const b = lm(g, W.L * 0.2, 1, 15); box(b, 14, 10, 10, brick, 0, 5, -4); const gm = sign('GEM', 6, 2.4, '#ff5ca8'); gm.position.set(0, 8, 1.2); b.add(gm); const n = sign('18TH & VINE', 9, 1.5, '#ffd36b'); n.position.set(0, 5.2, 1.2); b.add(n); }
  if (m.id === 'car') { const a = lm(g, W.noteS[3], -1, 26); box(a, 30, 30, 18, M(0x8b8f99), 0, 15, -6); const t = sign('CROWN CENTER', 14, 1.8, '#fecaca'); t.position.set(0, 32, 3.2); a.add(t); const w = lm(g, W.L - 6, 1, 18); const t2 = sign('WESTPORT', 14, 2.4, '#ffd36b'); t2.position.set(0, 7, 0); w.add(t2); }
  if (m.id === 'bike') { const a = lm(g, W.L - 6, 1, 20); box(a, 34, 16, 18, brick, 0, 8, -6); const t = sign('LIVESTOCK EXCHANGE · WEST BOTTOMS', 26, 1.6, '#ffe9b0'); t.position.set(0, 17, 3.2); a.add(t); }
  if (m.id === 'truck') { const a = lm(g, W.L - 6, -1, 18); const t = sign('BERKLEY RIVERFRONT', 18, 2.2, '#7dd3fc'); t.position.set(0, 4, 0); a.add(t); }
  if (m.id === 'boat') { const a = lm(g, W.L - 4, 1, H - 8); box(a, 14, 3.4, 7, M(0xe9e4d8), 0, 1.7, 0); box(a, 10, 2.6, 6, M(0xc9b9a0), 0, 4.6, 0); const tv = box(a, 3.8, 2.2, 0.15, new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x7c3aed, emissiveIntensity: 1.4 }), 0, 4.6, 3.05); void tv; const t = sign('KAW POINT', 10, 1.6, '#ffd36b'); t.position.set(0, 8, 0); a.add(t); }
  if (m.id === 'plane') { W.mansion = buildMansion(g, pose(W.L - 2, 26)); }
  // rings (plane): take off, climb, over downtown, down to the lawn
  W.rings = []; if (m.mode === 'plane') for (let k = 1; k <= 8; k++) { const s = W.L * k / 9, alt = k < 7 ? 45 + 20 * Math.sin(k) : k === 7 ? 25 : 10; const r = new THREE.Mesh(new THREE.TorusGeometry(9, 0.5, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffd36b, toneMapped: false })); const p = pose(s, 0), t = tanAt(s); r.position.set(p.x, alt, p.z); r.rotation.y = Math.atan2(t.x, t.z); g.add(r); W.rings.push({ s, alt, mesh: r, done: false }); }
  nightLights();
}
function buildMansion(g, at) { const h = new THREE.Group(); h.position.copy(at); g.add(h); const stone = M(0xe8e1d3); box(h, 30, 13, 16, stone, 0, 6.5, -8); for (let f = 0; f < 3; f++) for (let k = 0; k < 7; k++) box(h, 2, 2.4, 0.2, new THREE.MeshStandardMaterial({ color: 0x1b2430, emissive: 0xffd58a, emissiveIntensity: 0.6 }), -12 + k * 4, 2 + f * 4.2, 0.05); for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 8, 16), M(0xf1ede6)); c.position.set(-6 + k * 4, 4, 1.4); h.add(c); } const t = sign('YOUR MANSION', 10, 1.4, '#ffd36b'); t.position.set(0, 14.2, 0.2); h.add(t); const lawn = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), M(0x3f6b2a)); lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, 0.04, 10); h.add(lawn); return h; }
function nightLights() { nightEdge(night); bldMat.emissive.setHex(night ? 0xffffff : 0x000000); bldMat.emissiveIntensity = 0.7 * night; lampHeads.emissiveIntensity = lerp(0.1, 3, night); street.dusk(night, sky.state.look); air.light(night, sky.state); }
// Who else stands in the lamplight: the men in a fist fight, or the nearest vehicles and people.
function inLamplight() { if (run.phase === 'fight') return [[F.b, 'fight']]; const near = []; for (const c of cops) near.push([Math.abs(c.s - you.s), c.mesh, 'car']); if (inlaws) near.push([Math.abs(inlaws.s - you.s), inlaws.mesh, 'vehicle']); for (const e of ent) if (e.mesh.visible && e.kind !== 'doll') near.push([Math.abs((e.done && e.follow > 0 ? Math.max(e.s, you.s - 6) : e.s) - you.s), e.mesh, 'foot']); return near.filter((x) => x[0] < 60).sort((a, b) => a[0] - b[0]).map((x) => [x[1], x[2]]); }

/* ---------------- you ---------------- */
const MAN = { phoneBody: true }; let runner = null; // the man you play and the two brothers keep a full body on phones too
const you = { s: 3, d: 0, rel: 0, v: 0, h: 0, obj: null, rider: null, duck: false, flipT: 0, crash: 0, mode: 'foot' };
function setMode(mode) {
  if (you.obj) scene.remove(you.obj); you.mode = mode;
  if (mode === 'foot') { you.obj = buildRunner('marcus', MAN); you.rider = you.obj; runner = createRunner(you.obj); }
  else { const kind = { car: 'fastback', bike: 'interceptor', truck: 'crewcab', boat: 'boat', plane: 'plane' }[mode]; you.obj = makeVehicle(kind, { car: 0xb91c1c, bike: 0x1e3a8a, truck: 0x475569, boat: 0x1e3a5f, plane: 0xfacc15 }[mode], undefined, { open: true }); you.rider = buildRunner('marcus', MAN); you.rider.scale.setScalar(0.92); runner = createRider(you.rider, you.obj, mode); }
  scene.add(you.obj);
}

/* ---------------- the people and the trouble ---------------- */
const her = (dress = 0x9f1239) => buildHuman({ height: 1.7, build: 'lean', skin: 0x8a5a3c, top: dress, jacket: dress, legs: dress, shoes: 0x111111, hair: 0x120d0a });
const ent = []; // { kind, s, d, mesh, done, name, … }
let inlaws = null, cops = [], gems = [];
const gemMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 1.6, metalness: 0.4, roughness: 0.15 });
function spawnMission(mi) {
  for (const e of ent) scene.remove(e.mesh); ent.length = 0; for (const c of cops) scene.remove(c.mesh); cops = []; if (inlaws) scene.remove(inlaws.mesh); inlaws = null; for (const g of gems) scene.remove(g.mesh); gems = [];
  const m = MISSIONS[mi], H = W.half;
  for (const t of m.threats) {
    const s = W.L * t.at;
    if (t.kind === 'ex') { const mesh = her([0x0e7490, 0xa16207, 0x7c3aed, 0xdb2777, 0x16a34a][ent.length % 5]); mesh.position.copy(pose(s, (H + 2) * (ent.length % 2 ? -1 : 1))); scene.add(mesh); ent.push({ kind: 'ex', s, mesh, name: t.name, done: false }); }
    if (t.kind === 'wife') { const mesh = her(0xf5f5f4); const bag = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.15), M(0xd4a54a)); bag.position.set(0.35, 0.9, 0.1); mesh.add(bag); mesh.position.copy(pose(s, H + 2)); scene.add(mesh); ent.push({ kind: 'wife', s, mesh, done: false }); const tag = sign('YOUR WIFE', 2.4, 0.4, '#fca5a5', 'rgba(0,0,0,.6)', 'system-ui'); tag.position.y = 2.3; mesh.add(tag); ent[ent.length - 1].tag = tag; }
    if (t.kind === 'doll') { const mesh = new THREE.Group(); const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.8, 6, 10), M(0x6b4f2a, { roughness: 1 })); body.position.y = 0.8; mesh.add(body); const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), M(0x6b4f2a)); head.position.y = 1.65; mesh.add(head); for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2bd6 })); e.position.set(sx * 0.12, 1.7, 0.3); mesh.add(e); } const glow = new THREE.PointLight(0xc026d3, 8, 10, 1.6); glow.position.y = 1.2; mesh.add(glow); mesh.scale.setScalar(m.mode === 'plane' ? 6 : 1.4); const d = (Math.random() - 0.5) * H; mesh.position.copy(pose(s, d)); if (m.mode === 'plane') mesh.position.y = 40; scene.add(mesh); ent.push({ kind: 'doll', s, d, mesh, done: false }); }
    if (t.kind === 'police') { const mesh = makeVehicle(m.mode === 'boat' ? 'boat' : 'police', m.mode === 'boat' ? 0x1e3a8a : 0x0d0f14); const bar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.15, 0.3), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xff0000, emissiveIntensity: 2 })); bar.position.y = m.mode === 'boat' ? 2.58 : 1.6; bar.visible = m.mode === 'boat'; mesh.add(bar); scene.add(mesh); cops.push({ mesh, bar, s, d: (H - 2.5) * (cops.length % 2 ? -1 : 1), parkS: s, v: 0, chasing: false }); }
    if (t.kind === 'inlaws') { const mesh = makeVehicle('pickup', 0x7f1d1d, undefined, { open: true }); for (const [k, x] of [[0, -0.5], [1, 0.5]]) { const b = buildHuman({ height: 1.95, build: k ? 'muscular' : 'strong', skin: k ? 0x5a3727 : 0x4a2e22, top: k ? 0x111827 : 0x14532d, jacket: k ? 0x111827 : 0x14532d, legs: 0x1f2937, shoes: 0x111111, hair: 0x0f0b09, ...MAN }); b.position.set(x * 0.9, -0.16, 0.35); b.scale.setScalar(0.92); seated(b, { driving: !k }); mesh.add(b); } const tag = sign('CORNELL & LONNIE', 3.6, 0.5, '#fca5a5', 'rgba(0,0,0,.6)', 'system-ui'); tag.position.y = 3.2; mesh.add(tag); scene.add(mesh); inlaws = { mesh, s: s - 160, d: 2, v: 0, side: 0, startS: s, active: false }; }
  }
  for (const gp of gemPlaces(mi)) { const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(m.mode === 'plane' ? 3 : 0.7), gemMat); const s = W.L * gp.at, d = gp.side * H * 0.55; mesh.position.copy(pose(s, d)); mesh.position.y = m.mode === 'plane' ? 40 : 1.4; scene.add(mesh); gems.push({ id: gp.id, s, d, mesh, alt: mesh.position.y, got: false }); }
}

/* ---------------- the weird: vines that grow with her hex, strings on you, grey fungus on the river ---------------- */
const vineMat = new THREE.MeshStandardMaterial({ color: 0x5b1a7a, emissive: 0x3b0764, emissiveIntensity: 0.6, roughness: 0.6 });
const VINES = 160, vineInst = new THREE.InstancedMesh(new THREE.TorusKnotGeometry(0.5, 0.06, 40, 6, 2, 3), vineMat, VINES); vineInst.count = 0; vineInst.frustumCulled = false; scene.add(vineInst);
const vineSpots = Array.from({ length: VINES }, (_, i) => ({ ds: (Math.random() - 0.3) * 90, side: i % 2 ? 1 : -1, y: Math.random() * 5, sc: 0.6 + Math.random() * 1.8, r: Math.random() * 6 }));
function growVines(fxFog) { const n = run.phase === 'play' ? Math.floor(VINES * Math.min(1, run.hex / 100)) : 0; vineInst.count = n; if (!n || !W.group) return; const o = new THREE.Object3D(); for (let i = 0; i < n; i++) { const v = vineSpots[i], s = clamp(you.s + v.ds, 0, W.L - 1); pose(s, v.side * (W.half + (you.mode === 'boat' ? 2 : 4.5)), o.position); o.position.y = v.y; o.rotation.set(v.r, v.r * 2, 0); o.scale.setScalar(v.sc * (0.4 + fxFog)); o.updateMatrix(); vineInst.setMatrixAt(i, o.matrix); } vineInst.instanceMatrix.needsUpdate = true; }
const strings = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3)), new THREE.LineBasicMaterial({ color: 0xf5d0fe, transparent: true, opacity: 0 })); strings.frustumCulled = false; scene.add(strings);
function pullStrings() { const a = run.hex > 50 ? (run.hex - 50) / 50 : 0; strings.material.opacity = a * 0.8; if (!a || !you.obj) return; const p = you.obj.position, arr = strings.geometry.attributes.position.array; const y0 = (you.mode === 'foot' ? 1.5 : 2.2) + (you.mode === 'plane' ? 0 : 0); [[-0.35, 0], [0.35, 0]].forEach(([dx], i) => { arr.set([p.x + dx, p.y + y0, p.z, p.x + dx * 3 + Math.sin(tt + i) * 0.5, p.y + 60, p.z], i * 6); }); strings.geometry.attributes.position.needsUpdate = true; }
const fungus = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 10), new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 1, transparent: true, opacity: 0.75 }), 60); fungus.count = 0; fungus.frustumCulled = false; scene.add(fungus);
function placeFungus() { if (MISSIONS[run.mi].mode !== 'boat') { fungus.count = 0; return; } fungus.count = 60; const o = new THREE.Object3D(); for (let i = 0; i < 60; i++) { const s = (i / 60) * W.L, d = (Math.random() < 0.5 ? -1 : 1) * (W.half * (0.55 + Math.random() * 0.4)); pose(s, d, o.position); o.position.y = 0.05; o.rotation.set(-Math.PI / 2, 0, 0); o.scale.setScalar(1.5 + Math.random() * 4); o.updateMatrix(); fungus.setMatrixAt(i, o.matrix); } fungus.instanceMatrix.needsUpdate = true; }

/* ---------------- HUD ---------------- */
const run = { mi: 0, hex: 0, phase: 'intro', gems: 0, stars: 0, fightsWon: 0, wifeCaught: 0, ghostT: 14, wispT: 0, itemsBack: [] };
function caption(who, text, ms = 3400) { if (/\(EX|DELILAH|YOUR WIFE|CORNELL|LONNIE|KCPD/.test(who)) caption.bigAt = performance.now(); if (run.hex > 70 && !/^(YOU|GEM|MUSIC)$/.test(who)) text = cutUp(text, (run.hex - 70) / 30); voices.say(who, text, { urgent: /\(EX|DELILAH|YOUR WIFE|CORNELL|LONNIE/.test(who), pitch: who === 'DELILAH' ? delilahPitch(run.hex) : null, rate: who === 'DELILAH' ? 0.95 - run.hex / 400 : null }); const el = $('sd-cap'); el.innerHTML = ''; const b = document.createElement('b'); b.textContent = who; el.append(b, document.createTextNode(` ${text}`)); el.hidden = false; el.className = `sd-cap ${who === 'DELILAH' ? 'she' : who === 'YOUR WIFE' ? 'wife' : /CORNELL|LONNIE/.test(who) ? 'bro' : /^TONE/.test(who) ? 'tone' : /CORNER|BARBER|AUNTIE|OG |RIVER RAT|TOWER/.test(who) ? 'street' : ''}`; clearTimeout(caption.t); caption.t = setTimeout(() => { el.hidden = true; }, ms); }
const gps = $('sd-gps'), gx = gps.getContext('2d');
const allLL = MISSIONS.flatMap((m) => m.pts); const la0 = Math.min(...allLL.map((a) => a[0])), la1 = Math.max(...allLL.map((a) => a[0])), lo0 = Math.min(...allLL.map((a) => a[1])), lo1 = Math.max(...allLL.map((a) => a[1]));
const gxy = (la, lo) => [12 + (lo - lo0) / (lo1 - lo0) * (gps.width - 24), 12 + (la1 - la) / (la1 - la0) * (gps.height - 24)];
function drawGPS(ll) { gx.clearRect(0, 0, gps.width, gps.height); gx.fillStyle = 'rgba(14,6,22,.85)'; gx.fillRect(0, 0, gps.width, gps.height); MISSIONS.forEach((m, i) => { gx.strokeStyle = i < run.mi ? '#4b5563' : i === run.mi ? '#ff5ca8' : '#7c3aed'; gx.lineWidth = i === run.mi ? 3.5 : 2; gx.beginPath(); m.pts.forEach((p, k) => { const [x, y] = gxy(p[0], p[1]); k ? gx.lineTo(x, y) : gx.moveTo(x, y); }); gx.stroke(); }); const [x, y] = gxy(ll[0], ll[1]); gx.fillStyle = '#22c55e'; gx.beginPath(); gx.arc(x, y, 5, 0, 7); gx.fill(); gx.strokeStyle = '#fff'; gx.stroke(); gx.font = '700 9px ui-monospace, monospace'; gx.fillStyle = '#f9a8d4'; const [vx, vy] = gxy(39.0914, -94.5617); gx.fillText('18TH & VINE', vx + 6, vy + 3); const [hx, hy] = gxy(39.033, -94.601); gx.fillText('YOUR MANSION', hx + 6, hy + 3); }

/* ---------------- input ---------------- */
const keys = new Set(), tb = { gas: 0, brake: 0, left: 0, right: 0, duck: 0, up: 0, down: 0 };
addEventListener('keydown', (e) => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; keys.add(e.code); if (run.phase === 'fight') fightKey(e.code, true, e.repeat); if (e.code === 'KeyM' && !e.repeat) caption('MUSIC', funk.toggle() ? 'On.' : 'Off.', 1000); if (e.code === 'KeyV' && !e.repeat) caption('VOICES', voices.toggle() ? 'On.' : 'Off.', 1000); });
addEventListener('keyup', (e) => { keys.delete(e.code); if (run.phase === 'fight') fightKey(e.code, false); });
addEventListener('blur', () => keys.clear());
for (const [id, k] of [['sd-t-gas', 'gas'], ['sd-t-brake', 'brake'], ['sd-t-left', 'left'], ['sd-t-right', 'right'], ['sd-t-duck', 'duck'], ['sd-up', 'up'], ['sd-down', 'down']]) { const b = $(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); tb[k] = 1; }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { tb[k] = 0; }); }
for (const [id, k] of [['sd-f-jab', 'KeyJ'], ['sd-f-hook', 'KeyK'], ['sd-f-block', 'KeyL'], ['sd-f-back', 'KeyA'], ['sd-f-in', 'KeyD']]) { const b = $(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); keys.add(k); fightKey(k, true); }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { keys.delete(k); fightKey(k, false); }); }
const k = (...c) => c.some((x) => keys.has(x));

/* ---------------- the story on screen ---------------- */
$('sd-prologue').textContent = PROLOGUE.join('\n\n');
function sheSays(text) { if (run.phase === 'end') return; caption('DELILAH', text, 3600); }
function showPage(text) { const el = $('sd-page'); el.textContent = text; el.hidden = false; clearTimeout(showPage.t); showPage.t = setTimeout(() => { el.hidden = true; }, 9000); }
$('sd-page').addEventListener('click', () => { $('sd-page').hidden = true; });
function ringPhone() { const el = $('sd-call'); $('sd-call-n').textContent = `UNKNOWN · ${CLIENT_NUMBER}`; const line = pick(CALLS); $('sd-call-t').textContent = line; el.hidden = false; voices.say('CLIENT', line, { urgent: true }); funk.sting('ring'); clearTimeout(ringPhone.t); ringPhone.t = setTimeout(() => { el.hidden = true; }, 6500); }
/* ---------------- missions ---------------- */
function startMission(mi) {
  run.mi = mi; const m = MISSIONS[mi]; buildMission(mi); setMode(m.mode); spawnMission(mi); placeFungus();
  Object.assign(you, { s: 3, d: m.mode === 'foot' ? 0 : m.mode === 'boat' ? 0 : 4, rel: 0, v: 0, h: 0 }); run.stars = 0;
  $('sd-mission').textContent = `${mi + 1}/6 · ${m.name.toUpperCase()} · ${MODE_SPEC[m.mode].label} → ${m.item}`;
  $('sd-card').hidden = false; $('sd-card-k').textContent = `MISSION ${mi + 1} OF 6 · ${MODE_SPEC[m.mode].label}`; $('sd-card-t').textContent = `${CHAPTERS[mi].title} — ${m.name}`; $('sd-card-story').textContent = CHAPTERS[mi].text; $('sd-card-b').textContent = m.brief; run.phase = 'card'; run.narr = [0.25, 0.5, 0.75];
  $('sd-up').hidden = $('sd-down').hidden = m.mode !== 'plane'; $('sd-help').textContent = m.mode === 'plane' ? 'W throttle · S slow · A/D turn · ↑/R climb · ↓/F descend · fly the gold rings · land on your lawn' : m.mode === 'foot' ? 'W run · S back · A/D steer · Shift sprint · grab the gems · don\'t touch the dolls' : 'W gas · S brake · A/D steer · hold C to duck past your wife · grab the gems · don\'t touch the dolls';
}
$('sd-card-go').addEventListener('click', () => { voices.unlock(); $('sd-card').hidden = true; run.phase = 'play'; funk.start(); setTimeout(() => sheSays(DELILAH_SAYS.start[run.mi]), 400); });
$('sd-go').addEventListener('click', () => { voices.unlock(); $('sd-intro').hidden = true; patchSave((s) => { sdOf(s).runs++; }); funk.start(); caption('DELILAH', 'Morning, sweetheart. Left hand, right hand. You watched the wrong one.', 4200); startMission(+params.get('mission') || 0); });
function missionDone() {
  const m = MISSIONS[run.mi]; run.hex = hexAdd(run.hex, 'itemBack'); run.itemsBack.push(m.item); funk.sting('win');
  if (run.mi >= MISSIONS.length - 1) return ending(true);
  caption('YOU', `Got it back: ${m.item}.`, 2200); setTimeout(() => sheSays(pick(DELILAH_SAYS.itemBack)), 2300); run.phase = 'between'; setTimeout(() => startMission(run.mi + 1), 2200);
}
function ending(won) {
  record.end(won ? 'won' : 'lost');
  run.phase = 'end'; funk.setIntensity(won ? 0.4 : 1); if (F.on) { scene.remove(F.grp); F.on = false; } $('sd-fight').hidden = true; document.body.classList.add('sd-ended'); vineInst.count = 0; strings.material.opacity = 0; const pay = finalPay({ won, hex: run.hex, fightsWon: run.fightsWon, wifeCaught: run.wifeCaught }) + (run.gems >= TOTAL_GEMS ? GEM.allBonus : 0) + run.gems * GEM.afk;
  const s = patchSave((v) => { v.afk = (v.afk ?? 250) + pay; const d = sdOf(v); if (won) { d.wins++; d.best = Math.max(d.best, pay); creditWorldJob(v, 'shedevil'); } else d.losses++; });
  if (!W.mansion) { buildMission(MISSIONS.length - 1); setMode('plane'); }
  const mp = W.mansion.getWorldPosition(new THREE.Vector3()); run.endAt = mp; run.endT = 0;
  const dl = her(0x7f1d1d); dl.position.copy(mp).add(new THREE.Vector3(0, 0, 4)); scene.add(dl); run.endDelilah = dl;
  if (!won) { const st = new THREE.Group(); box(st, 0.15, 2, 0.15, M(0x6b4f2a), 0, 1, 0); const tg = sign('SOLD · SHE DEVIL', 3, 1.1, '#fff', '#b91c1c', 'system-ui'); tg.position.y = 2.1; st.add(tg); st.position.copy(mp).add(new THREE.Vector3(-6, 0, 12)); scene.add(st); }
  $('sd-end').hidden = false; $('sd-end-t').textContent = won ? 'THE HEX IS BROKEN' : 'SHE GETS THE HOUSE'; $('sd-end-story').textContent = (won ? EPILOGUE.win : EPILOGUE.lose).join('\n\n'); $('sd-end-b').textContent = `Gems on the Vine: ${run.gems}/${TOTAL_GEMS}. ${won ? `+${pay} AFK (now ${s.afk}).` : run.gems ? `+${pay} AFK for the gems (now ${s.afk}).` : ''}`;
  caption('DELILAH', won ? 'No… NO! My notary stamp!' : 'I already changed the locks, baby. Your stuff is on the lawn.', 5000);
}
$('sd-again').addEventListener('click', () => location.reload());

/* ---------------- the fight: Cornell, then Lonnie ---------------- */
const F = { on: false, u: -1.3, hu: 1.3, hp: 100, max: 100, bro: 0, bhp: 70, bmax: 70, block: false, act: null, actT: 0, h: { act: null, t: 0, think: 1 }, grp: null, me: null, b: null, axis: new THREE.Vector3(), side: new THREE.Vector3(), origin: new THREE.Vector3(), end: 0, tauntT: 2 };
const broMesh = (i) => buildHuman({ height: 1.95, build: i ? 'muscular' : 'strong', skin: i ? 0x5a3727 : 0x4a2e22, top: i ? 0x111827 : 0x14532d, jacket: i ? 0x111827 : 0x14532d, legs: 0x1f2937, shoes: 0x111111, hair: 0x0f0b09, ...MAN });
function startFight() {
  run.phase = 'fight'; you.v = 0; F.on = true; F.end = 0; F.bro = 0; F.hp = F.max = 100 + Math.min(60, +(loadSave().armory?.armor) || 0); F.bhp = F.bmax = INLAWS[0].hp; Object.assign(F, { u: -1.3, hu: 1.3, act: null, actT: 0, block: false, h: { act: null, t: 0, think: 1.2 }, tauntT: 2 });
  const s = you.s; F.axis.copy(tanAt(s)); F.side.copy(norAt(s)); F.origin.copy(pose(s, W.half + 2)); F.origin.y = 0.16;
  F.grp = new THREE.Group(); scene.add(F.grp); F.me = buildRunner('marcus', MAN); F.b = broMesh(0); F.grp.add(F.me, F.b); F.grp.userData.floor = F.origin.y; F.looks = [createFighter(F.me, { group: F.grp }), createFighter(F.b, { group: F.grp, heavy: true })]; F.lying = null;
  $('sd-fight').hidden = false; document.body.classList.add('sd-fighting'); fightHud(); caption('CORNELL', 'Step out the car. My sister said hi.', 2800); setTimeout(() => sheSays(pick(DELILAH_SAYS.fight)), 3200);
}
function fightKey(code, down, repeat = false) { if (!F.on || F.end) return; if (code === 'KeyL' || code === 'ShiftLeft') { F.block = down; return; } if (!down || repeat || F.act) return; if (code === 'KeyJ') { F.act = 'jab'; F.actT = 0; F.hitDone = false; } if (code === 'KeyK') { F.act = 'hook'; F.actT = 0; F.hitDone = false; } }
addEventListener('mousedown', (e) => { if (run.phase !== 'fight') return; fightKey(e.button === 2 ? 'KeyK' : 'KeyJ', true); });
addEventListener('contextmenu', (e) => { if (run.phase === 'fight') e.preventDefault(); });
function fightHud() { $('sd-hp').style.width = `${Math.max(0, F.hp / F.max * 100)}%`; $('sd-bhp').style.width = `${Math.max(0, F.bhp / F.bmax * 100)}%`; $('sd-bname').textContent = INLAWS[F.bro].name.toUpperCase(); }
/** Poses the men from the fight's own numbers (she-devil-men.js). Changes nothing the fight reads. */
function fightLooks(dt) {
  const H = F.h, foe = F.hu - F.u, mine = F.act && MOVES[F.act], his = H.act && BRO_MOVES[H.act];
  if (F.end === 2) F.me.position.addScaledVector(F.side, -0.5 * Math.min(1, F.looks[0].now.down / 0.6)); // he lands beside the other man's feet, not through them
  F.looks[0].update(dt, { along: F.u, foe, act: F.end ? null : F.act, t: F.actT, wind: mine?.wind, recover: mine?.recover, block: F.block && !F.end, hp: F.hp, down: F.end === 2 ? 1 : 0 });
  F.looks[1].update(dt, { along: -F.hu, foe, act: F.end ? null : H.act, t: H.t, wind: his?.wind, recover: his?.recover, block: false, hp: F.bhp, down: F.end === 1 ? -1 : 0 });
  if (F.lying) { const o = F.lying, m = o.look.mesh; o.t += dt; m.position.copy(F.origin).addScaledVector(F.axis, o.u).addScaledVector(F.side, 1.1 * Math.min(1, o.t / 0.6)); o.look.update(dt, { along: -o.u, foe: 2, act: null, t: 0, hp: 0, down: -1 }); }
}
function fightUpdate(dt) {
  const mv = (k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0); if (!F.end) F.u = clamp(F.u + mv * 2.4 * dt * (F.block ? 0.5 : 1), F.hu - 6, F.hu - 0.7);
  if (F.act && !F.end) { const m = MOVES[F.act]; F.actT += dt; if (F.actT >= m.wind && !F.hitDone) { F.hitDone = true; const r = resolveHit(m, F.hu - F.u, false, !!F.h.act && F.h.t < BRO_MOVES[F.h.act].wind); if (r.hit) { F.bhp -= r.dmg; F.hu += r.counter ? 0.6 : 0.2; if (r.counter) F.h.act = null; fightHud(); } } if (F.actT >= m.wind + m.recover) F.act = null; }
  const H = F.h; const aggro = 0.45 + F.bro * 0.15;
  if (!F.end) { if (!H.act) { H.think -= dt; F.hu += clamp((F.u + 1.25) - F.hu, -1, 1) * 2 * dt; if (H.think <= 0 && F.hu - F.u < 1.8) { H.act = Math.random() < 0.3 + aggro * 0.2 ? 'haymaker' : 'jab'; H.t = 0; H.hit = false; } if (H.think <= 0) H.think = 0.5 + (1 - aggro) * 1.2 * Math.random(); } else { const m = BRO_MOVES[H.act]; H.t += dt; if (H.t >= m.wind && !H.hit) { H.hit = true; const r = resolveHit(m, F.hu - F.u, F.block); if (r.hit) { F.hp -= r.dmg; F.u -= 0.3; fightHud(); } } if (H.t >= m.wind + m.recover) H.act = null; } if ((F.tauntT -= dt) <= 0) { F.tauntT = 5 + Math.random() * 4; caption(INLAWS[F.bro].name.toUpperCase(), pick(INLAW_LINES).replace(/^\w+: /, ''), 2400); } }
  const put = (o, u) => o.position.copy(F.origin).addScaledVector(F.axis, u); put(F.me, F.u); put(F.b, F.hu); const face = Math.atan2(F.axis.x, F.axis.z); F.me.rotation.y = face; F.b.rotation.y = face + Math.PI;
  fightLooks(dt);
  const mid = new THREE.Vector3().copy(F.origin).addScaledVector(F.axis, (F.u + F.hu) / 2); camera.position.copy(mid).addScaledVector(F.side, -6.5); camera.position.y = 2.1; camera.lookAt(mid.x, 1.2, mid.z);
  if (!F.end && F.bhp <= 0) { if (F.bro === 0) { F.bro = 1; F.bhp = F.bmax = INLAWS[1].hp; F.lying = { look: F.looks[1], u: F.hu, t: 0 }; F.b = broMesh(1); F.grp.add(F.b); F.looks[1] = createFighter(F.b, { group: F.grp, heavy: true }); F.hu = F.u + 2.5; F.h = { act: null, t: 0, think: 1.2 }; fightHud(); caption('LONNIE', 'Oh, you hit my brother? Now you gotta deal with ME.', 2800); } else { F.end = 1; caption('YOU', 'Tell your sister I said goodnight.', 2400); setTimeout(endFight, 2800); } }
  if (!F.end && F.hp <= 0) { F.end = 2; caption('CORNELL', 'That\u2019s for my sister. Now go home.', 2600); setTimeout(endFight, 2800); }
}
function endFight() { const won = F.end === 1; scene.remove(F.grp); F.on = false; $('sd-fight').hidden = true; document.body.classList.remove('sd-fighting'); run.phase = 'play'; if (inlaws) { inlaws.s = you.s - (won ? 600 : 140); inlaws.active = won ? false : true; } if (won) run.fightsWon++; else run.hex = hexAdd(run.hex, 'lostFight'); }

/* ---------------- the frame ---------------- */
const tmp = new THREE.Vector3(), camPos = new THREE.Vector3(0, 6, 20), camLook = new THREE.Vector3();
let last = performance.now(), hudT = 0, tt = 0, ghost = null, wisps = [];
for (let i = 0; i < 6; i++) { const w = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0xe879f9, toneMapped: false })); const l = new THREE.PointLight(0xd946ef, 4, 8, 1.5); w.add(l); w.visible = false; scene.add(w); wisps.push(w); }
function placeObj(o, s, d, rel = 0, y = 0) { pose(s, d, o.position); o.position.y = y; const t = tanAt(s), n = norAt(s); o.rotation.y = Math.atan2(t.x * Math.cos(rel) + n.x * Math.sin(rel), t.z * Math.cos(rel) + n.z * Math.sin(rel)); }
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; record.frame(raw, dt); tt += dt;
  sky.update(dt, camera);
  const fx = curseEffects(run.hex);
  // the spirit fog: the sky goes violet as her hex climbs
  if (sky.state.look) { skyC.setRGB(...sky.state.look.sky).lerp(PURPLE, fx.fog * 0.7); air.frame(skyC, sky.state, sky.lying, dt, PURPLE, fx.fog * 0.7); scene.background.copy(skyC); scene.fog.color.copy(skyC); scene.fog.far = lerp(sky.state.look.fogFar, 160, fx.fog * 0.6); }
  if (!W.group) { renderer.render(scene, camera); return; }
  const m = MISSIONS[run.mi], spec = MODE_SPEC[you.mode];
  if (run.phase === 'play') {
    run.hex = hexStep(run.hex, dt, run.mi); funk.setIntensity(0.25 + run.hex / 130);
    for (const th of [25, 50, 75, 90]) if (run.hex >= th && !(run.hexSaid ||= {})[th]) { run.hexSaid[th] = 1; sheSays(DELILAH_SAYS.hex[th]); }
    if (run.hex >= 100) return ending(false);
    // driving / running / boating / flying
    let steer = ((k('KeyD', 'ArrowRight') ? 1 : 0) + tb.right) - ((k('KeyA', 'ArrowLeft') ? 1 : 0) + tb.left); you.flipT -= dt; if (you.flipT > 0) steer = -steer;
    const gas = (k('KeyW') || (you.mode !== 'plane' && k('ArrowUp')) ? 1 : 0) + tb.gas, brake = (k('KeyS') || (you.mode !== 'plane' && k('ArrowDown')) || k('Space') ? 1 : 0) + tb.brake;
    const top = spec.top * (you.mode === 'foot' && k('ShiftLeft', 'ShiftRight') ? 1.35 : 1);
    if (gas) you.v += spec.acc * (1 - you.v / top) * dt; if (brake) you.v -= (you.v > 0.5 ? spec.acc * 1.6 : 3) * dt; if (!gas && !brake) you.v -= (0.5 + you.v * 0.015) * dt;
    you.v = clamp(you.v, you.mode === 'plane' ? 0 : -3, top);
    you.rel += steer * spec.grip * dt * clamp(Math.abs(you.v) / 8, 0.3, 1.1); if (!steer) you.rel *= 1 - Math.min(1, dt * 1.6); you.rel = clamp(you.rel, -0.8, 0.8);
    you.s += you.v * Math.cos(you.rel) * dt; you.d += you.v * Math.sin(you.rel) * dt;
    const lim = W.half - (you.mode === 'foot' ? 0.6 : 1.4); if (Math.abs(you.d) > lim) { you.d = Math.sign(you.d) * lim; you.v *= 1 - Math.min(1, dt * 2.5); you.rel *= 0.4; }
    you.s = clamp(you.s, 0, W.L - 0.5);
    if (you.mode === 'plane') { const climb = ((k('ArrowUp', 'KeyR') ? 1 : 0) + tb.up) - ((k('ArrowDown', 'KeyF') ? 1 : 0) + tb.down); const lift = you.v > 24 ? 1 : 0; you.h = clamp(you.h + (climb * 14 * lift - (lift ? 0 : 6)) * dt, 0, 160); if (you.v < 18 && you.h > 0) you.h = Math.max(0, you.h - 10 * dt); }
    you.duck = !!(k('KeyC') || tb.duck);
    // the end of the mission
    const atEnd = you.s >= W.L - 6; if (atEnd && (you.mode !== 'plane' || (you.h < 3 && you.v < 30))) { missionDone(); }
    else if (atEnd && you.mode === 'plane' && !run.landNag) { run.landNag = 1; caption('YOU', 'Bring it down — under 3 m, slow, on the lawn.', 2500); setTimeout(() => { run.landNag = 0; }, 3000); }
    // the trouble
    for (const e of ent) {
      if (e.done) { if (e.kind === 'ex' && e.follow > 0) { e.follow -= dt; placeObj(e.mesh, Math.max(e.s, you.s - 6), W.half + 1.5); animateHuman(e.mesh, dt, 3, 0.5); } else animateHuman?.(e.mesh, dt, 0, 0); continue; }
      const gap = e.s - you.s;
      if (e.kind === 'ex') { animateHuman(e.mesh, dt, 0, 0); if (Math.abs(gap) < EX_SEE) { e.done = true; e.follow = 4; run.hex = hexAdd(run.hex, 'exScene'); caption(e.name.toUpperCase(), pick(EX_LINES), 3800); } }
      if (e.kind === 'wife') { animateHuman(e.mesh, dt, 0, 0); e.mesh.rotation.y = Math.atan2(-norAt(e.s).x, -norAt(e.s).z); if (Math.abs(gap) < 30 && !e.warned) { e.warned = true; caption('YOU', 'That\u2019s my WIFE. Hold C, slow down, and duck.', 2400); } if (Math.abs(gap) < 4) { e.done = true; if (wifeSees(Math.abs(gap), you.duck, Math.abs(you.v))) { run.hex = hexAdd(run.hex, 'wifeSeesYou'); run.wifeCaught++; caption('YOUR WIFE', pick(WIFE_LINES), 3800); setTimeout(() => sheSays(pick(DELILAH_SAYS.wife)), 4000); } else caption('YOU', 'She didn\u2019t see me. She did NOT see me.', 2400); } }
      if (e.kind === 'doll') { e.mesh.rotation.y += dt * 1.5; const dy = you.mode === 'plane' ? Math.abs(you.h - 40) : 0; if (Math.abs(gap) < (you.mode === 'plane' ? 8 : 2.5) && Math.abs(e.d - you.d) < (you.mode === 'plane' ? 10 : 2) && dy < 10) { e.done = true; e.mesh.visible = false; run.hex = hexAdd(run.hex, 'doll'); you.flipT = 3; funk.sting('laugh'); sheSays(pick(DELILAH_SAYS.doll)); renderer.domElement.style.filter = 'hue-rotate(160deg) saturate(1.6)'; setTimeout(() => { renderer.domElement.style.filter = ''; }, 3000); } }
    }
    // gems on the Vine
    for (const g of gems) { if (g.got) continue; g.mesh.rotation.y += dt * 2; g.mesh.position.y = g.alt + Math.sin(tt * 3 + g.s) * 0.25; const near = Math.abs(g.s - you.s) < (you.mode === 'plane' ? 10 : 2.6) && Math.abs(g.d - you.d) < (you.mode === 'plane' ? 12 : 2.2) && (you.mode !== 'plane' || Math.abs(you.h - g.alt) < 12); if (near) { g.got = true; g.mesh.visible = false; run.gems++; run.hex = hexAdd(run.hex, 'gem') + GEM.hex; run.hex = Math.max(0, run.hex); patchSave((v) => { const d = sdOf(v); if (!d.gemsEver.includes(g.id)) d.gemsEver.push(g.id); }); caption('GEM', `${run.gems}/${TOTAL_GEMS} on the Vine. +${GEM.afk} AFK.`, 1600); funk.sting('gem'); showPage(VINE_PAGES[run.mi * 3 + gems.indexOf(g)]); if (Math.random() < 0.5) setTimeout(() => sheSays(pick(DELILAH_SAYS.gem)), 1700); } }
    // rings
    for (const r of W.rings) { r.mesh.rotation.z += dt; if (!r.done && you.s >= r.s) { r.done = true; const ok = Math.abs(you.h - r.alt) < 10 && Math.abs(you.d) < 10; r.mesh.material.color.setHex(ok ? 0x22c55e : 0xef4444); if (!ok) { run.hex = hexAdd(run.hex, 'doll'); caption('YOU', 'Missed the ring.', 1200); } } }
    // her brothers
    if (inlaws) { const gap = inlaws.s - you.s; if (!inlaws.active && you.s > inlaws.startS - 40) { inlaws.active = true; inlaws.s = you.s - 140; caption('CORNELL', 'There he go! Lonnie, get the truck!', 2800); } if (inlaws.active) { inlaws.v = inlawSpeed(gap, Math.abs(you.v)); inlaws.s += inlaws.v * dt; inlaws.d += ((Math.abs(gap) < 20 ? you.d + 2.6 * Math.sign(-you.d || 1) * -1 : 3) - inlaws.d) * Math.min(1, dt * 1.5); if (Math.abs(gap) < 6) { inlaws.close = (inlaws.close || 0) + dt; if (Math.random() < dt * 0.3) caption(pick(['CORNELL', 'LONNIE']), pick(INLAW_LINES).replace(/^\w+: /, ''), 2200); } else inlaws.close = 0; if (inlaws.close > 2.2 || (Math.abs(gap) < 4 && Math.abs(you.v) < 6)) { inlaws.close = 0; startFight(); } } placeObj(inlaws.mesh, clamp(inlaws.s, 0, W.L - 1), inlaws.d); }
    // KCPD
    let near = false; for (const c of cops) { const gap = c.s - you.s; if (Math.abs(gap) < 70) near = true; if (c.chasing) { c.v = Math.min(spec.top * 0.95, Math.abs(you.v) + (gap < -10 ? 6 : -2)); c.s += c.v * dt; c.d += (you.d - 2.5 - c.d) * Math.min(1, dt); if (gap > -5 && Math.abs(you.v) < 6) { c.chasing = false; run.stars = 0; run.hex = hexAdd(run.hex, 'busted'); you.v = 0; caption('KCPD', 'License, registration, and an explanation for the voodoo doll in your cupholder.', 3800); c.s = you.s + 400; } } c.bar.material.emissive.setHex(Math.floor(tt * 6) % 2 ? 0xff0000 : 0x2563eb); placeObj(c.mesh, clamp(c.s, 0, W.L - 1), c.d); }
    run.stars = heatStep(run.stars, dt, Math.abs(you.v), you.mode, near); if (run.stars >= 1.5) for (const c of cops) if (!c.chasing && Math.abs(c.s - you.s) < 300) { c.chasing = true; caption('KCPD', 'Pull it over!', 1600); }
    // somebody is always talking: Tone on the phone, the block, Delilah, you
    if ((run.chatT = (run.chatT ?? 5) - dt) <= 0 && performance.now() - (caption.bigAt || 0) > 4500) { run.chatT = 6 + Math.random() * 4; const r = Math.random(), mi = run.mi;
      if (r < 0.3) { const line = pick(TONE[mi]); caption('TONE (PHONE)', line.replace(/^Tone: /, ''), 4200); }
      else if (r < 0.58) { const [who, line] = pick(STREET[mi]); caption(who, line, 4200); }
      else if (r < 0.8) sheSays(pick(DELILAH_STREET));
      else caption('YOU', pick(YOU_SAY), 3800); }
    // the narrator, at each quarter of a mission; the Client calls now and then
    if (run.narr && run.narr.length && you.s / W.L >= run.narr[0]) { const k = 3 - run.narr.length; run.narr.shift(); const line = (MISSION_NARRATOR[run.mi] || NARRATOR)[k] || pick(NARRATOR); caption('THE VINE', line, 4200); if (Math.random() < 0.35) setTimeout(() => caption('THE VINE', pick(CORRECTIONS), 2600), 4400); }
    if ((run.callT = (run.callT ?? 30) - dt) <= 0) { run.callT = 42 + Math.random() * 25; ringPhone(); }
    // Delilah's ghost: she shows up down the road, says her piece, and fades
    if ((run.ghostT -= dt) <= 0) { run.ghostT = 11 + Math.random() * 7; if (ghost) scene.remove(ghost.mesh); const gm = her(0x7f1d1d); const glow = new THREE.PointLight(0xff2bd6, 20, 18, 1.5); glow.position.y = 1.5; gm.add(glow); const horns = new THREE.Group(); for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 8), new THREE.MeshBasicMaterial({ color: 0xff2b2b })); h.position.set(sx * 0.07, 1.82, 0); h.rotation.z = -sx * 0.35; horns.add(h); } gm.add(horns); ghost = { mesh: gm, s: you.s + 55, life: 4.5 }; scene.add(gm); caption('DELILAH', pick(DELILAH_LINES), 3600); funk.sting('laugh'); }
    if (ghost) { ghost.life -= dt; placeObj(ghost.mesh, clamp(ghost.s, 0, W.L - 1), 0, Math.PI, you.mode === 'plane' ? you.h : 0.4 + Math.sin(tt * 2) * 0.3); ghost.mesh.scale.setScalar(Math.max(0.01, Math.min(1, ghost.life))); animateHuman(ghost.mesh, dt, 0, 0); if (ghost.life <= 0) { scene.remove(ghost.mesh); ghost = null; } }
    growVines(fx.fog); pullStrings();
    // the grey on the river: touch it and the hex creeps
    if (you.mode === 'boat' && Math.abs(you.d) > W.half * 0.55 && Math.random() < dt * 0.8) { run.hex = hexAdd(run.hex, 'doll') - 4; if (!run.greyWarn) { run.greyWarn = 1; caption('THE VINE', 'You touched the grey. Something on the water says your name, softly, the way you would say it if you were drowning.', 4200); } }
    // ghost lights lead the way
    wisps.forEach((w, i) => { w.visible = fx.wisps; if (w.visible) { const s = clamp(you.s + 14 + i * 9, 0, W.L - 1); pose(s, Math.sin(tt + i) * W.half * 0.3, w.position); w.position.y = (you.mode === 'plane' ? you.h : 1.4) + Math.sin(tt * 3 + i) * 0.4; } });
  }
  // place you
  if (W.group) { placeObj(you.obj, you.s, you.d, you.rel, you.h); if (you.obj.userData.aero) you.obj.userData.aero.update(dt, { v: you.v, steer: -you.rel * 0.5, ridden: true, turn: -you.rel * 8.8 / Math.max(6, Math.abs(you.v)) }); if (you.mode === 'plane') { you.obj.rotation.z = -you.rel * 0.9; you.obj.rotation.x = 0; if (you.obj.userData.prop) you.obj.userData.prop.rotation.z += dt * (10 + you.v); } if (you.mode === 'boat') { you.obj.position.y = 0.05 + Math.sin(tt * 2) * 0.08; you.obj.rotation.z = Math.sin(tt * 1.3) * 0.04 - you.rel * 0.25; } if (you.mode === 'foot') runner.update(dt, you.v, run.hex / 100); else runner.update(dt, { duck: you.duck, turn: you.rel * 2 }); }
  // lights at night follow you
  { const f = run.phase === 'fight'; street.update(f ? { s: you.s, obj: F.me, mode: 'fight' } : you, night && W.lamps.length ? inLamplight() : [], pose); }
  // the camera
  if (run.phase === 'fight') fightUpdate(dt);
  else if (run.phase === 'end') { run.endT += dt; const a = reduceMotion.matches ? 0 : run.endT * 0.25, c = run.endAt; camera.position.set(c.x + Math.sin(a) * 34, 12, c.z + 30 + Math.cos(a) * 14); camera.lookAt(c.x, 6, c.z); if (run.endDelilah) { animateHuman(run.endDelilah, dt, 0, 0); if ($('sd-end-t').textContent.startsWith('THE HEX')) { run.endDelilah.position.y += dt * 1.6; run.endDelilah.rotation.y += dt * 6; run.endDelilah.scale.multiplyScalar(1 - dt * 0.25); } } }
  else { const o = you.obj, fwd = tmp.set(Math.sin(o.rotation.y), 0, Math.cos(o.rotation.y)), back = { foot: 4.6, car: 9, bike: 6.5, truck: 10, boat: 14, plane: 22 }[you.mode], up = { foot: 2.4, car: 3.4, bike: 3, truck: 4.2, boat: 5.5, plane: 7 }[you.mode]; const want = o.position.clone().addScaledVector(fwd, -back); want.y += up; camPos.lerp(want, Math.min(1, dt * 4)); camera.position.copy(camPos); camLook.copy(o.position).addScaledVector(fwd, 8); camLook.y += 1.2; camera.lookAt(camLook); camera.fov = lerp(camera.fov, 62 + Math.abs(you.v) * 0.2, dt * 2); camera.updateProjectionMatrix(); }
  air.sun(run.phase === 'end' ? run.endAt : you.obj ? you.obj.position : camera.position, camera, night > 0.6 ? [] : [you.obj, F.me, ...inLamplight().map((x) => x[0])]);
  kit.update(you.s, run.phase === 'fight', camera); // after the camera has moved: only what it can see is drawn
  // HUD
  if ((hudT -= dt) <= 0 && W.group) { hudT = 0.1; const n = noteAt(you.s), ll = latLonAt(you.obj.position); $('sd-street').textContent = n.street; $('sd-note').textContent = n.note; $('sd-ll').textContent = `${ll[0].toFixed(5)}, ${ll[1].toFixed(5)}`; $('sd-speed').textContent = you.mode === 'plane' ? `${Math.round(MPH(you.v))} MPH · ${Math.round(you.h * 3.28)} FT` : `${Math.round(MPH(Math.abs(you.v)))} MPH`; $('sd-hex').style.width = `${run.hex}%`; $('sd-hexbox').classList.toggle('hot', run.hex > 75); $('sd-gems').textContent = `💎 ${run.gems}/${TOTAL_GEMS}`; $('sd-stars').textContent = run.stars >= 0.5 ? '★'.repeat(Math.ceil(run.stars)) : ''; $('sd-duck').hidden = !you.duck; $('sd-prog').style.width = `${you.s / W.L * 100}%`; drawGPS(ll); }
  pace?.frame(raw * 1000, run.phase === 'play' || run.phase === 'fight'); // last, so a change is drawn in the same frame
  renderer.render(scene, camera);
}
{ const d = sdOf(loadSave()); $('sd-record').textContent = `Won: ${d.wins} · Lost the house: ${d.losses} · Gems ever found: ${d.gemsEver.length}/${TOTAL_GEMS}`; }
ready = true; nightLights(); renderer.setSize(innerWidth, innerHeight); requestAnimationFrame(loop);
window.SheDevil = { get pace() { return pace; }, you, run, startMission, startFight, ending, W, get ent() { return ent; }, get gems() { return gems; }, F, funk };
