import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { sha256 } from '../src/worker.mjs';
import { schedule, balance } from '../src/finance.mjs';
import { COURSES } from '../src/catalog.mjs';
import { d1 } from './d1.mjs';

const TOKEN = 'r'.repeat(40);
async function env(extra = {}) {
  return { DB: d1(), REGISTRAR_TOKEN_SHA256: await sha256(TOKEN), ASSETS: { fetch: async () => new Response('page') }, ...extra };
}
const call = async (e, method, path, data, headers = {}) => {
  const init = { method, headers: { ...headers } };
  if (data !== undefined) { init.body = JSON.stringify(data); init.headers['content-type'] = 'application/json'; }
  const r = await worker.fetch(new Request('https://institute.example' + path, init), e);
  return { status: r.status, body: await r.json().catch(() => null), headers: r.headers };
};
const reg = (e, method, path, data) => call(e, method, '/api/registrar/' + path, data, { authorization: 'Bearer ' + TOKEN });

test('catalog lists every course, free ones priced at zero, loans off', async () => {
  const e = await env();
  const { body } = await call(e, 'GET', '/api/catalog');
  assert.equal(body.courses.length, COURSES.length);
  assert.equal(body.courses.find(c => c.id === 'CDL-101').tuitionCents, 0);
  assert.equal(body.courses.find(c => c.id === 'CDL-301').tuitionCents, null);
  assert.equal(body.financing.loans, false);
});

test('minors need guardian consent and cannot take adult courses', async () => {
  const e = await env();
  const kid = { name: 'Ty', email: 'ty@example.com', ageBand: '7-12', courseId: 'YTH-101' };
  assert.equal((await call(e, 'POST', '/api/apply', kid)).status, 400);
  const ok = await call(e, 'POST', '/api/apply', { ...kid, guardianName: 'Mom', guardianEmail: 'mom@example.com', guardianConsent: true });
  assert.equal(ok.status, 201);
  const adultCourse = await call(e, 'POST', '/api/apply', { ...kid, courseId: 'CDL-301', guardianName: 'Mom', guardianEmail: 'mom@example.com', guardianConsent: true });
  assert.equal(adultCourse.status, 400);
  const adultInYouth = await call(e, 'POST', '/api/apply', { name: 'Al', email: 'al@example.com', ageBand: '18+', courseId: 'YTH-101' });
  assert.equal(adultInYouth.status, 400);
});

test('registrar routes are locked without the token', async () => {
  const e = await env();
  assert.equal((await call(e, 'GET', '/api/registrar/applications')).status, 401);
  assert.equal((await call(e, 'GET', '/api/registrar/applications', undefined, { authorization: 'Bearer ' + 'x'.repeat(40) })).status, 401);
});

test('full path: apply, admit, sign in, mastery, plan, awards, certificate, verify', async () => {
  const e = await env();
  const app = await call(e, 'POST', '/api/apply', { name: 'Dana Reed', email: 'dana@example.com', ageBand: '18+', courseId: 'BRK-101', wantsSupport: true });
  // tuition must be set before admitting into a paid course
  assert.equal((await reg(e, 'POST', 'admit', { applicationId: app.body.id })).status, 409);
  assert.equal((await reg(e, 'POST', 'tuition', { courseId: 'CDL-101', cents: 100 })).status, 400, 'free stays free');
  await reg(e, 'POST', 'tuition', { courseId: 'BRK-101', cents: 120001 });
  assert.equal((await reg(e, 'POST', 'admit', { applicationId: app.body.id })).status, 409, 'paid courses wait for state certification');
  e.STATE_CERTIFICATE_ID = 'MO-TEST';
  const admit = await reg(e, 'POST', 'admit', { applicationId: app.body.id });
  assert.equal(admit.status, 201);
  assert.match(admit.body.number, /^BBI\d{4}00001$/);

  const bad = await call(e, 'POST', '/api/login', { email: 'dana@example.com', code: 'nope' });
  assert.equal(bad.status, 401);
  const login = await call(e, 'POST', '/api/login', { email: 'dana@example.com', code: admit.body.accessCode });
  const sid = login.headers.get('set-cookie').match(/__Host-bbi_session=([a-f0-9]+)/)[1];
  const me = await call(e, 'GET', '/api/me', undefined, { cookie: '__Host-bbi_session=' + sid });
  const enr = me.body.courses[0];
  assert.equal(enr.courseId, 'BRK-101');
  assert.equal(enr.account.due, 120001);

  // AfroKoin scholarship covers part, then an interest-free plan for the rest
  const afk = await reg(e, 'POST', 'ledger', { enrollmentId: enr.enrollmentId, kind: 'afk_scholarship', cents: 20001, source: 'AfroLedger scholarship fund', evidenceRoot: '0x' + 'ab'.repeat(32) });
  assert.equal(afk.body.account.due, 100000);
  assert.equal((await reg(e, 'POST', 'plan', { enrollmentId: enr.enrollmentId, installments: 6 })).status, 400);
  const plan = await reg(e, 'POST', 'plan', { enrollmentId: enr.enrollmentId, installments: 4 });
  assert.equal(plan.body.interest, 0);
  assert.deepEqual(plan.body.items.map(i => i.cents), [25000, 25000, 25000, 25000]);

  // completion requires mastery on every unit
  assert.equal((await reg(e, 'POST', 'complete', { enrollmentId: enr.enrollmentId })).status, 409);
  const first = await reg(e, 'POST', 'mastery', { enrollmentId: enr.enrollmentId, unit: 1, score: 60 });
  assert.equal(first.body.mastered, false);
  const second = await reg(e, 'POST', 'mastery', { enrollmentId: enr.enrollmentId, unit: 1, score: 70 });
  assert.equal(second.body.assignCoach, true, 'two misses bring a coach');
  for (let u = 1; u <= 6; u++) await reg(e, 'POST', 'mastery', { enrollmentId: enr.enrollmentId, unit: u, score: 85 });
  const cert = await reg(e, 'POST', 'complete', { enrollmentId: enr.enrollmentId });
  assert.equal(cert.status, 201);
  assert.match(cert.body.root, /^0x[0-9a-f]{64}$/);

  const v = await call(e, 'GET', '/api/verify/' + cert.body.code);
  assert.equal(v.body.student_name, 'Dana Reed');
  assert.equal(v.body.status, 'valid');
  assert.equal((await reg(e, 'POST', 'anchor', { code: cert.body.code, txHash: '0x' + '12'.repeat(32), chainId: 84532 })).status, 200);
  assert.equal((await reg(e, 'POST', 'anchor', { code: cert.body.code, txHash: '0x' + '34'.repeat(32), chainId: 84532 })).status, 409);

  const t = await reg(e, 'GET', 'transcript/' + admit.body.number);
  assert.equal(t.body.courses[0].certificate.code, cert.body.code);
});

test('loans stay off; interest list records the request', async () => {
  const e = await env({ LOANS_ENABLED: 'true' });
  assert.equal((await call(e, 'GET', '/api/catalog')).body.financing.loans, false, 'needs a licence id too');
  const r = await call(e, 'POST', '/api/loan-interest', { email: 'a@example.com', courseId: 'PIL-201' });
  assert.equal(r.status, 200);
  assert.equal((await reg(e, 'GET', 'loan-interest')).body.length, 1);
});

test('schedule and balance math', () => {
  assert.deepEqual(schedule(1001, 3, 0).map(i => i.cents), [335, 333, 333]);
  assert.throws(() => schedule(100, 5, 0));
  assert.deepEqual(balance(500, [{ kind: 'payment', cents: 700 }, { kind: 'refund', cents: 100 }]), { tuition: 500, credited: 600, due: 0, overpaid: 100 });
});

test('free courses enroll before certification', async () => {
  const e = await env();
  const app = await call(e, 'POST', '/api/apply', { name: 'Lee', email: 'lee@example.com', ageBand: '18+', courseId: 'CDL-101' });
  const admit = await reg(e, 'POST', 'admit', { applicationId: app.body.id });
  assert.equal(admit.status, 201);
  assert.equal((await call(e, 'GET', '/api/catalog')).body.paidEnrollmentOpen, false);
});

test('Discovery earns the Certificate of Discovery; Ezmerelda advises and reports', async () => {
  const e = await env();
  const app = await call(e, 'POST', '/api/apply', { name: 'Kim Shaw', email: 'kim@example.com', ageBand: '18+', courseId: 'DISC-100' });
  const admit = await reg(e, 'POST', 'admit', { applicationId: app.body.id });
  const t1 = await reg(e, 'GET', 'transcript/' + admit.body.number);
  assert.equal(t1.body.student.advisor, 'Ezmerelda');
  const enr = t1.body.courses[0].enrollmentId;
  await reg(e, 'POST', 'mastery', { enrollmentId: enr, unit: 1, score: 50 });
  await reg(e, 'POST', 'mastery', { enrollmentId: enr, unit: 1, score: 60 });
  let r = await reg(e, 'GET', 'report?days=1');
  assert.match(r.body.text, /compiled by Ezmerelda/);
  assert.equal(r.body.coach.length, 1, 'two misses show up for a coach');
  for (let u = 1; u <= 6; u++) await reg(e, 'POST', 'mastery', { enrollmentId: enr, unit: u, score: 90 });
  const done = await reg(e, 'POST', 'complete', { enrollmentId: enr });
  assert.equal(done.body.programs.length, 1);
  assert.equal(done.body.programs[0].title, 'Certificate of Discovery');
  const v = await call(e, 'GET', '/api/verify/' + done.body.programs[0].code);
  assert.equal(v.body.kind, 'program');
  assert.equal(v.body.title, 'Certificate of Discovery');
  r = await reg(e, 'GET', 'report');
  assert.equal(r.body.data.programCertificates, 1);
  assert.equal(r.body.coach.length, 0);
});
