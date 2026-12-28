// Blueback University EKG Lab: rhythm library, strip quizzes with calipers,
// a live monitor with code scenarios, and 12-lead electrode placement.
import { RHYTHMS, PAPER, schedule, voltage, answers, ELECTRODES, checkPlacement, rateFromRR, rng } from './ekg-core.js';

const $ = s => document.querySelector(s);
const ids = Object.keys(RHYTHMS);

// ---------- tabs ----------
document.querySelectorAll('.tab').forEach(b => b.onclick = () => {
  if (b.dataset.tab !== 'leads') { cancelDrag(); selectChip(null); }
  document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('.pane').forEach(p => { p.hidden = p.id !== b.dataset.tab; });
  if (b.dataset.tab === 'learn') learn.draw(); else if (b.dataset.tab === 'read') quiz.strip.draw();
  history.replaceState(null, '', '#' + b.dataset.tab);
});

// ---------- strip drawing on proportionally scaled training paper ----------
class Strip {
  constructor(canvas, measureEl, calBtn) {
    this.c = canvas; this.ctx = canvas.getContext('2d'); this.sch = null; this.cal = []; this.calOn = false; this.measureEl = measureEl;
    if (calBtn) calBtn.onclick = () => { this.calOn = !this.calOn; calBtn.setAttribute('aria-pressed', this.calOn); this.cal = []; this.measure(); this.draw(); };
    canvas.addEventListener('pointerdown', e => {
      if (!this.calOn) return;
      const r = canvas.getBoundingClientRect();
      if (!r.width || !this.pxPerMm) return;
      const px = (e.clientX - r.left) * canvas.clientWidth / r.width;
      // The reference pulse is not part of the sampled rhythm.
      if (px < this.plotStart || px > canvas.clientWidth) return;
      const t = Math.min(this.seconds, (px - this.plotStart) / this.pxPerMm / PAPER.mmPerSec);
      this.cal = this.cal.length >= 2 ? [t] : [...this.cal, t];
      this.measure(); this.draw();
    });
    addEventListener('resize', () => this.draw());
  }
  set(sch) { this.sch = sch; this.cal = []; this.measure(); this.draw(); }
  measure() {
    if (!this.measureEl) return;
    if (!this.calOn) { this.measureEl.textContent = ''; return; }
    if (this.cal.length < 2) { this.measureEl.textContent = this.cal.length ? 'Tap the second point' : 'Tap two points on the strip'; return; }
    const dt = Math.abs(this.cal[1] - this.cal[0]);
    this.measureEl.textContent = `${(dt * 1000).toFixed(0)} ms = ${(dt / PAPER.smallBox).toFixed(1)} small boxes · if R to R: ${rateFromRR(dt)} /min`;
  }
  draw() {
    const c = this.c, w = c.clientWidth, h = c.clientHeight, dpr = Math.min(devicePixelRatio, 2);
    if (!w || !h) return;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const x = this.ctx;
    // CSS-pixel geometry is consistent even with fractional DPR backing stores.
    x.setTransform(c.width / w, 0, 0, c.height / h, 0, 0);
    // Preserve 6/10 seconds of actual rhythm, adding a 10 nominal-mm reference margin.
    // Screen mm are proportional, not a physically calibrated monitor measurement.
    this.seconds = w < 600 ? 6 : 10;
    this.pxPerMm = w / (10 + this.seconds * PAPER.mmPerSec);
    const mm = this.pxPerMm, start = this.plotStart = 10 * mm;
    const plotWidth = w - start, hz = PAPER.mmPerSec * mm;
    const base = Math.round(h * 0.62 / (5 * mm)) * 5 * mm;
    x.fillStyle = '#fff7f5'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#f5e6e4'; x.fillRect(0, 0, start, h);
    const columns = 10 + this.seconds * PAPER.mmPerSec;
    for (let i = 0; i <= columns; i++) { x.strokeStyle = i % 5 ? '#f6d0d0' : '#e59b9b'; x.lineWidth = i % 5 ? 0.5 : 1; x.beginPath(); x.moveTo(i * mm, 0); x.lineTo(i * mm, h); x.stroke(); }
    for (let j = 0; j * mm <= h; j++) { x.strokeStyle = j % 5 ? '#f6d0d0' : '#e59b9b'; x.lineWidth = j % 5 ? 0.5 : 1; x.beginPath(); x.moveTo(0, j * mm); x.lineTo(w, j * mm); x.stroke(); }
    // Reference pulse: 1 mV high, 200 ms wide (two major grid boxes high, one wide).
    const pulseTop = base - PAPER.mmPerMv * mm;
    const rise = 2 * mm, fall = rise + 0.2 * hz;
    x.strokeStyle = '#32415a'; x.lineWidth = 1.6; x.beginPath();
    x.moveTo(mm, base); x.lineTo(rise, base); x.lineTo(rise, pulseTop);
    x.lineTo(fall, pulseTop); x.lineTo(fall, base); x.lineTo(9 * mm, base); x.stroke();
    // Time ticks are measured from the start of the rhythm, not the reference pulse.
    x.fillStyle = '#9b4b4b'; for (let s = 0; s <= this.seconds; s += 3) x.fillRect(start + s * hz - 1, 0, 2, 8);
    if (!this.sch) return;
    x.strokeStyle = '#111'; x.lineWidth = 1.6; x.beginPath();
    for (let px = 0; px < plotWidth; px++) {
      const t = px / hz, y = base - voltage(this.sch, t) * PAPER.mmPerMv * mm;
      px ? x.lineTo(start + px, y) : x.moveTo(start, y);
    }
    x.lineTo(w, base - voltage(this.sch, this.seconds) * PAPER.mmPerMv * mm);
    x.stroke();
    for (const t of this.cal) {
      if (t < 0 || t > this.seconds) continue;
      x.strokeStyle = '#0284c7'; x.lineWidth = 2; x.beginPath();
      x.moveTo(start + t * hz, 0); x.lineTo(start + t * hz, h); x.stroke();
    }
  }
}

// ---------- learn ----------
const learn = new Strip($('#lstrip'), $('#lmeas'), $('#lcal'));
$('#lsel').innerHTML = ids.map(id => `<option value="${id}">${RHYTHMS[id].name}</option>`).join('');
learn.show = id => { learn.set(schedule(id, 12, 11)); const a = answers(learn.sch); $('#lnotes').innerHTML = `<strong>${RHYTHMS[id].name}.</strong> ${RHYTHMS[id].notes}` + (a.rate ? ` <br>This strip: about ${a.rate} a minute${a.pr ? `, PR ${a.pr.toFixed(2)} s` : ''}${a.droppedP ? `, ${a.droppedP} P wave(s) not conducted` : ''}.` : ''); };
$('#lsel').onchange = e => learn.show(e.target.value);

// ---------- read a strip ----------
const quiz = { strip: new Strip($('#qstrip'), $('#qmeas'), $('#qcal')), n: 0, score: 0, total: 0, answered: false, seed: Date.now() % 100000 };
quiz.next = () => {
  const r = rng(++quiz.seed * 7919);
  const id = ids[Math.floor(r() * ids.length)];
  quiz.sch = schedule(id, 12, quiz.seed); quiz.ans = answers(quiz.sch); quiz.answered = false; quiz.n++;
  quiz.strip.set(quiz.sch);
  const opts = new Set([id]); while (opts.size < 4) opts.add(ids[Math.floor(r() * ids.length)]);
  $('#qchoices').innerHTML = [...opts].sort(() => r() - 0.5).map(o => `<button class="b" data-id="${o}">${RHYTHMS[o].name}</button>`).join('');
  $('#qchoices').querySelectorAll('button').forEach(b => b.onclick = () => quiz.answer(b));
  $('#qnum').textContent = 'Strip ' + quiz.n; $('#qfeedback').textContent = 'Measure the rate (calipers help), then pick the rhythm.'; $('#qrate').value = '';
};
quiz.answer = b => {
  if (quiz.answered) return; quiz.answered = true; quiz.total++;
  const right = b.dataset.id === quiz.sch.id;
  const rate = Number($('#qrate').value), a = quiz.ans;
  const rateOk = !a.rate ? rate === 0 || !$('#qrate').value : Math.abs(rate - a.rate) <= Math.max(6, a.rate * 0.1);
  if (right) quiz.score++;
  $('#qchoices').querySelectorAll('button').forEach(x => x.classList.add(x.dataset.id === quiz.sch.id ? 'right' : x === b ? 'wrong' : 'x'));
  $('#qscore').textContent = quiz.score; $('#qtotal').textContent = quiz.total;
  $('#qfeedback').innerHTML = `${right ? 'Right.' : 'Not this time.'} It is <strong>${a.name}</strong>. ${RHYTHMS[a.rhythm].notes} ` +
    (a.rate ? `Rate about ${a.rate} a minute (${rateOk ? 'your rate is close enough' : `you said ${rate || 'nothing'}`}). ` : 'There is no organised rate to count. ') +
    (a.pr ? `PR about ${a.pr.toFixed(2)} s. ` : '');
  try { const log = JSON.parse(localStorage.getItem('bb-ekg-log') || '[]'); log.push({ at: Date.now(), rhythm: a.rhythm, right, rateOk }); localStorage.setItem('bb-ekg-log', JSON.stringify(log.slice(-200))); } catch { /* storage blocked */ }
};
$('#qnext').onclick = quiz.next;

// ---------- monitor scenarios ----------
const SCENARIOS = [
  { steps: [['nsr', 8], ['vfib', 0]], right: { vfib: 'shock' }, story: 'A man, 58, collapses in the waiting room. Pads are on.' },
  { steps: [['tachy', 8], ['vtach', 0]], right: { vtach: 'shock' }, story: 'A woman, 64, says her heart is racing, then stops answering. No pulse.' },
  { steps: [['brady', 8], ['asystole', 0]], right: { asystole: 'cpr' }, story: 'An elderly man goes limp on the stretcher. No pulse.' },
  { steps: [['nsr', 6], ['stemi', 0]], right: { stemi: 'call' }, story: 'A man, 52, has crushing chest pain going to his left arm. He is awake.' },
  { steps: [['nsr', 6], ['pvc', 0]], right: { pvc: 'observe' }, story: 'A woman, 40, feels her heart skip now and then. She is awake and talking.' },
];
const mon = { c: $('#mstrip'), x: 0, sch: null, t: 0, running: false, sound: false, scen: null, step: 0, stepT: 0, lastQrs: -1, decided: false };
mon.ctx = mon.c.getContext('2d');
let audio = null;
function beep() { if (!mon.sound) return; try { audio = audio || new AudioContext(); const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = 880; g.gain.value = 0.06; o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.06); } catch { /* no audio */ } }
$('#msound').onclick = e => { mon.sound = !mon.sound; e.target.setAttribute('aria-pressed', mon.sound); };
$('#mstart').onclick = () => {
  mon.scen = SCENARIOS[Math.floor(Math.random() * SCENARIOS.length)]; mon.step = 0; mon.stepT = 0; mon.decided = false;
  mon.sch = schedule(mon.scen.steps[0][0], 600, Math.floor(Math.random() * 1e5)); mon.t = 0; mon.running = true; mon.lastQrs = -1;
  $('#mstate').textContent = mon.scen.story; $('#mfeedback').textContent = ''; $('#mactions').hidden = true;
};
document.querySelectorAll('#mactions button').forEach(b => b.onclick = () => {
  if (mon.decided) return; mon.decided = true;
  const id = mon.sch.id, want = mon.scen.right[id], ok = b.dataset.act === want;
  const why = { shock: 'This rhythm is shockable: defibrillate as soon as you can, with CPR between shocks.', cpr: 'Asystole is not shockable. Start high-quality CPR and look for causes.', call: 'This is ST elevation in an awake patient. Activate the heart-attack team fast: time is heart muscle.', observe: 'Occasional PVCs in a stable, awake person usually need watching, not shocks.' };
  $('#mfeedback').innerHTML = `${ok ? 'Right call.' : 'Not the best call.'} The rhythm is <strong>${RHYTHMS[id].name}</strong>. ${why[want]}`;
});
function monitorFrame(dt) {
  const c = mon.c, w = c.clientWidth, h = c.clientHeight, dpr = Math.min(devicePixelRatio, 2);
  if (c.width !== w * dpr) { c.width = w * dpr; c.height = h * dpr; mon.x = 0; }
  const x = mon.ctx; x.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!mon.running) { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); return; }
  const pxPerSec = 25 * (w / (8 * 25));            // 8 seconds across
  const t0 = mon.t; mon.t += dt; mon.stepT += dt;
  const [, dur] = mon.scen.steps[mon.step];
  if (dur && mon.stepT > dur && mon.step < mon.scen.steps.length - 1) {
    mon.step++; mon.stepT = 0;
    const next = schedule(mon.scen.steps[mon.step][0], 600, 5);
    next.beats.forEach(b => { if (b.qrs != null) b.qrs += mon.t; if (b.p != null) b.p += mon.t; });
    mon.sch = next; $('#mactions').hidden = false; $('#mstate').textContent = mon.scen.story + ' The rhythm has changed. What do you do?';
  }
  const x0 = mon.x, x1 = x0 + dt * pxPerSec;
  x.fillStyle = '#000'; x.fillRect(x0, 0, x1 - x0 + 14, h);
  x.strokeStyle = '#4ade80'; x.lineWidth = 2; x.beginPath();
  const base = h * 0.6, scale = h * 0.3;
  for (let px = x0; px <= x1; px += 1) {
    const t = t0 + (px - x0) / pxPerSec, y = base - voltage(mon.sch, t) * scale;
    px === x0 ? x.moveTo(px, y) : x.lineTo(px, y);
  }
  x.lineTo(x1, base - voltage(mon.sch, mon.t) * scale);
  x.stroke();
  mon.x = x1 >= w ? 0 : x1;
  const q = mon.sch.beats.filter(b => b.qrs != null && b.qrs > t0 && b.qrs <= mon.t);
  if (q.length) beep();
  // The monitor shows the beat-to-beat rate of the last few complexes, like a real monitor.
  const recent = mon.sch.beats.filter(b => b.qrs != null && b.qrs <= mon.t).slice(-4).map(b => b.qrs);
  const rr = recent.length > 1 ? (recent[recent.length - 1] - recent[0]) / (recent.length - 1) : 0;
  $('#mhr').textContent = ['vfib', 'asystole'].includes(mon.sch.id) || !rr ? '---' : Math.round(60 / rr);
}

// ---------- 12-lead placement ----------
const svg = $('#torso');
svg.innerHTML = `
  <path d="M20 22 Q50 14 80 22 L94 34 L88 40 L80 32 L80 88 Q50 96 20 88 L20 32 L12 40 L6 34 Z" fill="#c99a82" stroke="#7a5442" stroke-width=".6"/>
  <path d="M38 18 Q50 24 62 18" fill="none" stroke="#7a5442" stroke-width=".5"/>
  <rect x="47.5" y="22" width="5" height="26" rx="2" fill="#b88870" stroke="#7a5442" stroke-width=".4"/>
  ${[32, 36.5, 41, 45.5, 50, 54.5].map(y => `<path d="M22 ${y + 2} Q35 ${y - 2} 47 ${y}" fill="none" stroke="#a47860" stroke-width=".35"/><path d="M53 ${y} Q65 ${y - 2} 78 ${y + 2}" fill="none" stroke="#a47860" stroke-width=".35"/>`).join('')}
  <circle cx="40" cy="56" r=".8" fill="#7a5442"/><circle cx="60" cy="56" r=".8" fill="#7a5442"/>
  <line x1="65" y1="22" x2="65" y2="70" stroke="#7a5442" stroke-width=".25" stroke-dasharray="1 1"/>
  <line x1="73" y1="26" x2="73" y2="70" stroke="#7a5442" stroke-width=".25" stroke-dasharray="1 1"/>
  <line x1="79" y1="30" x2="79" y2="70" stroke="#7a5442" stroke-width=".25" stroke-dasharray="1 1"/>
  <text x="2" y="98" font-size="2.6" fill="#94a5bd">Dashed lines: midclavicular, anterior axillary, midaxillary (left). Ribs drawn faintly.</text>
  <g id="placed"></g><g id="leadCursor" aria-hidden="true" visibility="hidden" pointer-events="none"><circle r="3" fill="none" stroke="#fff" stroke-width=".8"/><circle r="2.3" fill="none" stroke="#38bdf8" stroke-width=".6"/></g>`;
const placed = new Map();
let drag = null, selected = null;
const cursor = { x: 50, y: 50 };
function drawCursor() {
  const marker = $('#leadCursor');
  marker.setAttribute('transform', 'translate(' + cursor.x + ' ' + cursor.y + ')');
  marker.setAttribute('visibility', selected ? 'visible' : 'hidden');
}
function selectChip(ch) {
  if (selected) selected.setAttribute('aria-pressed', 'false');
  selected = ch && !ch.disabled ? ch : null;
  if (selected) selected.setAttribute('aria-pressed', 'true');
  svg.classList.toggle('selecting', !!selected);
  drawCursor();
}
function cancelDrag() {
  if (!drag) return;
  const { ch, ghost, pointerId } = drag;
  drag = null;
  ghost?.remove();
  if (ch.hasPointerCapture(pointerId)) ch.releasePointerCapture(pointerId);
}
function trayReset() {
  cancelDrag(); selectChip(null);
  cursor.x = cursor.y = 50;
  placed.clear(); $('#placed').innerHTML = ''; $('#lfeedback').textContent = ''; $('#lscore').textContent = '';
  $('#tray').innerHTML = ELECTRODES.map(e => `<button type="button" class="chip" data-id="${e.id}" aria-pressed="false">${e.id}</button>`).join('');
  $('#tray').querySelectorAll('.chip').forEach(ch => {
    ch.addEventListener('pointerdown', startDrag);
    ch.addEventListener('lostpointercapture', e => { if (drag?.pointerId === e.pointerId) cancelDrag(); });
    ch.addEventListener('click', e => {
      if (e.detail === 0) { selectChip(ch); svg.focus(); }
    });
  });
}
function startDrag(e) {
  const ch = e.currentTarget;
  if (ch.disabled || drag || e.button !== 0 || !e.isPrimary) return;
  e.preventDefault();
  ch.setPointerCapture(e.pointerId);
  drag = { ch, ghost: null, pointerId: e.pointerId, x: e.clientX, y: e.clientY };
}
function pointFromClient(clientX, clientY) {
  const transform = svg.getScreenCTM();
  if (!transform) return null;
  const { x, y } = new DOMPoint(clientX, clientY).matrixTransform(transform.inverse());
  const box = svg.viewBox.baseVal;
  return Number.isFinite(x) && Number.isFinite(y) && x >= box.x && y >= box.y &&
    x <= box.x + box.width && y <= box.y + box.height ? { x, y } : null;
}
function placeChip(ch, point) {
  if (!ch || ch.disabled || !point) return;
  const { x, y } = point, id = ch.dataset.id;
  const res = checkPlacement(id, x, y);
  placed.set(id, res.ok); ch.classList.add('placed'); ch.disabled = true;
  selectChip(null);
  $('#placed').insertAdjacentHTML('beforeend', `<g><circle cx="${x}" cy="${y}" r="2.6" fill="${res.ok ? '#22c55e' : '#ef4444'}" stroke="#fff" stroke-width=".4"/><text x="${x}" y="${y + 0.9}" font-size="2.4" text-anchor="middle" fill="#fff" font-weight="700">${id}</text></g>`);
  $('#lfeedback').innerHTML = `${res.ok ? 'Good placement.' : 'Not quite.'} <strong>${id}</strong>: ${res.where}.`;
  const good = [...placed.values()].filter(Boolean).length;
  $('#lscore').textContent = `${good} of ${placed.size} placed correctly (${ELECTRODES.length} in all).`;
}
addEventListener('pointermove', e => {
  if (drag?.pointerId !== e.pointerId) return;
  if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4) {
    const ghost = drag.ch.cloneNode(true);
    ghost.disabled = true; ghost.setAttribute('aria-hidden', 'true'); ghost.tabIndex = -1;
    Object.assign(ghost.style, { position: 'fixed', pointerEvents: 'none', zIndex: 9 });
    document.body.append(ghost); drag.ghost = ghost;
  }
  if (drag.ghost) {
    drag.ghost.style.left = e.clientX - 22 + 'px';
    drag.ghost.style.top = e.clientY - 22 + 'px';
  }
});
addEventListener('pointerup', e => {
  if (drag?.pointerId !== e.pointerId) return;
  const { ch, ghost } = drag;
  const moved = !!ghost || Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4;
  cancelDrag();
  if (moved) {
    const target = document.elementFromPoint(e.clientX, e.clientY);
    if (target && svg.contains(target)) placeChip(ch, pointFromClient(e.clientX, e.clientY));
  } else selectChip(ch);
});
addEventListener('pointercancel', e => { if (drag?.pointerId === e.pointerId) cancelDrag(); });
addEventListener('blur', cancelDrag);
svg.addEventListener('click', e => { if (selected && !drag) placeChip(selected, pointFromClient(e.clientX, e.clientY)); });
svg.addEventListener('keydown', e => {
  if (!selected) return;
  const step = e.shiftKey ? 5 : 1;
  switch (e.key) {
    case 'ArrowLeft': cursor.x -= step; break;
    case 'ArrowRight': cursor.x += step; break;
    case 'ArrowUp': cursor.y -= step; break;
    case 'ArrowDown': cursor.y += step; break;
    case 'Enter': case ' ': placeChip(selected, cursor); break;
    case 'Escape': selectChip(null); break;
    default: return;
  }
  e.preventDefault();
  cursor.x = Math.max(0, Math.min(100, cursor.x));
  cursor.y = Math.max(0, Math.min(100, cursor.y)); drawCursor();
});
$('#lreset').onclick = trayReset;
$('#lshow').onclick = () => { $('#placed').insertAdjacentHTML('beforeend', ELECTRODES.map(e => `<g opacity=".7"><circle cx="${e.x}" cy="${e.y}" r="2.2" fill="none" stroke="#38bdf8" stroke-width=".5"/><text x="${e.x}" y="${e.y - 3}" font-size="2.2" text-anchor="middle" fill="#7dd3fc">${e.id}</text></g>`).join('')); };

// ---------- start ----------
learn.show('nsr'); quiz.next(); trayReset();
const tab = location.hash.slice(1); if (tab) document.querySelector(`.tab[data-tab="${tab}"]`)?.click();
let last = performance.now();
(function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; monitorFrame(dt); requestAnimationFrame(loop); })(last);
globalThis.ekgLab = { quiz, learn, mon };

