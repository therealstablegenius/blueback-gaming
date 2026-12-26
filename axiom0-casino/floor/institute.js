import { TRACKS, COURSES, PROGRAMS } from './institute-catalog.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const money = c => c === null || c === undefined ? 'Set at enrollment' : c === 0 ? 'Free' : (c / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const API = '/api/institute/';

async function api(path, data) {
  const init = data === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) };
  const r = await fetch(API + path, { credentials: 'same-origin', ...init });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(body.error || 'Something went wrong.');
  return body;
}

function render() {
  const box = $('#tracks');
  if (!box) return;
  box.innerHTML = TRACKS.map(t => `
    <article class="track">
      <h3>${esc(t.name)}</h3>
      <p>${esc(t.blurb)}</p>
      <ol>${COURSES.filter(c => c.track === t.id).map(c => `
        <li><span class="level">${c.level}</span>
          <div><strong>${esc(c.title)}</strong>${c.free ? ' <span class="price">Free</span>' : ''} <a class="practice-link" href="/practice?course=${c.id}">Practice test</a>
          <small>${esc(c.leadsTo)}${c.partner ? ' &middot; In person: ' + esc(c.partner) : ''}</small></div></li>`).join('')}
      </ol>
    </article>`).join('');
  const progBox = $('#programs');
  if (progBox) progBox.innerHTML = PROGRAMS.map(p => `<article><h3>${esc(p.title)}</h3><p>${esc(p.blurb)}</p><p class="muted">${p.courses.map(id => esc((COURSES.find(c => c.id === id) || {}).title || id)).join(' + ')}</p><p><a href="/certificate?sample=${p.id.toLowerCase()}">See the certificate</a></p></article>`).join('');
  const options = COURSES.map(c => `<option value="${c.id}"${c.id === 'CDL-101' ? ' selected' : ''}>${esc(c.title)} (${c.id})</option>`).join('');
  document.querySelectorAll('.course-select').forEach(s => { s.innerHTML = options; });
}

function formData(form) {
  const out = {};
  for (const el of form.elements) if (el.name) out[el.name] = el.type === 'checkbox' ? el.checked : el.value;
  return out;
}

function wire(form, send) {
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const out = $('.result', form);
    out.textContent = 'Sending\u2026';
    try { out.textContent = await send(formData(form)); } catch (e) { out.textContent = e.message; }
  });
}

function showRecord(r) {
  const el = $('#record');
  el.hidden = false;
  el.innerHTML = `<h3>${esc(r.student.name)} &middot; ${esc(r.student.number)}</h3>` + r.courses.map(c => `
    <article class="course">
      <h4>${esc(c.title)}<span class="status">${esc(c.status)}</span></h4>
      <progress max="${c.units}" value="${c.mastered}"></progress>
      <p>${c.mastered} of ${c.units} units mastered</p>
      <p>Tuition ${money(c.account.tuition)} &middot; Credits and payments ${money(c.account.credited)} &middot; <strong>Due ${money(c.account.due)}</strong></p>
      ${c.plan ? `<p>Payment plan: ${c.plan.items.map(i => `${money(i.cents)} by ${new Date(i.due_at * 1000).toLocaleDateString()}`).join(', ')}</p>` : ''}
      ${c.certificate ? `<p>Certificate ${esc(c.certificate.code)} (${esc(c.certificate.status)})</p>` : ''}
    </article>`).join('');
}

// Online enrollment turns on wherever the registrar answers (the Azure server).
async function connect() {
  try { const c = await api('catalog'); if (!Array.isArray(c.courses)) return false; } catch { return false; }
  $('#enroll-offline').textContent = 'Apply below. The registrar will email your student number and access code.';
  $('#apply-form').hidden = false;
  $('#portal').hidden = false;
  const age = $('#apply-form [name=ageBand]');
  age.addEventListener('change', () => { $('.guardian').hidden = age.value === '18+'; });
  wire($('#apply-form'), async d => (await api('apply', d)).message);
  wire($('#login-form'), async d => { await api('login', d); showRecord(await api('me')); return 'Signed in.'; });
  api('me').then(showRecord).catch(() => {});
  return true;
}

function start() { render(); connect(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();

globalThis.institute = { TRACKS, COURSES, render, connect };
