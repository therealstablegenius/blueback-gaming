import { COURSES } from './institute-catalog.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const money = c => (c / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const cents = d => Math.round(Number(d) * 100);
let token = '';

async function api(path, data) {
  const init = { headers: { authorization: 'Bearer ' + token } };
  if (data !== undefined) { init.method = 'POST'; init.headers['content-type'] = 'application/json'; init.body = JSON.stringify(data); }
  const r = await fetch('/api/institute/registrar/' + path, init);
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(body.error || 'Something went wrong.');
  return body;
}
const fields = f => Object.fromEntries([...f.elements].filter(e => e.name).map(e => [e.name, e.value.trim()]));
function wire(id, send) {
  const f = $(id);
  f.addEventListener('submit', async ev => {
    ev.preventDefault();
    const out = $('.result', f); out.textContent = 'Working\u2026';
    try { out.textContent = await send(fields(f), f); } catch (e) { out.textContent = e.message; }
  });
}

async function loadApps() {
  const apps = await api('applications');
  $('#apps').innerHTML = apps.length ? apps.map(a => `
    <article class="course">
      <h4>${esc(a.name)}<span class="status">${esc(a.age_band)}</span></h4>
      <p>${esc(a.email)}${a.phone ? ' &middot; ' + esc(a.phone) : ''} &middot; ${esc(a.course_id)}${a.wants_support ? ' &middot; wants grant help' : ''}</p>
      ${a.guardian_name ? `<p>Guardian: ${esc(a.guardian_name)}, ${esc(a.guardian_email)}</p>` : ''}
      ${a.goal ? `<p>Goal: ${esc(a.goal)}</p>` : ''}
      <button class="button admit" data-id="${esc(a.id)}">Admit</button>
    </article>`).join('') : '<p class="muted">None waiting.</p>';
  document.querySelectorAll('.admit').forEach(b => b.addEventListener('click', async () => {
    try {
      const r = await api('admit', { applicationId: b.dataset.id });
      $('#admit-result').textContent = `Admitted ${r.number}. Access code: ${r.accessCode} \u2014 give it to the student once; it is not shown again.`;
      loadApps();
    } catch (e) { $('#admit-result').textContent = e.message; }
  }));
}

function showTranscript(t) {
  $('#transcript').innerHTML = `<h3>${esc(t.student.name)} &middot; ${esc(t.student.number)} &middot; ${esc(t.student.email)}</h3>` + t.courses.map(c => `
    <article class="course">
      <h4>${esc(c.title)}<span class="status">${esc(c.status)}</span></h4>
      <p>Enrollment id: <code>${esc(c.enrollmentId)}</code></p>
      <p>${c.mastered} of ${c.units} units mastered${c.scores.length ? ': ' + c.scores.map(s => `unit ${s.unit} ${s.score}% (${s.attempts} tries)`).join(', ') : ''}</p>
      <p>Tuition ${money(c.account.tuition)} &middot; Credited ${money(c.account.credited)} &middot; Due ${money(c.account.due)}</p>
      ${c.certificate ? `<p>Certificate <a href="/certificate?code=${esc(c.certificate.code)}">${esc(c.certificate.code)}</a> (${esc(c.certificate.status)})</p>` : ''}
    </article>`).join('') + (t.programs || []).map(p => `<p>Program: <a href="/certificate?code=${esc(p.code)}">${esc(p.program_title)}</a> (${esc(p.status)})</p>`).join('') + `<p class="muted">Advisor: ${esc(t.student.advisor || 'Ezmerelda')}</p>`;
}

document.addEventListener('DOMContentLoaded', () => {
  $('.paid-select').innerHTML = COURSES.filter(c => !c.free).map(c => `<option value="${c.id}">${esc(c.title)} (${c.id})</option>`).join('');
  wire('#token-form', async (d, f) => {
    token = d.token; f.reset();
    await loadApps();
    $('#desk').hidden = false;
    return 'Register open.';
  });
  wire('#report-form', async d => { const r = await api('report?days=' + encodeURIComponent(d.days || 1)); $('#report').textContent = r.text; return ''; });
  wire('#transcript-form', async d => { showTranscript(await api('transcript/' + encodeURIComponent(d.id))); return ''; });
  wire('#mastery-form', async d => {
    const r = await api('mastery', { enrollmentId: d.enrollmentId, unit: Number(d.unit), score: Number(d.score) });
    return `Unit ${r.unit}: best ${r.best}% after ${r.attempts} tries${r.mastered ? ', mastered' : ''}${r.assignCoach ? '. Assign a coach.' : '.'}`;
  });
  wire('#complete-form', async d => { const r = await api('complete', d); return `Certificate ${r.code} issued.` + (r.programs.length ? ' Program certificates: ' + r.programs.map(p => p.title).join(', ') + '.' : ''); });
  wire('#tuition-form', async d => { await api('tuition', { courseId: d.courseId, cents: cents(d.dollars) }); return 'Tuition saved.'; });
  wire('#ledger-form', async d => {
    const r = await api('ledger', { enrollmentId: d.enrollmentId, kind: d.kind, cents: cents(d.dollars), source: d.source, reference: d.reference });
    return `Recorded. Now due: ${money(r.account.due)}.`;
  });
  wire('#plan-form', async d => {
    const r = await api('plan', { enrollmentId: d.enrollmentId, installments: Number(d.installments) });
    return 'Plan: ' + r.items.map(i => `${money(i.cents)} by ${new Date(i.dueAt * 1000).toLocaleDateString()}`).join(', ');
  });
});
