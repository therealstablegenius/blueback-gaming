import { COURSES } from './institute-catalog.js';
import { TESTS } from './institute-tests.js';

const $ = s => document.querySelector(s);
const MASTERY = 80;
const CAUSES = { 'didnt-know': 'Didn\u2019t know it', misread: 'Misread it', rushed: 'Rushed', changed: 'Changed my answer' };
let run = null;

const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
function speak(text) {
  if (!$('#aloud').checked || !('speechSynthesis' in globalThis)) return;
  speechSynthesis.cancel();
  speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

function start(courseId) {
  const bank = TESTS[courseId] || [];
  run = { courseId, items: shuffle(bank).map(q => {
    const order = shuffle(q.choices.map((c, i) => i));
    return { ...q, order };
  }), i: 0, right: 0, picked: null, log: [], confident: [] };
  $('#pick').hidden = true; $('#done').hidden = true; $('#quiz').hidden = false;
  show();
}

function show() {
  const q = run.items[run.i], c = COURSES.find(x => x.id === run.courseId);
  run.picked = null;
  $('#where').textContent = `${c.title} \u00b7 Question ${run.i + 1} of ${run.items.length}`;
  $('#question').textContent = q.q;
  $('#choices').innerHTML = '';
  q.order.forEach((orig, n) => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.className = 'choice'; b.type = 'button'; b.textContent = q.choices[orig]; b.dataset.orig = orig;
    b.addEventListener('click', () => pick(orig, b));
    li.append(b); $('#choices').append(li);
  });
  $('#sure').hidden = true; $('#after').hidden = true; $('#cause').hidden = true;
  speak(q.q + '. ' + q.order.map((o, n) => `Choice ${n + 1}: ${q.choices[o]}`).join('. '));
}

function pick(orig, btn) {
  if (!$('#after').hidden) return;
  run.picked = orig;
  document.querySelectorAll('.choice').forEach(b => b.classList.toggle('chosen', b === btn));
  $('#sure').hidden = false;
}

function reveal(sure) {
  const q = run.items[run.i], ok = run.picked === q.a;
  if (ok) run.right++;
  if (!ok && sure === 'sure') run.confident.push(q.q);
  document.querySelectorAll('.choice').forEach(b => {
    const o = Number(b.dataset.orig);
    b.disabled = true;
    b.classList.toggle('right', o === q.a);
    b.classList.toggle('wrong', o === run.picked && !ok);
  });
  $('#sure').hidden = true; $('#after').hidden = false;
  $('#verdict').textContent = ok ? 'Right.' : 'Not this time.';
  $('#why').textContent = q.why;
  $('#src').textContent = 'Source: ' + q.src;
  $('#cause').hidden = ok;
  speak((ok ? 'Right. ' : 'Not this time. ') + q.why);
}

function finish() {
  const pct = Math.round(100 * run.right / run.items.length);
  $('#quiz').hidden = true; $('#done').hidden = false;
  $('#score').textContent = `${run.right} of ${run.items.length} \u00b7 ${pct}%`;
  $('#mastery').textContent = pct >= MASTERY ? 'Mastery reached. Move to the next unit.' : `Mastery is ${MASTERY}%. Review your error log, then try again.`;
  const counts = {};
  for (const e of run.log) counts[e] = (counts[e] || 0) + 1;
  $('#log').innerHTML = Object.keys(counts).length ? Object.entries(counts).map(([k, n]) => `<li>${CAUSES[k]}: ${n}</li>`).join('') : '<li>No misses logged.</li>';
  $('#confident').innerHTML = run.confident.length ? run.confident.map(q => `<li>${q.replace(/</g, '&lt;')}</li>`).join('') : '<li>None. Your sense of knowing matched.</li>';
  speak(`${run.right} of ${run.items.length}. ${$('#mastery').textContent}`);
}

function init() {
  const sel = $('#course');
  sel.innerHTML = COURSES.map(c => `<option value="${c.id}">${c.title} (${(TESTS[c.id] || []).length} questions)</option>`).join('');
  const want = new URLSearchParams(location.search).get('course');
  if (want && Object.hasOwn(TESTS, want)) {
    sel.value = want;
    try {
      if (sessionStorage.getItem('bu.application-received') === want) {
        sessionStorage.removeItem('bu.application-received');
        const notice = $('#application-status');
        notice.hidden = false;
        notice.textContent = 'Application received. Admission is pending registrar review. You can practice while you wait.';
      }
    } catch {}
  }
  $('#pick-form').addEventListener('submit', e => { e.preventDefault(); start(sel.value); });
  document.querySelectorAll('[data-sure]').forEach(b => b.addEventListener('click', () => reveal(b.dataset.sure)));
  document.querySelectorAll('[data-cause]').forEach(b => b.addEventListener('click', () => { run.log.push(b.dataset.cause); $('#cause').hidden = true; }));
  $('#next').addEventListener('click', () => { run.i++; run.i < run.items.length ? show() : finish(); });
  $('#again').addEventListener('click', () => start(run.courseId));
  globalThis.practice = { TESTS, start, get run() { return run; } };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
