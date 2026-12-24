/** THE HANGAR: free flight over the farm country around 27th Street, KCMO. Same flight core and aircraft as the estates (jet-core.js, estate-world.js). Play credits only. */
import * as THREE from './three.module.js';
import { JetCore, AIRCRAFT, KT, FT } from './jet-core.js';
import { buildAircraft } from './estate-world.js';

export const PLANES = Object.keys(AIRCRAFT).map((id) => ({ id, name: AIRCRAFT[id].name, kind: AIRCRAFT[id].kind }));
import { mat, box, farmPiece } from './gate70-farm.js';
const rnd = (s) => { let a = s; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); };

export class Hangar {
  constructor() {
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x87b6e8); this.scene.fog = new THREE.Fog(0x9cc2ea, 800, 9000);
    this.camera = new THREE.PerspectiveCamera(62, 1, 1, 30000); this.jet = null; this.mesh = null; this.rings = []; this.got = 0; this.msg = ''; this.t = 0;
    const sun = new THREE.DirectionalLight(0xfff2d8, 1.5); sun.position.set(-500, 900, 300); this.scene.add(sun, new THREE.HemisphereLight(0xbcd6f5, 0x4a5a2a, 1.1));
    const R = rnd(7), ground = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000), mat(0x3d5a26, 1)); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.2; this.scene.add(ground);
    const fcols = [0x6a8a2e, 0xc9a64a, 0x4d7a2a, 0xa08a3a, 0x7a9a3a, 0x5a3a22];
    for (let i = 0; i < 160; i++) { const w = 200 + R() * 500, d = 200 + R() * 500, f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(fcols[Math.floor(R() * fcols.length)], 1)); f.rotation.x = -Math.PI / 2; f.rotation.z = (Math.floor(R() * 2)) * Math.PI / 2; f.position.set((R() - 0.5) * 9000, -0.1, (R() - 0.5) * 9000); if (Math.abs(f.position.x) < 90 && Math.abs(f.position.z) < 1100) continue; this.scene.add(f); }
    const rw = box(60, 0.3, 2000, mat(0x2a2d32, 0.8), 0, 0.05, 0); this.scene.add(rw); for (let z = -950; z <= 950; z += 80) this.scene.add(box(1.4, 0.35, 34, mat(0xf2f2f2, 0.6), 0, 0.12, z));
    const hang = new THREE.Group(); hang.position.set(120, 0, 760); hang.add(box(46, 14, 40, mat(0xc4c8d0, 0.5), 0, 7, 0)); hang.add(box(30, 10, 0.4, mat(0x1a1c20, 0.4), 0, 5, 20.2)); this.scene.add(hang); this.scene.add(box(40, 0.3, 40, mat(0x2a2d32), 120, 0.1, 725));
    const farms = new THREE.Group(); for (let i = 0; i < 46; i++) { const g = new THREE.Group(); farmPiece(g, i); g.position.set((R() - 0.5) * 7000, 0, (R() - 0.5) * 7000); if (Math.abs(g.position.x) < 120 && Math.abs(g.position.z) < 1150) continue; g.rotation.y = R() * 6; farms.add(g); } this.scene.add(farms);
    const river = new THREE.Mesh(new THREE.PlaneGeometry(160, 20000, 1, 40), mat(0x2a6aa8, 0.1)); river.rotation.x = -Math.PI / 2; river.position.set(1500, 0.0, 0); const pa = river.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pa.setX(i, pa.getX(i) + Math.sin(pa.getY(i) / 700) * 260); river.geometry.computeVertexNormals(); this.scene.add(river);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, r = 2300 + (i % 3) * 400, ring = new THREE.Mesh(new THREE.TorusGeometry(48, 3.5, 8, 28), new THREE.MeshBasicMaterial({ color: 0x8a5cff })); ring.position.set(Math.sin(a) * r, 220 + (i % 2) * 140, -Math.cos(a) * r - 300); ring.rotation.y = a; ring.userData.n = i + 1; this.scene.add(ring); this.rings.push(ring); }
  }
  start(type) {
    if (this.mesh) this.scene.remove(this.mesh); this.jet = new JetCore(type); this.jet.ground = () => 0; this.jet.place(0, 820, 0); this.jet.flaps = 1; this.jet.wind = { dir: 200 * Math.PI / 180, kt: 6, gust: 1 };
    this.mesh = buildAircraft(type); this.scene.add(this.mesh); this.got = 0; this.msg = 'Full power (Shift), rotate at the speed shown, then fly the nine violet rings. Esc to the street.'; this.rings.forEach((r) => { r.visible = true; r.material.color.setHex(0x8a5cff); }); this.t = 0; this.cam = null;
  }
  update(dt, keys) {
    const j = this.jet; if (!j) return; this.t += dt; const k = (c) => keys.has(c);
    const pitch = (k('KeyS') || k('ArrowDown') ? 1 : 0) - (k('KeyW') || k('ArrowUp') ? 1 : 0), roll = (k('KeyD') || k('ArrowRight') ? 1 : 0) - (k('KeyA') || k('ArrowLeft') ? 1 : 0), yaw = (k('KeyE') ? 1 : 0) - (k('KeyQ') ? 1 : 0);
    if (k('ShiftLeft') || k('ShiftRight')) j.throttle = Math.min(1, j.throttle + 0.5 * dt); if (k('ControlLeft') || k('ControlRight')) j.throttle = Math.max(0, j.throttle - 0.5 * dt);
    j.step(Math.min(dt, 0.05), { pitch, roll, yaw, brakes: k('KeyB') || k('Space') });
    this.mesh.position.set(j.pos.x, j.pos.y - j.ac.gearHeight, j.pos.z); this.mesh.quaternion.copy(j.q); if (this.mesh.userData.prop) this.mesh.userData.prop.rotation.z += j.n1 * dt * 70; if (this.mesh.userData.gear) this.mesh.userData.gear.visible = j.gear || !j.ac.retract;
    for (const r of this.rings) if (r.visible && r.position.distanceTo(j.pos) < 70) { r.visible = false; this.got++; this.msg = 'Ring ' + r.userData.n + ' of 9. House ' + r.userData.n + ' is lit.'; if (this.got === 9) this.msg = 'All nine houses lit from the air. Land it, or keep flying.'; }
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(j.q), want = j.pos.clone().addScaledVector(fwd, -40).add(new THREE.Vector3(0, 9, 0)); if (!this.cam) this.cam = want.clone(); this.cam.lerp(want, 1 - Math.exp(-4 * dt)); if (this.cam.y < 3) this.cam.y = 3;
    this.camera.position.copy(this.cam); this.camera.lookAt(j.pos.clone().addScaledVector(fwd, 25));
    if (j.crashed) this.msg = 'Crashed. Press R to roll the plane back out of the hangar.';
  }
  hud() { const j = this.jet; if (!j) return ''; return `${j.ac.name} · ${Math.round(j.ias * KT)} kt · ${Math.round(j.pos.y * FT)} ft · throttle ${Math.round(j.throttle * 100)}% · flaps ${['UP', '50%', '100%'][j.flaps]} · rings ${this.got}/9`; }
  resize(w, h) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
}
