/**
 * The fishing dock, from the Monolith dock-fishing kit: a wooden dock over animated water. Pick a pole, charge and cast,
 * watch the bobber, set the hook on the bite, reel in bursts without snapping the line, land the fish, keep it in the
 * virtual creel or let it go. The catch log stays in this browser. Rods and fish are game settings, not real gear or
 * biology; nothing here is worth money. Opens on top of any Blueback game; the game waits while you fish.
 *
 * Desktop: WASD walk the dock, drag to look, hold and release the mouse (or C) to cast, Space or click on BITE to set
 * the hook, hold to reel, Esc to leave. Phone: the big button does all of it (hold to charge, let go to cast, tap on
 * BITE, hold to reel), the arrows walk, drag looks.
 */
import * as THREE from './three.module.js';

export const RODS = Object.freeze([{ name: 'Dockside Spinning', strength: 1, reel: 2.4, cast: 1, color: 0xdfa76b }, { name: 'Carbon Sport', strength: 1.25, reel: 2.8, cast: 1.18, color: 0x65ded4 }, { name: 'Heavy Lake Rod', strength: 1.6, reel: 2.2, cast: 0.9, color: 0xaa9aeb }]);
export const FISH = Object.freeze([{ name: 'Bluegill', min: 0.15, max: 0.65, color: 0xc2b767 }, { name: 'Largemouth Bass', min: 0.6, max: 3.5, color: 0x72966c }, { name: 'Channel Catfish', min: 1.2, max: 6, color: 0x8e9ba2 }, { name: 'Golden Lake Trophy', min: 3, max: 8, color: 0xe1b957 }]);
const KEY = 'bb-dock-fishing-v1';

// ——— the fishing itself: pure, testable ———
export const makeFishing = (seed = 20261222) => ({ rng: seed >>> 0, rod: 0, phase: 'idle', time: 0, charge: 0, castRange: 0, flight: 0, wait: 0, biteWindow: 0, distance: 0, stamina: 0, tension: 0, overload: 0, fightTime: 0, fish: null, caught: 0, best: 0, log: [], message: 'Hold to charge a cast. Let go to cast.', event: null });
const rand = (s) => { s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0; return s.rng / 4294967296; };
export function charge(s) { if (s.phase !== 'idle' && s.phase !== 'lost') return false; Object.assign(s, { phase: 'charging', charge: 0, tension: 0, stamina: 0, fish: null, event: null, message: 'Charging… let go toward open water.' }); return true; }
export function cast(s, valid = true) {
  if (s.phase !== 'charging') return false; if (!valid) { s.phase = 'idle'; s.message = 'Aim at open water, away from the dock and the shore.'; return false; }
  s.castRange = (9 + s.charge * 29) * RODS[s.rod].cast; s.distance = s.castRange; s.flight = 0; s.phase = 'flying'; s.wait = 4 + rand(s) * 9; s.message = 'Line away.'; return true;
}
export function strike(s) {
  if (s.phase === 'bite') { const r = rand(s), i = r < 0.4 ? 0 : r < 0.78 ? 1 : r < 0.96 ? 2 : 3, k = FISH[i]; s.fish = { species: i, name: k.name, weight: Math.round((k.min + rand(s) * (k.max - k.min)) * 100) / 100 }; Object.assign(s, { stamina: 25 + s.fish.weight * 8, tension: 0.3, overload: 0, fightTime: 0, phase: 'fight', message: 'Hook set! Reel in bursts; ease off when the line turns red.', event: 'hooked' }); return true; }
  if (s.phase === 'waiting') { s.phase = 'lost'; s.message = 'Too soon: you pulled the bait away before a bite.'; s.event = 'early'; }
  return false;
}
export function step(s, dt, reeling = false) {
  dt = Math.max(0, Math.min(0.1, dt)); s.event = null; s.time += dt;
  if (s.phase === 'charging') s.charge = Math.min(1, s.charge + dt * 0.65);
  else if (s.phase === 'flying') { s.flight += dt; if (s.flight >= 1.15) { s.phase = 'waiting'; s.message = 'Watch the bobber. Strike only on BITE.'; s.event = 'splash'; } }
  else if (s.phase === 'waiting') { s.wait -= dt; if (s.wait <= 0) { s.phase = 'bite'; s.biteWindow = 1.6; s.message = 'BITE! Strike now.'; s.event = 'bite'; } }
  else if (s.phase === 'bite') { s.biteWindow -= dt; if (s.biteWindow <= 0) { s.phase = 'lost'; s.message = 'It got away before you set the hook. Cast again.'; s.event = 'missed'; } }
  else if (s.phase === 'fight') {
    s.fightTime += dt; const rod = RODS[s.rod], surge = Math.max(0, Math.sin(s.fightTime * 1.65 + s.fish.weight) * Math.sin(s.fightTime * 0.47 + 1)), pull = (0.2 + s.fish.weight * 0.065 + surge * 0.58) / rod.strength;
    const target = (reeling ? 0.48 : 0.12) + pull * (reeling ? 0.8 : 0.33); s.tension = Math.max(0, Math.min(1.5, s.tension + (target - s.tension) * (1 - Math.exp(-dt * 3)))); s.overload = s.tension > 1 ? s.overload + dt : Math.max(0, s.overload - dt * 0.8);
    if (reeling) { s.distance = Math.max(1.8, s.distance - rod.reel * dt * Math.max(0.2, 1.1 - s.tension * 0.55)); s.stamina = Math.max(0, s.stamina - dt * (2.1 + 0.4 * rod.strength)); } else { s.distance = Math.min(110, s.distance + dt * (0.25 + surge * 0.6)); s.stamina = Math.max(0, s.stamina - dt * 0.18); }
    if (s.overload > 0.65) { s.phase = 'lost'; s.message = 'The line snapped. Reel in shorter bursts.'; s.event = 'snapped'; }
    else if (s.fightTime > 100 || s.distance >= 110) { s.phase = 'lost'; s.message = 'It ran too far. Reset and try again.'; s.event = 'escaped'; }
    else if (s.distance <= 2.8 && s.stamina <= 5) { s.phase = 'landed'; s.message = `${s.fish.name} landed · ${s.fish.weight.toFixed(2)} kg. Keep it or let it go.`; s.event = 'landed'; }
  }
  return s;
}
export function settle(s, released) {
  if (s.phase !== 'landed' || !s.fish) return false; s.caught++; s.best = Math.max(s.best, s.fish.weight); s.log.unshift({ ...s.fish, released: !!released, n: s.caught }); s.log = s.log.slice(0, 50);
  Object.assign(s, { phase: 'idle', fish: null, event: 'recorded', message: (released ? 'Let go' : 'In the virtual creel') + '. Ready for another cast.' }); return true;
}
export const save = (s) => ({ v: 1, rng: s.rng, rod: s.rod, caught: s.caught, best: s.best, log: s.log.slice(0, 50) });
export function restore(s, d) {
  if (!d || d.v !== 1 || !Number.isInteger(d.rod) || !RODS[d.rod] || !Number.isInteger(d.caught) || d.caught < 0 || !(d.best >= 0) || !Array.isArray(d.log) || d.log.length > 50) return false;
  if (d.log.some((c) => !FISH[c.species] || !(c.weight >= 0 && c.weight <= 10))) return false;
  Object.assign(s, { rng: d.rng >>> 0 || s.rng, rod: d.rod, caught: d.caught, best: d.best, log: d.log.map((c) => ({ species: c.species, name: FISH[c.species].name, weight: c.weight, released: !!c.released, n: c.n | 0 })), phase: 'idle', fish: null }); return true;
}
/** Where you can stand: on the dock boards, not on the bench or the tackle box. */
export const onDock = (x, z) => Math.abs(x) <= 2.35 && z >= -27 && z <= 7.5 && !(Math.abs(x + 1.6) < 1.15 && Math.abs(z + 17) < 0.8) && !(Math.abs(x - 1.8) < 0.8 && Math.abs(z + 3) < 0.65);
/** A cast has to land in open water past the end of the dock. */
export const openWater = (x, z, yaw, range) => { const tx = x + Math.sin(yaw) * range, tz = z + Math.cos(yaw) * range; return tz > -25 && !(Math.abs(tx) < 3.3 && tz < 8.5 && tz > -29); };

// ——— the dock scene ———
const css = (el, o) => { Object.assign(el.style, o); return el; }, mk = (t, o = {}, text = '') => { const e = css(document.createElement(t), o); if (text) e.textContent = text; return e; };
export const Dock = { active: null };
/** Open the dock over the page. title: where you are (e.g. 'Kansas City'). onExit() when you leave. */
export function openDock({ title = 'The dock', onExit = () => {}, say = () => {} } = {}) {
  if (Dock.active) Dock.active.close(); const s = makeFishing(); try { restore(s, JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { /* fresh log */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save(s))); } catch { /* this session only */ } };
  const root = mk('div', { position: 'fixed', inset: '0', zIndex: '60', background: '#83aebc', touchAction: 'none' }); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Fishing dock');
  const R = new THREE.WebGLRenderer({ antialias: true }); R.setPixelRatio(Math.min(2, devicePixelRatio)); root.append(css(R.domElement, { width: '100%', height: '100%', display: 'block' }));
  const hud = mk('div', { position: 'absolute', left: '12px', top: '12px', width: 'min(320px, calc(100% - 24px))', color: '#e8edf5', font: '13px system-ui, sans-serif', background: 'rgba(8,24,39,.88)', padding: '10px 12px', borderRadius: '10px' });
  const head = mk('b', { display: 'block', fontSize: '15px' }, `${title} · fishing dock`), status = mk('div', { marginTop: '4px', color: '#ffda8d', fontWeight: 'bold' }), msg = mk('div', { marginTop: '4px' });
  const bar = (label) => { const w = mk('div', { marginTop: '6px', fontSize: '11px', opacity: '.8' }, label), o = mk('div', { height: '6px', background: '#1f394b', borderRadius: '4px', overflow: 'hidden', marginTop: '3px' }), i = mk('i', { display: 'block', height: '100%', width: '0%', background: '#76e3e1' }); o.append(i); w.append(o); return [w, i]; };
  const [cw, cbar] = bar('Cast power'), [tw, tbar] = bar('Line tension · red means ease off'), nums = mk('div', { marginTop: '6px', fontSize: '12px' });
  const rodSel = mk('select', { width: '100%', marginTop: '6px', padding: '6px', background: '#173043', color: '#e8edf5', border: '1px solid #3b5f73', borderRadius: '6px' }); rodSel.setAttribute('aria-label', 'Fishing pole'); RODS.forEach((r, i) => rodSel.append(new Option(r.name, i))); rodSel.value = s.rod; rodSel.onchange = () => { if (s.phase === 'idle' || s.phase === 'lost') { s.rod = +rodSel.value; keep(); } };
  const btn = (t) => mk('button', { flex: '1', padding: '8px', background: '#173043', color: '#e8edf5', border: '1px solid #3b5f73', borderRadius: '6px', font: 'inherit' }, t), row = mk('div', { display: 'flex', gap: '6px', marginTop: '6px' });
  const keepB = btn('Keep (virtual)'), freeB = btn('Let it go'), leaveB = btn('Leave dock'); row.append(keepB, freeB, leaveB); const log = mk('div', { marginTop: '6px', fontSize: '11px', opacity: '.85', maxHeight: '96px', overflow: 'auto' });
  hud.append(head, status, msg, rodSel, cw, tw, nums, row, log, mk('div', { marginTop: '6px', fontSize: '10px', opacity: '.65' }, 'Game rods and fish, not real gear or biology. Nothing here is worth money.')); root.append(hud);
  const big = mk('button', { position: 'absolute', right: '16px', bottom: '16px', width: '96px', height: '96px', borderRadius: '50%', border: '2px solid #ffda8d', background: 'rgba(33,91,100,.92)', color: '#fff', font: 'bold 15px system-ui' }, 'Cast');
  const pad = mk('div', { position: 'absolute', left: '16px', bottom: '16px', display: 'grid', gridTemplateColumns: 'repeat(3, 46px)', gap: '5px' }), keys = new Set();
  const arrow = (t, k) => { const e = mk('button', { height: '44px', borderRadius: '9px', border: '1px solid #39404d', background: 'rgba(20,24,32,.85)', color: '#fff' }, t); e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); keys.add(k); }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) e.addEventListener(n, () => keys.delete(k)); return e; };
  pad.append(mk('span'), arrow('▲', 'w'), mk('span'), arrow('◀', 'a'), arrow('▼', 's'), arrow('▶', 'd')); root.append(big, pad); document.body.append(root);

  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(67, 1, 0.05, 500); scene.background = new THREE.Color(0x83aebc); scene.fog = new THREE.Fog(0x83aebc, 110, 310);
  scene.add(new THREE.HemisphereLight(0xdaefff, 0x596d48, 2.4)); const sun = new THREE.DirectionalLight(0xffe6bc, 2.4); sun.position.set(-40, 80, 30); scene.add(sun);
  const geo = new THREE.BoxGeometry(1, 1, 1), M = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }), box = (x, y, z, w, h, d, c) => { const o = new THREE.Mesh(geo, M(c)); o.position.set(x, y, z); o.scale.set(w, h, d); scene.add(o); return o; };
  const waterM = new THREE.ShaderMaterial({ uniforms: { time: { value: 0 } }, side: THREE.DoubleSide, vertexShader: 'uniform float time;varying vec2 v;varying float w;void main(){vec3 p=position;p.z=sin(p.x*.18+time*.9)*.09+cos(p.y*.15-time*.65)*.07;w=p.z;v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float time;varying vec2 v;varying float w;void main(){float b=sin(v.x*650.+sin(v.y*160.+time)*1.5+time*2.);vec3 c=mix(vec3(.035,.22,.27),vec3(.17,.43,.46),.5+w*2.);c+=pow(max(0.,b),18.)*.045;gl_FragColor=vec4(c,1.);}' });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(450, 450, 110, 110), waterM); water.rotation.x = -Math.PI / 2; scene.add(water);
  box(0, -0.8, -65, 260, 2, 75, 0x587354); box(0, -0.1, -28.5, 160, 0.8, 4, 0x9d9474); for (let i = 0; i < 60; i++) box(0, 0.58, -27.7 + i * 0.6, 6, 0.22, 0.56, i % 3 ? 0xa08465 : 0x92745a);
  for (let i = 0; i < 8; i++) for (const sx of [-1, 1]) { box(sx * 2.65, -1.1, -25 + i * 4.4, 0.28, 4.2, 0.28, 0x67513e); if (i < 6) box(sx * 2.75, 1.35, -25 + i * 4.4, 0.16, 1.4, 0.16, 0x82674c); }
  for (const sx of [-1, 1]) box(sx * 2.75, 1.9, -14, 0.12, 0.12, 22, 0xae9271); box(-1.6, 1, -17, 1.8, 0.18, 1, 0x7d614b); box(-1.6, 1.45, -17.4, 1.8, 0.8, 0.15, 0x7d614b); box(1.8, 1.1, -3, 1, 0.6, 0.7, 0x6a8a92);
  for (let i = 0; i < 48; i++) { const px = -105 + (i * 37 % 210), pz = -35 - (i * 17 % 55), h = 5 + i % 6, t = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, h, 6), M(0x6b5b43)); t.position.set(px, h / 2, pz); scene.add(t); const c = new THREE.Mesh(new THREE.ConeGeometry(2.2 + i % 3, h * 0.95, 7), M(i % 2 ? 0x426b4c : 0x365a45)); c.position.set(px, h, pz); scene.add(c); }
  const segs = Array.from({ length: 16 }, (_, i) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.014 + (15 - i) * 0.001, 0.018 + (15 - i) * 0.001, 1, 7), M(0xdfa76b)); scene.add(o); return o; });
  const UP = new THREE.Vector3(0, 1, 0), tip = new THREE.Vector3(), linePts = new Float32Array(33 * 3), lineG = new THREE.BufferGeometry(); lineG.setAttribute('position', new THREE.BufferAttribute(linePts, 3)); const line = new THREE.Line(lineG, new THREE.LineBasicMaterial({ color: 0xf2e5b7 })); line.frustumCulled = false; scene.add(line);
  const bob = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), M(0xf17663)); scene.add(bob); const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.33, 32), new THREE.MeshBasicMaterial({ color: 0xd9e8d9, transparent: true, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; scene.add(ring);
  const fishM = new THREE.Group(), body = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), M(0x819773)); body.scale.set(0.23, 0.36, 0.78); fishM.add(body); const tail = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.55, 3), M(0x6e866a)); tail.rotation.x = -Math.PI / 2; tail.position.z = -0.9; fishM.add(tail); scene.add(fishM);
  const me = { x: 0, z: 5.7, yaw: 0, pitch: -0.08 } // facing the open water, from = { x: 0, z: 0 }, dir = { x: 0, z: 1 }; let reel = false, held = false, t = 0, raf = 0, last = performance.now(), drag = null;
  const down = () => { if (s.phase === 'idle' || s.phase === 'lost') held = charge(s); else if (s.phase === 'bite' || s.phase === 'waiting') { strike(s); reel = s.phase === 'fight'; } else if (s.phase === 'fight') reel = true; };
  const up = () => { if (s.phase === 'charging') { from.x = me.x; from.z = me.z; dir.x = Math.sin(me.yaw); dir.z = Math.cos(me.yaw); cast(s, openWater(me.x, me.z, me.yaw, (9 + s.charge * 29) * RODS[s.rod].cast)); } held = false; reel = false; };
  big.addEventListener('pointerdown', (e) => { e.preventDefault(); down(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) big.addEventListener(n, up);
  keepB.onclick = () => { if (settle(s, false)) keep(); }; freeB.onclick = () => { if (settle(s, true)) keep(); }; leaveB.onclick = () => close();
  R.domElement.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, moved: 0, b: e.button }; R.domElement.setPointerCapture(e.pointerId); if (e.button === 0 && e.pointerType === 'mouse') down(); });
  R.domElement.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; if (drag.b === 2 || e.pointerType !== 'mouse') { me.yaw -= dx * 0.005; me.pitch = Math.max(-1.1, Math.min(0.7, me.pitch - dy * 0.004)); } });
  R.domElement.addEventListener('pointerup', (e) => { if (drag?.b === 0 && e.pointerType === 'mouse') up(); drag = null; }); R.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
  const kd = (e) => { const k = e.key.toLowerCase(); if (['w', 'a', 's', 'd', 'c', ' ', 'escape', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { e.preventDefault(); e.stopPropagation(); } if (k === 'escape') return close(); if (e.repeat) return; if (k === 'c') down(); else if (k === ' ') { if (s.phase === 'bite' || s.phase === 'waiting') strike(s); reel = s.phase === 'fight'; } else keys.add({ arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' }[k] || k); };
  const ku = (e) => { const k = e.key.toLowerCase(); e.stopPropagation(); if (k === 'c') up(); else if (k === ' ') reel = false; else keys.delete({ arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' }[k] || k); };
  addEventListener('keydown', kd, true); addEventListener('keyup', ku, true);
  let hudT = 0; const hudDraw = () => { status.textContent = s.phase.toUpperCase(); msg.textContent = s.message; cbar.style.width = (s.phase === 'charging' ? s.charge * 100 : 0) + '%'; tbar.style.width = Math.min(100, s.tension * 100) + '%'; tbar.style.background = s.tension > 0.9 ? '#f17972' : s.tension > 0.65 ? '#edc16e' : '#72d7c2';
    nums.textContent = (s.phase === 'fight' ? `Line ${s.distance.toFixed(1)} m · fish stamina ${Math.ceil(s.stamina)} · ` : '') + `Catches ${s.caught} · best ${s.best.toFixed(2)} kg`; keepB.disabled = freeB.disabled = s.phase !== 'landed'; rodSel.disabled = !(s.phase === 'idle' || s.phase === 'lost');
    big.textContent = { idle: 'Cast', lost: 'Cast', charging: 'Let go', flying: '…', waiting: 'Wait', bite: 'STRIKE', fight: 'Reel', landed: 'Landed' }[s.phase]; log.textContent = ''; for (const c of s.log.slice(0, 8)) log.append(mk('div', {}, `${c.name} · ${c.weight.toFixed(2)} kg · ${c.released ? 'let go' : 'kept'}`)); };
  function frame(now) {
    raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    if (s.phase === 'idle' || s.phase === 'lost' || s.phase === 'landed') { const f = (keys.has('w') ? 1 : 0) - (keys.has('s') ? 1 : 0), r = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0), n = Math.hypot(f, r) || 1, nx = me.x + (Math.sin(me.yaw) * f - Math.cos(me.yaw) * r) / n * dt * 2, nz = me.z + (Math.cos(me.yaw) * f + Math.sin(me.yaw) * r) / n * dt * 2; if (onDock(nx, me.z)) me.x = nx; if (onDock(me.x, nz)) me.z = nz; }
    step(s, dt, reel); if (s.event === 'landed') say(s.message); hudT += dt; if (hudT > 0.08 || s.event) { hudT = 0; hudDraw(); }
    waterM.uniforms.time.value = t; cam.position.set(me.x, 2.35, me.z); const fl = new THREE.Vector3(Math.sin(me.yaw), 0, Math.cos(me.yaw)), rt = new THREE.Vector3(-Math.cos(me.yaw), 0, Math.sin(me.yaw));
    cam.lookAt(me.x + Math.sin(me.yaw) * Math.cos(me.pitch), 2.35 + Math.sin(me.pitch), me.z + Math.cos(me.yaw) * Math.cos(me.pitch));
    const hand = cam.position.clone().addScaledVector(fl, 0.45).addScaledVector(rt, 0.38); hand.y -= 0.6; let prev = hand.clone(); const bend = s.phase === 'fight' ? Math.min(0.95, s.tension * 0.8) : s.phase === 'charging' ? -s.charge * 0.7 : 0.08;
    segs.forEach((o, i) => { const k = (i + 1) / 16, p = hand.clone().addScaledVector(fl, k * 3.1); p.y += 0.3 + k * 0.9 - bend * k * k; const d = p.clone().sub(prev); o.position.copy(prev).add(p).multiplyScalar(0.5); o.scale.y = d.length(); o.quaternion.setFromUnitVectors(UP, d.normalize()); o.material.color.setHex(RODS[s.rod].color); prev = p; }); tip.copy(prev);
    const on = ['flying', 'waiting', 'bite', 'fight', 'landed'].includes(s.phase); line.visible = on; bob.visible = on && s.phase !== 'landed'; fishM.visible = s.phase === 'landed' || (s.phase === 'fight' && s.distance < 9); ring.visible = ['waiting', 'bite', 'fight'].includes(s.phase);
    let bx = from.x + dir.x * s.distance, bz = from.z + dir.z * s.distance, by = 0.15 + Math.sin(t * 2) * 0.04;
    if (s.phase === 'flying') { const k = Math.min(1, s.flight / 1.15); bx = from.x + dir.x * s.castRange * k; bz = from.z + dir.z * s.castRange * k; by = 2 * (1 - k) + 7 * Math.sin(Math.PI * k) + 0.1; }
    if (s.phase === 'bite') by = -0.12 + Math.sin(t * 24) * 0.09; if (s.phase === 'fight') { bx += Math.sin(s.fightTime * 1.6) * Math.min(2, s.distance * 0.07); by = -0.05 + Math.sin(t * 8) * 0.07; }
    bob.position.set(bx, by, bz); ring.position.set(bx, 0.11, bz); ring.scale.setScalar(1 + ((t * 0.7) % 1) * 3); ring.material.opacity = 0.35 * (1 - ((t * 0.7) % 1));
    const end = s.phase === 'landed' ? hand.clone().addScaledVector(fl, 2).setY(1.4) : new THREE.Vector3(bx, by, bz);
    for (let i = 0; i < 33; i++) { const k = i / 32, p = tip.clone().lerp(end, k); p.y -= Math.sin(Math.PI * k) * (s.phase === 'fight' ? 0.07 : 0.45); linePts.set([p.x, p.y, p.z], i * 3); } lineG.attributes.position.needsUpdate = true;
    if (s.fish) { fishM.scale.setScalar(0.6 + Math.sqrt(s.fish.weight) * 0.25); body.material.color.setHex(FISH[s.fish.species].color); fishM.position.copy(end); fishM.position.y = s.phase === 'landed' ? 1.5 : -0.15; fishM.rotation.set(0, t * 1.5, Math.sin(t * 5) * 0.12); }
    const W = root.clientWidth, H = root.clientHeight; if (R.domElement.width !== Math.floor(W * R.getPixelRatio())) { R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); } R.render(scene, cam);
  }
  function close() { if (s.phase === 'landed') settle(s, true); keep(); cancelAnimationFrame(raf); removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); R.dispose(); root.remove(); Dock.active = null; onExit(s); }
  hudDraw(); raf = requestAnimationFrame(frame); const ctl = { close, state: s, me, down, up, root }; Dock.active = ctl; return ctl;
}
