// Blueback University Operating Room. Soft tissue (MLS-MPM in a worker),
// scalpel cuts that split the mesh, bleeding, suction, cautery and clips,
// a training-model patient monitor, measured motion, JSON/NDJSON export and
// an optional local WebSocket haptic bridge (institute/surgical-sim/haptic_bridge.py).
import * as THREE from '../casino-floor/three.module.js';
import { OrbitControls } from '../casino-floor/anatomy-kit.js';
import { PROCEDURES as original, TissueField, MotionMeter, vitals, MM_PER_UNIT, MAX_VERTICES } from './operating-room-core.js';

import {setupRoom} from './or-kit.js';
import {attachYieldingOrbit,readSuiteHandoff} from './blueback-sim-addon.js';
import {EXTRA_PROCEDURES} from './or-procedures.js';
const PROCEDURES=[...original,...EXTRA_PROCEDURES];
const $ = s => document.querySelector(s);
const narrow = matchMedia('(max-width: 900px)').matches;
if (narrow) document.body.classList.add('closed');
$('#panelToggle').onclick = () => document.body.classList.toggle('closed');

// ---------- scene ----------
const canvas = $('#view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 100);
camera.position.set(0, 6.2, 5.6);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.mouseButtons = { LEFT: null, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
controls.touches = { ONE: null, TWO: THREE.TOUCH.DOLLY_ROTATE };
controls.minDistance = 2.5; controls.maxDistance = 14; controls.maxPolarAngle = Math.PI * 0.48;
scene.add(new THREE.HemisphereLight(0xe6f0ff, 0x1a1010, 0.8));
const lamp = new THREE.DirectionalLight(0xfff4e6, 1.6); lamp.position.set(2.5, 9, 4); scene.add(lamp);
const rim = new THREE.DirectionalLight(0x6aa8ff, 0.45); rim.position.set(-5, 4, -5); scene.add(rim);

// Drapes around the field.
const drape = new THREE.Mesh(new THREE.RingGeometry(2.6, 9, 48, 1), new THREE.MeshStandardMaterial({ color: 0x1f6f78, roughness: 0.9 }));
drape.rotation.x = -Math.PI / 2; drape.position.y = -0.05; scene.add(drape);

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- state ----------
let proc = PROCEDURES[0], field, geom, mesh, wire, bed, worker, generation = 0;
let particleNow = null, frames = 0, startTime = performance.now() / 1000;
let activePointer=null,lastHaptic=-Infinity;
let tool = 'scalpel', down = false, lastHit = null, lastTime = 0;
const meter = new MotionMeter();
const patient = { hr: 72, sys: 118, dia: 76, spo2: 99, loss: 0, bleeds: 0 };
const score = { clips: 0, burns: 0, stopped: 0, midline: 0, offTarget: 0, blocked: 0 };
const fx = new THREE.Group(); scene.add(fx);
let bleeds = [];
const tissueMat = new THREE.MeshPhysicalMaterial({ color: 0xd88a80, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.35, sheen: 0.4, sheenColor: new THREE.Color(0xffc0b0), side: THREE.DoubleSide });
const bedMat = new THREE.MeshPhysicalMaterial({ color: 0x7a1c1c, roughness: 0.3, clearcoat: 0.8, emissive: 0x1a0303 });
const wireMat = new THREE.MeshBasicMaterial({ color: 0x0b1220, wireframe: true, transparent: true, opacity: 0.25 });
const layerMat = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false });
const skull = new THREE.Mesh(new THREE.SphereGeometry(2.75, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.42), layerMat(0xe7e2d8, 0.92));
const dura = new THREE.Mesh(new THREE.SphereGeometry(2.6, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.42), layerMat(0xc9d2dc, 0.55));
skull.position.y = -1.35; dura.position.y = -1.3; scene.add(skull, dura);

// ---------- procedures menu ----------
const procBox = $('#procs');
let group = '';
for (const p of PROCEDURES) {
  if (p.group !== group) { group = p.group; procBox.insertAdjacentHTML('beforeend', `<div class="grp">${group}</div>`); }
  const b = document.createElement('button');
  b.className = 'proc'; b.textContent = p.name; b.dataset.id = p.id;
  b.onclick = () => { load(p); if (narrow) document.body.classList.add('closed'); };
  procBox.append(b);
}

function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2200); }

function applyView(view) {
  if (view === 'fluoro') {
    scene.background = new THREE.Color(0x0a0d10); tissueMat.color.setHex(0x9aa7b3); tissueMat.emissive.setHex(0x1b2630); tissueMat.clearcoat = 0; drape.visible = false;
  } else if (view === 'ultrasound') {
    scene.background = new THREE.Color(0x030806); tissueMat.color.setHex(0x8fbfa4); tissueMat.emissive.setHex(0x0c2219); tissueMat.clearcoat = 0.1; drape.visible = false;
  } else {
    scene.background = new THREE.Color(0x060a12); tissueMat.color.setHex(proc.color); tissueMat.emissive.setHex(0); tissueMat.clearcoat = 0.6; drape.visible = true;
  }
}

// Incision guide line for the foundations module.
const guide = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0x1d4ed8, dashSize: 0.12, gapSize: 0.08 }));
scene.add(guide);

function load(p) {
  if(!p)return;release();lastHaptic=-Infinity;hapticIn=0;
  proc = p;
  document.querySelectorAll('.proc').forEach(b => b.classList.toggle('on', b.dataset.id === p.id));
  $('#pname').textContent = p.name; $('#pgoal').textContent = p.goal;
  $('#pskills').innerHTML = p.skills.map(s => `<li>${s}</li>`).join('');
  $('#layers').hidden = !p.layers; $('#skull').checked = true; $('#dura').checked = true;
  skull.visible = dura.visible = !!p.layers;
  field = new TissueField({ shape: p.shape });
  if (mesh) { scene.remove(mesh, wire); geom.dispose(); }
  geom = new THREE.BufferGeometry();
  mesh = new THREE.Mesh(geom, tissueMat); wire = new THREE.Mesh(geom, wireMat); wire.visible = $('#wire').checked;
  scene.add(mesh, wire);
  // The wound bed: deeper tissue that shows through an opened incision.
  if (bed) { scene.remove(bed); bed.geometry.dispose(); }
  const bg = new THREE.PlaneGeometry(field.size, field.size, 48, 48); bg.rotateX(-Math.PI / 2);
  const bp = bg.attributes.position;
  for (let i = 0; i < bp.count; i++) bp.setY(i, field.h(bp.getX(i), bp.getZ(i)) - 0.09);
  bg.computeVertexNormals();
  bed = new THREE.Mesh(bg, bedMat); scene.add(bed);
  rebuild();
  fx.clear(); bleeds = [];
  Object.assign(patient, { hr: 72, sys: 118, dia: 76, spo2: 99, loss: 0, bleeds: 0 });
  Object.assign(score, { clips: 0, burns: 0, stopped: 0, midline: 0, offTarget: 0, blocked: 0 });
  meter.reset(); recorder.clear(); startTime = performance.now() / 1000;
  applyView(p.view);
  // the marked line for the incision module, the midline for the abdomen
  const pts = p.id === 'incision' ? [[-1.4, 0, 0.3], [1.4, 0, 0.3]] : ['laparotomy','open_laparotomy'].includes(p.id) ? [[0, 0, -1.6], [0, 0, 1.6]] : null;
  guide.visible = !!pts;
  if (pts) { guide.geometry.setFromPoints(pts.map(([x, , z]) => new THREE.Vector3(x, field.h(x, z) + 0.02, z))); guide.computeLineDistances(); }
  startPhysics();
  room.load(p,field);
}

function rebuild() {
  const n = field.vertexCount;
  const pos = new Float32Array(n * 3);
  field.deform(pos, particleNow, performance.now() / 1000);
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geom.setIndex(field.indices);
  geom.computeVertexNormals();
  geom.computeBoundingSphere();
}

function updateSurface() {
  const attr = geom.attributes.position;
  if (attr.count !== field.vertexCount) return rebuild();
  field.deform(attr.array, particleNow, performance.now() / 1000);
  attr.needsUpdate = true;
  geom.computeVertexNormals();
  geom.computeBoundingSphere();
}

// ---------- physics worker ----------
function startPhysics() {
  generation++; particleNow = null;
  if (!worker) {
    worker = new Worker(new URL('./operating-room-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = e => {
      const m = e.data;
      if (m.generation !== generation) return;
      if (!particleNow || particleNow.length !== m.buffer.length) particleNow = new Float32Array(m.buffer.length);
      particleNow.set(m.buffer);
      worker.postMessage({ type: 'buffer', generation, buffer: m.buffer }, [m.buffer.buffer]);
      physicsMs = physicsMs * 0.9 + m.ms * 0.1;
    };
    worker.onerror = () => toast('Physics could not start in this browser; the tissue will not move.');
  }
  worker.postMessage({ type: 'init', generation, particles: field.particleDomain, stiffness: proc.id === 'ultrasound' ? 1.1e4 : 1.4e4 });
}
let physicsMs = 0;

function sendTool(active, hit, vel) {
  if (!worker || !field) return;
  const grab = tool === 'retractor';
  const p = hit ? field.map.toDomain(hit.x, hit.y - (grab ? 0.02 : 0.06), hit.z) : [0, 0, 0];
  const s = field.map.s;
  worker.postMessage({ type: 'tool', active, grab, radius: grab ? 0.13 : 0.08, pos: p, vel: vel ? [vel.x * s, vel.y * s, vel.z * s] : [0, 0, 0] });
}

// ---------- bleeding and instruments ----------
const bloodMat = new THREE.MeshPhysicalMaterial({ color: 0x8a0a0a, roughness: 0.12, clearcoat: 1, emissive: 0x200000 });
function spawnBleed(at) {
  if (bleeds.length >= 18) return;
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24), bloodMat);
  m.rotation.x = -Math.PI / 2; m.position.set(at.x, at.y + 0.015, at.z); m.scale.setScalar(0.03);
  fx.add(m);
  bleeds.push({ mesh: m, at: at.clone(), size: 0.03, rate: 0.05 + Math.random() * 0.05 });
}
function mark(at, color, r = 0.05) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 16), new THREE.MeshBasicMaterial({ color }));
  m.rotation.x = -Math.PI / 2; m.position.set(at.x, at.y + 0.012, at.z); fx.add(m);
}
function nearBleeds(at, r) { return bleeds.filter(b => b.at.distanceTo(at) < r); }
function stopBleed(b) { fx.remove(b.mesh); bleeds.splice(bleeds.indexOf(b), 1); score.stopped++; }

function placeClip(at) {
  const c = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.06), new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 0.9, roughness: 0.25 }));
  c.position.set(at.x, at.y + 0.05, at.z); c.rotation.y = Math.random() * Math.PI; fx.add(c);
  score.clips++;
  nearBleeds(at, 0.35).forEach(stopBleed);
  if (proc.id === 'endovascular') { const ridge = 0.25 * Math.sin(at.z * 1.3); if (Math.abs(at.x - ridge) > 0.3) score.offTarget++; }
  if (proc.nodule) { const [nx, nz] = proc.nodule; if (Math.hypot(at.x - nx, at.z - nz) > 0.35) score.offTarget++; else toast('Nodule marked.'); }
}

// ---------- pointer ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function hitAt(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const h = ray.intersectObject(mesh, false)[0];
  return h ? room.point(h.point) : null;
}
const ring = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.11, 28), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, depthTest: false }));
ring.rotation.x = -Math.PI / 2; ring.renderOrder = 5; ring.visible = false; scene.add(ring);
const TOOL_COLOR = { scalpel: 0x38bdf8, retractor: 0xfacc15, suction: 0x4ade80, cautery: 0xf87171, clip: 0xe5e7eb };

function layersClosed() {
  if (!proc.layers) return false;
  if ($('#skull').checked) { toast('Open the skull flap first.'); return true; }
  if ($('#dura').checked && tool !== 'retractor') { toast('Open the dura before working on the cortex.'); return true; }
  return false;
}

canvas.addEventListener('pointerdown', e => {
  if (down || e.button !== 0 || !mesh || e.shiftKey) return;
  const h = hitAt(e); if (!h) return;
  if (layersClosed()) { score.blocked++; return; }
  if (!room.contact(h,null)) return;
  controls.enabled=false;activePointer=e.pointerId;canvas.setPointerCapture(e.pointerId);
  if(['suture','needle_driver','pack_clamp'].includes(tool))mark(h,0xffe680,.07);
  down = true; lastHit = h.clone(); lastTime = performance.now() / 1000;
  meter.down([h.x, h.y, h.z], lastTime);
  recorder.event('contact_start', h);
  if (tool === 'clip') placeClip(h);
  if (tool === 'cautery') cauterize(h);
  sendTool(true, h, null);
});
canvas.addEventListener('pointermove', e => {
  if(down && e.pointerId!==activePointer)return;
  const h = hitAt(e);
  ring.visible = !!h;
  if (h) ring.position.set(h.x, h.y + 0.03, h.z);
  if (!down) return;
  if(!h){if(room.engine.profile.gates.clutchRequired)room.engine.state.outOfWorkspace=true;release();return;}
  if(!room.contact(h,lastHit)){release();return;}
  const t = performance.now() / 1000, dt = Math.max(1e-3, t - lastTime);
  const vel = h.clone().sub(lastHit).divideScalar(dt);
  meter.move([h.x, h.y, h.z], t);
  sendTool(true, h, vel);
  if (tool === 'scalpel' && h.distanceTo(lastHit) > 0.06) {
    const split = field.cut([lastHit.x, lastHit.y, lastHit.z], [h.x, h.y, h.z], t);
    if (split) {
      rebuild();
      if (proc.shape === 'cortex' && Math.abs(h.x) < 0.18) score.midline++;
      if (Math.random() < (proc.bleedy ? 0.6 : 0.25)) spawnBleed(h);
      if (field.vertexCount > MAX_VERTICES) toast('The field is full of cuts. Press Reset for fresh tissue.');
    }
    lastHit.copy(h); lastTime = t;
  } else if (tool !== 'scalpel') {
    if (tool === 'suction') nearBleeds(h, 0.45).forEach(b => { b.size = Math.max(0.03, b.size * 0.9); });
    if (tool === 'cautery' && h.distanceTo(lastHit) > 0.12) cauterize(h);
    if (h.distanceTo(lastHit) > 0.02) { lastHit.copy(h); lastTime = t; }
  }
});
function cauterize(h) {
  const hits = nearBleeds(h, 0.3);
  if (hits.length) hits.forEach(stopBleed); else { score.burns++; mark(h, 0x2a1a12, 0.045); }
}
function release(e) {
  if (!down || (e?.pointerId!=null && e.pointerId!==activePointer)) return;
  activePointer=null;controls.enabled=true;room.unlock();
  down = false; meter.up(); sendTool(false, null, null);
  recorder.event('contact_end', lastHit);
}
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('lostpointercapture',release);
addEventListener('blur',release);
canvas.addEventListener('pointerleave', () => { ring.visible = false; });

attachYieldingOrbit(canvas,camera,controls.target,()=>down,controls);
const room=setupRoom({THREE,scene,controls,toast,log:event=>recorder.event(event,null),toolChosen:name=>{
  tool=name;ring.material.color.setHex(TOOL_COLOR[tool]??0x4ff8db);
}});
$('#reset').onclick = () => load(proc);
$('#wire').onchange = e => { wire.visible = e.target.checked; };
$('#skull').onchange = e => { skull.visible = e.target.checked; if (!e.target.checked) toast('Skull flap lifted.'); };
$('#dura').onchange = e => {
  if (!e.target.checked && $('#skull').checked) { e.target.checked = true; toast('Lift the skull flap before opening the dura.'); score.blocked++; return; }
  dura.visible = e.target.checked; if (!e.target.checked) toast('Dura opened.');
};

// ---------- metrics ----------
const METRICS = [
  ['speed', 'Tip speed', v => v.toFixed(0) + ' mm/s'],
  ['path', 'Path length', v => v.toFixed(0) + ' mm'],
  ['economy', 'Straightness', v => (v * 100).toFixed(0) + '%'],
  ['jerk', 'Smoothness (jerk)', v => (v / 1000).toFixed(1) + ' k'],
  ['force', 'Model force', v => v.toFixed(2) + ' N'],
  ['cuts', 'Cut strokes', v => v],
  ['bleeds', 'Active bleeds', v => v],
  ['stopped', 'Bleeds stopped', v => v],
  ['clips', 'Clips', v => v],
  ['burns', 'Burns (no bleed)', v => v],
  ['time', 'Time', v => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`],
  ['physics', 'Physics step', v => v.toFixed(1) + ' ms'],
];
$('#metrics').innerHTML = METRICS.map(([k, l]) => `<div class="m"><span>${l}</span><b id="m_${k}">0</b></div>`).join('');
let hapticIn = 0;
function modelForce() {
  if (!down) return 0;
  if (hapticIn&&performance.now()-lastHaptic<500) return hapticIn;
  if (tool === 'scalpel') return 1.8 + 0.004 * meter.speed;
  if (tool === 'retractor') return 1.15 + 0.25 * Math.log1p(field.cuts);
  return 0.6;
}
function snapshot() {
  return {
    speed: meter.speed, path: meter.path, economy: meter.economy, jerk: meter.meanJerk, force: modelForce(),
    cuts: field.cuts, bleeds: bleeds.length, stopped: score.stopped, clips: score.clips, burns: score.burns,
    time: performance.now() / 1000 - startTime, physics: physicsMs,
    step:room.engine.state.step,packs:room.engine.state.packs,pressureDial:room.engine.state.pressure,
    protectedContacts:room.engine.state.noFlyBreaches,taskClock:room.engine.state.clock,wrist:room.engine.state.roll,
    tension:room.engine.state.tension,clamped:Number(room.engine.state.clamped),
  };
}

// ---------- recorder and haptic bridge ----------
const recorder = {
  frames: [], ws: null, last: 0,
  clear() { this.frames = []; $('#frames').textContent = 0; },
  push(f) { if (this.frames.length >= 20000) this.frames.shift(); this.frames.push(f); },
  base() { return { ts: Date.now(), simId: proc.id, tool:room.selected, track:room.engine.profile.track, sessionMeta:room.engine.handoff }; },
  event(name, at) {
    const f = { type: 'tool_event', event: name, ...this.base(), at: at ? [at.x, at.y, at.z].map(v => +(v * MM_PER_UNIT).toFixed(1)) : null, forceN: +modelForce().toFixed(2) };
    this.push(f); this.send(f);
  },
  frame(s) {
    const f = { type: 'telemetry_frame', ...this.base(), schema: 'blueback-or-v1',
      params: { 'Tip L Vel': +(s.speed / 10).toFixed(2), 'Path Len': +s.path.toFixed(1), 'Force N': +s.force.toFixed(2), 'Cut Splits': field.splits, 'Clips/Coag': s.clips + s.stopped },
      metrics: Object.fromEntries(Object.entries(s).map(([k, v]) => [k, +(+v).toFixed(3)])),
      vitals: { hr: Math.round(patient.hr), bp: `${patient.sys}/${patient.dia}`, spo2: patient.spo2, lossMl: Math.round(patient.loss) } };
    this.push(f); this.send(f);
    $('#frames').textContent = this.frames.length;
  },
  send(f) { if (this.ws && this.ws.readyState === 1 && this.ws.bufferedAmount < 1 << 20) this.ws.send(JSON.stringify(f)); },
  save(kind) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const body = kind === 'ndjson' ? this.frames.map(f => JSON.stringify(f)).join('\n') + '\n'
      : JSON.stringify({ exportedAt: new Date().toISOString(), schema: 'blueback-or-v1', procedure: proc.id, sessionMeta:room.engine.handoff, track:room.engine.profile.track, count: this.frames.length, frames: this.frames }, null, 1);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([body], { type: kind === 'ndjson' ? 'application/x-ndjson' : 'application/json' }));
    a.download = `blueback-or-${proc.id}-${stamp}.${kind}`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
};
$('#jsonBtn').onclick = () => recorder.save('json');
$('#ndBtn').onclick = () => recorder.save('ndjson');
const wsState = (cls, text) => { const el = $('#wsState'); el.className = 'dot ' + cls; el.textContent = text; };
$('#wsBtn').onclick = () => {
  if (recorder.ws) { recorder.ws.close(); return; }
  const url = $('#wsUrl').value.trim();
  if (!/^wss?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(url)) { wsState('err', 'Only a bridge on this computer (localhost)'); return; }
  wsState('', 'Connecting…');
  let ws;
  try { ws = new WebSocket(url); } catch { wsState('err', 'Could not connect'); return; }
  recorder.ws = ws; $('#wsBtn').textContent = 'Disconnect';
  ws.onopen = () => { wsState('live', 'Live'); ws.send(JSON.stringify({ type: 'session_hello', client: 'BluebackOR/1.0', schema: 'blueback-or-v1', ts: Date.now() })); };
  ws.onmessage = ev => { try { const m = JSON.parse(ev.data); if (Number.isFinite(m.forceN) && m.forceN>=0 && m.forceN<=1000 && down) { lastHaptic=performance.now();hapticIn = m.forceN; $('#hapIn').textContent = m.forceN.toFixed(2); } } catch { /* not JSON */ } };
  ws.onerror = () => wsState('err', 'Bridge not reachable. Is haptic_bridge.py running?');
  ws.onclose = () => { recorder.ws = null; hapticIn = 0; $('#wsBtn').textContent = 'Connect'; if (!$('#wsState').classList.contains('err')) wsState('', 'Not connected'); };
};

// ---------- debrief ----------
function grade() {
  const s = snapshot(), rows = [], notes = [];
  rows.push(['Time', METRICS.find(m => m[0] === 'time')[2](s.time)], ['Path length', s.path.toFixed(0) + ' mm'], ['Straightness of strokes', (s.economy * 100).toFixed(0) + '%'],
    ['Cut strokes', field.cuts], ['Blood loss (model)', Math.round(patient.loss) + ' mL'], ['Bleeds stopped', score.stopped], ['Bleeds still active', bleeds.length], ['Burns without a bleed', score.burns]);
  if (proc.layers) rows.push(['Cuts on the midline', score.midline], ['Tried before opening layers', score.blocked]);
  if (proc.id === 'endovascular' || proc.nodule) rows.push(['Clips off target', score.offTarget]);
  if (bleeds.length) notes.push('Stop every active bleed before you finish.');
  if (s.economy < 0.75 && meter.strokes > 2) notes.push('Your strokes wander. Plan the line, then move in one smooth pass.');
  if (score.burns > 3) notes.push('Cautery on dry tissue burns it. Suction first, find the source, then cauterise.');
  if (score.midline) notes.push('Stay off the midline fissure: large draining veins run there.');
  if (proc.id === 'incision' && field.cuts > 6) notes.push('One confident stroke beats many short ones.');

  return { rows, notes, s };
}
$('#finish').onclick = () => {
  release();
  if(room.engine.report){$('#debrief').showModal();return;}
  const { rows, notes, s } = grade();
  const report=room.finish({...s,...score, layersOpen:!skull.visible&&!dura.visible},recorder.ws?.readyState===1 && Number.isFinite(lastHaptic));
  rows.unshift(['Howard · practice score',report.osatsPct+'/100'],['Protected contacts',report.noFlyBreaches],['Packs remaining',room.engine.state.packs]);
  for(const r of report.checks)rows.push([r.name,r.earned+'/'+r.max]);
  notes.unshift(report.feedback);
  notes.push(room.engine.hapticConnected?'Haptic input recorded.':'Assisted practice. No live force input was recorded during contact.');
  $('#debriefBody').innerHTML = `<p><strong>${proc.name}</strong></p><table>${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table><p>${notes.map(n => '&bull; ' + n).join('<br>')}</p><p><small>Practice record kept on this device. Use Save JSON to keep the full motion log, or score yourself on the <a href="https://bluebackgaming.com/osats">skills sheet</a>.</small></p>`;
  try { const log = JSON.parse(localStorage.getItem('bb-or-log') || '[]'); log.push({ at: Date.now(), procedure: proc.id, ...Object.fromEntries(rows) }); localStorage.setItem('bb-or-log', JSON.stringify(log.slice(-50))); } catch { /* storage blocked */ }
  recorder.event('session_end', null);
  $('#debrief').showModal();
  void s;
};
$('#again').onclick = () => { $('#debrief').close(); load(proc); };
$('#close').onclick = () => $('#debrief').close();

// ---------- monitor ----------
const ecg = $('#ecg').getContext('2d');
let ecgX = 0, phase = 0, lastY = 38;
function drawEcg(dt) {
  phase += dt * patient.hr / 60;
  const p = phase % 1;
  let y = 38;
  if (p > 0.1 && p < 0.16) y = 34; else if (p > 0.22 && p < 0.25) y = 44; else if (p > 0.25 && p < 0.29) y = 12; else if (p > 0.29 && p < 0.33) y = 47; else if (p > 0.45 && p < 0.56) y = 32;
  ecg.fillStyle = '#020611'; ecg.fillRect(ecgX, 0, 10, 60);
  ecg.strokeStyle = '#4ade80'; ecg.lineWidth = 2; ecg.beginPath(); ecg.moveTo(ecgX, lastY); ecg.lineTo(ecgX + 2, y); ecg.stroke();
  lastY = y; ecgX = (ecgX + 2) % 260;
}

// ---------- loop ----------
const clock = new THREE.Clock();
let frameTimer = 0, uiTimer = 0, t = 0;
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05); t += dt;
  controls.update();
  if (field && !room.engine.report && !document.hidden) {
    updateSurface();
    if (proc.beat) { const b = 1 + 0.035 * Math.max(0, Math.sin(t * 2 * Math.PI * patient.hr / 60)) ** 3; mesh.scale.set(b, b * 1.4 - 0.4, b); wire.scale.copy(mesh.scale); fx.scale.copy(mesh.scale); bed.scale.copy(mesh.scale); }
    for (const b of bleeds) { b.size = Math.min(0.24, b.size + b.rate * dt); b.mesh.scale.setScalar(b.size); }
    patient.bleeds = bleeds.length;
    vitals(patient, dt);room.engine.update(dt,patient,modelForce());
    drawEcg(dt);
    frameTimer += dt; uiTimer += dt;
    if (frameTimer > 1 / 30) { frameTimer = 0; recorder.frame(snapshot()); }
    if (uiTimer > 0.2) {
      uiTimer = 0;
      const s = snapshot();
      for (const [k, , f] of METRICS) $('#m_' + k).textContent = f(s[k]);
      $('#hr').textContent = Math.round(patient.hr); $('#bp').textContent = `${patient.sys}/${patient.dia}`;
      $('#spo2').textContent = patient.spo2; $('#loss').textContent = Math.round(patient.loss) + ' mL';
    }
  }
  renderer.render(scene, camera);
}

const want = readSuiteHandoff().procedure;
load(PROCEDURES.find(p => p.id === want) || PROCEDURES[0]);
$('#loading').hidden = true;
loop();
globalThis.operatingRoom = { get engine(){return room.engine;}, get field() { return field; }, get patient() { return patient; }, snapshot, load: id => load(PROCEDURES.find(p => p.id === id)) };
