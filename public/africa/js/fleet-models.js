// The Africa fleet's finished models: jeep, bush plane and helicopter.
// The simple built-in craft are made first, so a slow or failed download never holds the game up; the
// finished bodies take their place when they arrive. Seats, physics bodies and colliders are not touched.
import * as THREE from 'https://esm.sh/three@0.170.0';
import { GLTFLoader } from 'https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'https://esm.sh/three@0.170.0/examples/jsm/libs/meshopt_decoder.module.js';

const PHONE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const RANGE = PHONE ? [0, 5, 30] : [0, 18, 70]; // metres at which the lighter versions take over

// Surface look-up: one column per material, clean at the bottom row and caked in dust at the top.
// Columns follow MAT in tools/africa-fleet/kit.mjs. Each: roughness, metalness, clearcoat.
const SURFACE = [[0.42, 0, 1], [0.82, 0, 0], [0.36, 0.95, 0], [0.34, 0.9, 0], [0.5, 0.55, 0], [0.62, 0, 0], [0.9, 0, 0], [0.08, 1, 0], [0.8, 0, 0], [0.16, 0, 0.6], [0.58, 0, 0], [0.6, 0.8, 0]];
function surfaceTexture() {
  const H = 32, px = new Uint8Array(16 * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < 16; x++) { const [r, m, c] = SURFACE[x] || SURFACE[1], d = y / (H - 1), o = (y * 16 + x) * 4; px[o] = 255 * c * Math.max(0, 1 - d * 1.6); px[o + 1] = 255 * (r + (0.95 - r) * Math.pow(d, 0.7)); px[o + 2] = 255 * m * (1 - d * 0.85); px[o + 3] = 255; }
  const t = new THREE.DataTexture(px, 16, H); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
/** Savanna sky and ground for paint, glass and metal to reflect. Drawn here, so there is nothing to download. */
function reflections() {
  const W = 256, H = 128, px = new Uint16Array(W * H * 4), h = THREE.DataUtils.toHalfFloat, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), sun = new THREE.Vector3(0.45, 0.62, 0.35).normalize(), d = new THREE.Vector3();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = (y + 0.5) / H, lat = (v - 0.5) * Math.PI, lon = ((x + 0.5) / W - 0.5) * Math.PI * 2; d.set(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon));
    let c; if (d.y >= 0) { c = mix([0.95, 0.86, 0.72], [0.16, 0.34, 0.68], Math.pow(Math.min(1, d.y * 1.5), 0.55)); const cl = Math.sin(lon * 5 + Math.sin(d.y * 17) * 1.4) * Math.sin(lon * 2.3 + 1) * Math.sin(d.y * 21 + lon); if (d.y > 0.08) c = mix(c, [1.25, 1.2, 1.12], Math.min(0.75, Math.max(0, cl - 0.15) * 1.6)); const s = Math.max(0, d.dot(sun)); c = c.map((q, i) => q + [1, 0.9, 0.72][i] * (Math.pow(s, 24) * 0.9 + Math.pow(s, 900) * 42)); const ridge = 0.035 + 0.02 * Math.sin(lon * 7) + 0.012 * Math.sin(lon * 23); if (d.y < ridge) c = [0.16, 0.15, 0.11]; }
    else c = mix([0.34, 0.26, 0.15], [0.17, 0.12, 0.065], Math.min(1, -d.y * 2));
    const o = (y * W + x) * 4; px[o] = h(c[0]); px[o + 1] = h(c[1]); px[o + 2] = h(c[2]); px[o + 3] = h(1);
  }
  const t = new THREE.DataTexture(px, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.LinearSRGBColorSpace; t.needsUpdate = true; return t;
}
function weave() {
  const px = new Uint8Array(64 * 64 * 4); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const over = ((x >> 2) + (y >> 2)) & 1, v = 120 + 90 * (over ? Math.sin((x % 4 + 0.5) / 4 * Math.PI) : Math.sin((y % 4 + 0.5) / 4 * Math.PI)), o = (y * 64 + x) * 4; px[o] = px[o + 1] = px[o + 2] = v; px[o + 3] = 255; }
  const t = new THREE.DataTexture(px, 64, 64); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

let kit = null, light = 1;
function materials() {
  if (kit) return kit;
  const surf = surfaceTexture(), env = reflections(), marks = new THREE.TextureLoader().load(new URL('./fleet/fleet-marks.png', import.meta.url).href);
  marks.colorSpace = THREE.SRGBColorSpace; marks.anisotropy = 4;
  const body = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.07, roughnessMap: surf, metalnessMap: surf, clearcoatMap: surf, envMap: env });
  const fabric = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, bumpMap: weave(), bumpScale: 0.6, envMap: env });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x1c2a2c, transparent: true, opacity: 0.1, roughness: 0.03, metalness: 0, specularIntensity: 1, ior: 1.52, envMap: env, side: THREE.DoubleSide, depthWrite: false });
  const head = new THREE.MeshStandardMaterial({ color: 0xf4f6f6, roughness: 0.06, metalness: 0.25, emissive: 0xffe2b0, emissiveIntensity: 0.15, envMap: env });
  const tail = new THREE.MeshStandardMaterial({ color: 0x8c0906, roughness: 0.14, emissive: 0xff1405, emissiveIntensity: 0.08, envMap: env });
  const decal = new THREE.MeshStandardMaterial({ map: marks, transparent: true, alphaTest: 0.06, roughness: 0.5, envMap: env, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false });
  // Propeller and rotor blur: a soft ring, brightest at the painted tips.
  const blur = (tip) => { const px = new Uint8Array(128 * 4); for (let i = 0; i < 128; i++) { const t = i / 127, edge = t > 0.955; px.set([...(edge ? tip : [26, 27, 29]), t > 0.995 ? 0 : 255 * (edge ? 1 : 0.55 - 0.3 * t)], i * 4); } const x = new THREE.DataTexture(px, 128, 1); x.colorSpace = THREE.SRGBColorSpace; x.magFilter = x.minFilter = THREE.LinearFilter; x.needsUpdate = true; return new THREE.MeshBasicMaterial({ map: x, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }); };
  kit = { body, fabric, glass, head, tail, decal, blur }; setFleetDaylight(light); return kit;
}
/** 0 = night, 1 = full day. Reflections fade with the sun and the lamps come up. */
export function setFleetDaylight(day, rain = false) {
  light = day; if (!kit) return; const e = (0.05 + 0.95 * day) * (rain ? 0.55 : 1), night = day < 0.28 ? 1 : 0;
  kit.body.envMapIntensity = e * 0.9; kit.fabric.envMapIntensity = e * 0.45; kit.glass.envMapIntensity = e * 1.1; kit.head.envMapIntensity = e * 1.3; kit.tail.envMapIntensity = e; kit.decal.envMapIntensity = e * 0.5;
  kit.head.emissiveIntensity = night ? 4.5 : 0.15; kit.tail.emissiveIntensity = night ? 2.2 : 0.08;
}

const files = {};
const load = (kind) => files[kind] ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(new URL(`./fleet/${kind}.glb`, import.meta.url).href).then((g) => {
  const parts = {}; g.scene.traverse((o) => { if (!o.isMesh) return; const [part, group, level] = o.name.split('__'); if (level === undefined) return; o.updateWorldMatrix(true, false); ((parts[part] ??= [[], [], []])[+level]).push({ group, geometry: o.geometry, matrix: o.matrixWorld.clone() }); }); if (!Object.keys(parts).length) throw Error(kind + ' model is empty'); return parts; });

function assemble(levels) {
  const M = materials(), lod = new THREE.LOD(); let any = null;
  levels.forEach((items, i) => { const g = new THREE.Group(); for (const { group, geometry, matrix } of items) { const m = new THREE.Mesh(geometry, M[group]); m.applyMatrix4(matrix); m.castShadow = group !== 'glass' && group !== 'decal'; m.receiveShadow = group !== 'glass'; if (group === 'glass') m.renderOrder = 2; if (group === 'decal') m.renderOrder = 1; g.add(m); } if (items.length) { lod.addLevel(g, RANGE[i], 0.08); any = g; } });
  return any ? lod : null;
}
const clearMeshes = (o) => { for (const c of [...o.children]) if (c.isMesh || c.isGroup) o.remove(c); };

/** Give a craft its finished body. Resolves true when dressed, false when it stays as built. */
export async function dressCraft(craft) {
  const kind = craft.category.toLowerCase(), { mesh } = craft, old = mesh.children.filter((c) => c.isMesh || c.isGroup), first = old[0];
  let parts; try { parts = await load(kind); } catch (e) { delete files[kind]; console.warn('[Africa] the finished ' + kind + ' did not load, keeping the built-in one:', e && e.message); return false; }
  if (first && first.parent !== mesh) return false; // somebody swapped in their own model meanwhile
  const spinning = [craft.propeller, craft.mainRotor, craft.tailRotor, ...(craft.wheels || [])].filter(Boolean);
  for (const c of old) if (!spinning.includes(c) && c !== craft.rotorDisc) mesh.remove(c);
  const body = assemble(parts.body); mesh.add(body);
  const hang = (name, parent, x = 0, y = 0, z = 0) => { const a = parts[name] && assemble(parts[name]); if (!a) return null; a.position.set(x, y, z); parent.add(a); return a; };
  const steer = [], surf = {};
  if (craft.wheels) craft.wheels.forEach((w, i) => { clearMeshes(w); const a = assemble(parts.wheel); if (w.position.x < 0) a.rotation.y = Math.PI; w.add(a); if (i < 2) { const pivot = new THREE.Group(); pivot.position.copy(w.position); w.position.set(0, 0, 0); mesh.add(pivot); pivot.add(w); steer.push(pivot); } });
  if (craft.propeller) { clearMeshes(craft.propeller); hang('propeller', craft.propeller); const d = new THREE.Mesh(new THREE.RingGeometry(0.12, 1.09, 48, 1), materials().blur([214, 170, 40])); ringUV(d.geometry, 1.09); d.position.copy(craft.propeller.position); d.renderOrder = 3; mesh.add(d); craft.propDisc = d; }
  if (craft.mainRotor) { clearMeshes(craft.mainRotor); hang('rotor', craft.mainRotor); const d = craft.rotorDisc; d.geometry = new THREE.RingGeometry(0.3, 4.66, 64, 1); ringUV(d.geometry, 4.66); d.geometry.rotateX(-Math.PI / 2); d.material = materials().blur([214, 170, 40]); d.renderOrder = 3; }
  if (craft.tailRotor) { clearMeshes(craft.tailRotor); hang('tailrotor', craft.tailRotor); }
  for (const n of ['aileronL', 'aileronR', 'elevator', 'rudder']) if (parts[n]) { const h = HINGE[n]; surf[n] = hang(n, mesh, ...h.at); surf[n].rotation.order = 'ZYX'; }
  drive(craft, body, steer, surf); mesh.userData.finished = craft.category; return true;
}
// Hinge lines, as modelled in tools/africa-fleet/plane.mjs. L is the pilot's left, which is +x.
// The ranger at the controls: one figure, moved to whichever seat is taken. Offsets put him on the cushion.
const SEATED = { JEEP: ['wheel', 0.015, -0.03], PLANE: ['yoke', -0.11, -0.01], HELI: ['stick', -0.01, 0] }, crew = {}; let crewAsked = false, sitting = null;
/** Seat the ranger in this socket (or nobody, when it is null). Returns false until he is ready, so the caller can show its own figure. */
export function seatRanger(socket, visible = true) {
  if (sitting && sitting.parent !== socket) { sitting.removeFromParent(); sitting = null; }
  const spot = socket && socket.parent && SEATED[socket.parent.userData.finished]; if (!spot) return false;
  if (!crewAsked) { crewAsked = true; load('crew').then((p) => { for (const k of Object.keys(p)) crew[k] = assemble(p[k]); }).catch((e) => console.warn('[Africa] the seated ranger did not load:', e && e.message)); }
  const who = crew[spot[0]]; if (!who) return false; if (who.parent !== socket) { socket.add(who); who.position.set(0, spot[1], spot[2]); sitting = who; } who.visible = visible; return true;
}
const HINGE = { aileronL: { at: [0, 2.13, -0.02] }, aileronR: { at: [0, 2.13, -0.02] }, elevator: { at: [0, 1.52, -2.92] }, rudder: { at: [0, 1.5, -2.95] } };
function ringUV(g, r) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, Math.hypot(p.getX(i), p.getY(i)) / r, 0.5); }

// Steering, control surfaces and blur follow how the body is really moving, so every way of driving works,
// co-op passengers included. Runs just before the craft is drawn and costs nothing when it is out of sight.
function drive(craft, body, steer, surf) {
  let then = performance.now(); const q = new THREE.Quaternion(), w = new THREE.Vector3(), v = new THREE.Vector3(), s = { steer: 0, roll: 0, pitch: 0, yaw: 0 };
  const step = () => {
    const now = performance.now(), dt = Math.min(0.1, (now - then) / 1000); if (dt < 0.004) return; then = now;
    const b = craft.rigidBody; if (!b || !b.angvel) return; const r = b.rotation(), a = b.angvel(), l = b.linvel(); q.set(r.x, r.y, r.z, r.w).invert(); w.set(a.x, a.y, a.z).applyQuaternion(q); v.set(l.x, l.y, l.z).applyQuaternion(q);
    const k = 1 - Math.exp(-9 * dt), to = (n, t, m) => { s[n] += (Math.max(-m, Math.min(m, t)) - s[n]) * k; return s[n]; };
    if (steer.length) { const dir = Math.abs(v.z) > 0.6 ? Math.sign(v.z) : 1, t = to('steer', Math.atan2(w.y * 2.7, Math.max(2.2, Math.abs(v.z))) * dir, 0.55); for (const p of steer) p.rotation.y = t; }
    if (surf.rudder) { const roll = to('roll', w.z * 0.7, 0.38), pitch = to('pitch', w.x * 0.9, 0.4), yaw = to('yaw', w.y * 0.8, 0.4); surf.aileronL.rotation.x = -roll; surf.aileronR.rotation.x = roll; surf.elevator.rotation.x = -pitch; surf.rudder.rotation.y = -yaw; }
    if (craft.propDisc) { const t = Math.min(1, (craft.throttle || 0) * 1.6); craft.propDisc.material.opacity = t * 0.5; craft.propDisc.rotation.z = craft.propeller.rotation.z; }
  };
  body.traverse((o) => { if (o.isMesh) o.onBeforeRender = step; });
}
