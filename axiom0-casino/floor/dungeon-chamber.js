// DUNGEON CHAMBER — playable stone hall: torches, rack, iron-maiden cabinet hiding the Oracle Ledger, gibbet cages, pillory, portcullis.
// Props only; nobody is shown in them. Fiction, play credits only.
import * as THREE from './three.module.js';
const $ = (id) => document.getElementById(id);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x090706); scene.fog = new THREE.FogExp2(0x090706, 0.016);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 120);
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.prepend(renderer.domElement);
const ambientLight = new THREE.AmbientLight(0x6a5f58, 2.4); scene.add(ambientLight);

const stoneMat = new THREE.MeshStandardMaterial({ color: 0x2c2927, roughness: 0.92 }), floorMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.88 });
const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.9 }), ironMat = new THREE.MeshStandardMaterial({ color: 0x2f3237, metalness: 0.8, roughness: 0.45 });
const steelMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.9, roughness: 0.25 }), ropeMat = new THREE.MeshStandardMaterial({ color: 0x9c7c54, roughness: 0.95 });
const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); scene.add(o); return o; };
box(18, 0.5, 32, floorMat, 0, -0.25, -4); box(18, 0.5, 32, stoneMat, 0, 6.25, -4);
[-9, 9].forEach((x) => box(0.8, 6.5, 32, stoneMat, x, 3, -4));
box(18, 6.5, 0.8, stoneMat, 0, 3, 12);
[-6.2, 6.2].forEach((x) => box(6.4, 6.5, 0.8, stoneMat, x, 3, -20)); box(6, 2.2, 0.8, stoneMat, 0, 5.15, -20);
const portcullis = new THREE.Group(); portcullis.position.set(0, 0, -20);
for (let x = -2.6; x <= 2.6; x += 0.65) { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.1, 8), ironMat); v.position.set(x, 2.05, 0); portcullis.add(v); }
for (let y = 0.6; y <= 3.6; y += 1) { const h = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 0.12), ironMat); h.position.set(0, y, 0); portcullis.add(h); }
scene.add(portcullis);
[-14, -6, 2, 10].forEach((z) => [-8.3, 8.3].forEach((x) => box(0.9, 6, 0.9, stoneMat, x, 3, z)));

const torches = [], flameMat = new THREE.MeshBasicMaterial({ color: 0xff9900 });
[-14, -6, 2].forEach((z) => [-8, 8].forEach((x) => {
  const s = new THREE.Group(); s.position.set(x, 3.1, z + 0.6);
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.65, 6), darkWoodMat); st.rotation.z = x < 0 ? -0.35 : 0.35; s.add(st);
  const fl = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.35, 7), flameMat); fl.position.set(x < 0 ? 0.14 : -0.14, 0.38, 0); s.add(fl);
  const li = new THREE.PointLight(0xff7b00, 5.5, 18); li.position.set(x < 0 ? 0.45 : -0.45, 0.45, 0); s.add(li);
  scene.add(s); torches.push({ flame: fl, light: li, phase: Math.random() * 10 });
}));

const rack = new THREE.Group(); rack.position.set(-4.8, 0, -3.5);
[-0.75, 0.75].forEach((x) => { const r = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 3.6), darkWoodMat); r.position.set(x, 0.65, 0); rack.add(r); });
[[-0.75, -1.5], [0.75, -1.5], [-0.75, 1.5], [0.75, 1.5]].forEach(([x, z]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.75, 0.16), darkWoodMat); l.position.set(x, 0.35, z); rack.add(l); });
const rollers = [];
[-1.55, 1.55].forEach((z) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.85, 10), darkWoodMat); r.rotation.z = Math.PI / 2; r.position.set(0, 0.78, z); const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.65, 6), ironMat); sp.position.set(0.95, 0, 0); r.add(sp); rack.add(r); rollers.push(r); });
[-0.35, 0.35].forEach((x) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 3, 6), ropeMat); r.rotation.x = Math.PI / 2; r.position.set(x, 0.78, 0); rack.add(r); });
scene.add(rack);

const maiden = new THREE.Group(); maiden.position.set(5.2, 0, -8.5); maiden.rotation.y = -0.55;
const mb = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.6, 2.5, 12, 1, false, Math.PI * 0.5, Math.PI), ironMat); mb.position.y = 1.25; maiden.add(mb);
const md = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), ironMat); md.position.y = 2.48; maiden.add(md);
const door = (sx, off) => { const p = new THREE.Group(); p.position.set(sx, 1.25, 0.1); const d = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.3, 0.08), ironMat); d.position.set(off, 0, 0); p.add(d); return p; };
const leftDoor = door(-0.6, 0.3), rightDoor = door(0.6, -0.3);
const spikeGeo = new THREE.ConeGeometry(0.03, 0.25, 5); spikeGeo.rotateX(-Math.PI / 2);
for (let y = -0.8; y <= 0.8; y += 0.4) { const a = new THREE.Mesh(spikeGeo, steelMat); a.position.set(0.3, y, -0.14); leftDoor.add(a); const b = new THREE.Mesh(spikeGeo, steelMat); b.position.set(-0.3, y, -0.14); rightDoor.add(b); }
maiden.add(leftDoor, rightDoor);
const ledger = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.08), new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.9 })); ledger.position.set(0, 1.25, 0.05); maiden.add(ledger);
const exitLight = new THREE.PointLight(0xfff0c0, 0, 30); exitLight.position.set(0, 3.4, -19); scene.add(exitLight);
const exitGlow = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.4), new THREE.MeshBasicMaterial({ color: 0xffe9b0 })); exitGlow.position.set(0, 2.2, -23.4); exitGlow.visible = false; scene.add(exitGlow);
const ledgerLight = new THREE.PointLight(0xfbbf24, 0, 6); ledgerLight.position.set(0, 1.3, 0.4); maiden.add(ledgerLight); scene.add(maiden);

const cages = [];
[{ p: [-2.4, 6, -11], len: 2.1 }, { p: [2.6, 6, -2], len: 1.8 }].forEach((c) => {
  const anchor = new THREE.Group(); anchor.position.set(...c.p);
  const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, c.len, 6), ironMat); ch.position.y = -c.len / 2; anchor.add(ch);
  const cage = new THREE.Group(); cage.position.y = -c.len - 0.8;
  [-0.55, 0, 0.55].forEach((ry, i) => { const h = new THREE.Mesh(new THREE.TorusGeometry(i === 1 ? 0.65 : 0.48, 0.035, 6, 16), ironMat); h.rotation.x = Math.PI / 2; h.position.y = ry; cage.add(h); });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, r = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 6), ironMat); r.position.set(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55); cage.add(r); }
  anchor.add(cage); scene.add(anchor); cages.push({ anchor, phase: Math.random() * 6 });
});
const pillory = new THREE.Group(); pillory.position.set(-4.5, 0, 4.5); pillory.rotation.y = 0.4;
[-0.75, 0.75].forEach((x) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.85, 0.18), darkWoodMat); p.position.set(x, 0.925, 0); pillory.add(p); });
const plank = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.48, 0.12), darkWoodMat); plank.position.set(0, 1.45, 0); pillory.add(plank); scene.add(pillory);

const player = new THREE.Group(); player.position.set(0, 0, 8.5);
const pb = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.9, 6, 10), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 })); pb.position.y = 0.8; player.add(pb);
const lantern = new THREE.PointLight(0xfef3c7, 7, 22); lantern.position.set(0, 1.5, 0.4); player.add(lantern); scene.add(player);

const st = { open: false, claimed: false, wolf: false, t: 0 };
const badge = $('quest-badge'), promptEl = $('prompt'), keys = {};
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyF') { st.wolf = !st.wolf; ambientLight.color.setHex(st.wolf ? 0x9f2a2a : 0x6a5f58); ambientLight.intensity = st.wolf ? 2.8 : 2.4; ledger.material.emissiveIntensity = st.wolf ? 2.5 : 0.9; }
  if (e.code === 'KeyE' && player.position.distanceTo(maiden.position) < 3.4) {
    if (!st.open) { st.open = true; ledgerLight.intensity = 3.5; }
    else if (!st.claimed) { st.claimed = true; ledger.visible = false; ledgerLight.intensity = 0; exitLight.intensity = 40; exitGlow.visible = true; badge.textContent = 'LEDGER CLAIMED! EXIT GATE OPEN — WALK THROUGH IT'; badge.className = 'done'; }
  }
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
const clock = new THREE.Clock();
function step(dt) {
  st.t += dt;
  const f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), r = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), sp = keys.ShiftLeft ? 8.2 : 5;
  const mv = new THREE.Vector3(r, 0, -f);
  if (mv.lengthSq() > 0) { mv.normalize(); player.position.addScaledVector(mv, sp * dt); player.rotation.y = Math.atan2(mv.x, mv.z); }
  player.position.x = THREE.MathUtils.clamp(player.position.x, -7.8, 7.8);
  player.position.z = THREE.MathUtils.clamp(player.position.z, st.claimed ? -23 : -18.8, 10.8);
  if (st.claimed && player.position.z < -22.5 && !st.leaving) { st.leaving = true; badge.textContent = 'LEAVING THE DUNGEON…'; setTimeout(() => { location.href = '/underground'; }, 700); }
  const near = player.position.distanceTo(maiden.position) < 3.4 && !st.claimed;
  promptEl.style.display = near ? 'block' : 'none';
  if (near) promptEl.textContent = !st.open ? 'Press [E] to creak open the iron cabinet' : 'Press [E] to claim the Oracle Ledger';
  const dt2 = st.open ? 1.25 : 0.04, k = Math.min(1, 4 * dt);
  leftDoor.rotation.y = THREE.MathUtils.lerp(leftDoor.rotation.y, -dt2, k); rightDoor.rotation.y = THREE.MathUtils.lerp(rightDoor.rotation.y, dt2, k);
  ledger.rotation.y += dt * 1.8;
  portcullis.position.y = THREE.MathUtils.lerp(portcullis.position.y, st.claimed ? 4.2 : 0, Math.min(1, 2.5 * dt));
  torches.forEach((t) => { const fl = Math.sin(st.t * 16 + t.phase) * 0.4 + Math.cos(st.t * 27 + t.phase) * 0.25; t.light.intensity = 3.6 + fl; t.flame.scale.setScalar(1 + fl * 0.12); });
  rollers.forEach((ro, i) => { ro.rotation.x = Math.sin(st.t * 1.2 + i) * 0.35; });
  cages.forEach((c) => { c.anchor.rotation.z = Math.sin(st.t * 1.4 + c.phase) * 0.08; c.anchor.rotation.x = Math.cos(st.t * 1.1 + c.phase) * 0.06; });
  camera.position.lerp(new THREE.Vector3(player.position.x * 0.6, 3.4, player.position.z + 5.8), Math.min(1, 8 * dt));
  camera.lookAt(player.position.x * 0.5, 1.5, player.position.z - 3);
}
function animate() { requestAnimationFrame(animate); step(Math.min(clock.getDelta(), 0.05)); renderer.render(scene, camera); }
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
window.DUNGEON = { player, maiden, st, step, portcullis };
animate();
