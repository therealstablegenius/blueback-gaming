/**
 * Blueback Estates — the 3D world: four lavish estates (full scale) on a 1:6 map of Missouri.
 *  Each estate: a columned mansion with wings, balustrades, lit windows, a fountain court and a pool;
 *  a five-bay garage with cars and a bike; a stable and fenced paddock with horses; a chicken coop
 *  and run; a sheep pasture; a 1,200 m private airstrip with numbers, centreline, edge lights,
 *  windsock, hangar and a rotating green-white airport beacon.
 *  Animals are procedural and wander / graze / peck. Nothing is loaded from outside the site.
 */
import { sign as campaignSign } from './bb-campaign.js';
import * as THREE from './three.module.js';
import { CITIES, MISSOURI_RIVER, MISSISSIPPI, I70, LANDMARKS, geo, toLonLat, runwayOf } from './estates-data.js';
import { createProceduralMuscleCar } from './truth-ave-musclecar.js';
import { buildBike } from './truth-ave-vehicle.js';
import { AERO, buildAero } from './aero-vehicles.js';
import { LiveCity, kcMaterials } from './kc-live.js';
import { pbr } from './kc-kit.js';
import { STABLE, BREEDS, buildHorseBreed, gait } from './estate-horses.js';
import { archGeometry } from './stl-landmarks.js';

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const cyl = (r1, r2, h, mat, x = 0, y = 0, z = 0, seg = 16) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat); m.position.set(x, y, z); m.castShadow = true; return m; };
const rnd = (a, b) => a + Math.random() * (b - a);

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function sign(text, w = 8, h = 1.6, bg = '#0b0b10', fg = '#f5d58a') {
  const t = canvasTex(1024, 205, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(10, 10, W - 20, H - 20); g.fillStyle = fg; g.font = 'bold 92px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 4); });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }));
}

/* ---------------- animals ---------------- */
export function buildHorse(color = 0x6b3e1f) {
  const g = new THREE.Group(), coat = M(color, { roughness: 0.55 }), dark = M(0x1a1410), legs = [];
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.3, 6, 12), coat); body.rotation.x = Math.PI / 2; body.position.y = 1.45; g.add(body);
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.75, 4, 10), coat); neck.position.set(0, 1.95, 0.85); neck.rotation.x = -0.75; g.add(neck);
  const head = new THREE.Group(); head.position.set(0, 2.32, 1.2);
  const skull = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.5, 4, 10), coat); skull.rotation.x = Math.PI / 2 + 0.55; skull.position.z = 0.18; head.add(skull);
  for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 6), coat); ear.position.set(0.08 * s, 0.2, -0.02); head.add(ear); }
  g.add(head);
  const mane = box(0.08, 0.16, 0.85, dark, 0, 2.18, 0.72); mane.rotation.x = -0.75; g.add(mane);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.75, 4, 8), dark); tail.position.set(0, 1.25, -1.15); tail.rotation.x = 0.5; g.add(tail);
  for (const [x, z] of [[-0.24, 0.62], [0.24, 0.62], [-0.24, -0.62], [0.24, -0.62]]) {
    const hip = new THREE.Group(); hip.position.set(x, 1.3, z);
    const leg = cyl(0.08, 0.06, 1.28, coat, 0, -0.64, 0, 8); const hoof = cyl(0.08, 0.09, 0.1, dark, 0, -1.25, 0, 8); hip.add(leg, hoof); g.add(hip); legs.push(hip);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.userData = { legs, head, kind: 'horse', speed: 1.1 };
  return g;
}
export function buildSheep() {
  const g = new THREE.Group(), wool = M(0xf1ede4, { roughness: 1 }), face = M(0x1c1c1c), legs = [];
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), wool); body.scale.set(0.85, 0.75, 1.15); body.position.y = 0.72; g.add(body);
  for (let i = 0; i < 6; i++) { const puff = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), wool); puff.position.set(rnd(-0.3, 0.3), 0.95 + rnd(0, 0.12), rnd(-0.45, 0.45)); g.add(puff); }
  const head = new THREE.Group(); head.position.set(0, 0.85, 0.6);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), face); skull.scale.set(0.85, 0.9, 1.3); head.add(skull);
  for (const s of [-1, 1]) { const ear = box(0.16, 0.05, 0.07, face, 0.17 * s, 0.06, -0.02); head.add(ear); }
  g.add(head);
  for (const [x, z] of [[-0.2, 0.32], [0.2, 0.32], [-0.2, -0.32], [0.2, -0.32]]) { const hip = new THREE.Group(); hip.position.set(x, 0.5, z); hip.add(cyl(0.05, 0.045, 0.5, face, 0, -0.25, 0, 6)); g.add(hip); legs.push(hip); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.userData = { legs, head, kind: 'sheep', speed: 0.45 };
  return g;
}
export function buildChicken(color = Math.random() < 0.5 ? 0xf4efe6 : 0x8a4b22) {
  const g = new THREE.Group(), feather = M(color, { roughness: 0.9 }), red = M(0xc81e1e), beakM = M(0xf2a23a), legs = [];
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), feather); body.scale.set(0.85, 0.85, 1.15); body.position.y = 0.28; g.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 6), feather); tail.position.set(0, 0.38, -0.18); tail.rotation.x = -0.9; g.add(tail);
  const head = new THREE.Group(); head.position.set(0, 0.45, 0.15);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), feather));
  const comb = box(0.02, 0.06, 0.08, red, 0, 0.08, 0); const beak = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.07, 5), beakM); beak.rotation.x = Math.PI / 2; beak.position.z = 0.09;
  const wattle = box(0.02, 0.04, 0.02, red, 0, -0.05, 0.05); head.add(comb, beak, wattle); g.add(head);
  for (const x of [-0.06, 0.06]) { const hip = new THREE.Group(); hip.position.set(x, 0.16, 0); hip.add(cyl(0.012, 0.012, 0.16, beakM, 0, -0.08, 0, 4)); g.add(hip); legs.push(hip); }
  g.userData = { legs, head, kind: 'chicken', speed: 0.6 };
  return g;
}
/** Wander inside a rectangle, stop to graze / peck. */
export function animateAnimal(a, dt, t, bounds) {
  const u = a.userData; u.wait = (u.wait ?? rnd(0, 3)) - dt;
  if (u.ridden || u.away) return;
  if (u.wait <= 0 && !u.walking) { u.walking = true; u.tx = rnd(bounds[0], bounds[1]); u.tz = rnd(bounds[2], bounds[3]); }
  const legSwing = (amp, f) => u.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * f + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * amp; });
  if (u.walking) {
    const dx = u.tx - a.position.x, dz = u.tz - a.position.z, d = Math.hypot(dx, dz);
    if (d < 0.3) { u.walking = false; u.wait = rnd(2, 7); }
    else { const s = Math.min(d, u.speed * dt); a.position.x += dx / d * s; a.position.z += dz / d * s; a.rotation.y += (Math.atan2(dx, dz) - a.rotation.y) * Math.min(1, dt * 3); }
    if (u.equine) gait(a,t,u.walking ? u.speed : 0); else { legSwing(u.kind === 'chicken' ? 0.7 : 0.45, u.kind === 'chicken' ? 14 : 6); u.head.rotation.x = 0; }
  } else {
    if (u.equine) { gait(a,t,0,{graze:true}); return; }
    legSwing(0, 1);
    u.head.rotation.x = u.kind === 'chicken' ? Math.max(0, Math.sin(t * 9 + (u.seed || 0))) * 0.9 : 0.6 + Math.sin(t * 0.8 + (u.seed || 0)) * 0.1; // peck / graze
  }
}
export function rideHorse(horse, player, dt, t, mv) {
  const u = horse.userData; u.ridden = true;
  const s = mv.speed; horse.position.x += Math.sin(mv.yaw) * s * dt; horse.position.z += Math.cos(mv.yaw) * s * dt; horse.rotation.y = mv.yaw;
  if(u.equine){gait(horse,t,s);return;}
  const f = s > 6 ? 11 : 7; u.legs.forEach((l, i) => { l.rotation.x = s > 0.2 ? Math.sin(t * f + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.55 : 0; });
  u.head.rotation.x = 0;
}

/* ---------------- the jet (exterior): low wing, engine on the spine, V-tail ---------------- */
export function buildJet(paint = 0xf5f5f7, stripe = 0xf5b942) {
  const g = new THREE.Group(), body = M(paint, { roughness: 0.25, metalness: 0.35 }), st = M(stripe, { roughness: 0.3, metalness: 0.5 }), glass = M(0x0c1420, { roughness: 0.05, metalness: 0.9 }), dark = M(0x22252b, { metalness: 0.6 });
  const fus = new THREE.Mesh(new THREE.CapsuleGeometry(0.78, 6.4, 8, 18), body); fus.rotation.x = Math.PI / 2; fus.scale.set(1, 1, 1); fus.position.set(0, 1.55, 0); g.add(fus);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.78, 16, 12), body); nose.scale.set(1, 0.9, 1.8); nose.position.set(0, 1.5, -3.7); g.add(nose);
  const wind = new THREE.Mesh(new THREE.SphereGeometry(0.74, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.2), glass); wind.scale.set(1.02, 0.75, 1.9); wind.position.set(0, 1.85, -2.2); g.add(wind);
  const stripeM = box(1.62, 0.12, 7.2, st, 0, 1.2, -0.2); g.add(stripeM);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.18, 1.7), body); wing.position.set(0, 1.0, 0.2); g.add(wing);
  for (const s of [-1, 1]) { const tip = box(0.08, 0.5, 0.8, st, 5.9 * s, 1.2, 0.35); tip.rotation.z = -0.3 * s; g.add(tip); }
  const nacelle = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.8, 6, 14), body); nacelle.rotation.x = Math.PI / 2; nacelle.position.set(0, 2.55, 2.1); g.add(nacelle);
  const intake = cyl(0.36, 0.36, 0.05, dark, 0, 2.55, 0.85, 16); intake.rotation.x = Math.PI / 2; g.add(intake);
  const pylon = box(0.25, 0.5, 1.6, body, 0, 2.15, 2.1); g.add(pylon);
  for (const s of [-1, 1]) { const v = box(0.1, 1.4, 1.1, body, 0.7 * s, 2.35, 3.55); v.rotation.z = -0.62 * s; g.add(v); const vs = box(0.11, 0.25, 1.12, st, 1.1 * s, 2.85, 3.55); vs.rotation.z = -0.62 * s; g.add(vs); }
  // gear
  const gearG = new THREE.Group(); const tyre = M(0x111111, { roughness: 0.9 });
  for (const [x, z, r] of [[0, -2.6, 0.24], [-1.4, 0.4, 0.3], [1.4, 0.4, 0.3]]) { gearG.add(cyl(0.05, 0.05, 0.9, dark, x, 0.75, z, 6)); const w = cyl(r, r, 0.18, tyre, x, r, z, 14); w.rotation.z = Math.PI / 2; gearG.add(w); }
  g.add(gearG);
  const nav = (c, x, y, z) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: c })); l.position.set(x, y, z); g.add(l); return l; };
  nav(0xff2020, -5.95, 1.05, 0.2); nav(0x20ff40, 5.95, 1.05, 0.2); const strobe = nav(0xffffff, 0, 3.05, 4.0);
  // CAPS parachute canopy (hidden until pulled)
  const chute = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.4), M(0xff6a00, { side: THREE.DoubleSide, roughness: 0.8 })); chute.position.y = 26; chute.visible = false; g.add(chute);
  const lines = new THREE.Mesh(new THREE.ConeGeometry(8.4, 24, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xcccccc, wireframe: true, transparent: true, opacity: 0.35 })); lines.position.y = 14; lines.rotation.x = Math.PI; lines.visible = false; g.add(lines);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  // parts that would sit in the pilot's face in the cockpit view
  const shell = [fus, nose, wind, stripeM, nacelle, intake, pylon];
  g.userData = { gear: gearG, strobe, chute, lines, shell };
  return g;
}

/* ---------------- the hangar: every aircraft's model ---------------- */
function propeller(blades, r, mat) {
  const hub = new THREE.Group();
  for (let i = 0; i < blades; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, r, 0.04), mat); b.position.y = r / 2; const arm = new THREE.Group(); arm.rotation.z = i * Math.PI * 2 / blades; arm.add(b); hub.add(arm); }
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshBasicMaterial({ color: 0xbbbbbb, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })); hub.add(disc);
  return hub;
}
function fixedGear(g, pts, dark, tyreR = 0.3) {
  const gear = new THREE.Group(), tyre = M(0x111111, { roughness: 0.9 });
  for (const [x, z, r = tyreR, h = 0.9] of pts) { gear.add(cyl(0.05, 0.05, h, dark, x, r + h / 2 - 0.1, z, 6)); const w = cyl(r, r, 0.2, tyre, x, r, z, 14); w.rotation.z = Math.PI / 2; gear.add(w); }
  g.add(gear); return gear;
}
function finish(g, parts) {
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const nav = (c, x, y, z) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: c })); l.position.set(x, y, z); g.add(l); return l; };
  nav(0xff2020, -parts.half, parts.wingY, parts.wingZ); nav(0x20ff40, parts.half, parts.wingY, parts.wingZ);
  const strobe = nav(0xffffff, 0, parts.tailY, parts.tailZ);
  const chute = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.4), M(0xff6a00, { side: THREE.DoubleSide })); chute.position.y = 26; chute.visible = false; g.add(chute);
  const lines = new THREE.Mesh(new THREE.ConeGeometry(8.4, 24, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xcccccc, wireframe: true, transparent: true, opacity: 0.35 })); lines.position.y = 14; lines.rotation.x = Math.PI; lines.visible = false; g.add(lines);
  g.userData = { gear: parts.gear, strobe, chute, lines, shell: parts.shell, prop: parts.prop || null };
  return g;
}
/** Skylark 172: high-wing four-seat trainer, fixed tricycle gear, two-blade prop. */
export function buildSkylark(paint = 0xf3f4f6, stripe = 0x1d4ed8) {
  const g = new THREE.Group(), body = M(paint, { roughness: 0.4, metalness: 0.2 }), st = M(stripe, { roughness: 0.4 }), dark = M(0x2a2d32, { metalness: 0.5 }), glass = M(0x0c1420, { roughness: 0.05, metalness: 0.9 });
  const cabin = box(1.15, 1.25, 2.6, body, 0, 1.55, -0.3), tail = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.18, 4.2, 12), body); tail.rotation.x = Math.PI / 2; tail.position.set(0, 1.6, 3.0);
  const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 1.2, 14), body); cowl.rotation.x = Math.PI / 2; cowl.position.set(0, 1.45, -2.2);
  const wind = box(1.0, 0.6, 0.05, glass, 0, 1.95, -1.45); wind.rotation.x = 0.6;
  const wing = box(11, 0.14, 1.5, body, 0, 2.28, -0.4), band = box(11.02, 0.15, 0.25, st, 0, 2.28, 0.15);
  const strutL = box(0.06, 1.1, 0.12, dark, -1.9, 1.7, -0.4), strutR = box(0.06, 1.1, 0.12, dark, 1.9, 1.7, -0.4); strutL.rotation.z = -0.95; strutR.rotation.z = 0.95;
  const hstab = box(3.4, 0.08, 0.9, body, 0, 1.7, 4.8), fin = box(0.1, 1.4, 1.0, st, 0, 2.3, 4.85);
  g.add(cabin, tail, cowl, wind, wing, band, strutL, strutR, hstab, fin);
  const prop = propeller(2, 0.95, dark); prop.position.set(0, 1.45, -2.85); g.add(prop);
  const gear = fixedGear(g, [[0, -1.9, 0.22, 0.7], [-1.1, 0, 0.27, 0.6], [1.1, 0, 0.27, 0.6]], dark);
  return finish(g, { gear, prop, shell: [cabin, cowl, wind, tail], half: 5.5, wingY: 2.28, wingZ: -0.4, tailY: 3.0, tailZ: 5.2 });
}
/** Mule 100: big high-wing turboprop bush plane, fat tyres, four-blade prop. */
export function buildMule(paint = 0xe8e2d0, stripe = 0x7a2e22) {
  const g = new THREE.Group(), body = M(paint, { roughness: 0.45, metalness: 0.2 }), st = M(stripe, { roughness: 0.4 }), dark = M(0x2a2d32, { metalness: 0.5 }), glass = M(0x0c1420, { roughness: 0.05, metalness: 0.9 });
  const cabin = box(1.45, 1.7, 4.4, body, 0, 1.9, 0), tail = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.2, 4.6, 12), body); tail.rotation.x = Math.PI / 2; tail.position.set(0, 2.0, 4.4);
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 2.0, 14), body); nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.75, -3.0);
  const wind = box(1.3, 0.7, 0.05, glass, 0, 2.45, -2.25); wind.rotation.x = 0.55;
  const wing = box(13.7, 0.18, 1.9, body, 0, 2.85, -0.9), band = box(13.72, 0.19, 0.3, st, 0, 2.85, -0.1);
  const strutL = box(0.08, 1.6, 0.14, dark, -2.4, 2.0, -0.9), strutR = box(0.08, 1.6, 0.14, dark, 2.4, 2.0, -0.9); strutL.rotation.z = -1.0; strutR.rotation.z = 1.0;
  const hstab = box(4.6, 0.1, 1.2, body, 0, 2.2, 6.4), fin = box(0.12, 1.9, 1.4, st, 0, 3.0, 6.4);
  const pod = box(1.2, 0.5, 3.2, st, 0, 0.95, 0);
  g.add(cabin, tail, nose, wind, wing, band, strutL, strutR, hstab, fin, pod);
  const prop = propeller(4, 1.15, dark); prop.position.set(0, 1.75, -4.05); g.add(prop);
  const gear = fixedGear(g, [[0, -2.6, 0.36, 0.8], [-1.5, 0.3, 0.45, 0.7], [1.5, 0.3, 0.45, 0.7]], dark);
  return finish(g, { gear, prop, shell: [cabin, nose, wind, tail, pod], half: 6.85, wingY: 2.85, wingZ: -0.9, tailY: 3.95, tailZ: 6.6 });
}
/** Red Tail: silver WWII fighter with the red tail of the Tuskegee Airmen, four-blade prop, bubble canopy. */
export function buildRedTail() {
  const g = new THREE.Group(), body = M(0xd9dee6, { roughness: 0.28, metalness: 0.55 }), red = M(0xc81e1e, { roughness: 0.35, metalness: 0.3 }), dark = M(0x1d2026, { metalness: 0.5 }), glass = M(0x0c1420, { roughness: 0.05, metalness: 0.9, transparent: true, opacity: 0.55 });
  const fus = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 7.2, 8, 16), body); fus.rotation.x = Math.PI / 2; fus.position.set(0, 1.9, 0.4);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 16), red); spinner.rotation.x = -Math.PI / 2; spinner.position.set(0, 1.9, -4.3);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), glass); canopy.scale.set(1, 0.9, 1.8); canopy.position.set(0, 2.45, -0.2);
  const scoop = box(0.7, 0.45, 2.2, body, 0, 1.25, 0.6);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(11.3, 0.2, 2.0), body); wing.position.set(0, 1.45, -0.9);
  const tailCone = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.5, 2.2, 12), red); tailCone.rotation.x = Math.PI / 2; tailCone.position.set(0, 2.0, 4.6);
  const hstab = box(4.2, 0.1, 1.1, body, 0, 2.05, 4.9), fin = box(0.12, 1.6, 1.3, red, 0, 2.85, 4.95);
  for (const sx of [-1, 1]) { const tip = box(0.6, 0.21, 2.0, red, 5.4 * sx, 1.45, -0.9); g.add(tip); }
  g.add(fus, spinner, canopy, scoop, wing, tailCone, hstab, fin);
  const prop = propeller(4, 1.7, dark); prop.position.set(0, 1.9, -3.95); g.add(prop);
  const gear = fixedGear(g, [[-1.7, -0.9, 0.38, 1.1], [1.7, -0.9, 0.38, 1.1], [0, 4.4, 0.16, 0.5]], dark);
  return finish(g, { gear, prop, shell: [fus, spinner, scoop], half: 5.65, wingY: 1.45, wingZ: -0.9, tailY: 3.65, tailZ: 5.4 });
}
/** Longbow 7: swept-wing twin business jet, T-tail, engines on the tail. */
export function buildLongbow(paint = 0xf5f5f7, stripe = 0x0f172a) {
  const g = new THREE.Group(), body = M(paint, { roughness: 0.25, metalness: 0.35 }), st = M(stripe, { roughness: 0.3, metalness: 0.5 }), dark = M(0x22252b, { metalness: 0.6 }), glass = M(0x0c1420, { roughness: 0.05, metalness: 0.9 });
  const fus = new THREE.Mesh(new THREE.CapsuleGeometry(1.05, 13.5, 8, 18), body); fus.rotation.x = Math.PI / 2; fus.position.set(0, 2.1, 0);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.6, 18), body); nose.rotation.x = -Math.PI / 2; nose.position.set(0, 2.05, -8.9);
  const wind = box(1.5, 0.45, 0.05, glass, 0, 2.75, -7.3); wind.rotation.x = 0.7;
  const cheat = box(2.12, 0.2, 13, st, 0, 1.75, 0);
  for (const sx of [-1, 1]) {
    const w = box(9.5, 0.22, 2.6, body, 5.3 * sx, 1.3, 0.8); w.rotation.y = 0.32 * sx; g.add(w);
    const let_ = box(0.12, 1.1, 0.9, st, 9.9 * sx, 1.85, 2.3); let_.rotation.z = -0.25 * sx; g.add(let_);
    const eng = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 2.4, 6, 14), body); eng.rotation.x = Math.PI / 2; eng.position.set(1.9 * sx, 2.75, 5.4); g.add(eng);
    const py = box(0.9, 0.25, 1.2, body, 1.25 * sx, 2.65, 5.4); g.add(py);
  }
  const fin = box(0.25, 3.2, 2.4, body, 0, 4.3, 7.2), finTop = box(5.6, 0.18, 1.6, body, 0, 5.9, 7.8), finStripe = box(0.26, 1.2, 2.2, st, 0, 4.2, 7.2);
  g.add(fus, nose, wind, cheat, fin, finTop, finStripe);
  const gearG = new THREE.Group(), tyre = M(0x111111, { roughness: 0.9 });
  for (const [x, z, r] of [[0, -6.6, 0.32], [-1.6, 1.4, 0.42], [1.6, 1.4, 0.42]]) { gearG.add(cyl(0.07, 0.07, 1.3, dark, x, 0.95, z, 6)); const w = cyl(r, r, 0.26, tyre, x, r, z, 14); w.rotation.z = Math.PI / 2; gearG.add(w); }
  g.add(gearG);
  return finish(g, { gear: gearG, shell: [fus, nose, wind, cheat], half: 10, wingY: 1.6, wingZ: 2.4, tailY: 6.0, tailZ: 8.5 });
}
/** Any aircraft in the hangar by id. */
export function buildAircraft(id, opts = {}) {
  if (id === 'skylark') return buildSkylark(opts.paint, opts.stripe);
  if (id === 'mule') return buildMule(opts.paint, opts.stripe);
  if (id === 'redtail') return buildRedTail();
  if (id === 'longbow') return buildLongbow(opts.paint, opts.stripe);
  return buildJet(opts.paint, opts.stripe);
}

/* ---------------- one estate ---------------- */
function fence(group, x0, z0, x1, z1, mat) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 3), yaw = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i <= n; i++) group.add(box(0.14, 1.3, 0.14, mat, x0 + (x1 - x0) * i / n, 0.65, z0 + (z1 - z0) * i / n));
  for (const y of [0.55, 1.05]) { const rail = box(0.06, 0.12, len, mat, (x0 + x1) / 2, y, (z0 + z1) / 2); rail.rotation.y = yaw; group.add(rail); }
}
function fenceRect(group, x0, z0, x1, z1, mat, gap) {
  fence(group, x0, z0, x1, z0, mat); fence(group, x1, z0, x1, z1, mat); fence(group, x0, z1, x0, z0, mat);
  if (gap) { fence(group, x1, z1, gap[1], z1, mat); fence(group, gap[0], z1, x0, z1, mat); } else fence(group, x1, z1, x0, z1, mat);
}
function tree(group, x, z, s = 1) {
  const trunk = cyl(0.25 * s, 0.35 * s, 3.2 * s, M(0x4a3222), x, 1.6 * s, z, 7);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6 * s, 1), M(0x2f5d2a, { flatShading: true })); crown.position.set(x, 4.6 * s, z); crown.castShadow = true;
  group.add(trunk, crown);
}

function buildMansion(e, matStone, trimM) {
  const g = new THREE.Group(), roof = M(0x2a2e35, { roughness: 0.6, metalness: 0.3 }), white = M(0xf4f1ea, { roughness: 0.45 });
  const win = new THREE.MeshStandardMaterial({ color: 0x1b2433, emissive: 0xffc56b, emissiveIntensity: 0.9, roughness: 0.1, metalness: 0.4 });
  // central block + two wings
  g.add(box(36, 16, 18, matStone, 0, 8, 0));
  for (const s of [-1, 1]) { g.add(box(20, 11, 14, matStone, 27 * s, 5.5, 2)); g.add(box(21, 0.6, 15, trimM, 27 * s, 11.2, 2)); g.add(box(20.4, 2.2, 14.4, roof, 27 * s, 12.6, 2)); }
  g.add(box(37, 0.8, 19, trimM, 0, 16.3, 0));
  const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 13, 5, 4), roof); hip.rotation.y = Math.PI / 4; hip.scale.set(1.45, 1, 0.75); hip.position.set(0, 19.2, 0); g.add(hip);
  // balustrade along the roof line
  for (let x = -17; x <= 17; x += 1.1) g.add(cyl(0.16, 0.12, 1.1, white, x, 17.25, 9.2, 6));
  g.add(box(35, 0.25, 0.5, white, 0, 17.9, 9.2));
  // windows, three floors
  for (const y of [3.2, 8.2, 13]) for (let x = -15; x <= 15; x += 3.75) { if (Math.abs(x) < 4 && y < 5) continue; g.add(box(1.7, 2.6, 0.2, win, x, y, 9.05)); g.add(box(2.1, 0.25, 0.4, white, x, y + 1.45, 9.15)); }
  for (const s of [-1, 1]) for (const y of [3, 7.6]) for (let x = 20; x <= 34; x += 3.5) g.add(box(1.6, 2.4, 0.2, win, x * s, y, 9.05));
  // portico: eight columns, pediment, steps
  for (let i = 0; i < 8; i++) { const x = -10.5 + i * 3; g.add(cyl(0.65, 0.75, 12, white, x, 6.6, 13, 18)); g.add(box(1.8, 0.6, 1.8, white, x, 12.8, 13)); g.add(box(1.8, 0.6, 1.8, white, x, 0.3, 13)); }
  g.add(box(26, 1.2, 6, white, 0, 13.6, 12.5));
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 14, 4.5, 3), white); ped.rotation.z = Math.PI / 2; ped.rotation.y = Math.PI / 2; ped.scale.set(0.35, 1, 1); ped.position.set(0, 16.4, 12.5); g.add(ped);
  for (let i = 0; i < 5; i++) g.add(box(26 - i, 0.28, 2.6 - i * 0.3, white, 0, 0.14 + i * 0.28, 17.6 - i * 0.55 - 1.4));
  const door = box(3.2, 5.8, 0.3, M(0x2a1a10, { roughness: 0.4 }), 0, 2.9, 9.1); g.add(door);
  g.add(box(3.8, 0.4, 0.5, trimM, 0, 6, 9.2));
  // estate name over the door
  const nm = sign(e.estate, 9, 1.4, '#0b0b10', e.accent); nm.position.set(0, 14.4, 15.55); g.add(nm);
  return g;
}

function buildGarage(e, stoneM, trimM, slots) {
  const g = new THREE.Group(), roof = M(0x2a2e35, { metalness: 0.3 }), inside = M(0x15171c, { roughness: 0.9 });
  g.add(box(34, 6, 12, stoneM, 0, 3, 0)); g.add(box(35, 0.6, 13, trimM, 0, 6.3, 0)); g.add(box(34.4, 1.6, 12.4, roof, 0, 7.4, 0));
  for (let i = 0; i < 5; i++) {
    const x = -13.6 + i * 6.8; g.add(box(5.6, 4.4, 0.4, inside, x, 2.2, 6.02)); // open bay
    g.add(box(6, 0.5, 0.5, trimM, x, 4.65, 6.2));
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff1c9 })); lamp.position.set(x, 5.2, 6.3); g.add(lamp);
    slots.push({ x, z: 4.2, yaw: Math.PI, veh: i > 2 ? 'bike' : 'car', model: [null, 'orbiter', 'crewcab', 'valkyrie', null][i] });
  }
  const s = sign('GARAGE', 6, 1, '#0b0b10', e.accent); s.position.set(0, 8.6, 6.3); g.add(s);
  return g;
}

// Original civilian airfield wind indicator; metric reference: FAA AC 150/5345-27F,
// §3.2.2 size 2 (metric values), not a certified instrument or surveyed facility.
// One open cloth mesh, one swivel ring and one metal stay; original pole retained.
export function buildEstateWindCone({ low = false, high = false } = {}) {
  const sides = low ? 10 : high ? 20 : 14, spans = low ? 5 : high ? 8 : 6;
  const sock = new THREE.Group(); sock.name = 'estate-wind-cone';
  const geometry = new THREE.BufferGeometry(), pos = new THREE.Float32BufferAttribute(new Float32Array((spans + 1) * sides * 3), 3);
  pos.setUsage(THREE.DynamicDrawUsage); geometry.setAttribute('position', pos);
  const idx = [];
  for (let i = 0; i < spans; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + (j + 1) % sides;
    idx.push(a, b, a + sides, b, b + sides, a + sides);
  }
  geometry.setIndex(idx);
  // Conservative bound contains every curved pose, including calm droop.
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(.28, 0, 0), 4.3);
  const fabric = new THREE.Mesh(geometry, M(0xff6a00, { metalness: 0, roughness: .86, side: THREE.DoubleSide }));
  fabric.name = 'wind-cone-fabric'; sock.add(fabric);
  const steel = M(0xb9c1c8, { metalness: .72, roughness: .43 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.45, .018, 6, sides), steel);
  ring.name = 'wind-cone-throat-ring'; ring.rotation.y = Math.PI / 2; ring.position.x = .28; sock.add(ring);
  // Stay connects the lower edge of the swivel hoop to the existing mast;
  // it leaves the throat itself unobstructed.
  const stay = new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, .28, 8), steel);
  stay.name = 'wind-cone-stay'; stay.rotation.z = Math.PI / 2; stay.position.set(.14, -.45, 0); sock.add(stay);
  sock.userData.windCone = { sides, spans, fabric, previous: null };
  poseEstateWindCone(sock, null, 0, true);
  return sock;
}

// JetCore.wind is FROM true north clockwise in radians (knots).
// When walking/no flight is active, use the simulator's standard illustrative
// westerly breeze, not a live observation or a navigational weather report.
export function poseEstateWindCone(sock, wind, t, quiet = false) {
  const u = sock.userData.windCone;
  const dir = Number.isFinite(wind?.dir) ? wind.dir : 1.5 * Math.PI;
  const kt = Number.isFinite(wind?.kt) ? THREE.MathUtils.clamp(wind.kt, 0, 75) : 8;
  sock.rotation.y = -dir - Math.PI / 2; // +X local runs downwind
  const extension = Math.min(1, kt / 15), wave = quiet || kt === 0 ? 0 : Math.sin((Number.isFinite(t) ? t : 0) * 2.2) * .065 * (1 - extension * .65);
  // Geometry update is skipped for unchanged/reduced-motion poses.
  if (u.previous && u.previous[0] === extension && u.previous[1] === wave) return;
  u.previous = [extension, wave];
  const { sides, spans, fabric } = u, g = fabric.geometry, p = g.attributes.position;
  let x = .28, y = 0;
  for (let i = 0; i <= spans; i++) {
    const f = i / spans, slope = (1 - extension) * 1.42 * f + wave * f * f;
    if (i) {
      const mid = (i - .5) / spans, a = (1 - extension) * 1.42 * mid + wave * mid * mid;
      x += (3.75 / spans) * Math.cos(a); y -= (3.75 / spans) * Math.sin(a);
    }
    const r = .45 + (.13 - .45) * f;
    for (let j = 0; j < sides; j++) {
      const a = j * 2 * Math.PI / sides;
      p.setXYZ(i * sides + j, x + Math.sin(slope) * r * Math.cos(a),
        y + Math.cos(slope) * r * Math.cos(a), r * Math.sin(a));
    }
  }
  p.needsUpdate = true; g.computeVertexNormals();
}

export function buildEstate(e, opts = {}) {
  const root = new THREE.Group(); root.name = 'estate-' + e.id;
  root.position.set(e.x, 0, e.z);
  const local = new THREE.Group(); root.add(local);
  const stoneM = M(0xd8cdb6, { roughness: 0.85 }), trimM = M(e.trim, { roughness: 0.25, metalness: 0.85 }), woodM = M(0x6b4a2b), whiteFence = M(0xf2efe8);
  if (!opts.low) pbr(stoneM, e.stone, [6, 2], { tint: e.stone === 'brick_red' ? 0xffffff : 0xf7f1e3, metalness: 0 });
  const animals = [], interact = [], slots = [];

  // ground: lawn with mower stripes, driveway, the fountain court
  const lawnTex = canvasTex(256, 256, (c, W, H) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#3f7a34' : '#4a8a3c'; c.fillRect(0, i * H / 8, W, H / 8); } }, [12, 12]);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(520, 420), new THREE.MeshStandardMaterial({ map: lawnTex, roughness: 0.95 })); lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, 0.03, 40); lawn.receiveShadow = true; local.add(lawn);
  const drive = M(0xcfc6b4, { roughness: 0.9 });
  const ring = new THREE.Mesh(new THREE.RingGeometry(14, 22, 40), drive); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.06, 40); local.add(ring);
  const lane = box(8, 0.05, 140, drive, 0, 0.06, 128); local.add(lane);
  const fount = new THREE.Group(); fount.position.set(0, 0, 40);
  fount.add(cyl(9, 9.4, 1.1, M(0xe9e4d8), 0, 0.55, 0, 40)); const water = cyl(8.5, 8.5, 0.12, M(0x2b6c8a, { roughness: 0.05, metalness: 0.4 }), 0, 1.05, 0, 40); fount.add(water);
  fount.add(cyl(0.7, 1.1, 4.5, M(0xe9e4d8), 0, 2.6, 0, 12)); fount.add(cyl(2.6, 1.6, 0.5, trimM, 0, 4.9, 0, 18));
  const jet = new THREE.Mesh(new THREE.ConeGeometry(0.5, 3, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xd7f2ff, transparent: true, opacity: 0.55, roughness: 0 })); jet.position.y = 6.6; fount.add(jet);
  local.add(fount);

  const mansion = buildMansion(e, stoneM, trimM); local.add(mansion);
  // pool and deck behind
  local.add(box(30, 0.2, 16, M(0xe9e4d8), 0, 0.1, -24)); local.add(box(24, 0.15, 10, M(0x1d8fc4, { roughness: 0.05, metalness: 0.2 }), 0, 0.22, -24));
  for (const x of [-9, -5, 5, 9]) local.add(box(0.9, 0.35, 2.2, M(0xffffff), x, 0.5, -17.5));
  // hedges and trees
  for (let x = -60; x <= 60; x += 4) { if (Math.abs(x) < 8) continue; local.add(box(3.6, 1.4, 1.6, M(0x2a5524, { roughness: 1 }), x, 0.7, 62)); }
  for (let i = 0; i < 30; i++) tree(local, (i % 2 ? 1 : -1) * rnd(180, 250), rnd(-150, 240), rnd(0.8, 1.4));
  for (let z = 70; z < 196; z += 14) { tree(local, -10, z, 1); tree(local, 10, z, 1); }
  // gate + estate sign on the lane
  for (const s of [-1, 1]) { local.add(box(1.6, 5, 1.6, stoneM, 7 * s, 2.5, 198)); local.add(cyl(0.6, 0.2, 0.8, trimM, 7 * s, 5.4, 198, 10)); }
  const gs = sign(`${e.estate} · ${e.city.toUpperCase()}`, 14, 1.8, '#0b0b10', e.accent); gs.position.set(0, 6.4, 198.1); local.add(gs);
  for (const [x, z, yaw, w, up, k] of [[-27, 199, 0, 9, 2.6, 0], [24, 112, Math.PI, 4.4, 1.6, 3]]) { const ad = campaignSign({ kind: 'board', w, up, k, both: true }); ad.position.set(x, 0, z); ad.rotation.y = yaw; local.add(ad); } // campaign signs: by the gate, and facing the house

  // garage (west)
  const garage = buildGarage(e, stoneM, trimM, slots); garage.position.set(-78, 0, 20); local.add(garage);
  slots.forEach((s, i) => {
    const v = s.model ? buildAero(s.model) : s.veh === 'bike' ? buildBike([0xb02222, 0x111111][i % 2]) : createProceduralMuscleCar({ paintColor: [0x101418, 0x6b1d1d, 0xd9dbe0, 0x2b3a55][i % 4] }).root;
    v.position.set(-78 + s.x, 0.02, 20 + s.z); v.rotation.y = 0; local.add(v);
    interact.push({ kind: 'garage', veh: s.veh, model: s.model || undefined, label: s.model ? `Take the ${AERO[s.model].name} into` : s.veh === 'bike' ? 'Take the bike into' : 'Take the car into', x: -78 + s.x, z: 20 + s.z + 2.5, r: 3.2, color: s.model ? AERO[s.model].color : [0x101418, 0x6b1d1d, 0xd9dbe0, 0x2b3a55][i % 4] });
  });

  // stable + paddock with horses (east)
  const stable = new THREE.Group(); stable.position.set(90, 0, 6);
  stable.add(box(26, 6, 10, M(0x7a2e22, { roughness: 0.8 }), 0, 3, 0)); stable.add(box(27, 0.5, 11, M(0xf2efe8), 0, 6.2, 0));
  const sroof = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 8, 4, 4), M(0x2f3338)); sroof.rotation.y = Math.PI / 4; sroof.scale.set(2.3, 1, 0.9); sroof.position.y = 8.3; stable.add(sroof);
  const cupola = box(2, 2, 2, M(0xf2efe8), 0, 11, 0); stable.add(cupola); { const cap = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.6, 4), M(0x2f3338)); cap.position.set(0, 12.8, 0); stable.add(cap); }
  for (let i = 0; i < 5; i++) { stable.add(box(3, 3.2, 0.3, M(0x1d130c), -10 + i * 5, 1.9, 5.05)); stable.add(box(3.1, 0.2, 0.32, M(0xf2efe8), -10 + i * 5, 2.3, 5.1)); }
  local.add(stable);
  // Photoreal stable + gate boards (spec 10 follow-on). Fail-safe, decoration only: placeholder
  // panels until each photo texture lands, ?photo=off disables, nothing here touches world state.
  try {
    if (new URLSearchParams(location.search).get('photo') !== 'off') {
      const panel = (mod, w, h, x, y, z, parent) => {
        const mt = new THREE.MeshStandardMaterial({ color: 0x14100c, roughness: 0.6 });
        const ms = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mt); ms.position.set(x, y, z); parent.add(ms);
        import(mod).then((m) => { if (typeof m.default === 'string') new THREE.TextureLoader().load(m.default, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; mt.map = t; mt.color.set(0xffffff); mt.needsUpdate = true; }); }).catch(() => {});
      };
      panel('./photo-stallion.js', 5.6, 3.15, -6.5, 4.55, 5.09, stable);
      panel('./photo-clydesdales.js', 5.6, 3.15, 6.5, 4.55, 5.09, stable);
      panel('./photo-estate.js', 16, 9, 27, 4.6, 198.1, local);
    }
  } catch { /* decoration only */ }
  fenceRect(local, 70, 16, 150, 90, whiteFence);
  // the stable's horses: fast ones and the Quarter Horse in the paddock, the Clydesdales by the barn, the pets on the lawn
  const horses = [];
  STABLE.forEach((breed, i) => {
    const h = buildHorseBreed(breed), role = BREEDS[breed].role;
    const bounds = role === 'pet' ? [-40, 40, 50, 120] : role === 'pull' ? [72, 104, 18, 34] : [75, 145, 22, 85];
    h.position.set(rnd(bounds[0], bounds[1]), 0, rnd(bounds[2], bounds[3])); h.rotation.y = rnd(0, 6); h.userData.seed = i; h.userData.home = bounds;
    animals.push({ mesh: h, bounds }); horses.push(h); local.add(h);
  });
  interact.push({ kind: 'stable', label: 'Open the stable — horses, pets and missions', x: 90, z: 14, r: 7 });
  interact.push({ kind: 'horse', label: 'Ride the nearest horse', x: 110, z: 16, r: 6 });

  // chicken coop + run (south-west)
  const coop = new THREE.Group(); coop.position.set(-120, 0, 95);
  coop.add(box(6, 3, 4, M(0xb33a2a), 0, 2, 0)); coop.add(box(6.4, 0.3, 4.4, M(0xf2efe8), 0, 3.6, 0));
  const croof = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 4.4, 2, 4), M(0x3a3f45)); croof.rotation.y = Math.PI / 4; croof.scale.set(1.05, 1, 0.75); croof.position.y = 4.7; coop.add(croof);
  for (const [x, z] of [[-2.6, -1.6], [2.6, -1.6], [-2.6, 1.6], [2.6, 1.6]]) coop.add(box(0.25, 0.6, 0.25, woodM, x, 0.3, z));
  const ramp = box(0.8, 0.08, 2.4, woodM, 0, 0.6, 3); ramp.rotation.x = 0.45; coop.add(ramp);
  local.add(coop);
  fenceRect(local, -140, 85, -98, 125, woodM);
  for (let i = 0; i < 12; i++) { const c = buildChicken(); c.position.set(rnd(-136, -102), 0, rnd(100, 122)); c.userData.seed = i; animals.push({ mesh: c, bounds: [-137, -101, 99, 123] }); local.add(c); }
  interact.push({ kind: 'chickens', label: 'Collect eggs', x: -118, z: 126, r: 6 });

  // sheep pasture (south-east)
  fenceRect(local, 60, 110, 170, 185, whiteFence);
  const shed = box(8, 3.4, 5, M(0x7a2e22), 160, 1.7, 118); local.add(shed);
  for (let i = 0; i < 14; i++) { const s = buildSheep(); s.position.set(rnd(68, 162), 0, rnd(118, 180)); s.rotation.y = rnd(0, 6); s.userData.seed = i; animals.push({ mesh: s, bounds: [66, 164, 116, 182] }); local.add(s); }
  interact.push({ kind: 'sheep', label: 'Check on the flock', x: 115, z: 108, r: 7 });

  // the airstrip, north of the house: 1,200 m × 30 m, numbers, centreline, edge lights
  const rw = runwayOf(e), rz = rw.z - e.z;
  const rwyTex = canvasTex(256, 4096, (c, W, H) => {
    c.fillStyle = '#2a2c30'; c.fillRect(0, 0, W, H); c.fillStyle = '#f2f2f2';
    for (let y = 300; y < H - 300; y += 120) c.fillRect(W / 2 - 3, y, 6, 60);              // centreline
    for (const y0 of [16, H - 176]) for (let k = 0; k < 8; k++) c.fillRect(18 + k * 28, y0, 14, 160); // piano keys
    c.fillRect(6, 0, 4, H); c.fillRect(W - 10, 0, 4, H);
    c.font = 'bold 120px Arial'; c.textAlign = 'center';
    c.save(); c.translate(W / 2, 230); c.rotate(Math.PI); c.fillText(rw.ident, 0, 0); c.restore();
    c.fillText(rw.recip, W / 2, H - 230 + 90);
  });
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(30, 1200), new THREE.MeshStandardMaterial({ map: rwyTex, roughness: 0.9 }));
  strip.rotation.x = -Math.PI / 2; strip.rotation.z = -(rw.heading - Math.PI / 2) + Math.PI / 2; strip.position.set(0, 0.07, rz); strip.receiveShadow = true; local.add(strip);
  const fxr = Math.sin(rw.heading), fzr = -Math.cos(rw.heading);
  const edgeM = new THREE.MeshBasicMaterial({ color: 0xfff2cc }), endG = new THREE.MeshBasicMaterial({ color: 0x22ff66 }), endR = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  const lightGeo = new THREE.SphereGeometry(0.28, 6, 4);
  const edges = new THREE.InstancedMesh(lightGeo, edgeM, 2 * 21); let k = 0; const m4 = new THREE.Matrix4();
  for (let i = 0; i <= 20; i++) for (const sd of [-1, 1]) { const a = -600 + i * 60; m4.makeTranslation(fxr * a + (-fzr) * 16 * sd, 0.4, rz + fzr * a + fxr * 16 * sd); edges.setMatrixAt(k++, m4); }
  local.add(edges);
  for (let i = -6; i <= 6; i++) for (const [a, mat] of [[-603, endG], [603, endR]]) { const l = new THREE.Mesh(lightGeo, mat); l.position.set(fxr * a + (-fzr) * i * 2.4, 0.4, rz + fzr * a + fxr * i * 2.4); local.add(l); }
  // taxiway + apron + hangar east of the strip's midpoint
  const apron = box(120, 0.05, 56, M(0x34373c, { roughness: 0.9 }), 130, 0.05, rz + 50); local.add(apron);
  local.add(box(14, 0.05, 40, M(0x34373c, { roughness: 0.9 }), 120, 0.05, rz + 15));
  const hangar = new THREE.Group(); hangar.position.set(120, 0, rz + 78);
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 30, 24, 1, false, 0, Math.PI), M(0x9aa1a9, { metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide }));
  arch.rotation.z = Math.PI / 2; arch.rotation.y = Math.PI / 2; arch.position.y = 0; hangar.add(arch);
  hangar.add(box(26, 0.3, 30, M(0x2a2d32), 0, 0.15, 0));
  const hs = sign(`${e.estate} · PRIVATE`, 12, 1.6, '#0b0b10', e.accent); hs.position.set(0, 10.5, -15.2); hs.rotation.y = Math.PI; hangar.add(hs);
  // rotating airport beacon (green-white = civil land airport)
  const tower = cyl(0.35, 0.5, 14, M(0xdddddd, { metalness: 0.5 }), 16, 7, 0, 8); hangar.add(tower);
  const beacon = new THREE.Group(); beacon.position.set(16, 14.6, 0);
  const bg = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.9, 10), new THREE.MeshBasicMaterial({ color: 0x22ff66 })); bg.rotation.z = Math.PI / 2; bg.position.x = 0.5; beacon.add(bg);
  const bw = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.9, 10), new THREE.MeshBasicMaterial({ color: 0xffffff })); bw.rotation.z = Math.PI / 2; bw.position.x = -0.5; beacon.add(bw);
  hangar.add(beacon); local.add(hangar);
  // windsock
  const pole = cyl(0.1, 0.12, 7, M(0xdddddd), 60, 3.5, rz + 36, 6); local.add(pole);
  const quietWind = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const mobileWind = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const quality = new URLSearchParams(typeof location !== 'undefined' ? location.search : '').get('quality');
  const sock = buildEstateWindCone({ low: mobileWind || quality === 'low', high: quality === 'high' || quality === 'ultra' });
  sock.position.set(60, 6.55, rz + 36); local.add(sock);
  // the jet parks on the apron, nose to the taxiway
  // the fleet: every aircraft in the hangar parked on the apron, nose to the taxiway
  const FLEET = ['sj50', 'skylark', 'mule', 'redtail', 'longbow'], fleet = [];
  FLEET.forEach((id, i) => {
    const x = 84 + i * 21 + (id === 'longbow' ? 6 : 0), z = rz + 62, m = buildAircraft(id); m.position.set(x, 0, z); local.add(m);
    fleet.push({ id, mesh: m, x: e.x + x, z: e.z + z });
    interact.push({ kind: 'plane', plane: id, label: 'Fly', x, z: z + (id === 'longbow' ? 10 : 6), r: 6 });
  });
  const parking = { x: e.x + 120, z: e.z + rz + 40, heading: 0 };
  interact.push({ kind: 'jet', label: 'Open the hangar — choose an aircraft', x: 120, z: rz + 92, r: 10 });

  // simple walk blockers (local rects: x0, z0, x1, z1)
  const blocks = [[-37, -9, 37, 10], [-11, 10, 11, 15], [-95, 14, -61, 26], [77, 1, 103, 11], [-123, 93, -117, 97], [156, 115, 164, 121]];
  const fountR = 9.6;
  return {
    horses, fleet, blocks, fountR, root, e, animals, interact, runway: rw, parking, beacon, sock, fountainJet: jet,
    spawn: { x: e.x, z: e.z + 75, yaw: Math.PI },
    tick(dt, t, wind) {
      for (const a of animals) animateAnimal(a.mesh, dt, t, a.bounds);
      beacon.rotation.y = t * 2.4; poseEstateWindCone(sock, wind, t, !!quietWind?.matches); jet.scale.y = 1 + Math.sin(t * 6) * 0.06;
    },
  };
}

/* ---------------- Missouri from the air: farmland, rivers, the interstate, the cities ---------------- */
function ribbon(points, width, mat, y) {
  const pos = [], idx = [];
  const P = points.map(([lon, lat]) => geo(lon, lat));
  P.forEach((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, n = Math.hypot(dx, dz) || 1, nx = -dz / n, nz = dx / n;
    pos.push(p.x + nx * width / 2, y, p.z + nz * width / 2, p.x - nx * width / 2, y, p.z - nz * width / 2);
    if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}
export function buildMissouri(scene, opts = {}) {
  // Fallback ground for the whole state (true scale); real aerial imagery streams on top of it (geo-tiles.js).
  const farm = canvasTex(1024, 1024, (c, W, H) => {
    const cols = ['#5d7d3a', '#6f8a44', '#8a8a4a', '#a39a5c', '#4f6e34', '#7a9150', '#93884e', '#5b7a42'];
    for (let y = 0; y < H; y += 64) for (let x = 0; x < W; x += 64) { c.fillStyle = cols[(x * 7 + y * 13 + (x * y) % 5) % cols.length]; c.fillRect(x, y, 64, 64); c.fillStyle = 'rgba(0,0,0,.05)'; for (let r = 0; r < 64; r += 4) c.fillRect(x, y + r, 64, 1); }
    c.strokeStyle = 'rgba(40,40,30,.35)'; c.lineWidth = 2; for (let i = 0; i <= W; i += 64) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, H); c.moveTo(0, i); c.lineTo(W, i); c.stroke(); }
  }, [1400, 800]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900000, 520000), new THREE.MeshStandardMaterial({ map: farm, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, opts.terrain ? -420 : -0.6, 0); ground.receiveShadow = true; scene.add(ground); // under the real terrain when it's on
  const waterM = new THREE.MeshStandardMaterial({ color: 0x3c6a7e, roughness: 0.15, metalness: 0.3 });
  const ribbons = [ribbon(MISSOURI_RIVER, 300, waterM, -0.5), ribbon(MISSISSIPPI, 700, waterM, -0.48), ribbon(I70, 40, new THREE.MeshStandardMaterial({ color: 0x55575c, roughness: 0.9 }), -0.46)];
  scene.add(...ribbons);
  const towers = [], anchors = [];
  // downtown towers at the real downtowns (the imagery underneath shows the real streets)
  const towerM = new THREE.MeshStandardMaterial({ color: 0x8d939b, roughness: 0.6, metalness: 0.2, emissive: 0x332a18, emissiveIntensity: 0.25 });
  for (const c of CITIES) {
    const p = geo(c.lon, c.lat), n = Math.round(70 * c.size), inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), towerM, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3();
    const items = [];
    for (let i = 0; i < n; i++) {
      const r = Math.pow(Math.random(), 1.4) * 900 * Math.sqrt(c.size), a = Math.random() * Math.PI * 2, h = (15 + Math.random() * 35) * (r < 350 * c.size ? 1 + 5 * c.size * Math.random() : 1);
      const it = { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r, h, sx: 22 + Math.random() * 30, sz: 22 + Math.random() * 30 }; items.push(it);
      v.set(it.x, h / 2, it.z); sc.set(it.sx, h, it.sz); m4.compose(v, q, sc); inst.setMatrixAt(i, m4);
    }
    inst.castShadow = true; scene.add(inst); towers.push({ inst, items, city: c.id });
  }
  // real landmarks at their real GPS
  const L = Object.fromEntries(LANDMARKS.map((l) => [l.id, geo(l.lon, l.lat)]));
  const arch = new THREE.Mesh(archGeometry().geometry, new THREE.MeshStandardMaterial({ color: 0xdfe6ee, metalness: 1, roughness: 0.18 })); arch.position.set(L.arch.x, 0, L.arch.z); scene.add(arch); anchors.push(arch);
  const dome = new THREE.Group(); dome.position.set(L.capitol.x, 0, L.capitol.z);
  dome.add(box(133, 27, 61, M(0xe8e2d0), 0, 13.5, 0)); dome.add(cyl(18, 20, 22, M(0xe8e2d0), 0, 38, 0, 24));
  const d = new THREE.Mesh(new THREE.SphereGeometry(19, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(0xe8e2d0)); d.position.y = 49; dome.add(d); dome.add(cyl(2, 3, 12, M(0xe8e2d0), 0, 72, 0, 10)); scene.add(dome); anchors.push(dome);
  for (const id of ['columns']) { const g = new THREE.Group(); g.position.set(L[id].x, 0, L[id].z); for (let i = 0; i < 6; i++) g.add(cyl(0.8, 0.9, 13, M(0xe9e4d8), (i % 3 - 1) * 7, 6.5, (i < 3 ? -1 : 1) * 4, 12)); scene.add(g); anchors.push(g); }
  /** Seat everything on the real terrain (call when elevation arrives). */
  function reground(terrain) {
    if (terrain.tiles.size) ribbons.forEach((r) => { r.visible = false; }); // the imagery shows the real rivers and highway
    for (const o of anchors) o.position.y = terrain.height(o.position.x, o.position.z);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    for (const t of towers) { t.items.forEach((it, i) => { v.set(it.x, terrain.height(it.x, it.z) + it.h / 2, it.z); sc.set(it.sx, it.h, it.sz); m4.compose(v, q, sc); t.inst.setMatrixAt(i, m4); }); t.inst.instanceMatrix.needsUpdate = true; t.inst.computeBoundingSphere(); }
  }
  /**
   * The real Kansas City under your wings: every building outline the federal inventory has, standing on the terrain.
   * Downtown loads from far off (and replaces our stand-in towers); the squares near you follow the aircraft.
   */
  let real = null;
  function overKC(terrain, x, z, agl, low) {
    const hall = geo(-94.5783, 39.0998), far = Math.hypot(x - hall.x, z - hall.z), kc = towers.find((t) => t.city === 'kc');
    if (!real) {
      if (far > 22000) return;
      const g = { toMeters: (lat, lon) => geo(lon, lat), toLatLon: toLonLat }, mats = kcMaterials({ value: 0 }), y0 = (t) => terrain.height(t.origin.x, t.origin.z), home = { c: 41, r: 69 }; // the square City Hall is in
      const inHome = (c, r) => Math.abs(c - home.c) <= 1 && Math.abs(r - home.r) <= 1;
      const opts = (more) => ({ materials: mats, detail: false, prepare: async (t) => { t.streets = []; t.height = (a, b) => terrain.height(a, b); t.y0 = y0(t); }, ...more });
      real = { y0, ver: terrain.version, down: new LiveCity(scene, g, opts({ ring: 1 })), near: new LiveCity(scene, g, opts({ ring: low ? 1 : 3, skip: inHome })), at: hall };
    }
    real.down.update(real.at.x, real.at.z); if (agl < 1800 && far < 26000) real.near.update(x, z);
    real.near.group.visible = agl < 2600; if (kc) kc.inst.visible = real.down.count.buildings < 150;
    if (real.ver !== terrain.version) { real.ver = terrain.version; for (const city of [real.down, real.near]) for (const e of city.live.values()) if (e.group) e.group.position.y = real.y0(e.tile) - e.tile.y0; } // finer hills arrived
  }
  return { ground, farm, reground, overKC, get real() { return real; } };
}
