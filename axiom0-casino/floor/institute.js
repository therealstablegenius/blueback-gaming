import { TRACKS, COURSES, PROGRAMS } from './institute-catalog.js';
import { classes, tracks } from '../bu-course-list.js';
import { studyPass, publicSite } from '../bu-study-pass.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const money = c => c === null || c === undefined ? 'Set at enrollment' : c === 0 ? 'Free' : (c / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const API = '/api/institute/';

async function api(path, data) {
  const init = data === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) };
  const r = await fetch(API + path, { credentials: 'same-origin', redirect: 'error', cache: 'no-store', ...init });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(body.error || 'Something went wrong.');
  return body;
}

const pass = studyPass(classes);
const courseById = id => classes.find(c => c.id === id);
const tabLinks = [...document.querySelectorAll('[role=tab]')];
const campus = '/university-directory.html';
const trackName = id => tracks.find(t => t.id === id)?.name;
const studyClass = $('#study-class');
const studyTrack = $('#study-track');

function render() {
  $('#tracks').innerHTML = tracks.map(t => {
    const list = classes.filter(c => c.track === t.id);
    const description = TRACKS.find(x => x.id === t.id)?.blurb || 'Algebra, Axiom0 and metacognitive thinking.';
    return `<article class="track">
      <h3>${esc(t.name)}</h3><p>${esc(description)}</p>
      <a href="#catalog/${t.id}">See ${list.length} classes <span aria-hidden="true">→</span></a>
    </article>`;
  }).join('');
  $('#certificate-list').innerHTML = PROGRAMS.map(p => `<article><h3>${esc(p.title)}</h3><p>${esc(p.blurb)}</p><p class="muted">${p.courses.map(id => esc(COURSES.find(c => c.id === id)?.title || id)).join(' + ')}</p><p><a href="/certificate?sample=${p.id.toLowerCase()}">See the certificate</a></p></article>`).join('');
  for (const select of [$('#filter'), studyTrack]) {
    select.replaceChildren(new Option('All programs', ''));
    for (const t of tracks) select.add(new Option(t.name, t.id));
  }
  drawCatalog();
}

function drawCatalog() {
  const query = $('#search').value.trim().toLowerCase();
  const filter = $('#filter').value;
  const matches = classes.filter(c => (!filter || c.track === filter) &&
    [trackName(c.track), c.id, c.title, c.project, ...c.topics].join(' ').toLowerCase().includes(query));
  const saved = pass.read().pass?.courses;
  $('#count').textContent = `${matches.length} of ${classes.length} classes`;
  $('#class-list').innerHTML = matches.map(c => `
    <article>
      <p class="eyebrow">${esc(trackName(c.track))} &nbsp; / &nbsp; ${esc(c.id)}</p>
      <h2>${esc(c.title)}</h2>
      <p><strong>Project</strong> · ${esc(c.project)}</p>
      <div class="class-actions">
        ${saved?.[c.id] ? `<a class="button" href="${campus}#study/${c.id}" aria-label="Resume ${esc(c.title)}">Resume</a>`
        : `<a class="button" href="#enroll/${c.id}" aria-label="Enroll in ${esc(c.title)}">Enroll</a>`}
        <a href="${campus}#course/${c.id}" aria-label="Details for ${esc(c.title)}">Details</a>
        <a href="${campus}#practice/${c.id}" aria-label="Practice test for ${esc(c.title)}">Practice test</a>
      </div>
    </article>`).join('') || '<p>No classes match. Try another search or clear the filters.</p>';
}

function updateClass() {
  const c = courseById(studyClass.value);
  $('#selection').textContent = c ? c.id + ' · ' + c.topics.length + ' study steps · Free practice test' : '';
  $('#study-form .result').textContent = '';
  const official = $('.course-select');
  if (official) official.value = COURSES.some(x => x.id === c?.id) ? c.id : '';
}

function listClasses(id = '') {
  studyClass.replaceChildren(new Option('Choose a class', ''));
  for (const t of tracks) {
    if (studyTrack.value && studyTrack.value !== t.id) continue;
    const group = document.createElement('optgroup');
    group.label = t.name;
    for (const c of classes.filter(x => x.track === t.id)) group.append(new Option(c.title + ' · ' + c.id, c.id));
    studyClass.append(group);
  }
  studyClass.value = id;
  updateClass();
}

function route(focus = false) {
  const [name, id] = location.hash.slice(1).split('/');
  const panel = name === 'catalog' ? 'catalog' : ['enroll','admissions','portal'].includes(name) ? 'enroll' : 'home';
  for (const tab of tabLinks) {
    const current = tab.hash === '#' + panel;
    tab.setAttribute('aria-selected', String(current));
    tab.tabIndex = current ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !current;
  }
  if (panel === 'catalog') {
    if (id && tracks.some(t => t.id === id)) {
      $('#filter').value = id;
      $('#search').value = '';
    }
    drawCatalog();
  }
  if (panel === 'enroll') {
    const c = courseById(id);
    studyTrack.value = c?.track || '';
    listClasses(c?.id);
    $('#remember').checked = pass.read().remember;
    $('#adult').checked = false;
    if (name === 'admissions' && $('#admissions')) $('#admissions').open = true;
  }
  const target = document.getElementById(name);
  if (target && target.matches('#how,#programs,#certificates,#tuition,#disclosures,#admissions,#portal,#membership-plans')) {
    target.scrollIntoView();
  } else {
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (focus && !tabLinks.includes(document.activeElement)) document.getElementById(panel).focus({ preventScroll: true });
  }
}

function setup() {
  render();
  $('#search').addEventListener('input', drawCatalog);
  $('#filter').addEventListener('change', drawCatalog);
  $('#reset').addEventListener('click', () => {
    $('#filter').value = $('#search').value = '';
    drawCatalog();
    $('#search').focus();
  });
  studyTrack.addEventListener('change', () => listClasses());
  studyClass.addEventListener('change', updateClass);
  $('#study-form').addEventListener('submit', event => {
    event.preventDefault();
    try {
      const id = studyClass.value;
      pass.enroll(id, $('#remember').checked);
      location.assign(campus + '#study/' + id);
    } catch (error) { $('#study-form .result').textContent = error.message; }
  });
  $('.tabs').addEventListener('keydown', event => {
    const index = tabLinks.indexOf(event.target);
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: -1, ' ': index }[event.key];
    if (next === undefined || index < 0) return;
    event.preventDefault();
    const tab = tabLinks[(next + tabLinks.length) % tabLinks.length];
    tab.focus();
    tab.click();
  });
  window.addEventListener('hashchange', () => route(true));
  window.addEventListener('pageshow', e => { if (e.persisted) route(); });
  route();
  connect();
}

function formData(form) {
  const out = {};
  for (const el of form.elements) if (el.name && !el.matches(':disabled')) out[el.name] = el.type === 'checkbox' ? el.checked : el.value;
  return out;
}

function wire(form, send) {
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const button = $('button', form);
    if (button.disabled) return;
    button.disabled = true;
    const out = $('.result', form);
    out.textContent = 'Sending\u2026';
    try { out.textContent = await send(formData(form)); } catch (e) { out.textContent = e.message; }
    finally { button.disabled = false; }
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

// The named application belongs only to the same-origin Azure registrar.
// The public form above never depends on its availability.
async function connect() {
  if (publicSite) return false;
  if ($('#apply-form')) return true;
  try {
    const result = await api('catalog');
    if (!Array.isArray(result.courses) || !result.courses.length) return false;
  } catch { return false; }
  $('#registrar').append($('#registrar-forms').content.cloneNode(true));
  const select = $('.course-select');
  select.add(new Option('Choose a registrar course', ''));
  for (const c of COURSES) select.add(new Option(c.title + ' · ' + c.id, c.id));
  updateClass();
  const age = $('#apply-form [name=ageBand]');
  const guardian = $('.guardian');
  function setGuardian() {
    const minor = !!age.value && age.value !== '18+';
    guardian.hidden = guardian.disabled = !minor;
    for (const input of guardian.elements) input.required = minor;
  }
  age.addEventListener('change', setGuardian);
  setGuardian();
  wire($('#apply-form'), async data => {
    const response = await api('apply', data);
    if (response.ok !== true || !response.id) throw Error('Application could not be confirmed. Please try again.');
    $('#apply-form').reset();
    setGuardian();
    // No application identifier, credentials or contact information in URLs.
    const destination = courseById(data.courseId) ? campus + '#course/' + data.courseId : '/practice?course=' + encodeURIComponent(data.courseId);
    try { sessionStorage.setItem('bu.application-received', data.courseId); } catch {}
    location.assign(destination);
    return 'Application received for review.';
  });
  wire($('#login-form'), async d => { await api('login', d); showRecord(await api('me')); return 'Signed in.'; });
  api('me').then(showRecord).catch(() => {});
  if (['#admissions','#portal'].includes(location.hash)) route();
  return true;
}

setup();
globalThis.institute = { TRACKS, COURSES, render, connect };
