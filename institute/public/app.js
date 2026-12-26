const $ = (s, el = document) => el.querySelector(s);
const money = c => c === null ? 'Tuition set at enrollment' : c === 0 ? 'Free' : (c / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

async function api(path, data) {
  const init = data === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) };
  const r = await fetch('/api/' + path, { credentials: 'same-origin', ...init });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(body.error || 'Something went wrong.');
  return body;
}

function formData(form) {
  const out = {};
  for (const el of form.elements) {
    if (!el.name) continue;
    out[el.name] = el.type === 'checkbox' ? el.checked : el.value;
  }
  return out;
}

async function loadCatalog() {
  const { tracks, courses } = await api('catalog');
  $('#tracks').innerHTML = tracks.map(t => `
    <article class="track">
      <h3>${esc(t.name)}</h3>
      <p>${esc(t.blurb)}</p>
      <ol>${courses.filter(c => c.track === t.id).map(c => `
        <li><span class="level">${c.level}</span>
          <div><strong>${esc(c.title)}</strong> <span class="price">${money(c.tuitionCents)}</span>
          <small>${esc(c.leadsTo)}${c.partner ? ' &middot; In person: ' + esc(c.partner) : ''}</small></div></li>`).join('')}
      </ol>
    </article>`).join('');
  const options = courses.map(c => `<option value="${c.id}"${c.id === 'CDL-101' ? ' selected' : ''}>${esc(c.title)} (${c.id})</option>`).join('');
  document.querySelectorAll('.course-select').forEach(s => { s.innerHTML = options; });
}

function wire(form, send) {
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const out = $('.result', form);
    out.textContent = 'Sending\u2026';
    try { out.textContent = await send(formData(form)); }
    catch (e) { out.textContent = e.message; }
  });
}

function showRecord(r) {
  const el = $('#record');
  el.hidden = false;
  el.innerHTML = `<h3>${esc(r.student.name)} &middot; ${esc(r.student.number)}</h3>` + r.courses.map(c => `
    <article class="course">
      <h4>${esc(c.title)} <span class="status">${esc(c.status)}</span></h4>
      <div class="bar"><span style="width:${c.units ? Math.round(100 * c.mastered / c.units) : 0}%"></span></div>
      <p>${c.mastered} of ${c.units} units mastered</p>
      <p>Tuition ${money(c.account.tuition)} &middot; Credits and payments ${money(c.account.credited)} &middot; <strong>Due ${money(c.account.due)}</strong></p>
      ${c.plan ? `<p>Payment plan: ${c.plan.items.map(i => `${money(i.cents)} by ${new Date(i.due_at * 1000).toLocaleDateString()}`).join(', ')}</p>` : ''}
      ${c.certificate ? `<p>Certificate <a href="/verify/${esc(c.certificate.code)}">${esc(c.certificate.code)}</a></p>` : ''}
    </article>`).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  loadCatalog().catch(e => { $('#tracks').textContent = e.message; });
  const age = $('#apply-form [name=ageBand]');
  age.addEventListener('change', () => { $('.guardian').hidden = age.value === '18+'; });
  wire($('#apply-form'), async d => (await api('apply', d)).message);
  wire($('#loans'), async d => (await api('loan-interest', d)).message);
  wire($('#login-form'), async d => { await api('login', d); showRecord(await api('me')); return 'Signed in.'; });
  api('me').then(showRecord).catch(() => {});
});
