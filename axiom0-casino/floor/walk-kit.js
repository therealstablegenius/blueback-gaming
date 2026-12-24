/** First-person walking for the causeway and the mall: view, keys, drag or pointer-lock look, touch pad, use key, frame loop. */
import * as THREE from './three.module.js';
export const params = new URLSearchParams(location.search);
export const LOW = params.get('quality') === 'low' || matchMedia('(pointer: coarse)').matches, STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** False where the browser can't draw 3D. Says so on the page, so nobody is left looking at a blank screen. */
export function has3D(tell = true) {
  let ok = false; try { ok = !!document.createElement('canvas').getContext('webgl2'); } catch { /* blocked */ }
  if (!ok && tell) { const p = document.createElement('section'), t = document.createElement('p'), a = document.createElement('a'); p.className = 'card mid'; t.textContent = 'This browser can\u2019t show 3D right now. Turn on hardware acceleration in its settings, or open this page in another browser.'; a.className = 'b'; a.href = '/#universe'; a.textContent = 'All games'; p.append(t, a); document.body.append(p); }
  return ok;
}
export function walker(canvas, { fov = 68, far = 260, onUse = () => {}, onTap = () => {} } = {}) {
  if (!has3D()) { document.getElementById('intro')?.remove(); throw Error('no WebGL2 here'); }
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LOW, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, LOW ? 1.25 : 1.75)); renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, 1, 0.08, far); camera.rotation.order = 'YXZ';
  const eye = { x: 0, y: 1.7, z: 0, yaw: 0, pitch: 0, dx: 0, dz: -1, speed: 0, bob: 0 }, keys = new Set(), W = { renderer, scene, camera, eye, keys, held: false, hold: false };
  addEventListener('keydown', (e) => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'KeyE' && !e.repeat) onUse(); if (/^(Arrow|Space)/.test(e.code) && e.target.tagName !== 'BUTTON') e.preventDefault(); keys.add(e.code); });
  addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  for (const b of document.querySelectorAll('[data-k]')) { b.addEventListener('pointerdown', (e) => { e.preventDefault(); keys.add(b.dataset.k); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => keys.delete(b.dataset.k)); }
  const look = (dx, dy, k) => { eye.yaw -= dx * k; eye.pitch = Math.max(-1.2, Math.min(1.2, eye.pitch - dy * k)); }; let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; canvas.setPointerCapture(e.pointerId); document.activeElement?.blur?.(); });
  canvas.addEventListener('pointermove', (e) => { if (document.pointerLockElement === canvas) return look(e.movementX, e.movementY, 0.0022); if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; look(-dx, -dy, -0.004); });
  canvas.addEventListener('pointerup', (e) => { const tap = drag && drag.far < 7; drag = null; if (tap) onTap(new THREE.Vector2(document.pointerLockElement === canvas ? 0 : e.clientX / innerWidth * 2 - 1, document.pointerLockElement === canvas ? 0 : 1 - e.clientY / innerHeight * 2)); });
  W.lock = () => { if (!LOW) canvas.requestPointerLock?.()?.catch?.(() => {}); };
  W.run = (frame) => { let last = performance.now(); const tick = (now) => { requestAnimationFrame(tick); try {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0), s = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0); eye.yaw += ((keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0)) * dt * 1.9;
    eye.dx = -Math.sin(eye.yaw); eye.dz = -Math.cos(eye.yaw); const L = Math.hypot(f, s) || 1, v = W.held ? 0 : (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 8.4 : 4.2) / L, mx = (eye.dx * f - eye.dz * s) * v * dt, mz = (eye.dz * f + eye.dx * s) * v * dt;
    frame(dt, now / 1000, mx, mz); if (!STILL && (mx || mz)) eye.bob += Math.hypot(mx, mz) * 2.1;
    camera.position.set(eye.x, eye.y + (STILL ? 0 : Math.sin(eye.bob * 2) * 0.018), eye.z); camera.rotation.set(eye.pitch, eye.yaw, 0);
    const pr = renderer.getPixelRatio(); if (camera.aspect !== innerWidth / innerHeight || renderer.domElement.width !== Math.floor(innerWidth * pr)) { camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < innerHeight ? fov + 12 : fov; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight, false); }
    if (!W.hold) renderer.render(scene, camera); } catch (e) { console.error('frame failed, loop kept alive:', e); } }; requestAnimationFrame(tick); };
  return W;
}
export function board(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, g: c.getContext('2d'), t }; }
export function fit(g, text, x, y, max, size, face = '700 $px Georgia, serif') { let s = size; do g.font = face.replace('$', s); while (g.measureText(text).width > max && --s > 10); g.fillText(text, x, y); }
/** Many copies of one box: list of [x, y, z, w, h, d, color?]. */
export function boxes(list, material, geometry = new THREE.BoxGeometry(1, 1, 1)) {
  const m = new THREE.InstancedMesh(geometry, material, list.length), o = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(); let tint = false;
  list.forEach(([x, y, z, w, h, d, col], i) => { m.setMatrixAt(i, o.compose(p.set(x, y, z), q, s.set(w, h, d))); if (col !== undefined) { tint = true; m.setColorAt(i, c.setHex(col)); } }); if (tint) m.instanceColor.needsUpdate = true; m.frustumCulled = false; return m;
}
export { THREE };
