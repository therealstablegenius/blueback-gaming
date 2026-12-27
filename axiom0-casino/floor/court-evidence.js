// EVIDENCE REVIEW — THE YARD COURT's classroom beat, built on Blueback SimKit.
// Opt-in integration per institute/SIMKIT.md: the host page imports the shared
// runtime (simkit-core), the courtroom view (simkit-court-view) and the law
// tracks (simkit-law); the game keeps its own assets, camera and loop.
// scenario.focus() records a view, not a pass; scenario.submit() checks answers.
// Telemetry is local and bounded only — no personal data, nothing leaves the page.
// Fictional classroom exercises; not legal advice or a real court record.
import * as THREE from './three.module.js';
import { buildSchoolCourt } from './simkit-court-view.js';
import { ScenarioEngine, EventBus, Telemetry, downloadLog } from './simkit-core.js';
import { LAW_TRACKS, CASE_FILE } from './simkit-law.js';
import { LAW_TOTAL, lawCaseAt } from './court-law-cases.js';

const $ = (id) => document.getElementById(id);
const stage = $('evidence-stage');
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x171818); scene.fog = new THREE.Fog(0x171818, 40, 90);
scene.add(new THREE.AmbientLight(0xfff2dd, 0.85));
const key = new THREE.DirectionalLight(0xffe6bb, 1.6); key.position.set(6, 10, 8); scene.add(key);
const court = buildSchoolCourt(); scene.add(court);
const targets = court.userData.roleTargets;
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
let camGoal = new THREE.Vector3(0, 5.5, 15), lookGoal = new THREE.Vector3(0, 1.4, -6);
camera.position.copy(camGoal); camera.lookAt(lookGoal);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.outputColorSpace = THREE.SRGBColorSpace;
stage.append(renderer.domElement);
function resize() { const w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight); camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6)); renderer.setSize(w, h, false); }
new ResizeObserver(resize).observe(stage); addEventListener('resize', resize); resize();
(function animate() { requestAnimationFrame(animate); camera.position.lerp(camGoal, 0.06); camera.lookAt(lookGoal); renderer.render(scene, camera); })();

const bus = new EventBus();
const telemetry = new Telemetry(bus);
let engine = null, trackId = 'evidence';

function focusStep() {
  const step = engine.steps[engine.index];
  const t = targets[step.role] || targets.judge;
  camGoal = new THREE.Vector3(t[0] * 0.45, t[1] + 2.6, t[2] + 11);
  lookGoal = new THREE.Vector3(t[0], t[1], t[2]);
  $('step-name').textContent = `${LAW_TRACKS[trackId].name} · ${engine.index + 1} of ${engine.steps.length} — ${step.name}`;
  $('step-lesson').textContent = step.lesson;
  $('step-q').textContent = step.question;
  const box = $('choices'); box.replaceChildren();
  step.choices.forEach((c, i) => { const b = document.createElement('button'); b.className = 'cam-btn'; b.type = 'button'; b.textContent = c; b.addEventListener('click', () => answer(i)); box.append(b); });
  $('step-fb').textContent = '';
}
function answer(i) {
  const ok = engine.submit(i);
  $('step-fb').textContent = ok ? 'Sustained — that tracks the rule.' : 'Overruled — check the lesson and the record.';
  $('step-score').textContent = `Score ${engine.score} of ${engine.steps.length}` + (engine.complete ? ' · Track complete. The log below is yours to keep.' : '');
  if (!engine.complete && ok) setTimeout(() => { engine.focus(engine.index + 1); focusStep(); }, 650);
}
function startTrack(id) {
  trackId = id; engine = new ScenarioEngine(LAW_TRACKS[id].steps, bus);
  for (const b of document.querySelectorAll('[data-track]')) b.setAttribute('aria-pressed', String(b.dataset.track === id));
  engine.focus(0); focusStep();
  $('step-score').textContent = `Score 0 of ${engine.steps.length}`;
}
for (const b of document.querySelectorAll('[data-track]')) b.addEventListener('click', () => startTrack(b.dataset.track));
$('case-record').textContent = `${CASE_FILE.title} — ${CASE_FILE.jurisdiction}. ` + CASE_FILE.record.join(' ');
// The Law Library (court-law-cases.js): the law decks grew a docket of their
// own — twelve charges against the record itself, built exactly the way the
// big docket builds its thousand. One is on the board for every visit.
const lawCase = lawCaseAt(1 + Math.floor(Math.random() * LAW_TOTAL));
if (lawCase) $('law-record').textContent = `FROM THE LAW LIBRARY — ${lawCase.id}: ${lawCase.charge} (${lawCase.city ? 'city court' : 'circuit court'}). The charge: ${lawCase.scene}. The record shows: ${lawCase.evidence} The defense answers: ${lawCase.defense} On conviction: ${lawCase.term}.`;
$('log-btn').addEventListener('click', () => downloadLog(telemetry.json({ game: 'yard-court-evidence-review', track: trackId }), 'json', 'yard-court-evidence-log'));
startTrack('evidence');
