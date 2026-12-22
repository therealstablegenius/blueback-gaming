// PRISON BREAKOUT — WEREWOLF + AFRO DRAC KIT. Fiction, play credits only. No LLM, no network.
import * as THREE from './three.module.js';
import { createAfroDrac } from './afro-drac.js';

const $ = (id) => document.getElementById(id);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090c14);
scene.fog = new THREE.FogExp2(0x090c14, 0.017);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 180);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);
scene.add(new THREE.AmbientLight(0x64748b, 1.1));
const dirLight = new THREE.DirectionalLight(0xe2e8f0, 1.4);
dirLight.position.set(12, 24, 14); scene.add(dirLight);

const concreteMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 });
const floorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
const barMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); scene.add(o); return o; };
box(28, 0.5, 36, floorMat, 0, -0.25, -4);
box(0.6, 5, 36, concreteMat, -14, 2.5, -4);
box(0.6, 5, 36, concreteMat, 14, 2.5, -4);
box(10.5, 5, 0.6, concreteMat, -8.75, 2.5, -21);
box(10.5, 5, 0.6, concreteMat, 8.75, 2.5, -21);
const exitBeacon = new THREE.PointLight(0x22c55e, 4, 14); exitBeacon.position.set(0, 3.2, -20.5); scene.add(exitBeacon);
box(3.2, 0.85, 6, new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.4 }), 0, 0.425, -4);

// ---- cells
const cells = [], shattered = [];
function buildCell(id, side, zc) {
  const left = side === 'left', cx = left ? -11 : 11, fx = left ? -8.2 : 8.2;
  [-3.4, 3.4].forEach((o) => box(5.6, 4.2, 0.35, concreteMat, cx, 2.1, zc + o));
  box(0.35, 4.2, 3.4, concreteMat, fx, 2.1, zc - 1.7);
  const door = new THREE.Group(), closedZ = zc + 1.6, openZ = zc - 1.5;
  door.position.set(fx, 0, closedZ);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 3.2), barMat); rail.position.y = 3.8; door.add(rail);
  const bars = [];
  for (let b = -1.4; b <= 1.4; b += 0.35) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.8, 8), barMat);
    bar.position.set(0, 1.9, b); door.add(bar); bars.push(bar);
  }
  scene.add(door);
  const statusMat = new THREE.MeshBasicMaterial({ color: 0xff2244 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), statusMat);
  bulb.position.set(fx + (left ? 0.35 : -0.35), 4.1, zc + 1.6); scene.add(bulb);
  cells.push({ id, side, locked: true, smashed: false, door, bars, closedZ, openZ, statusMat,
    doorPos: new THREE.Vector3(fx, 1.5, zc + 1.6),
    panelPos: new THREE.Vector3(fx + (left ? 1.5 : -1.5), 0, zc + 1.6),
    inside: new THREE.Vector3(cx, 0, zc) });
}
let cid = 1;
[-13, -4, 5].forEach((z) => { buildCell(cid++, 'left', z); buildCell(cid++, 'right', z); });

function setCellLock(c, lock) { if (c.smashed) return; c.locked = lock; c.statusMat.color.setHex(lock ? 0xff2244 : 0x22c55e); }
function smashCell(c) {
  if (c.smashed) return;
  c.smashed = true; c.locked = false; c.statusMat.color.setHex(0xfacc15);
  const dir = c.side === 'left' ? 1 : -1;
  c.bars.forEach((bar) => {
    const wp = new THREE.Vector3(); bar.getWorldPosition(wp);
    c.door.remove(bar); bar.position.copy(wp); scene.add(bar);
    shattered.push({ mesh: bar, vel: new THREE.Vector3(dir * (5 + Math.random() * 6), 3 + Math.random() * 4, (Math.random() - 0.5) * 6),
      rot: new THREE.Vector3(Math.random() * 10, Math.random() * 10, Math.random() * 10), life: 3 });
  });
}

// ---- characters
const headMat = new THREE.MeshStandardMaterial({ color: 0xd6a57c, roughness: 0.6 });
function humanoid(mat) {
  const g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.85, 6, 10), mat); t.position.y = 0.8; g.add(t);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), headMat); h.position.y = 1.62; g.add(h);
  return g;
}
const playerGroup = new THREE.Group(); playerGroup.position.set(0, 0, 10); scene.add(playerGroup);
const humanMesh = humanoid(new THREE.MeshStandardMaterial({ color: 0x10b981 })); playerGroup.add(humanMesh);

const wolfGroup = new THREE.Group(); wolfGroup.visible = false;
const furMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.9 });
const wolfTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 1.1, 6, 10), furMat);
wolfTorso.position.set(0, 1.05, 0.1); wolfTorso.rotation.x = 0.25; wolfGroup.add(wolfTorso);
const snout = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.55, 8), furMat);
snout.rotation.x = Math.PI / 2; snout.position.set(0, 1.85, 0.45); wolfGroup.add(snout);
const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff1133 });
[-0.1, 0.1].forEach((ex) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), eyeMat); e.position.set(ex, 1.92, 0.34); wolfGroup.add(e); });
const slashArc = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.06, 6, 16, Math.PI * 0.8), new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0 }));
slashArc.rotation.x = Math.PI / 2; slashArc.position.set(0, 1.1, 0.8); wolfGroup.add(slashArc);
const rageLight = new THREE.PointLight(0xf43f5e, 0, 10); rageLight.position.set(0, 1.4, 0); wolfGroup.add(rageLight);
playerGroup.add(wolfGroup);

const drac = createAfroDrac(playerGroup); drac.mesh.visible = false;
const pl = { form: 'human', rageOn: false, rage: 100, crouch: false, slash: 0, shake: 0, vy: 0, y: 0, mistV: new THREE.Vector3() };

function setForm(f) {
  pl.form = f;
  humanMesh.visible = f === 'human'; wolfGroup.visible = f === 'wolf'; drac.mesh.visible = f === 'drac';
  if (f !== 'wolf') pl.rageOn = false;
}
function startRage() { if (pl.rage < 25) return; if (pl.form !== 'wolf') setForm('wolf'); pl.rageOn = true; pl.shake = 0.35; }
function clawSlash() {
  if (pl.form !== 'wolf') return;
  pl.slash = 0.25; slashArc.material.opacity = 0.95;
  cells.forEach((c) => { if (!c.smashed && playerGroup.position.distanceTo(c.doorPos) < 3.4) { smashCell(c); pl.shake = 0.45; pl.rage = Math.min(100, pl.rage + 15); } });
}

// ---- prisoners & guards
const prisoners = [];
const suit = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.7 });
cells.forEach((c) => { const m = humanoid(suit); m.position.copy(c.inside); scene.add(m); prisoners.push({ mesh: m, home: c, target: c.inside.clone(), wait: Math.random() * 2, escaped: false }); });

const guardMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.6 });
const guards = [];
function spawnGuard(start, assigned) {
  const m = humanoid(guardMat); m.position.copy(start);
  const cg = new THREE.ConeGeometry(2.5, 7.2, 16, 1, true); cg.translate(0, -3.6, 0); cg.rotateX(-Math.PI / 2);
  const cone = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.16, side: THREE.DoubleSide }));
  cone.position.y = 0.15; m.add(cone); scene.add(m);
  const x = assigned[0].side === 'left' ? -5 : 5;
  guards.push({ mesh: m, cone, assigned, queue: [], cur: null, timer: 0, pi: 0, frozen: 0, pts: [new THREE.Vector3(x, 0, -14), new THREE.Vector3(x, 0, 6)] });
}
spawnGuard(new THREE.Vector3(-5, 0, -14), cells.filter((c) => c.side === 'left'));
spawnGuard(new THREE.Vector3(5, 0, 6), cells.filter((c) => c.side === 'right'));
const sched = { lock: true };
function setSchedule(lock) { sched.lock = lock; guards.forEach((g) => { g.queue = g.assigned.filter((c) => !c.smashed).map((cell) => ({ cell, lock })); }); }

// ---- input
const keys = {};
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyQ') setForm(pl.form === 'wolf' ? 'human' : 'wolf');
  if (e.code === 'KeyV') setForm(pl.form === 'drac' ? 'human' : 'drac');
  if (e.code === 'KeyR') startRage();
  if (e.code === 'KeyF') clawSlash();
  if (e.code === 'KeyC') pl.crouch = !pl.crouch;
  if (e.code === 'KeyT') setSchedule(!sched.lock);
  if (e.code === 'KeyY') resetAll();
  if (pl.form === 'drac') {
    if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && drac.triggerMistDash()) {
      const f = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), playerGroup.rotation.y); pl.mistV.copy(f);
    }
    if (e.code === 'KeyE') { const hit = drac.triggerHypnosis(guards.map((g) => g.mesh)); hit.forEach((m) => { const g = guards.find((x) => x.mesh === m); if (g) g.frozen = 5; }); }
    if (e.code === 'Space' && pl.y <= 0.01) pl.vy = 7.5;
  }
  if (e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('mousedown', () => clawSlash());

function resetAll() {
  cells.forEach((c) => { /* smashed bars are gone; reload for a fresh block */ });
  location.reload();
}

const formBadge = $('form-badge'), schedBadge = $('schedule-badge'), alertBadge = $('alert-badge');
const promptEl = $('prompt');
const clock = new THREE.Clock();
let escapedN = 0;
const tmp = new THREE.Vector3();

function step(dt) {
  // rage & blood
  if (pl.rageOn) { pl.rage = Math.max(0, pl.rage - 16 * dt); rageLight.intensity = 3.5 + Math.sin(performance.now() * 0.02) * 1.2; if (pl.rage <= 0) pl.rageOn = false; }
  else { pl.rage = Math.min(100, pl.rage + 6 * dt); rageLight.intensity = pl.form === 'wolf' ? 1 : 0; }
  $('rage-val').textContent = Math.round(pl.rage) + '%'; $('rage-fill').style.width = pl.rage + '%';
  formBadge.textContent = pl.form === 'drac' ? 'FORM: AFRO DRAC' : pl.rageOn ? 'FORM: LUNAR RAGE!' : pl.form === 'wolf' ? 'FORM: WEREWOLF' : 'FORM: HUMAN';
  formBadge.style.color = pl.form === 'wolf' ? '#f43f5e' : pl.form === 'drac' ? '#d946ef' : '#38bdf8';
  schedBadge.textContent = sched.lock ? 'LOCKDOWN' : 'YARD UNLOCK';

  // movement
  const fwd = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), rt = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  const moving = fwd !== 0 || rt !== 0;
  const airborne = pl.y > 0.05;
  let mult = 1, invuln = false;
  if (pl.form === 'drac') {
    const st = drac.update(dt, moving, airborne && keys.Space);
    mult = st.speedMultiplier; invuln = st.isInvulnerable;
    $('blood-val').textContent = st.bloodEnergy + '%'; $('blood-fill').style.width = st.bloodEnergy + '%';
    // jump + cape glide (holding Space while falling)
    const g = (pl.vy < 0 && keys.Space) ? 22 * st.gravityMultiplier : 22;
    pl.vy -= g * dt; pl.y += pl.vy * dt;
    if (pl.y <= 0) { pl.y = 0; pl.vy = 0; }
    playerGroup.position.y = pl.y;
  } else { drac.update(dt, false, false); pl.y = 0; pl.vy = 0; playerGroup.position.y = 0; $('blood-val').textContent = Math.round(drac.state.bloodEnergy) + '%'; $('blood-fill').style.width = drac.state.bloodEnergy + '%'; }
  const base = pl.rageOn ? 10.5 : pl.form === 'wolf' ? 7.8 : pl.form === 'drac' ? 6 : 5;
  const speed = (pl.crouch && pl.form === 'human' ? 2.6 : base) * mult;
  if (drac.state.isMistDashing && !moving) playerGroup.position.addScaledVector(pl.mistV, speed * dt);
  else if (moving) {
    tmp.set(rt, 0, -fwd).normalize();
    playerGroup.position.addScaledVector(tmp, speed * dt);
    playerGroup.rotation.y = Math.atan2(tmp.x, tmp.z);
  }
  playerGroup.position.x = THREE.MathUtils.clamp(playerGroup.position.x, -12.8, 12.8);
  playerGroup.position.z = THREE.MathUtils.clamp(playerGroup.position.z, -20.5, 12.5);
  playerGroup.scale.y = THREE.MathUtils.lerp(playerGroup.scale.y, pl.crouch && pl.form === 'human' ? 0.6 : 1, Math.min(1, 10 * dt));
  if (pl.slash > 0) { pl.slash -= dt; slashArc.rotation.z += dt * 18; if (pl.slash <= 0) slashArc.material.opacity = 0; }

  // prompt
  const near = cells.find((c) => !c.smashed && c.locked && playerGroup.position.distanceTo(c.doorPos) < 3.4);
  if (near) {
    promptEl.style.display = 'block';
    promptEl.textContent = pl.form === 'wolf' ? 'Press [F] or click to smash Cell #' + near.id + '!' : 'Press [Q] to turn werewolf & smash Cell #' + near.id;
  } else promptEl.style.display = 'none';

  // doors & shards
  cells.forEach((c) => { if (!c.smashed) c.door.position.z = THREE.MathUtils.lerp(c.door.position.z, c.locked ? c.closedZ : c.openZ, Math.min(1, 6 * dt)); });
  for (let i = shattered.length - 1; i >= 0; i--) {
    const b = shattered[i]; b.life -= dt; b.vel.y -= 18 * dt;
    b.mesh.position.addScaledVector(b.vel, dt); b.mesh.rotation.x += b.rot.x * dt; b.mesh.rotation.z += b.rot.z * dt;
    if (b.mesh.position.y < 0.1) { b.mesh.position.y = 0.1; b.vel.multiplyScalar(0.5); }
    if (b.life <= 0) { scene.remove(b.mesh); shattered.splice(i, 1); }
  }

  // guards
  let spotted = false;
  guards.forEach((g) => {
    if (g.frozen > 0) {
      g.frozen -= dt; g.cone.material.color.setHex(0xd946ef); g.cone.material.opacity = 0.3; return; // hypnotised: no move, no sight
    }
    if (g.timer > 0) { g.timer -= dt; if (g.timer <= 0 && g.cur) { setCellLock(g.cur.cell, g.cur.lock); g.cur = null; } }
    else if (g.queue.length || g.cur) {
      if (!g.cur) g.cur = g.queue.shift();
      const to = tmp.subVectors(g.cur.cell.panelPos, g.mesh.position);
      if (to.length() > 0.35) { to.normalize(); g.mesh.position.addScaledVector(to, 3.6 * dt); g.mesh.rotation.y = Math.atan2(to.x, to.z); } else g.timer = 0.5;
    } else {
      const to = tmp.subVectors(g.pts[g.pi], g.mesh.position);
      if (to.length() > 0.4) { to.normalize(); g.mesh.position.addScaledVector(to, 2.6 * dt); g.mesh.rotation.y = Math.atan2(to.x, to.z); } else g.pi = (g.pi + 1) % 2;
    }
    const f = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.mesh.rotation.y);
    const tp = new THREE.Vector3().subVectors(playerGroup.position, g.mesh.position);
    const range = pl.form === 'wolf' ? 9.5 : pl.crouch && pl.form === 'human' ? 4 : 7.2;
    if (!invuln && tp.length() < range && f.angleTo(tp.normalize()) < 0.45) { spotted = true; g.cone.material.color.setHex(0xff2244); g.cone.material.opacity = 0.35; }
    else { g.cone.material.color.setHex(0xfacc15); g.cone.material.opacity = 0.16; }
  });
  alertBadge.textContent = spotted ? 'ALARM: SPOTTED!' : 'UNDETECTED';
  alertBadge.className = 'badge ' + (spotted ? 'bad' : 'ok');

  // prisoners riot
  prisoners.forEach((p) => {
    if (p.escaped) return;
    if (p.home.smashed) {
      p.target.set(0, 0, -22);
      const to = tmp.subVectors(p.target, p.mesh.position);
      if (to.length() > 0.6) { to.normalize(); p.mesh.position.addScaledVector(to, 5.2 * dt); p.mesh.rotation.y = Math.atan2(to.x, to.z); }
      else { p.escaped = true; p.mesh.visible = false; escapedN++; $('esc-n').textContent = escapedN; }
    } else if (!p.home.locked) {
      const to = tmp.subVectors(p.target, p.mesh.position);
      if (to.length() > 0.4) { to.normalize(); p.mesh.position.addScaledVector(to, 2.5 * dt); p.mesh.rotation.y = Math.atan2(to.x, to.z); }
      else { p.wait -= dt; if (p.wait <= 0) { p.target.set((Math.random() - 0.5) * 9, 0, -14 + Math.random() * 20); p.wait = 1.5 + Math.random() * 2; } }
    }
  });

  // camera
  let sx = 0, sy = 0;
  if (pl.shake > 0) { pl.shake -= dt; sx = (Math.random() - 0.5) * 0.4; sy = (Math.random() - 0.5) * 0.4; }
  camera.position.lerp(new THREE.Vector3(playerGroup.position.x * 0.65 + sx, 9.5 + sy, playerGroup.position.z + 10.5), Math.min(1, 8 * dt));
  camera.lookAt(playerGroup.position.x * 0.5, 1, playerGroup.position.z - 2);
}
function animate() { requestAnimationFrame(animate); step(Math.min(clock.getDelta(), 0.05)); renderer.render(scene, camera); }
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
window.PW = { pl, cells, guards, prisoners, drac, setForm, clawSlash, startRage, step, playerGroup, get escaped() { return escapedN; } };
animate();
