/* Shared vehicle models for the Blueback road games (Paseo, She Devil): coupe, fastback, suv, bike, semi, bus,
 * pickup, boat, plane, plus the space-program garage (aero-vehicles.js) by model name. Each returns a THREE.Group facing +z with userData { L, W, seat, driver, lights, kind }. */
import { dress } from './bb-campaign.js';
import * as THREE from './three.module.js';
import { buildAero, aeroModel } from './aero-vehicles.js';
let skins = 0; // buses and trailers take turns with the campaign banners
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const box = (g, w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
const cyl = (g, r0, r1, h, m, x, y, z, seg = 16) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); c.position.set(x, y, z); c.castShadow = true; g.add(c); return c; };
export function makeVehicle(kind, color = 0x888888, trim = 0xd4a54a) {
  if (aeroModel(kind)) return buildAero(kind, color === 0x888888 ? undefined : color);
  const g = new THREE.Group(), paint = M(color, { metalness: 0.7, roughness: 0.28 }), glass = M(0x0b1220, { metalness: 0.5, roughness: 0.1 }), tire = M(0x111111, { roughness: 0.9 });
  const lights = []; const head = () => new THREE.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xfff6dc, emissiveIntensity: 0.2 }), tail = () => new THREE.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xff2020, emissiveIntensity: 0.2 });
  const wheel = (x, z, r = 0.36, w = 0.28) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 16), tire); m.rotation.z = Math.PI / 2; m.position.set(x, r, z); m.castShadow = true; g.add(m); return m; };
  let L = 4.6, W = 1.85, seat = new THREE.Vector3(0.42, 0.55, -0.1), driver = new THREE.Vector3(-0.42, 0.55, -0.1);
  if (kind === 'bike') {
    L = 2.2; W = 0.8; box(g, 0.34, 0.5, 1.5, paint, 0, 0.8, 0); box(g, 0.4, 0.3, 0.7, M(0x111111), 0, 1.1, -0.35); cyl(g, 0.03, 0.03, 0.9, M(0xc0c6cc, { metalness: 0.9 }), 0, 1.15, 0.75, 6).rotation.z = Math.PI / 2; wheel(0, 0.85, 0.34, 0.14); wheel(0, -0.8, 0.34, 0.16);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.05), head()); h.position.set(0, 1.0, 0.95); g.add(h); lights.push(h); const t = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.05), tail()); t.position.set(0, 1.05, -0.95); g.add(t); lights.push(t);
    driver = new THREE.Vector3(0, 0.62, 0.05); seat = new THREE.Vector3(0, 0.72, -0.55);
  } else if (kind === 'semi' || kind === 'bus') {
    if (kind === 'semi') { L = 17; W = 2.6; box(g, 2.5, 2.8, 3.2, paint, 0, 2.0, 6.6); box(g, 2.3, 0.9, 1.0, glass, 0, 2.9, 8.15); box(g, 2.5, 1.2, 2.2, paint, 0, 1.3, 8.9); box(g, 2.6, 3.4, 12.6, M(0xd1d5db, { metalness: 0.3 }), 0, 2.4, -1.8); for (const z of [8.4, 5.6, 4.4, -4.8, -6.1]) for (const sx of [-1, 1]) wheel(sx * 1.15, z, 0.5, 0.35); driver = new THREE.Vector3(-0.6, 2.1, 6.9); seat = new THREE.Vector3(0.6, 2.1, 6.9); dress(g, { w: 10.5, half: 1.31, y: 2.55, z: -1.8, k: skins++ }); }
    else { L = 12; W = 2.6; box(g, 2.55, 2.9, 12, M(0xf8fafc), 0, 1.85, 0); box(g, 2.6, 0.9, 11, glass, 0, 2.4, 0); box(g, 2.6, 0.35, 12, M(0x1d4ed8), 0, 0.85, 0); for (const z of [4, -3.6]) for (const sx of [-1, 1]) wheel(sx * 1.15, z, 0.5, 0.35); dress(g, { w: 5.2, half: 1.33, y: 1.4, k: skins++ }); }
    for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.05), head()); h.position.set(sx * 0.9, 1.1, L / 2); g.add(h); lights.push(h); const t = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.05), tail()); t.position.set(sx * 0.9, 1.1, -L / 2); g.add(t); lights.push(t); }
  } else if (kind === 'pickup') {
    L = 5.6; W = 2.0; box(g, W, 0.9, 2.6, paint, 0, 0.95, 1.4); box(g, W * 0.92, 0.75, 1.6, glass, 0, 1.75, 0.9); box(g, W, 0.5, 2.9, paint, 0, 0.75, -1.3); for (const sx of [-1, 1]) box(g, 0.12, 0.45, 2.9, paint, sx * (W / 2 - 0.06), 1.2, -1.3); box(g, W, 0.45, 0.12, paint, 0, 1.2, -2.74);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) wheel(sx * (W / 2 - 0.1), sz * 1.85, 0.44);
    for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.05), head()); h.position.set(sx * 0.65, 1.0, L / 2 - 0.1); g.add(h); lights.push(h); const t = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.05), tail()); t.position.set(sx * 0.85, 1.1, -L / 2 + 0.05); g.add(t); lights.push(t); }
    seat.set(0.5, 1.15, 0.9); driver.set(-0.5, 1.15, 0.9);
  } else if (kind === 'boat') {
    L = 9; W = 2.8; const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 0.9, 9, 12, 1, false, 0, Math.PI), paint); hull.rotation.x = Math.PI / 2; hull.rotation.y = Math.PI; hull.scale.set(1, 1, 0.55); hull.position.y = 0.6; g.add(hull);
    box(g, 2.6, 0.12, 8.2, M(0xe5e7eb), 0, 0.62, -0.2); box(g, 1.6, 0.9, 1.4, M(0xf8fafc), 0, 1.1, 0.4); box(g, 1.5, 0.6, 0.08, glass, 0, 1.5, 1.15); box(g, 0.7, 0.9, 0.7, M(0x111111), 0, 0.9, -4.1);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.05), head()); h.position.set(0, 1.0, 4.4); g.add(h); lights.push(h);
    driver.set(-0.4, 1.0, 0); seat.set(0.5, 1.0, -0.6);
  } else if (kind === 'plane') {
    L = 8; W = 10; box(g, 1.2, 1.3, 7.2, paint, 0, 1.6, 0); box(g, 1.1, 0.7, 1.8, glass, 0, 2.3, 1.0); box(g, 10.5, 0.14, 1.6, paint, 0, 2.25, 0.6); box(g, 3.6, 0.1, 1.0, paint, 0, 1.75, -3.3); box(g, 0.1, 1.3, 1.0, paint, 0, 2.4, -3.4);
    const prop = box(g, 2.0, 0.14, 0.05, M(0x111111), 0, 1.6, 3.65); g.userData.prop = prop; cyl(g, 0.06, 0.06, 1.0, M(0x333333), 0.9, 0.6, 1.0, 6); cyl(g, 0.06, 0.06, 1.0, M(0x333333), -0.9, 0.6, 1.0, 6); wheel(0.9, 1.0, 0.25, 0.15); wheel(-0.9, 1.0, 0.25, 0.15); wheel(0, -3.2, 0.15, 0.1);
    for (const sx of [-1, 1]) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshStandardMaterial({ color: sx > 0 ? 0x22c55e : 0xef4444, emissive: sx > 0 ? 0x22c55e : 0xef4444, emissiveIntensity: 1.5 })); n.position.set(sx * 5.25, 2.25, 0.6); g.add(n); }
    driver.set(0, 1.75, 0.9); seat.set(0, 1.75, -0.2);
  } else {
    const suv = kind === 'suv', H = suv ? 1.0 : 0.62; L = suv ? 5.6 : 4.6; W = suv ? 2.0 : 1.85;
    box(g, W, H, L, paint, 0, 0.45 + H / 2, 0);
    const cab = box(g, W * 0.9, suv ? 0.8 : 0.55, L * (kind === 'fastback' ? 0.48 : suv ? 0.62 : 0.42), glass, 0, 0.45 + H + (suv ? 0.4 : 0.27), suv ? -0.3 : -0.25); if (kind === 'fastback') cab.rotation.x = -0.12;
    if (kind === 'coupe') { box(g, 0.5, 0.02, L * 0.4, M(trim, { metalness: 0.9 }), 0, 0.45 + H + 0.005, L * 0.25); box(g, W + 0.02, 0.12, 0.3, M(trim, { metalness: 0.9 }), 0, 0.95, -L / 2 + 0.1); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) wheel(sx * (W / 2 - 0.1), sz * L * 0.32, suv ? 0.42 : 0.36);
    for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.05), head()); h.position.set(sx * W * 0.32, 0.8, L / 2); g.add(h); lights.push(h); const t = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.05), tail()); t.position.set(sx * W * 0.32, 0.85, -L / 2); g.add(t); lights.push(t); }
    if (suv) { seat.set(0.5, 0.95, 0.1); driver.set(-0.5, 0.95, 0.1); }
  }
  g.userData = { L, W, seat, driver, lights, kind };
  return g;
}
