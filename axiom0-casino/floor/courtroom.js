// COURTROOM — 3D courtroom + dialogue/objection FSM. Fiction; scripted, no LLM connected. Play credits only.
import * as THREE from './three.module.js';
import { sentence, OFFENCES } from './underground-store.js';

const $ = (id) => document.getElementById(id);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1e1b18);
scene.fog = new THREE.Fog(0x1e1b18, 25, 65);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 100);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight); renderer.shadowMap.enabled = true;
document.body.prepend(renderer.domElement);

const matDarkWood = new THREE.MeshStandardMaterial({ color: 0x4a2c18, roughness: 0.4 });
const matLightWood = new THREE.MeshStandardMaterial({ color: 0x7a4b2a, roughness: 0.5 });
const matCarpet = new THREE.MeshStandardMaterial({ color: 0x2b3a4a, roughness: 0.9 });
const matWall = new THREE.MeshStandardMaterial({ color: 0xd8cfc0, roughness: 0.8 });
const matGold = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.7, roughness: 0.3 });
function box(w, h, d, m, x, y, z) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; }
function person(color, x, y, z) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.85, 4, 8), new THREE.MeshStandardMaterial({ color })); b.position.y = 0.75; b.castShadow = true; g.add(b);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), new THREE.MeshStandardMaterial({ color: 0xd6a57c })); h.position.y = 1.5; g.add(h);
  g.position.set(x, y, z); g.userData.baseY = y; scene.add(g); return g;
}
// shell + furniture (from the supplied layout)
box(26, 0.2, 32, matCarpet, 0, -0.1, 0); box(26, 9, 0.5, matWall, 0, 4.5, -16); box(26, 3.5, 0.6, matDarkWood, 0, 1.75, -15.7);
box(0.5, 9, 32, matWall, -13, 4.5, 0); box(0.5, 9, 32, matWall, 13, 4.5, 0);
box(8, 0.6, 4.5, matDarkWood, 0, 0.3, -13.2); box(5.5, 1.4, 1.2, matDarkWood, 0, 1.3, -11.4); box(1.2, 1.4, 2.5, matDarkWood, -2.2, 1.3, -12.6); box(1.2, 1.4, 2.5, matDarkWood, 2.2, 1.3, -12.6); box(1.8, 1.8, 0.15, matGold, 0, 4.2, -15.65);
box(2.6, 0.4, 2.6, matDarkWood, -4.6, 0.2, -10.8); box(2.2, 1.1, 0.2, matLightWood, -4.6, 0.95, -9.6); box(0.2, 1.1, 2.2, matLightWood, -3.6, 0.95, -10.6);
box(2.6, 0.3, 9.5, matDarkWood, -10.8, 0.15, -4.5); box(1.3, 0.6, 9.5, matDarkWood, -11.5, 0.3, -4.5); box(0.2, 1.1, 9.5, matLightWood, -9.5, 0.55, -4.5);
[[-3.4, -4.9, -1.9], [3.4, 1.9, 4.9]].forEach(([tx, l1, l2]) => { box(3.4, 0.12, 1.6, matLightWood, tx, 0.85, -3.5); box(0.2, 0.85, 1.4, matDarkWood, l1, 0.42, -3.5); box(0.2, 0.85, 1.4, matDarkWood, l2, 0.42, -3.5); });
box(10.5, 1, 0.25, matDarkWood, -6.8, 0.5, 1.5); box(10.5, 1, 0.25, matDarkWood, 6.8, 0.5, 1.5);
for (let row = 0; row < 4; row++) { const z = 4.2 + row * 2.4; [-5.8, 5.8].forEach((x) => { box(8.5, 0.15, 0.7, matLightWood, x, 0.5, z); box(8.5, 0.65, 0.15, matDarkWood, x, 0.85, z + 0.3); }); }

const actors = {
  judge: person(0x111111, 0, 0.6, -12.6), witness: person(0xb85d43, -4.6, 0.4, -10.6), prosecution: person(0x2a4d69, -3.4, 0, -2.3),
  defense: person(0x4b86b4, 3.4, 0, -2.3), defendant: person(0x63ace5, 4.3, 0, -2.3), jury: person(0x7a8b99, -10.4, 0.3, -8)
};
for (let i = 1; i < 6; i++) person(0x7a8b99, -10.4, 0.3, -8 + i * 1.4);
scene.add(new THREE.AmbientLight(0xfff4e0, 0.9));
const overhead = new THREE.DirectionalLight(0xfff1d6, 1.4); overhead.position.set(6, 14, 4); overhead.castShadow = true; scene.add(overhead);
const spot = new THREE.PointLight(0xffdca8, 12, 12); spot.position.set(0, 4.5, -12); scene.add(spot);

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const presets = {
  wide: { pos: V(0, 6.5, 8.5), target: V(0, 1.5, -8) }, judge: { pos: V(0, 2.8, -6.5), target: V(0, 2, -12.6) },
  witness: { pos: V(-1.2, 2.2, -7.2), target: V(-4.6, 1.5, -10.6) }, prosecution: { pos: V(-1.5, 2, -6.8), target: V(-3.4, 1.2, -2.3) },
  defense: { pos: V(1.5, 2, -6.8), target: V(3.6, 1.2, -2.3) }, jury: { pos: V(-3.5, 2.4, -4.5), target: V(-10.4, 1.3, -4.5) }
};
let tPos = presets.wide.pos.clone(), tLook = presets.wide.target.clone(), look = tLook.clone(), shake = 0;
camera.position.copy(tPos);
function setCam(key, instant) { const p = presets[key] || presets.wide; tPos.copy(p.pos); tLook.copy(p.target); if (instant) { camera.position.copy(tPos); look.copy(tLook); } }
const bar = $('cam-bar');
Object.keys(presets).forEach((k) => { const b = document.createElement('button'); b.className = 'cam-btn'; b.textContent = k[0].toUpperCase() + k.slice(1); b.addEventListener('click', () => setCam(k)); bar.appendChild(b); });

const script = [
  { state: 'OPENING', speaker: 'judge', name: 'Hon. Judge Vance', cam: 'judge', canObject: false, text: 'Court is now in session. Prosecution, you may proceed with your witness examination.' },
  { state: 'EXAMINATION', speaker: 'prosecution', name: 'Prosecutor Miller', cam: 'prosecution', canObject: false, text: 'Mr. Vance, please tell the court what you saw outside the warehouse at midnight.' },
  { state: 'TESTIMONY', speaker: 'witness', name: 'Witness (Marcus Vance)', cam: 'witness', canObject: true, isContradiction: false, text: 'I was walking my dog across the street when I heard glass shattering near the loading dock.' },
  { state: 'TESTIMONY', speaker: 'witness', name: 'Witness (Marcus Vance)', cam: 'witness', canObject: true, isContradiction: true, objectionReason: 'Hearsay & contradiction! Flight logs prove the witness was out of state that night.', text: 'And my neighbor told me the defendant was definitely holding a crowbar by the gate!' },
  { state: 'CLOSING_EXAM', speaker: 'prosecution', name: 'Prosecutor Miller', cam: 'prosecution', canObject: false, text: 'No further questions for this witness, Your Honor.' },
  { state: 'VERDICT_DELIBERATION', speaker: 'jury', name: 'Jury Foreperson', cam: 'jury', canObject: false, text: 'We have weighed the testimony and objections carefully, Your Honor. We are ready.' }
];
class TrialFSM {
  constructor(s) { this.script = s; this.index = 0; this.state = 'IDLE'; this.speaker = null; this.sub = []; this.cred = 0; this.render(s[0]); }
  render(n) { this.speaker = n.speaker; this.state = n.state; setCam(n.cam, !!n.instantCut); $('speaker-name').textContent = n.name; $('fsm-state').textContent = 'STATE: ' + n.state; $('dialogue-text').textContent = n.text; $('btn-object').disabled = !n.canObject; }
  next() { if (this.sub.length) { this.render(this.sub.shift()); return; } this.index = (this.index + 1) % this.script.length; this.render(this.script[this.index]); }
  object() {
    const n = this.script[this.index];
    if (!n.canObject || this.state === 'OBJECTION_INTERRUPT' || this.sub.length) return;
    shake = 0.25; const ban = $('objection-banner'); ban.classList.add('show'); setTimeout(() => ban.classList.remove('show'), 1100);
    const win = !!n.isContradiction; this.cred += win ? 1 : -1; $('cred-n').textContent = this.cred;
    this.sub = [
      { state: 'OBJECTION_INTERRUPT', speaker: 'defense', name: 'Defense Counsel (You)', cam: 'defense', instantCut: true, canObject: false, text: win ? 'Objection! ' + n.objectionReason : 'Objection! Relevance, Your Honor!' },
      win ? { state: 'RULING_SUSTAINED', speaker: 'judge', name: 'Hon. Judge Vance', cam: 'judge', canObject: false, text: 'Sustained! The witness’s hearsay is stricken from the record. Jury, disregard that.' }
          : { state: 'RULING_OVERRULED', speaker: 'judge', name: 'Hon. Judge Vance', cam: 'judge', canObject: false, text: 'Overruled. The witness is establishing timeline context. Proceed, Mr. Vance.' }
    ];
    this.next();
  }
}
const fsm = new TrialFSM(script);
$('btn-next').addEventListener('click', () => fsm.next());
$('btn-object').addEventListener('click', () => fsm.object());
addEventListener('keydown', (e) => { if (e.code === 'Space' || e.code === 'Enter') { fsm.next(); e.preventDefault(); } if (e.code === 'KeyO') fsm.object(); });

/* Howard is judge, jury and executioner: pass sentence and the person is sent to a real cell. */
{
  const box = document.createElement('div'); box.id = 'sentence-panel';
  const mk = (tag, txt) => { const n = document.createElement(tag); if (txt) n.textContent = txt; return n; };
  const name = mk('input'); name.placeholder = 'Defendant name'; name.value = 'Marcus Vance';
  const off = mk('select'); for (const o of OFFENCES) { const op = mk('option', o.name); op.value = o.id; off.append(op); }
  const days = mk('input'); days.type = 'number'; days.min = 1; days.max = 720; days.value = 30;
  const go = mk('button', 'PASS SENTENCE'), out = mk('div'); out.id = 'sentence-out';
  go.addEventListener('click', () => { const r = sentence(name.value, off.value, Number(days.value) || 1); out.textContent = r.ok ? `${name.value}: ${r.days} days, ${r.offence}. Sent to the ${r.facility}, cell ${r.cell}.` : r.reason; if (r.ok) { const a = mk('a', 'See the cell in the Prison'); a.href = '/prison-sim'; out.append(' ', a); } });
  box.append(mk('b', 'SENTENCING'), name, off, mk('span', 'days'), days, go, out); document.body.append(box);
}
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();
  camera.position.lerp(tPos, 0.08); look.lerp(tLook, 0.08);
  if (shake > 0.005) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; shake *= 0.88; }
  camera.lookAt(look);
  Object.entries(actors).forEach(([k, m]) => { m.position.y = k === fsm.speaker ? m.userData.baseY + Math.abs(Math.sin(t * 10)) * 0.08 : THREE.MathUtils.lerp(m.position.y, m.userData.baseY, 0.15); });
  renderer.render(scene, camera);
}
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
window.COURT = { fsm, setCam, actors };
animate();
