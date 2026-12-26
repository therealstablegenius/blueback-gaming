// Blueback Institute registrar: a Cloudflare Worker over D1, built on the same
// pattern as AfroLedger's onboarding worker.
import { INSTITUTE, TRACKS, COURSES, PROGRAMS, ADVISOR, course } from './catalog.mjs';
import { schedule, balance, AWARD_KINDS, loansEnabled } from './finance.mjs';

const HEADERS = {
  'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY',
};
const json = (body, status = 200, extra = {}) => Response.json(body, { status, headers: { ...HEADERS, ...extra } });
const now = () => Math.floor(Date.now() / 1000);
const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
const random = n => hex(crypto.getRandomValues(new Uint8Array(n)));
export const sha256 = async s => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))));
const q = (env, sql, ...p) => env.DB.prepare(sql).bind(...p);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COOKIE = '__Host-bbi_session';
const cookie = t => `${COOKIE}=${t}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=43200`;
const clear = `${COOKIE}=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0`;

class Bad extends Error { constructor(m, s = 400) { super(m); this.status = s; } }
const need = (ok, msg, status) => { if (!ok) throw new Bad(msg, status); };
const text = (v, max) => (typeof v === 'string' ? v.trim() : '').slice(0, max);

async function body(req) {
  need((req.headers.get('content-type') || '').startsWith('application/json'), 'Send JSON.');
  const raw = await req.text();
  need(raw.length <= 16384, 'Request too large.', 413);
  let data; try { data = JSON.parse(raw); } catch { throw new Bad('Send JSON.'); }
  need(data && typeof data === 'object' && !Array.isArray(data), 'Send a JSON object.');
  return data;
}

async function audit(env, actor, action, detail) {
  await q(env, 'INSERT INTO audit(at,actor,action,detail) VALUES(?,?,?,?)', now(), actor, action, JSON.stringify(detail)).run();
}

// Missouri requires a certificate of approval before a school sells courses
// (RSMo 173.602), so paid enrollment stays closed until its id is configured.
const paidOpen = env => !!env.STATE_CERTIFICATE_ID;

async function tuitionFor(env, c) {
  if (c.free) return 0;
  const row = await q(env, 'SELECT cents FROM tuition WHERE course_id=?', c.id).first();
  return row?.cents ?? null;
}

// ---- public ---------------------------------------------------------------
async function catalog(env) {
  const rows = (await q(env, 'SELECT course_id,cents FROM tuition').all()).results;
  const price = Object.fromEntries(rows.map(r => [r.course_id, r.cents]));
  return json({
    institute: INSTITUTE, tracks: TRACKS, programs: PROGRAMS, advisor: ADVISOR,
    courses: COURSES.map(c => ({ ...c, tuitionCents: c.free ? 0 : price[c.id] ?? null })),
    paidEnrollmentOpen: paidOpen(env),
    financing: { plans: 'Interest-free, no fees, up to 4 payments', grants: true, sponsors: true, afkScholarships: true, loans: loansEnabled(env) },
  });
}

async function apply(req, env) {
  const b = await body(req);
  const name = text(b.name, 100), email = text(b.email, 254).toLowerCase(), phone = text(b.phone, 30);
  const ageBand = b.ageBand, c = course(b.courseId);
  need(name && EMAIL.test(email), 'Enter your name and a valid email.');
  need(['7-12', '13-17', '18+'].includes(ageBand), 'Choose an age group.');
  need(c, 'Choose a course from the catalog.');
  const minor = ageBand !== '18+';
  const guardianName = text(b.guardianName, 100), guardianEmail = text(b.guardianEmail, 254).toLowerCase();
  if (minor) need(guardianName && EMAIL.test(guardianEmail) && b.guardianConsent === true, 'Students under 18 need a parent or guardian\u2019s name, email and consent.');
  if (c.track === 'youth') need(minor, 'Youth courses are for ages 7 to 17.');
  else need(!minor || c.track === 'core' || (c.id === 'PIL-101' && ageBand === '13-17'), 'This course is for adults. Students under 18 can take the Learning Core, Youth courses, or Part 107 prep as a teen (the FAA test requires age 16).');
  const id = crypto.randomUUID();
  await q(env, `INSERT INTO applications(id,created_at,name,email,phone,age_band,guardian_name,guardian_email,guardian_consent,course_id,goal,wants_support)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`, id, now(), name, email, phone, ageBand, guardianName, guardianEmail, minor ? 1 : 0, c.id, text(b.goal, 500), b.wantsSupport === true ? 1 : 0).run();
  return json({ ok: true, id, message: 'Application received. The registrar will email your student number and access code.' }, 201);
}

async function verify(env, code) {
  need(/^BB[IP]-[A-F0-9]{12}$/.test(code), 'Not a certificate code.', 404);
  const c = code.startsWith('BBP-')
    ? await q(env, "SELECT code,student_name,program_id,program_title AS title,issued_at,root,status,'program' AS kind FROM program_certificates WHERE code=?", code).first()
    : await q(env, "SELECT code,student_name,course_id,course_title AS title,course_title,issued_at,root,anchor_tx,anchor_chain,status,'course' AS kind FROM certificates WHERE code=?", code).first();
  need(c, 'No certificate with that code.', 404);
  return json({ ...c, issuer: INSTITUTE.name, note: 'A Blueback Institute certificate of completion. It is not a government license.' });
}

async function loanInterest(req, env) {
  const b = await body(req);
  const email = text(b.email, 254).toLowerCase(), c = course(b.courseId);
  need(EMAIL.test(email) && c, 'Enter a valid email and course.');
  await q(env, 'INSERT INTO loan_interest(id,email,course_id,created_at) VALUES(?,?,?,?) ON CONFLICT(email) DO UPDATE SET course_id=excluded.course_id', crypto.randomUUID(), email, c.id, now()).run();
  return json({ ok: true, message: 'You\u2019re on the list. Blueback Institute does not make student loans yet; we will email you if that changes.' });
}

// ---- students -------------------------------------------------------------
async function login(req, env) {
  const b = await body(req);
  const email = text(b.email, 254).toLowerCase(), code = text(b.code, 64);
  const s = await q(env, 'SELECT id,code_digest FROM students WHERE email=? AND status!=?', email, 'withdrawn').first();
  need(s && s.code_digest === await sha256(code), 'Email or access code is not right.', 401);
  const token = random(32);
  await q(env, 'INSERT INTO sessions(digest,student_id,expires_at) VALUES(?,?,?)', await sha256(token), s.id, now() + 43200).run();
  return json({ ok: true }, 200, { 'set-cookie': cookie(token) });
}

async function student(req, env) {
  const t = (req.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})(?:;|$)`))?.[1];
  if (!t) return null;
  return q(env, 'SELECT s.* FROM sessions x JOIN students s ON s.id=x.student_id WHERE x.digest=? AND x.expires_at>?', await sha256(t), now()).first();
}

export async function record(env, s) {
  const enrolls = (await q(env, 'SELECT * FROM enrollments WHERE student_id=? ORDER BY created_at', s.id).all()).results;
  const courses = [];
  for (const e of enrolls) {
    const c = course(e.course_id);
    const units = (await q(env, 'SELECT unit,score,attempts FROM mastery WHERE enrollment_id=? ORDER BY unit', e.id).all()).results;
    const money = (await q(env, 'SELECT kind,cents,source,created_at FROM ledger WHERE enrollment_id=? ORDER BY created_at', e.id).all()).results;
    const plan = await q(env, 'SELECT id,installments FROM plans WHERE enrollment_id=?', e.id).first();
    const items = plan ? (await q(env, 'SELECT seq,due_at,cents FROM plan_items WHERE plan_id=? ORDER BY seq', plan.id).all()).results : [];
    const cert = await q(env, 'SELECT code,issued_at,status FROM certificates WHERE enrollment_id=?', e.id).first();
    courses.push({
      enrollmentId: e.id, courseId: e.course_id, title: c?.title, status: e.status,
      mastered: units.filter(u => u.score >= INSTITUTE.mastery).length, units: c?.units, scores: units,
      account: balance(e.tuition_cents, money), payments: money, plan: plan ? { installments: plan.installments, items } : null,
      certificate: cert,
    });
  }
  const programs = (await q(env, 'SELECT code,program_id,program_title,issued_at,status FROM program_certificates WHERE student_id=? ORDER BY issued_at', s.id).all()).results;
  return { student: { number: s.number, name: s.name, email: s.email, status: s.status, advisor: s.advisor || ADVISOR.name }, courses, programs };
}

// ---- registrar ------------------------------------------------------------
async function isRegistrar(req, env) {
  const t = (req.headers.get('authorization') || '').match(/^Bearer (\S{32,})$/)?.[1];
  return !!(t && env.REGISTRAR_TOKEN_SHA256 && await sha256(t) === env.REGISTRAR_TOKEN_SHA256);
}

// Issue every program certificate whose courses are now all complete.
async function awardPrograms(env, s) {
  const done = new Set((await q(env, 'SELECT course_id FROM enrollments WHERE student_id=? AND status=?', s.id, 'completed').all()).results.map(r => r.course_id));
  const issued = [];
  for (const p of PROGRAMS) {
    if (!p.courses.every(id => done.has(id))) continue;
    const have = await q(env, 'SELECT code FROM program_certificates WHERE student_id=? AND program_id=?', s.id, p.id).first();
    if (have) continue;
    const at = now(), code = 'BBP-' + random(6).toUpperCase();
    const root = '0x' + await sha256(JSON.stringify({ issuer: INSTITUTE.name, code, student: s.number, name: s.name, program: p.id, issued: at }));
    await q(env, 'INSERT INTO program_certificates(code,student_id,program_id,student_name,program_title,issued_at,root) VALUES(?,?,?,?,?,?,?)', code, s.id, p.id, s.name, p.title, at, root).run();
    await audit(env, 'registrar', 'program-certificate', { code, student: s.number, program: p.id });
    issued.push({ code, program: p.id, title: p.title, root });
  }
  return issued;
}

// Ezmerelda's report for Howard: what happened in the school over the last N days.
export async function report(env, days = 1) {
  const since = now() - days * 86400;
  const n = async (sql, ...p) => (await q(env, sql, ...p).first()).n;
  const data = {
    applications: await n('SELECT COUNT(*) n FROM applications WHERE created_at>=?', since),
    waiting: await n("SELECT COUNT(*) n FROM applications WHERE status='submitted'"),
    admitted: await n('SELECT COUNT(*) n FROM students WHERE created_at>=?', since),
    students: await n("SELECT COUNT(*) n FROM students WHERE status='active'"),
    enrollments: await n('SELECT COUNT(*) n FROM enrollments WHERE created_at>=?', since),
    unitsMastered: await n('SELECT COUNT(*) n FROM mastery WHERE updated_at>=? AND score>=?', since, INSTITUTE.mastery),
    certificates: await n('SELECT COUNT(*) n FROM certificates WHERE issued_at>=?', since),
    programCertificates: await n('SELECT COUNT(*) n FROM program_certificates WHERE issued_at>=?', since),
    moneyInCents: await n("SELECT COALESCE(SUM(CASE WHEN kind='refund' THEN -cents ELSE cents END),0) n FROM ledger WHERE created_at>=?", since),
    loanInterest: await n('SELECT COUNT(*) n FROM loan_interest WHERE created_at>=?', since),
  };
  const coach = (await q(env, `SELECT s.number, s.name, e.course_id, m.unit, m.score, m.attempts FROM mastery m
      JOIN enrollments e ON e.id=m.enrollment_id JOIN students s ON s.id=e.student_id
      WHERE m.score<? AND m.attempts>=2 AND e.status='enrolled' ORDER BY m.updated_at DESC LIMIT 25`, INSTITUTE.mastery).all()).results;
  const quiet = (await q(env, `SELECT s.number, s.name FROM students s WHERE s.status='active' AND s.created_at<? AND NOT EXISTS (
      SELECT 1 FROM mastery m JOIN enrollments e ON e.id=m.enrollment_id WHERE e.student_id=s.id AND m.updated_at>=?) LIMIT 25`, now() - 14 * 86400, now() - 14 * 86400).all()).results;
  const usd = c => '$' + (c / 100).toFixed(2);
  const lines = [
    `Blueback Institute report for the last ${days === 1 ? 'day' : days + ' days'}, compiled by ${ADVISOR.name}, ${ADVISOR.role.toLowerCase()}.`,
    `New applications: ${data.applications} (${data.waiting} waiting for a decision).`,
    `Admitted: ${data.admitted}. Active students: ${data.students}. New enrollments: ${data.enrollments}.`,
    `Units mastered: ${data.unitsMastered}. Course certificates: ${data.certificates}. Program certificates: ${data.programCertificates}.`,
    `Money in (payments, grants, sponsors, scholarships, less refunds): ${usd(data.moneyInCents)}.`,
    coach.length ? `Need a coach (missed a unit twice): ${coach.map(c => `${c.name} (${c.number}) ${c.course_id} unit ${c.unit} at ${c.score}%`).join('; ')}.` : 'Nobody needs a coach right now.',
    quiet.length ? `No activity in 14 days: ${quiet.map(c => `${c.name} (${c.number})`).join('; ')}.` : 'Every student has been active in the last 14 days.',
  ];
  if (data.loanInterest) lines.push(`New student-loan interest: ${data.loanInterest}.`);
  return { from: ADVISOR, days, generatedAt: now(), data, coach, quiet, text: lines.join('\n') };
}

async function enrollment(env, id) {
  const e = await q(env, 'SELECT * FROM enrollments WHERE id=?', id).first();
  need(e, 'No such enrollment.', 404);
  return e;
}

const registrar = {
  async 'GET applications'(req, env) {
    return json((await q(env, 'SELECT * FROM applications WHERE status=? ORDER BY created_at', 'submitted').all()).results);
  },

  async 'POST admit'(req, env) {
    const b = await body(req);
    const a = await q(env, 'SELECT * FROM applications WHERE id=? AND status=?', b.applicationId, 'submitted').first();
    need(a, 'No open application with that id.', 404);
    const code = random(8), id = crypto.randomUUID();
    const count = (await q(env, 'SELECT COUNT(*) n FROM students').first()).n;
    const number = `BBI${new Date().getUTCFullYear()}${String(count + 1).padStart(5, '0')}`;
    const c = course(a.course_id), cents = await tuitionFor(env, c);
    need(cents !== null, `Set tuition for ${c.id} before admitting into it.`, 409);
    need(cents === 0 || paidOpen(env), 'Paid courses open after Missouri certification (set STATE_CERTIFICATE_ID).', 409);
    await env.DB.batch([
      q(env, 'UPDATE applications SET status=? WHERE id=?', 'admitted', a.id),
      q(env, 'INSERT INTO students(id,number,application_id,name,email,age_band,code_digest,created_at) VALUES(?,?,?,?,?,?,?,?)', id, number, a.id, a.name, a.email, a.age_band, await sha256(code), now()),
      q(env, 'INSERT INTO enrollments(id,student_id,course_id,created_at,tuition_cents) VALUES(?,?,?,?,?)', crypto.randomUUID(), id, c.id, now(), cents),
    ]);
    await audit(env, 'registrar', 'admit', { application: a.id, student: number });
    return json({ studentId: id, number, accessCode: code, note: 'Give the access code to the student once. Only its hash is stored.' }, 201);
  },

  async 'POST enroll'(req, env) {
    const b = await body(req);
    const s = await q(env, 'SELECT * FROM students WHERE id=?', b.studentId).first();
    const c = course(b.courseId);
    need(s && c, 'Unknown student or course.', 404);
    const cents = await tuitionFor(env, c);
    need(cents !== null, `Set tuition for ${c.id} first.`, 409);
    need(cents === 0 || paidOpen(env), 'Paid courses open after Missouri certification (set STATE_CERTIFICATE_ID).', 409);
    if (c.track === 'youth') need(s.age_band !== '18+', 'Youth courses are for students under 18.');
    const id = crypto.randomUUID();
    await q(env, 'INSERT INTO enrollments(id,student_id,course_id,created_at,tuition_cents) VALUES(?,?,?,?,?)', id, s.id, c.id, now(), cents).run();
    await audit(env, 'registrar', 'enroll', { student: s.number, course: c.id });
    return json({ enrollmentId: id, tuitionCents: cents }, 201);
  },

  async 'POST tuition'(req, env) {
    const b = await body(req);
    const c = course(b.courseId);
    need(c && !c.free, 'Free courses stay free; pick a paid course.');
    need(Number.isInteger(b.cents) && b.cents >= 0 && b.cents <= 5_000_000, 'Tuition must be whole cents up to $50,000.');
    await q(env, 'INSERT INTO tuition(course_id,cents,updated_at) VALUES(?,?,?) ON CONFLICT(course_id) DO UPDATE SET cents=excluded.cents, updated_at=excluded.updated_at', c.id, b.cents, now()).run();
    await audit(env, 'registrar', 'tuition', { course: c.id, cents: b.cents });
    return json({ ok: true });
  },

  async 'POST mastery'(req, env) {
    const b = await body(req);
    const e = await enrollment(env, b.enrollmentId);
    const c = course(e.course_id);
    need(e.status === 'enrolled', 'This enrollment is closed.', 409);
    need(Number.isInteger(b.unit) && b.unit >= 1 && b.unit <= c.units, `Unit must be 1 to ${c.units}.`);
    need(Number.isInteger(b.score) && b.score >= 0 && b.score <= 100, 'Score must be 0 to 100.');
    await q(env, `INSERT INTO mastery(enrollment_id,unit,score,attempts,updated_at) VALUES(?,?,?,1,?)
      ON CONFLICT(enrollment_id,unit) DO UPDATE SET score=MAX(score,excluded.score), attempts=attempts+1, updated_at=excluded.updated_at`, e.id, b.unit, b.score, now()).run();
    const row = await q(env, 'SELECT score,attempts FROM mastery WHERE enrollment_id=? AND unit=?', e.id, b.unit).first();
    const coach = row.score < INSTITUTE.mastery && row.attempts >= 2;
    return json({ unit: b.unit, best: row.score, attempts: row.attempts, mastered: row.score >= INSTITUTE.mastery, assignCoach: coach });
  },

  async 'POST complete'(req, env) {
    const b = await body(req);
    const e = await enrollment(env, b.enrollmentId);
    const c = course(e.course_id), s = await q(env, 'SELECT * FROM students WHERE id=?', e.student_id).first();
    need(e.status === 'enrolled', 'Already completed or withdrawn.', 409);
    const done = (await q(env, 'SELECT COUNT(*) n FROM mastery WHERE enrollment_id=? AND score>=?', e.id, INSTITUTE.mastery).first()).n;
    need(done === c.units, `Mastery needed on all ${c.units} units; ${done} done.`, 409);
    const issued = now(), code = 'BBI-' + random(6).toUpperCase();
    const root = '0x' + await sha256(JSON.stringify({ issuer: INSTITUTE.name, code, student: s.number, name: s.name, course: c.id, issued }));
    await env.DB.batch([
      q(env, 'UPDATE enrollments SET status=?, completed_at=? WHERE id=?', 'completed', issued, e.id),
      q(env, 'INSERT INTO certificates(code,enrollment_id,student_name,course_id,course_title,issued_at,root) VALUES(?,?,?,?,?,?,?)', code, e.id, s.name, c.id, c.title, issued, root),
    ]);
    await audit(env, 'registrar', 'certificate', { code, student: s.number, course: c.id });
    const programs = await awardPrograms(env, s);
    return json({ code, root, programs, verifyUrl: `/verify/${code}`, note: 'root can be committed to AfroLedger\u2019s EvidenceRegistry; record the transaction with POST anchor.' }, 201);
  },

  async 'POST anchor'(req, env) {
    const b = await body(req);
    need(/^0x[0-9a-f]{64}$/i.test(b.txHash || '') && Number.isInteger(b.chainId), 'Give the EvidenceRegistry transaction hash and chain id.');
    const r = await q(env, 'UPDATE certificates SET anchor_tx=?, anchor_chain=? WHERE code=? AND anchor_tx IS NULL', b.txHash.toLowerCase(), b.chainId, b.code).run();
    need(r.meta.changes === 1, 'Unknown certificate, or it is already anchored.', 409);
    return json({ ok: true });
  },

  async 'POST revoke'(req, env) {
    const b = await body(req);
    const r = await q(env, 'UPDATE certificates SET status=? WHERE code=? AND status=?', 'revoked', b.code, 'valid').run();
    need(r.meta.changes === 1, 'No valid certificate with that code.', 404);
    await audit(env, 'registrar', 'revoke', { code: b.code, reason: text(b.reason, 200) });
    return json({ ok: true });
  },

  async 'POST plan'(req, env) {
    const b = await body(req);
    const e = await enrollment(env, b.enrollmentId);
    const money = (await q(env, 'SELECT kind,cents FROM ledger WHERE enrollment_id=?', e.id).all()).results;
    const owed = balance(e.tuition_cents, money).due;
    need(owed > 0, 'Nothing is owed on this enrollment.', 409);
    let items; try { items = schedule(owed, b.installments, now()); } catch (err) { throw new Bad(err.message); }
    const id = crypto.randomUUID();
    await env.DB.batch([
      q(env, 'INSERT INTO plans(id,enrollment_id,total_cents,installments,created_at) VALUES(?,?,?,?,?)', id, e.id, owed, b.installments, now()),
      ...items.map(i => q(env, 'INSERT INTO plan_items(plan_id,seq,due_at,cents) VALUES(?,?,?,?)', id, i.seq, i.dueAt, i.cents)),
    ]);
    await audit(env, 'registrar', 'plan', { enrollment: e.id, owed, installments: b.installments });
    return json({ planId: id, interest: 0, fees: 0, items }, 201);
  },

  // Money in. Card and bank payments are recorded here after the payment
  // processor (or HRM bank, once connected) confirms them.
  async 'POST ledger'(req, env) {
    const b = await body(req);
    const e = await enrollment(env, b.enrollmentId);
    const kind = b.kind;
    need(['payment', 'refund', ...AWARD_KINDS].includes(kind), 'Kind must be payment, refund, grant, sponsor or afk_scholarship.');
    need(Number.isInteger(b.cents) && b.cents > 0, 'Amount must be whole cents above zero.');
    const source = text(b.source, 120), reference = text(b.reference, 120);
    if (AWARD_KINDS.includes(kind)) need(source, 'Name the grant, sponsor or scholarship fund.');
    const root = b.evidenceRoot ?? null;
    need(root === null || /^0x[0-9a-f]{64}$/i.test(root), 'evidenceRoot must be a 32-byte hex hash.');
    const id = crypto.randomUUID();
    await q(env, 'INSERT INTO ledger(id,enrollment_id,kind,cents,source,reference,evidence_root,created_at) VALUES(?,?,?,?,?,?,?,?)', id, e.id, kind, b.cents, source, reference, root, now()).run();
    await audit(env, 'registrar', 'ledger', { enrollment: e.id, kind, cents: b.cents, source });
    const money = (await q(env, 'SELECT kind,cents FROM ledger WHERE enrollment_id=?', e.id).all()).results;
    return json({ id, account: balance(e.tuition_cents, money) }, 201);
  },

  async 'GET transcript'(req, env, rest) {
    const s = await q(env, 'SELECT * FROM students WHERE id=? OR number=?', rest, rest).first();
    need(s, 'No such student.', 404);
    return json({ issuer: INSTITUTE.name, issuedAt: now(), ...(await record(env, s)) });
  },

  async 'GET report'(req, env) {
    const days = Math.min(90, Math.max(1, Number(new URL(req.url).searchParams.get('days')) || 1));
    return json(await report(env, days));
  },

  async 'GET loan-interest'(req, env) {
    return json((await q(env, 'SELECT email,course_id,created_at FROM loan_interest ORDER BY created_at').all()).results);
  },
};

// ---- router ---------------------------------------------------------------
export default {
  async fetch(req, env) {
    const url = new URL(req.url), path = url.pathname, m = req.method;
    try {
      if (path === '/api/catalog' && m === 'GET') return await catalog(env);
      if (path === '/api/apply' && m === 'POST') return await apply(req, env);
      if (path === '/api/loan-interest' && m === 'POST') return await loanInterest(req, env);
      if (path.startsWith('/api/verify/') && m === 'GET') return await verify(env, path.slice(12));
      if (path === '/api/login' && m === 'POST') return await login(req, env);
      if (path === '/api/logout' && m === 'POST') return json({ ok: true }, 200, { 'set-cookie': clear });
      if (path === '/api/me' && m === 'GET') {
        const s = await student(req, env);
        need(s, 'Sign in with your email and access code.', 401);
        return json(await record(env, s));
      }
      if (path.startsWith('/api/registrar/')) {
        need(await isRegistrar(req, env), 'Registrar sign-in required.', 401);
        const [name, ...rest] = path.slice(15).split('/');
        const handler = registrar[`${m} ${name}`];
        need(handler, 'Not found.', 404);
        return await handler(req, env, decodeURIComponent(rest.join('/')));
      }
      if (path.startsWith('/api/')) return json({ error: 'Not found.' }, 404);
      if (path.startsWith('/verify/')) return env.ASSETS.fetch(new Request(new URL('/verify.html', url), req));
      return env.ASSETS.fetch(req);
    } catch (err) {
      if (err instanceof Bad) return json({ error: err.message }, err.status);
      if (/UNIQUE constraint/.test(String(err?.message))) return json({ error: 'That record already exists.' }, 409);
      console.error(err);
      return json({ error: 'Something went wrong.' }, 500);
    }
  },
};
