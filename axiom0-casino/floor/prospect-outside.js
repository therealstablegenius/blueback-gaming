/* PROSPECT — outside the warehouse, seen only through the security cameras.
 *  Its own scene (its own sun, streetlights and sky) so nothing outside ever lights the inside.
 *  Prospect Ave runs past the front doors with traffic both ways, people on the sidewalk,
 *  the block across the street, the alley on the west side and the back lot.
 *  The light follows the real clock in Kansas City: daylight by day, streetlights and lit windows at night.
 */
import { sign as campaignSign } from './bb-campaign.js';
import * as THREE from './three.module.js';
import { WAREHOUSE, SECURITY_CAMS, kcHours, daylight } from './prospect-core.js';
import { buildRunner, animateHuman } from './truth-ave-humans.js';

const HW = WAREHOUSE.w / 2, HD = WAREHOUSE.d / 2, H = WAREHOUSE.h;
function tex(w, h, draw, rep = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 4; return t; }
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
function box(g, w, h, d, m, x, y, z) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; }

// One original, two-sided wheel mesh for the distant security-camera traffic.
// Metres; the axle points along local Z and the car's nose points along +X.
// The five understated face spokes communicate rolling without extra draw calls.
export const TRAFFIC_WHEEL_RADIUS = 0.38;
export function trafficWheelGeometry() {
  const n = 20, r = TRAFFIC_WHEEL_RADIUS, width = 0.30, rim = 0.245, hub = 0.085;
  const p = [], normals = [], colors = [];
  const tyre = new THREE.Color(0x111111), spoke = new THREE.Color(0x666a70);
  const recess = new THREE.Color(0x292d32), centre = new THREE.Color(0x51555a);
  const point = (a, radius, z) => [Math.cos(a) * radius, Math.sin(a) * radius, z];
  const tri = (a, b, c, na, nb, nc, color) => {
    p.push(...a, ...b, ...c); normals.push(...na, ...nb, ...nc);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  };
  for (let i = 0; i < n; i++) {
    const a = i * Math.PI * 2 / n, b = (i + 1) * Math.PI * 2 / n;
    const na = point(a, 1, 0), nb = point(b, 1, 0);
    const loA = point(a, r, -width / 2), loB = point(b, r, -width / 2);
    const hiA = point(a, r, width / 2), hiB = point(b, r, width / 2);
    tri(loA, loB, hiB, na, nb, nb, tyre); tri(loA, hiB, hiA, na, nb, na, tyre);
    for (const side of [-1, 1]) {
      const z = side * width / 2, normal = [0, 0, side];
      const face = (a, b, c, color) => side === 1
        ? tri(a, b, c, normal, normal, normal, color)
        : tri(a, c, b, normal, normal, normal, color);
      const annulus = (inner, outer, color) => {
        const a0 = point(a, inner, z), a1 = point(a, outer, z);
        const b0 = point(b, inner, z), b1 = point(b, outer, z);
        face(a0, a1, b1, color); face(a0, b1, b0, color);
      };
      annulus(rim, r, tyre);
      annulus(hub, rim, i % 4 === 0 ? spoke : recess);
      face([0, 0, z], point(a, hub, z), point(b, hub, z), centre);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  return geometry;
}

// The facing transform already points every car along its own direction of
// travel, so a negative local-Z spin rolls forward in either world lane.
// Use travelled distance before the existing wrap, not the teleported delta.
export function trafficWheelPhase(phase, distance) {
  const next = phase - distance / TRAFFIC_WHEEL_RADIUS;
  return next % (2 * Math.PI);
}

export function buildOutside() {
  const scene = new THREE.Scene();
  const sky = new THREE.Color(0x8fb6d8); scene.background = sky; scene.fog = new THREE.Fog(sky, 60, 220);
  const hemi = new THREE.HemisphereLight(0xcfe0f2, 0x3b3426, 0.9); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.2); sun.position.set(-60, 90, 40); scene.add(sun);

  // the ground: grass and dirt, Prospect Ave, sidewalks, the alley and the lot
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.MeshStandardMaterial({ map: tex(256, 256, (x, w, h) => { x.fillStyle = '#4a5a32'; x.fillRect(0, 0, w, h); for (let k = 0; k < 4000; k++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '90,80,50' : '40,60,30'},.25)`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, [60, 60]), roughness: 1 }));
  grass.rotation.x = -Math.PI / 2; grass.position.y = -0.03; scene.add(grass);
  const asphalt = (rep) => new THREE.MeshStandardMaterial({ map: tex(256, 256, (x, w, h) => { x.fillStyle = '#2f3034'; x.fillRect(0, 0, w, h); for (let k = 0; k < 6000; k++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.08})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, rep), roughness: 0.95 });
  const flat = (w, d, mat, x, z, y = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); scene.add(m); return m; };
  flat(400, 14, asphalt([40, 2]), 0, 31, 0.0);                       // Prospect Ave (z 24 … 38)
  const walk = M(0x9a978e, { roughness: 0.9 });
  flat(400, 5, walk, 0, 21.5, 0.06); flat(400, 5, walk, 0, 40.5, 0.06); // sidewalks both sides
  flat(10, 60, asphalt([2, 8]), -HW - 6, 0, 0.01);                     // the alley
  flat(70, 22, asphalt([8, 3]), 0, -HD - 11, 0.01);                    // the back lot
  for (let x = -200; x < 200; x += 6) { const d = flat(3, 0.18, new THREE.MeshBasicMaterial({ color: 0xf2c94c }), x, 31, 0.02); void d; }
  for (const z of [24.2, 37.8]) flat(400, 0.16, new THREE.MeshBasicMaterial({ color: 0xe5e7eb }), 0, z, 0.02);
  for (const x of [-HW - 6]) for (let z = -18; z < 18; z += 6) { const s = flat(0.2, 6.4, M(0x5b5b5b), x + 4.6, z + 3, 0.02); void s; }

  // the warehouse from outside: brick, the three roll-up doors, the sign, wall packs over the doors
  const brick = new THREE.MeshStandardMaterial({ map: tex(512, 512, (x, w, h) => { x.fillStyle = '#3a1f18'; x.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let c = 0; c < 8; c++) { const o = r % 2 ? 32 : 0; x.fillStyle = ['#7a3a2a', '#6b3022', '#874434', '#5e2b20'][(r * 3 + c) % 4]; x.fillRect(c * 64 + o + 2, r * 32 + 2, 60, 28); } }, [12, 3]), roughness: 0.92 });
  box(scene, WAREHOUSE.w + 0.6, H + 0.4, WAREHOUSE.d + 0.6, brick, 0, (H + 0.4) / 2, 0);
  box(scene, WAREHOUSE.w + 1.2, 0.5, WAREHOUSE.d + 1.2, M(0x1d1f24), 0, H + 0.6, 0);
  const doorMat = new THREE.MeshStandardMaterial({ map: tex(128, 256, (x, w, h) => { x.fillStyle = '#8a9099'; x.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { x.fillStyle = '#6b7079'; x.fillRect(0, y, w, 3); } }), metalness: 0.6, roughness: 0.45 });
  for (let k = 0; k < 3; k++) box(scene, 7.4, 5.6, 0.2, doorMat, -24 + k * 8, 2.8, HD + 0.36);
  box(scene, 1.2, 2.6, 0.2, M(0x1f2937, { metalness: 0.5 }), 6, 1.3, HD + 0.36); // the walk-in door
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.2), new THREE.MeshBasicMaterial({ map: tex(1024, 192, (x, w, h) => { x.fillStyle = '#0b0b0e'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd36b'; x.shadowColor = '#ffb020'; x.shadowBlur = 30; x.font = '900 130px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PROSPECT', w / 2, h / 2 + 6); }), toneMapped: false }));
  sign.position.set(-16, 7.1, HD + 0.32); scene.add(sign);
  { const b = campaignSign({ kind: 'board', w: 7, up: 1.4, k: 2 }); b.position.set(HW + 22, 7, 14); scene.add(b); } // a campaign board on the neighbour's roof
  const packs = []; for (let k = 0; k < 3; k++) { const l = new THREE.PointLight(0xffe2b0, 0, 16, 1.6); l.position.set(-24 + k * 8, 6.2, HD + 1.2); scene.add(l); packs.push(l); box(scene, 0.6, 0.3, 0.4, M(0x111111, { emissive: 0xffe2b0, emissiveIntensity: 0 }), -24 + k * 8, 6.2, HD + 0.5); }
  // a fence and gate on the alley, a dumpster and pallets in the back lot
  const fence = new THREE.MeshStandardMaterial({ map: tex(64, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = '#b8bcc2'; x.lineWidth = 2; for (let i = -64; i < 128; i += 12) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 64, 64); x.stroke(); x.beginPath(); x.moveTo(i + 64, 0); x.lineTo(i, 64); x.stroke(); } }, [20, 1]), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, metalness: 0.6 });
  const fz = new THREE.Mesh(new THREE.PlaneGeometry(36, 2.4), fence); fz.position.set(-HW - 11, 1.2, 0); fz.rotation.y = Math.PI / 2; scene.add(fz);
  box(scene, 3.6, 1.7, 1.9, M(0x1f5f3a, { metalness: 0.3 }), 18, 0.85, -HD - 3);
  for (let k = 0; k < 4; k++) box(scene, 1.2, 0.15 + (k % 2) * 0.15, 1.0, M(0x8b6b45), 10 + k * 1.4, 0.1, -HD - 2.5);

  // the block across the street: brick and stone storefronts, windows that light up at night
  const winTex = (lit) => tex(256, 256, (x, w, h) => { x.fillStyle = '#5d4a3e'; x.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const on = lit && ((r * 7 + c * 3) % 5 < 2); x.fillStyle = on ? '#ffd58a' : '#1b2430'; x.fillRect(c * 64 + 12, r * 64 + 12, 40, 44); } }, [1, 1]);
  const dayWin = winTex(false), nightWin = winTex(true); const fronts = [];
  let bx = -150; let seed = 7; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  while (bx < 150) { const w = 10 + rnd() * 14, h = 5 + rnd() * 12; const mat = new THREE.MeshStandardMaterial({ map: dayWin.clone(), color: [0xffffff, 0xd9c7b8, 0xc9b29a][Math.floor(rnd() * 3)], roughness: 0.85 }); mat.map.repeat.set(Math.max(1, Math.round(w / 6)), Math.max(1, Math.round(h / 4))); mat.map.needsUpdate = true; box(scene, w, h, 10, mat, bx + w / 2, h / 2, 49); fronts.push(mat); bx += w + 1 + rnd() * 3; }
  // the neighbours behind and beside
  for (const [x, z, w, d, h] of [[-HW - 30, -4, 24, 30, 6], [HW + 22, 0, 18, 34, 7], [-8, -HD - 36, 50, 18, 8]]) { const mat = new THREE.MeshStandardMaterial({ map: dayWin.clone(), color: 0xbfb3a6, roughness: 0.9 }); mat.map.repeat.set(Math.round(w / 6), 1); box(scene, w, h, d, mat, x, h / 2, z); fronts.push(mat); }

  // streetlights both sides of Prospect, a bus stop, a fire hydrant
  const poleM = M(0x3a3f47, { metalness: 0.6 }); const lamps = [];
  for (let x = -96; x <= 96; x += 24) for (const [z, dir] of [[24.6, 1], [37.4, -1]]) { if ((x / 24 + (dir > 0 ? 0 : 1)) % 2) continue; box(scene, 0.22, 8, 0.22, poleM, x, 4, z); box(scene, 0.15, 0.15, 2.4, poleM, x, 7.9, z + dir * 1.1); const head = box(scene, 0.6, 0.18, 0.9, M(0x222222, { emissive: 0xffd9a0, emissiveIntensity: 0 }), x, 7.8, z + dir * 2.2); const l = new THREE.PointLight(0xffc98a, 0, 22, 1.5); l.position.set(x, 7.5, z + dir * 2.2); scene.add(l); lamps.push({ l, head }); }
  for (const [x, z] of [[-8, -HD - 0.6], [14, -HD - 0.6], [-HW - 0.6, -10], [-HW - 0.6, 10]]) { const l = new THREE.PointLight(0xffe2b0, 0, 24, 1.4); l.position.set(x + (x < -HW ? -1 : 0), 6.4, z + (z < -HD ? -1 : 0)); scene.add(l); packs.push(l); box(scene, 0.5, 0.3, 0.5, M(0x111111, { emissive: 0xffe2b0, emissiveIntensity: 1 }), x, 6.6, z); }
  box(scene, 3.4, 2.5, 0.1, new THREE.MeshPhysicalMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.35 }), 14, 1.25, 23.2); box(scene, 3.4, 0.1, 1.4, poleM, 14, 2.55, 22.6);
  box(scene, 0.35, 0.8, 0.35, M(0xb91c1c, { metalness: 0.3 }), -4, 0.4, 23.6);

  // traffic on Prospect: both lanes, wraps around, headlights and taillights after dark
  const carColors = [0x111827, 0xe5e7eb, 0x7f1d1d, 0x1e3a8a, 0x6b7280, 0x14532d, 0xa16207, 0x0f172a];
  const cars = []; const wheelGeometry = trafficWheelGeometry(), wheelMaterial = M(0xffffff, { vertexColors: true, roughness: 0.8, metalness: 0.08 });
  const calmTraffic = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const headM = new THREE.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xfff6dc, emissiveIntensity: 0.1 }), tailM = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xff2020, emissiveIntensity: 0.2 });
  for (let k = 0; k < 10; k++) {
    const g = new THREE.Group(), big = k % 5 === 4, L = big ? 11 : 4.6, Wd = big ? 2.6 : 1.85, Hc = big ? 3.0 : 1.4;
    const body = M(big ? 0xf1f5f9 : carColors[k % carColors.length], { metalness: 0.6, roughness: 0.35 });
    box(g, L, Hc * 0.55, Wd, body, 0, 0.55 + Hc * 0.27, 0); if (!big) box(g, L * 0.52, Hc * 0.42, Wd * 0.92, M(0x0b1220, { metalness: 0.4, roughness: 0.15 }), -0.2, 0.55 + Hc * 0.75, 0);
    else { box(g, L * 0.98, Hc * 0.45, Wd * 1.01, M(0x0b1220, { roughness: 0.2 }), 0, 0.55 + Hc * 0.72, 0); box(g, L, 0.25, Wd, M(0x1d4ed8), 0, 0.7, 0); }
    const wheels = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const wh = new THREE.Mesh(wheelGeometry, wheelMaterial); wh.position.set(sx * L * 0.33, TRAFFIC_WHEEL_RADIUS, sz * Wd / 2); g.add(wh); wheels.push(wh); }
    for (const sz of [-1, 1]) { box(g, 0.05, 0.16, 0.36, headM, L / 2, 0.85, sz * Wd * 0.34); box(g, 0.05, 0.16, 0.36, tailM, -L / 2, 0.85, sz * Wd * 0.34); }
    const dir = k % 2 ? 1 : -1, lane = dir > 0 ? 34.4 : 27.6; g.position.set(-180 + k * 37, 0, lane); g.rotation.y = dir > 0 ? Math.PI : 0;
    scene.add(g); cars.push({ g, dir: -dir, v: (big ? 9 : 12) + (k % 3) * 2.5, wheels, wheelPhase: 0 });
  }
  // people on the sidewalk
  const walkers = []; for (const [k, ch] of [[0, 'marcus'], [1, 'marcus'], [2, 'marcus']].map(([k, c]) => [k, c])) { let m; try { m = buildRunner(ch); } catch { m = null; } if (!m) continue; const z = k === 1 ? 40.5 : 21.2; m.position.set(-40 + k * 35, 0, z); scene.add(m); walkers.push({ m, dir: k % 2 ? 1 : -1, v: 1.2 + k * 0.15 }); }

  // the four cameras
  const cams = SECURITY_CAMS.map((c) => { const cam = new THREE.PerspectiveCamera(64, 16 / 9, 0.1, 400); cam.position.set(...c.pos); cam.lookAt(...c.look); return { ...c, cam }; });

  // Cache both appearances for each facade with its original repeat settings.
  // Swapping Texture objects avoids mutating a GPU texture's immutable storage.
  const frontMaps = fronts.map(m => {
    const day = m.map, night = nightWin.clone();
    night.repeat.copy(day.repeat); night.needsUpdate = true;
    return { m, day, night };
  });
  let lastLight = -1, hours = kcHours(), windowsLit = false;
  function setLight(h) {
    const d = daylight(h), night = 1 - d;
    sky.setRGB(0.04 + 0.52 * d, 0.06 + 0.66 * d, 0.12 + 0.74 * d); scene.fog.color.copy(sky);
    sun.intensity = 2.4 * d; hemi.intensity = 0.18 + 0.8 * d; const a = (h - 6) / 12 * Math.PI; sun.position.set(-Math.cos(a) * 90, 20 + Math.sin(Math.max(0, a)) * 80, 40);
    for (const p of packs) p.intensity = 38 * night; for (const { l, head } of lamps) { l.intensity = 60 * night; head.material.emissiveIntensity = 2.5 * night; }
    headM.emissiveIntensity = 0.1 + 3 * night; tailM.emissiveIntensity = 0.2 + 2 * night;
    const lit = night > 0.5;
    if (lit !== windowsLit) {
      windowsLit = lit;
      // Reuse each facade's two stable texture objects. The shader already
      // has a map in either state, so there is no material recompile.
      for (const {m, day, night} of frontMaps) { m.map = lit ? night : day; m.emissive.setHex(lit ? 0x3a2a10 : 0); }
    }
  }
  setLight(hours);

  function update(dt) {
    if ((update.t = (update.t || 0) - dt) <= 0) { update.t = 30; hours = kcHours(); const bucket = Math.round(daylight(hours) * 20); if (bucket !== lastLight) { lastLight = bucket; setLight(hours); } }
    for (const c of cars) {
      const distance = c.v * dt;
      c.g.position.x += c.dir * distance;
      if (c.g.position.x > 190) c.g.position.x = -190;
      if (c.g.position.x < -190) c.g.position.x = 190;
      c.wheelPhase = trafficWheelPhase(c.wheelPhase, distance);
      // Existing traffic still travels; suppress the additional decorative
      // rotating pattern when the player asks for reduced motion.
      const rotation = calmTraffic?.matches ? 0 : c.wheelPhase;
      for (const wheel of c.wheels) wheel.rotation.z = rotation;
    }
    for (const w of walkers) { w.m.position.x += w.dir * w.v * dt; w.m.rotation.y = w.dir > 0 ? Math.PI / 2 : -Math.PI / 2; if (Math.abs(w.m.position.x) > 90) w.m.position.x = -Math.sign(w.m.position.x) * 90; try { animateHuman(w.m, dt, w.v, 0); } catch { /* */ } }
  }
  const clock = () => { const h = kcHours(), hh = Math.floor(h), mm = Math.round((h - hh) * 60); return `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'AM' : 'PM'} CT`; };
  return { scene, cams, update, clock };
}
