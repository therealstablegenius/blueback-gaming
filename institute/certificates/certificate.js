import { PROGRAMS, COURSES } from './institute-catalog.js';

const $ = s => document.querySelector(s);
const date = t => new Date(t * 1000).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

function fill({ name, title, blurb, issued, code, root, revoked, sample }) {
  $('#name').textContent = name;
  $('#title').textContent = title;
  $('#blurb').textContent = blurb || '';
  $('#meta').textContent = `Issued ${date(issued)} \u00b7 Certificate ${code}${root ? ' \u00b7 Fingerprint ' + root : ''} \u00b7 Verify at bluebackgaming.com/certificate?code=${code}`;
  if (revoked) $('#kicker').textContent = 'REVOKED \u2014 this certificate is no longer valid';
  $('#cert').classList.toggle('sample', !!sample);
  document.title = `${title} \u2014 ${name} | Blueback Institute`;
}

async function load() {
  const p = new URLSearchParams(location.search);
  const code = (p.get('code') || '').trim().toUpperCase();
  if (!code) {
    // A labeled sample, so the design can be seen and printed before any student finishes.
    const prog = PROGRAMS.find(x => x.id === (p.get('sample') || 'DISCOVERY').toUpperCase()) || PROGRAMS[0];
    fill({ name: 'Student Name', title: prog.title, blurb: prog.blurb, issued: Math.floor(Date.now() / 1000), code: 'BBP-SAMPLE', sample: true });
    return;
  }
  try {
    const r = await fetch('/api/institute/verify/' + encodeURIComponent(code));
    const c = await r.json();
    if (!r.ok || !c.title) throw new Error(c.error || 'not found');
    const prog = PROGRAMS.find(x => x.id === c.program_id), course = COURSES.find(x => x.id === c.course_id);
    fill({ name: c.student_name, title: c.title, blurb: prog ? prog.blurb : course ? `Course ${course.id}. Leads to: ${course.leadsTo}.` : '', issued: c.issued_at, code: c.code, root: c.root, revoked: c.status !== 'valid' });
  } catch {
    $('#name').textContent = 'Certificate not found';
    $('#title').textContent = 'Check the code, or verify on the Azure server where the registrar runs.';
  }
}

document.addEventListener('DOMContentLoaded', () => { $('#print').addEventListener('click', () => print()); load(); });
