/**
 * Step inside any building, in any Blueback game. One shared inside view with its own scene on top of the game:
 *  - homes: bedroom, bathroom with a shower, kitchen, dining table, sofa, desk, cleaning supplies, phone; the resident
 *    is there only when their day says they are home, doing what they are doing; E at a gold station suggests it;
 *  - shops: counter, shelves, cooler; the liquor store's stairs lead up to the divorce lawyer's office;
 *  - every other building: a lobby with a front desk.
 * Howard is the only employee anywhere: behind every counter, at every desk, upstairs too (he takes the back stairs).
 * WASD or arrows to walk, drag to look, E to use a station, Esc or the door to leave. On a phone: the buttons.
 * These are inside views made from a shared layout, not surveyed interiors of the real buildings.
 */
import * as THREE from './three.module.js';

const SHOPLIKE = new Set(['gas', 'corner', 'liquor', 'liquorlaw', 'clinic', 'donut', 'chinese', 'food', 'shop']);
const css = (el, o) => { Object.assign(el.style, o); return el; };
const mk = (tag, o = {}, text = '') => { const e = css(document.createElement(tag), o); if (text) e.textContent = text; return e; };

/** The layout for a kind of building: walls (x0,z0,x1,z1), furniture boxes, stations, where Howard stands. 1 unit = 1 m. */
export function layout(kind, floor = 0) {
  const box = (x, z, w, d, h, color, solid = true) => ({ x, z, w, d, h, color, solid }), W = [], F = [], S = [];
  let size = [12, 10], door = { x: 0, z: 4.6 }, howard = null;
  if (kind === 'home') {
    W.push([-6, -1, -1.2, -1], [0.2, -1, 1.5, -1], [1.5, -5, 1.5, -1]);           // bedroom/bath wall with doorways
    F.push(box(-4.2, -3.6, 2.2, 2.6, 0.6, 0x6d5a8a), box(3.8, -3.8, 1.4, 1.4, 2.2, 0x9fd3e6, false), box(-4.5, 2.6, 2.6, 0.7, 0.95, 0x8a6a4a), box(-1, 1.8, 1.6, 1, 0.75, 0x7a5236),
      box(3.6, 2.6, 2.4, 0.9, 0.8, 0x3a5d7a), box(4.8, -0.2, 1.2, 0.6, 0.75, 0x5a4636), box(-5.4, 0.3, 0.5, 0.8, 1.6, 0x4a7a5a), box(2.2, 0.4, 0.4, 0.4, 0.9, 0x333333));
    S.push({ id: 'bed', label: 'Bed / sleep', do: 'sleep', x: -4.2, z: -2 }, { id: 'shower', label: 'Shower', do: 'shower', x: 3.8, z: -2.6 }, { id: 'kitchen', label: 'Kitchen / cook', do: 'cook', x: -4.5, z: 1.8 },
      { id: 'table', label: 'Table / eat a cooked meal', do: 'eat', x: -1, z: 0.8 }, { id: 'sofa', label: 'Sofa / relax', do: 'relax', x: 3.6, z: 1.6 }, { id: 'desk', label: 'Desk / budget or hobby', do: 'budget', x: 3.7, z: -0.2 },
      { id: 'supplies', label: 'Cleaning supplies', do: 'clean', x: -4.6, z: 0.3 }, { id: 'phone', label: 'Phone / call a friend', do: 'call', x: 2.2, z: 1 });
  } else if (kind === 'liquorlaw' && floor === 1) {
    size = [11, 9]; door = { x: -4.6, z: 3.8 };
    F.push(box(0, -2, 3, 1.2, 0.78, 0x4a3326), box(-1, -0.4, 0.6, 0.6, 0.9, 0x7a2f3a), box(1, -0.4, 0.6, 0.6, 0.9, 0x7a2f3a), box(4.4, -3.4, 1.6, 0.5, 2, 0x6b5a44));
    S.push({ id: 'consult', label: 'Free consultation', do: 'consult', x: 0, z: 0.2 }, { id: 'files', label: 'Filing cabinet', do: 'files', x: 4.4, z: -2.6 }, { id: 'stairs', label: 'Stairs down to the liquor store', do: 'down', x: -4.6, z: 3.2 });
    howard = { x: 0, z: -3.1 };
  } else if (SHOPLIKE.has(kind)) {
    F.push(box(0, -3, 6, 1, 1.05, 0x5a4636));
    if (['gas', 'corner', 'liquor', 'liquorlaw', 'shop'].includes(kind)) for (const x of [-3.6, -1.8, 1.8, 3.6]) F.push(box(x, 1, 1, 4.4, 1.7, 0x8a8f99)); // a clear aisle up the middle to the counter
    if (['gas', 'corner', 'liquor', 'liquorlaw'].includes(kind)) F.push(box(5.4, -1, 0.9, 5, 2.1, 0x9fd3e6));
    if (kind === 'donut') F.push(box(0, -0.4, 5, 0.9, 1.1, 0xf6c6d8)); // the jelly-injection case
    if (kind === 'clinic') for (const x of [-4, -2.8, -1.6]) F.push(box(x, 2.6, 0.9, 0.9, 0.5, 0x2a9d8f));
    S.push({ id: 'counter', label: 'Counter', do: 'counter', x: 0, z: -2 });
    if (kind === 'liquorlaw') S.push({ id: 'stairs', label: 'Stairs up to the divorce lawyer', do: 'up', x: -5.2, z: -3.8 });
    if (kind === 'clinic') S.push({ id: 'exam', label: 'Exam room', do: 'exam', x: 5, z: -3.8 });
    howard = { x: 0, z: -4 };
  } else {
    size = [14, 11]; F.push(box(0, -2.6, 5, 1, 1.1, 0x4a4f5a), box(-5.6, -4.4, 1.6, 1.2, 2.6, 0x9aa3ad));
    S.push({ id: 'desk', label: 'Front desk', do: 'counter', x: 0, z: -1.6 }, { id: 'lift', label: 'Elevator / stairs', do: 'lift', x: -5.6, z: -3.4 });
    howard = { x: 0, z: -3.6 };
  }
  if (!(kind === 'liquorlaw' && floor === 1)) S.push({ id: 'door', label: 'Front door / go back outside', do: 'exit', x: door.x, z: door.z - 0.6 });
  return { size, walls: W, furniture: F, stations: S, howard, door };
}

/** Howard: the only employee. A mole on the right side of his face, always. */
function howardFigure() {
  const g = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ color: 0x5a3a26, roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.95, 4, 10), new THREE.MeshStandardMaterial({ color: 0x1f3a5f, roughness: 0.7 })); body.position.y = 0.9; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), skin); head.position.y = 1.72; g.add(head);
  const mole = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshStandardMaterial({ color: 0x1a0f0a })); mole.position.set(-0.075, 1.7, 0.145); g.add(mole); // his right cheek, facing you
  const tag = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.02), new THREE.MeshStandardMaterial({ color: 0xd9a441, emissive: 0xd9a441, emissiveIntensity: 0.4 })); tag.position.set(0.12, 1.25, 0.27); g.add(tag);
  const arm = new THREE.Group(), sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.5, 4, 8), body.material), hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), skin); sleeve.position.y = 0.28; hand.position.y = 0.62; arm.add(sleeve, hand); arm.position.set(0.27, 1.35, 0.02); arm.visible = false; g.add(arm); g.userData.arm = arm; // raised only to wave back
  g.userData.howard = true; return g;
}
function residentFigure(look = {}) {
  const SK = [0x3b2417, 0x4d2f1f, 0x64402a, 0x7d5236, 0x9a6b48, 0xb98a63, 0xd3a681, 0xe6c0a0], TP = [0x23395b, 0x8c2f39, 0xe9e5db, 0x2f5d50, 0xd9a441, 0x5b3a78, 0x1f6f8b, 0x3a3a3a, 0xb5522e, 0x6e8b3d];
  const g = new THREE.Group(), body = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.9, 4, 10), new THREE.MeshStandardMaterial({ color: TP[look.top ?? 0] })); body.position.y = 0.85; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), new THREE.MeshStandardMaterial({ color: SK[look.skin ?? 3] })); head.position.y = 1.66; g.add(head); g.scale.setScalar(look.height || 1); return g;
}

/**
 * Open the inside of a building. b: { kind: 'home'|'gas'|'corner'|'liquor'|'liquorlaw'|'clinic'|'donut'|'chinese'|'food'|'shop'|other,
 *   name, sub?, upstairs?, howard? (his line), items?: [[name, price]], resident?: { name, look, here: bool, doing: string, at: station id } }
 * use(station, b) → text to show (or null); onExit(). Returns { close }.
 */
export function openInside(b, { use = () => null, onExit = () => {} } = {}) {
  if (Inside.active) Inside.active.close(); let floor = 0, L = layout(b.kind, floor);
  const root = mk('div', { position: 'fixed', inset: '0', zIndex: '60', background: '#0b0d12', touchAction: 'none' }); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Inside ' + b.name);
  const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(2, devicePixelRatio)); root.append(css(renderer.domElement, { width: '100%', height: '100%', display: 'block' }));
  const top = mk('div', { position: 'absolute', left: '12px', top: '12px', right: '12px', color: '#e8edf5', font: '14px system-ui, sans-serif', background: 'rgba(12,14,20,.8)', padding: '10px 12px', borderRadius: '10px', maxWidth: '560px' });
  const title = mk('b', { display: 'block', fontSize: '16px' }), line = mk('div', { marginTop: '4px', opacity: '0.9' }), hint = mk('div', { marginTop: '6px', fontSize: '12px', opacity: '0.7' }, 'WASD to walk · drag to look · E at a gold station · Esc to leave');
  top.append(title, line, hint); root.append(top);
  const pad = mk('div', { position: 'absolute', right: '12px', bottom: '12px', display: 'grid', gridTemplateColumns: 'repeat(3, 52px)', gap: '6px' }), keys = new Set();
  const btn = (t, k) => { const e = mk('button', { height: '48px', borderRadius: '10px', border: '1px solid #39404d', background: 'rgba(20,24,32,.9)', color: '#e8edf5', font: 'bold 15px system-ui' }, t); e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); if (k === 'e') act(); else if (k === 'esc') close(); else keys.add(k); }); e.addEventListener('pointerup', () => keys.delete(k)); e.addEventListener('pointerleave', () => keys.delete(k)); return e; };
  pad.append(mk('span'), btn('▲', 'w'), btn('E', 'e'), btn('◀', 'a'), btn('▼', 's'), btn('▶', 'd'), mk('span'), mk('span'), btn('Exit', 'esc')); root.append(pad); document.body.append(root);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1, 0.05, 80); scene.background = new THREE.Color(0x151820);
  const fill = new THREE.HemisphereLight(0xfff4e0, 0x404858, 1.2); scene.add(fill); const lamp = new THREE.PointLight(0xfff0d0, 18, 30); lamp.position.set(0, 2.7, 0); scene.add(lamp);
  let room = null, stations = [], howard = null, res = null, me = { x: 0, z: 0, yaw: 0, pitch: 0 }, solid = []; const seen = { drop: 0, x: 0, lean: 0, bow: 0, down: 0, wave: 0, duck: 0 }, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function build() {
    if (room) scene.remove(room); room = new THREE.Group(); scene.add(room); const [w, d] = L.size, H = 2.9; solid = [];
    const floorM = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: b.kind === 'home' ? 0x8a6a4a : 0x6f7480, roughness: 0.85 })); floorM.rotation.x = -Math.PI / 2; room.add(floorM);
    const ceil = floorM.clone(); ceil.material = new THREE.MeshStandardMaterial({ color: 0xe8e4da }); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; room.add(ceil);
    const wallM = new THREE.MeshStandardMaterial({ color: b.kind === 'home' ? 0xd8cbb4 : b.kind === 'clinic' ? 0xeef4f4 : 0xb9b2a4, roughness: 0.9 });
    const wall = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), m = new THREE.Mesh(new THREE.BoxGeometry(len, H, 0.12), wallM); m.position.set((x0 + x1) / 2, H / 2, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); room.add(m); solid.push({ x0: Math.min(x0, x1) - 0.25, x1: Math.max(x0, x1) + 0.25, z0: Math.min(z0, z1) - 0.25, z1: Math.max(z0, z1) + 0.25 }); };
    wall(-w / 2, -d / 2, w / 2, -d / 2); wall(-w / 2, -d / 2, -w / 2, d / 2); wall(w / 2, -d / 2, w / 2, d / 2); wall(-w / 2, d / 2, L.door.x - 0.7, d / 2); wall(L.door.x + 0.7, d / 2, w / 2, d / 2);
    for (const q of L.walls) wall(...q);
    const doorM = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.2, 0.08), new THREE.MeshStandardMaterial({ color: 0x5a3a26 })); doorM.position.set(L.door.x, 1.1, d / 2 - 0.05); room.add(doorM);
    for (const f of L.furniture) { const m = new THREE.Mesh(new THREE.BoxGeometry(f.w, f.h, f.d), new THREE.MeshStandardMaterial({ color: f.color, roughness: 0.7, transparent: !f.solid, opacity: f.solid ? 1 : 0.45 })); m.position.set(f.x, f.h / 2, f.z); room.add(m); if (f.solid) solid.push({ x0: f.x - f.w / 2 - 0.25, x1: f.x + f.w / 2 + 0.25, z0: f.z - f.d / 2 - 0.25, z1: f.z + f.d / 2 + 0.25 }); }
    stations = L.stations.map((s) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 24), new THREE.MeshBasicMaterial({ color: 0xffd77a })); m.rotation.x = Math.PI / 2; m.position.set(s.x, 0.04, s.z); room.add(m); return { ...s, m }; });
    howard = null; if (L.howard) { howard = howardFigure(); howard.position.set(L.howard.x, 0, L.howard.z); room.add(howard); }
    res = null; if (b.kind === 'home' && b.resident?.here) { res = residentFigure(b.resident.look); const at = L.stations.find((s) => s.id === b.resident.at) || L.stations[0]; res.position.set(at.x + 0.5, 0, at.z); room.add(res); }
    me = { x: L.door.x, z: d / 2 - 1.3, yaw: 0, pitch: -0.08 }; // just inside the door, facing in
    title.textContent = floor === 1 ? (b.upstairs || 'Upstairs') : b.name + (b.sub ? ' · ' + b.sub : '');
    line.textContent = b.kind === 'home' ? (b.resident ? (b.resident.here ? `${b.resident.name} is ${b.resident.doing}.` : `${b.resident.name} isn't home (${b.resident.doing}). Suggestions wait until they're back.`) : 'Nobody is home.') : `HOWARD: ${floor === 1 ? "Yes, it's me again. I took the back stairs. Have a seat." : b.howard || 'Welcome in. I run the whole place by myself.'}`;
  }
  function act() {
    const s = stations.map((q) => ({ q, d: Math.hypot(q.x - me.x, q.z - me.z) })).sort((a, c) => a.d - c.d)[0]; if (!s || s.d > 1.6) { line.textContent = 'Walk up to a gold ring and press E.'; return; }
    const k = s.q.do; if (k === 'exit') return close();
    if (k === 'up' || k === 'down') { floor = k === 'up' ? 1 : 0; L = layout(b.kind, floor); build(); return; }
    const t = use(s.q, b) ?? (k === 'counter' ? `HOWARD: ${b.items?.length ? 'Today: ' + b.items.map(([n, p]) => `${n}${p ? ' $' + p : ''}`).join(', ') + '. Play money only.' : "What can I do for you? I'm the only one here."}`
      : k === 'consult' ? 'HOWARD: First thing I tell everybody: this is a game, not legal advice. Second thing: I also own the liquor store.'
      : k === 'exam' ? 'HOWARD: The exam room. Talk to your own doctor about any medicine. I just run the front desk, the clinic and the donuts.'
      : k === 'files' ? 'Every file in here says HOWARD on the tab.' : k === 'lift' ? `HOWARD: Upstairs is offices. I clean those too.` : s.q.label);
    line.textContent = t;
  }
  const kd = (e) => { const k = e.key.toLowerCase(); if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'e', 'escape'].includes(k)) { e.stopPropagation(); e.preventDefault(); } if (k === 'escape') return close(); if (k === 'e') return act(); keys.add({ arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' }[k] || k); };
  const ku = (e) => { const k = e.key.toLowerCase(); keys.delete({ arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' }[k] || k); e.stopPropagation(); };
  let drag = null; const pd = (e) => { if (e.target !== renderer.domElement) return; drag = { x: e.clientX, y: e.clientY }; }, pm = (e) => { if (!drag) return; me.yaw -= (e.clientX - drag.x) * 0.005; me.pitch = Math.max(-1, Math.min(1, me.pitch - (e.clientY - drag.y) * 0.004)); drag = { x: e.clientX, y: e.clientY }; }, pu = () => { drag = null; };
  addEventListener('keydown', kd, true); addEventListener('keyup', ku, true); root.addEventListener('pointerdown', pd); addEventListener('pointermove', pm); addEventListener('pointerup', pu);
  let last = performance.now(), raf = 0, t = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    const f = (keys.has('w') ? 1 : 0) - (keys.has('s') ? 1 : 0), sd = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0), sp = 2.2 * dt;
    const nx = me.x + (-Math.sin(me.yaw) * f + Math.cos(me.yaw) * sd) * sp, nz = me.z + (-Math.cos(me.yaw) * f - Math.sin(me.yaw) * sd) * sp, [w, d] = L.size;
    const free = (x, z) => Math.abs(x) < w / 2 - 0.3 && Math.abs(z) < d / 2 - 0.3 && !solid.some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
    if (free(nx, me.z)) me.x = nx; if (free(me.x, nz)) me.z = nz;
    for (const s of stations) s.m.position.y = 0.04 + Math.sin(t * 3 + s.x) * 0.02;
    const B = Inside.body?.() || { drop: 0, lean: 0, x: 0, dark: false }, to = (k, v, r) => { seen[k] += (v - seen[k]) * Math.min(1, dt * r); }; to('drop', still ? 0 : B.drop, 7); to('x', still ? 0 : B.x, 6); to('lean', still ? 0 : B.lean, 4); to('bow', B.lean, 3); lamp.intensity += ((B.dark ? 2.5 : 18) - lamp.intensity) * Math.min(1, dt * 2); fill.intensity += ((B.dark ? 0.22 : 1.2) - fill.intensity) * Math.min(1, dt * 2);
    seen.wave = Math.max(0, seen.wave - dt); seen.duck = Math.max(0, seen.duck - dt); to('down', seen.duck > 0 ? 1 : 0, seen.duck > 0 ? 9 : 3); const px = me.x + Math.cos(me.yaw) * seen.x * 0.7, pz = me.z - Math.sin(me.yaw) * seen.x * 0.7; // where you really are, not just where you stand
    if (howard) { howard.rotation.set(seen.bow * 0.22, Math.atan2(px - howard.position.x, pz - howard.position.z), 0, 'YXZ'); howard.position.y = -seen.down * 0.75; const a = howard.userData.arm; a.visible = seen.wave > 0; a.rotation.z = -0.35 + (still ? 0 : Math.sin(t * 9) * 0.35); } if (res) res.rotation.y = Math.atan2(me.x - res.position.x, me.z - res.position.z);
    cam.position.set(me.x - Math.sin(me.yaw) * seen.lean * 0.3, 1.62 - seen.drop, me.z - Math.cos(me.yaw) * seen.lean * 0.3); cam.rotation.set(me.pitch, me.yaw, 0, 'YXZ');
    const W = root.clientWidth, H = root.clientHeight; if (renderer.domElement.width !== Math.floor(W * renderer.getPixelRatio())) { renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
    renderer.render(scene, cam);
  }
  function close() { cancelAnimationFrame(raf); removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); removeEventListener('pointermove', pm); removeEventListener('pointerup', pu); renderer.dispose(); root.remove(); Inside.active = null; onExit(); }
  build(); raf = requestAnimationFrame(frame);
  const ctl = { close, root, get me() { return me; }, get floor() { return floor; }, act, says(t) { line.textContent = t; }, does(k) { seen[k] = 2.5; }, howard: () => howard, stations: () => stations, building: b, refresh(nb) { Object.assign(b, nb); build(); } };
  Inside.active = ctl; return ctl;
}
/** body: set by a page that lets characters see the player (kc-sees.js); the room asks it every frame. */
export const Inside = { active: null, body: null };
