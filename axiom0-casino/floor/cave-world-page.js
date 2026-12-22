import * as THREE from './three.module.js';
import { createCathedralCave, sectionName } from './cave-world.js';

const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020305); scene.fog = new THREE.FogExp2(0x03060a, 0.0042);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 900); scene.add(new THREE.AmbientLight(0x24384d, 1.7)); scene.add(new THREE.HemisphereLight(0x2a4a66, 0x1a1410, 0.35));
const lamp = new THREE.PointLight(0xfff0d0, 160, 140, 1.4); scene.add(lamp);
const cave = createCathedralCave(scene, { seed: 7 });
const place = document.getElementById('place'), modeEl = document.getElementById('mode'), clickEl = document.getElementById('click');
const pos = cave.teleport(0.01); let yaw = Math.PI, pitch = 0, hint = -1, walking = false, vy = 0; camera.position.copy(pos);
const keys = {}; addEventListener('keydown', (e) => { keys[e.code] = true; if (e.code === 'KeyG') { walking = !walking; vy = 0; modeEl.textContent = walking ? 'WALKING' : 'FLYING'; } const n = Number(e.key); if (n >= 1 && n <= 6) go(n); }); addEventListener('keyup', (e) => { keys[e.code] = false; });
const STOPS = [['Entry', 0.02], ['First cathedral', 0.2], ['Low gallery', 0.38], ['Deep lake cathedral', 0.55], ['Sump gallery', 0.75], ['The great cathedral', 0.86]];
const tele = document.getElementById('tele'); function go(n) { const [, t] = STOPS[n - 1]; camera.position.copy(cave.teleport(t)); hint = -1; yaw = Math.PI; }
STOPS.forEach(([name], i) => { const b = document.createElement('button'); b.textContent = (i + 1) + ' · ' + name; b.onclick = () => go(i + 1); tele.appendChild(b); });
renderer.domElement.addEventListener('click', () => { clickEl.style.display = 'none'; renderer.domElement.requestPointerLock?.(); });
let drag = false; addEventListener('mousemove', (e) => { if (document.pointerLockElement === renderer.domElement || drag) { yaw -= (e.movementX || 0) * 0.0022; pitch = Math.max(-1.5, Math.min(1.5, pitch - (e.movementY || 0) * 0.0022)); } });
renderer.domElement.addEventListener('mousedown', () => { drag = true; }); addEventListener('mouseup', () => { drag = false; });
const clock = new THREE.Clock(), fwd = new THREE.Vector3(), rgt = new THREE.Vector3(), tmp = new THREE.Vector3();
function frame() {
  requestAnimationFrame(frame); const dt = Math.min(clock.getDelta(), 0.05);
  camera.rotation.order = 'YXZ'; camera.rotation.set(pitch, yaw, 0);
  fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw)); if (!walking) fwd.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)); rgt.set(Math.cos(yaw), 0, -Math.sin(yaw));
  const sp = (keys.ShiftLeft || keys.ShiftRight ? 38 : 11) * (walking ? 0.45 : 1); tmp.set(0, 0, 0);
  if (keys.KeyW) tmp.add(fwd); if (keys.KeyS) tmp.sub(fwd); if (keys.KeyD) tmp.add(rgt); if (keys.KeyA) tmp.sub(rgt); if (tmp.lengthSq()) tmp.normalize().multiplyScalar(sp * dt);
  camera.position.add(tmp); if (!walking) { if (keys.Space) camera.position.y += sp * dt; if (keys.KeyC) camera.position.y -= sp * dt; }
  let res = cave.constrain(camera.position, hint); camera.position.copy(res.p); hint = res.i;
  if (walking) { const floor = cave.floorAt(camera.position, hint), wl = cave.waterLevelAt(hint), ground = Math.max(floor, wl - 0.9) + 1.7; vy -= 22 * dt; camera.position.y += vy * dt; if (keys.Space && camera.position.y <= ground + 0.05) vy = 8; if (camera.position.y <= ground) { camera.position.y = ground; vy = 0; } }
  lamp.position.copy(camera.position); cave.update(dt);
  const nm = sectionName(hint / cave.rings); if (place.textContent !== nm) place.textContent = nm;
  renderer.render(scene, camera);
}
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
window.CAVE = { cave, camera, go, setView: (y, p) => { yaw = y; pitch = p; }, get hint() { return hint; } }; frame();
