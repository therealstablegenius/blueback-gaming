// DUMP TRUCK SIM — page driver. The route opens the sim itself: the
// truck is on the pad with a live shift the moment the page loads, and
// the controls are the first thing under the player's hands. The job
// strip re-plans the next shift; it never gates the driving behind a
// menu, and there is no question anywhere on the page — every control
// works the truck.
import { KC3DSimKit } from './kc3d-simkit.js';
import { DumpSim, COURSE, DUMP_SIM_LINES, SITE_DISTRICTS, joinTodaysRun } from './dump-sim.js';
import { planLoad, SITES, MATERIALS } from './simkit-dump.js';
import { ROUTES } from './kc3d-works.js';
import { reportText } from './kc3d-report.js';
import { downloadLog } from './simkit-core.js';

const $ = (id) => document.getElementById(id);
const hub = new KC3DSimKit();
if (!hub.works.crewIds.length) hub.works.musterCrew(7);

let sim = null;
const lineById = Object.fromEntries(DUMP_SIM_LINES.map((l) => [l.id, l.text]));

function jobSpec() {
  return {
    siteId: $('job-site').value,
    materialId: $('job-material').value,
    units: [$('job-u0').value, $('job-u1').value, $('job-u2').value].map((v) => Math.max(0, Math.min(9, Number(v) || 0))),
    routeId: $('job-route').value,
    departHour: Number($('job-depart').value) || 7,
  };
}
function refreshPlan() {
  const spec = jobSpec();
  const p = planLoad(spec.materialId, spec.units);
  $('job-plan').textContent = p.ok ? `Plan: ${p.weighted} weighted units — ${p.verdict} Session: ${spec.siteId === 'river-pad' ? 65 : spec.siteId === 'north-yard' ? 55 : 40} play credits.` : p.note;
  const routes = ROUTES[spec.siteId] || [];
  const sel = $('job-route');
  if (![...sel.options].some((o) => o.value === spec.routeId)) {
    sel.replaceChildren(...routes.map((r) => new Option(`${r.label} (${r.hours}h)`, r.id)));
  }
}
function startShift() {
  sim = new DumpSim({ yard: hub.works, standing: hub.standing, bus: hub.bus });
  sim.musterCrew();
  const r = sim.startJob(jobSpec());
  $('card-panel').style.display = 'none';
  $('hud-line').textContent = r.ok ? lineById['brief-yard'] : (r.reason || r.note || '');
  if (!r.ok) $('job-plan').textContent = r.reason || r.note || 'The truck is held.';
}

for (const s of SITES) $('job-site').append(new Option(s.name, s.id));
for (const m of MATERIALS) $('job-material').append(new Option(m.name, m.id));
$('job-site').addEventListener('change', refreshPlan);
$('job-material').addEventListener('change', refreshPlan);
for (const id of ['job-u0', 'job-u1', 'job-u2']) $(id).addEventListener('input', refreshPlan);
$('job-start').addEventListener('click', startShift);
refreshPlan();
// The sim opens on the day's run, already on: the truck is out with its
// crew working the City Works loop, and the player joins them. The strip
// below takes another shift whenever the player wants one.
(function joinToday() {
  const now = new Date();
  const seed = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
  const { sim: s, spec, started } = joinTodaysRun({ yard: hub.works, standing: hub.standing, bus: hub.bus, seed });
  sim = s;
  $('job-site').value = spec.siteId; $('job-material').value = spec.materialId;
  $('job-u0').value = spec.units[0]; $('job-u1').value = spec.units[1]; $('job-u2').value = spec.units[2];
  $('job-depart').value = spec.departHour;
  refreshPlan(); // rebuilds the route options for the site
  $('job-route').value = spec.routeId;
  refreshPlan();
  $('card-panel').style.display = 'none';
  $('hud-line').textContent = started.ok && sim.crew
    ? `Today's run is on: ${sim.crew.driver.name} driving, ${sim.crew.spotter.name} on the ground. The load is at the yard — you are joining the crew.`
    : (started.reason || started.note || lineById['brief-yard']);
})();

// Narration captions: the sim surfaces its written lines on the bus; the
// page speaks them as captions (the narration path renders audio where
// the host provides it; the lines themselves live in dump-sim.js data).
hub.bus.on('dump', (e) => { if (e && e.line && lineById[e.line]) $('hud-line').textContent = lineById[e.line]; });

// ---- controls: hands on the truck, keyboard and touch alike ----
const held = { steer: 0, throttle: 0, brake: false, bed: 0 };
function applyControls() { if (sim) sim.setControls({ ...held }); }
function bindHold(id, on, off) {
  const el = $(id);
  const start = (ev) => { ev.preventDefault(); el.classList.add('on'); on(); applyControls(); };
  const end = () => { el.classList.remove('on'); off(); applyControls(); };
  el.addEventListener('pointerdown', start);
  el.addEventListener('pointerup', end); el.addEventListener('pointerleave', end); el.addEventListener('pointercancel', end);
}
bindHold('ctl-steer-left', () => held.steer = -1, () => { if (held.steer < 0) held.steer = 0; });
bindHold('ctl-steer-right', () => held.steer = 1, () => { if (held.steer > 0) held.steer = 0; });
bindHold('ctl-throttle', () => held.throttle = 0.9, () => { if (held.throttle > 0) held.throttle = 0; });
bindHold('ctl-reverse', () => held.throttle = -0.7, () => { if (held.throttle < 0) held.throttle = 0; });
bindHold('ctl-brake', () => held.brake = true, () => held.brake = false);
bindHold('ctl-bed-up', () => held.bed = 1, () => { if (held.bed > 0) held.bed = 0; });
bindHold('ctl-bed-down', () => held.bed = -1, () => { if (held.bed < 0) held.bed = 0; });
$('ctl-gate').addEventListener('click', () => { if (sim) sim.setControls({ gate: true }); });
$('ctl-park').addEventListener('click', () => { if (sim) sim.setControls({ park: true }); });
$('ctl-end').addEventListener('click', endShift);
$('card-again').addEventListener('click', startShift);
$('ctl-log').addEventListener('click', () => { if (sim) downloadLog(sim.log({ page: 'dump-sim' }), 'json', 'dump-sim-practice-log'); });

const keys = {};
addEventListener('keydown', (e) => {
  if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  keys[e.code] = true;
  if (e.code === 'KeyG' && sim) sim.setControls({ gate: true });
  if (e.code === 'KeyP' && sim) sim.setControls({ park: true });
  if (e.code === 'Space') e.preventDefault();
  syncKeys();
});
addEventListener('keyup', (e) => { keys[e.code] = false; syncKeys(); });
function syncKeys() {
  held.steer = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
  held.throttle = (keys.ArrowUp || keys.KeyW) ? 0.9 : (keys.ArrowDown || keys.KeyS) ? -0.7 : 0;
  held.brake = !!keys.Space;
  held.bed = keys.KeyR ? 1 : keys.KeyF ? -1 : 0;
  applyControls();
}

function endShift() {
  if (!sim || !sim.job) return;
  const { ok, card } = sim.finishShift();
  if (ok && card) {
    $('card-text').textContent = reportText(card);
    $('card-panel').style.display = 'block';
    hub.persist();
  }
}

// ---- rendering: top-down course, camera on the truck ----
const cv = $('sim-canvas'), ctx = cv.getContext('2d');
const sv = $('side-canvas'), sctx = sv.getContext('2d');
const PHASE_TEXT = {
  brief: 'On the pad — parking hold on, let the load come aboard.',
  loading: 'Loading… hold her parked on the pad.',
  loaded: 'Loaded. Parking off, out the gate, follow the road north.',
  haul: 'Hauling — the site window is running.',
  site: 'On site ground — work the marked zone, mind the site rules.',
  dumped: 'Dumped. Bed down, gate shut, head home.',
  return: 'Returning — bed down at the gate, back to the pad.',
  done: 'Shift driven. End the shift and take your card.',
  idle: 'On the pad.',
};
function draw() {
  const t = sim.truck, W = cv.width, H = cv.height, scale = 3.1;
  const camX = t.x, camZ = t.z;
  const px = (x) => W / 2 + (x - camX) * scale;
  const pz = (z) => H / 2 - (z - camZ) * scale;
  ctx.fillStyle = '#151a15'; ctx.fillRect(0, 0, W, H);
  const rect = (r, fill) => { ctx.fillStyle = fill; ctx.fillRect(px(r.x[0]), pz(r.z[1]), (r.x[1] - r.x[0]) * scale, (r.z[1] - r.z[0]) * scale); };
  rect(COURSE.yardPad, '#1d2019'); rect(COURSE.loadZone, '#2a2c20'); rect(COURSE.sitePad, '#1d2019');
  rect(COURSE.softPatch, 'rgba(122,84,40,.55)');
  rect(COURSE.dumpZone, 'rgba(217,164,65,.30)');
  ctx.strokeStyle = '#3d3a33'; ctx.lineWidth = 9; ctx.beginPath();
  const road = [[0, 4], ...COURSE.waypoints.map((w) => [w.x, w.z]), [58, 150]];
  road.forEach(([x, z], i) => i ? ctx.lineTo(px(x), pz(z)) : ctx.moveTo(px(x), pz(z))); ctx.stroke();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#d9a441'; ctx.font = '11px system-ui';
  ctx.fillText('LOAD PAD', px(-5), pz(11)); ctx.fillText('DUMP ZONE', px(52), pz(160));
  if (sim.job && sim.job.siteId === 'river-pad') ctx.fillText('SOFT GROUND', px(50), pz(122));
  for (const b of COURSE.barriers) rect(b, '#4a4238');
  // spotter
  ctx.fillStyle = sim.spotterReady ? '#7dd87d' : '#c9c2b2';
  ctx.beginPath(); ctx.arc(px(COURSE.spotterPost.x), pz(COURSE.spotterPost.z), 4, 0, 7); ctx.fill();
  // the truck
  ctx.save(); ctx.translate(px(t.x), pz(t.z)); ctx.rotate(-t.yaw);
  const L = 9.4 * scale, Wd = 2.6 * scale;
  ctx.fillStyle = t.payloadKg > 0 ? '#8a6a34' : '#5c564a';
  ctx.fillRect(-Wd / 2, -L * 0.28, Wd, L * 0.62); // bed
  if (t.payloadKg > 0) { ctx.fillStyle = '#a8874f'; ctx.fillRect(-Wd / 2 + 2, -L * 0.24, Wd - 4, L * 0.5 * Math.min(1, t.payloadKg / 12600)); }
  ctx.fillStyle = '#d9a441'; ctx.fillRect(-Wd / 2, -L / 2, Wd, L * 0.3); // cab
  ctx.fillStyle = '#101010'; ctx.fillRect(-Wd / 2 + 2, -L / 2 + 2, Wd - 4, 5); // windshield
  ctx.restore();
  if (t.settled) { ctx.fillStyle = '#f0a35e'; ctx.font = 'bold 15px system-ui'; ctx.fillText('SETTLED — SHE IS STUCK', W / 2 - 90, 26); }
  drawSide(t);
}
function drawSide(t) {
  const w = sv.width, h = sv.height;
  sctx.clearRect(0, 0, w, h);
  sctx.fillStyle = 'rgba(20,19,17,.9)'; sctx.fillRect(0, 0, w, h);
  const gy = h - 14;
  sctx.strokeStyle = '#55504a'; sctx.beginPath(); sctx.moveTo(4, gy); sctx.lineTo(w - 4, gy); sctx.stroke();
  sctx.fillStyle = '#22201d';
  for (const wx of [38, 132]) { sctx.beginPath(); sctx.arc(wx, gy - 7, 8, 0, 7); sctx.fill(); }
  // bed: hinged at the rear (left of the inset), rotating up
  const hingeX = 30, bedLen = 118, ang = t.bedAngle;
  sctx.save(); sctx.translate(hingeX, gy - 16); sctx.rotate(-ang);
  sctx.fillStyle = '#5c564a'; sctx.fillRect(0, -13, bedLen, 13);
  if (t.payloadKg > 0) {
    const frac = Math.min(1, t.payloadKg / 12600);
    sctx.fillStyle = '#a8874f';
    const surfY = -13 - 8 * frac, frontX = bedLen * (1 - Math.max(0.12, 1 - t.loadCentrePos));
    sctx.beginPath(); sctx.moveTo(4, -13); sctx.lineTo(bedLen - 2, -13); sctx.lineTo(bedLen - 2, surfY + 3); sctx.lineTo(frontX, surfY); sctx.closePath(); sctx.fill();
  }
  sctx.restore();
  // signage draft plates on the bed side: outlines only, nothing named, nothing sold
  sctx.save(); sctx.translate(hingeX, gy - 16); sctx.rotate(-ang);
  sctx.strokeStyle = 'rgba(217,164,65,.65)'; sctx.setLineDash([3, 3]);
  sctx.strokeRect(18, -11, 34, 9); sctx.strokeRect(62, -11, 34, 9);
  sctx.restore(); sctx.setLineDash([]);
  sctx.fillStyle = '#d9a441'; sctx.fillRect(140, gy - 30, 26, 14); // cab
  sctx.fillStyle = '#e8e2d4'; sctx.font = '9px system-ui';
  sctx.fillText(`BED ${Math.round(t.bedAngle * 57.3)}° · GATE ${t.gateOpen ? 'OPEN' : 'SHUT'} · signage: draft`, 6, 11);
}

const fmtClock = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
let last = performance.now();
function frame(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000); last = now;
  if (sim) {
    sim.advance(elapsed);
    const t = sim.truck;
    $('hud-speed').textContent = `${Math.round(Math.abs(t.speed) * 3.6)} km/h`;
    $('hud-load').textContent = sim.plan ? `${Math.round(t.payloadKg / (sim.plan.weighted * 900) * 100) || 0}%` : '—';
    $('hud-bed').textContent = `${Math.round(t.bedAngle * 57.3)}°${t.gateOpen ? ' · gate open' : ''}${t.parking ? ' · parked' : ''}`;
    $('hud-clock').textContent = fmtClock(sim.clock);
    $('hud-window').textContent = sim.job ? `${sim.job.site.window[0]}:00–${sim.job.site.window[1]}:00` : '—';
    $('hud-standing').textContent = sim.job ? `${hub.standing.of(SITE_DISTRICTS[sim.job.siteId])} in ${SITE_DISTRICTS[sim.job.siteId]}` : '—';
    $('hud-phase').textContent = PHASE_TEXT[sim.phase] || sim.phase;
    $('hud-hold').textContent = sim.holdMessage || '';
    draw();
    if (sim.phase === 'done' && !sim.card) endShift();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
