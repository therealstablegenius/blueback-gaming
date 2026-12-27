// Judge Howard's court: 1,000 cases that are really different, a fair trial, guilty means the Prison Block, and the yard's basketball court.
import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const dir = mkdtempSync(join(tmpdir(), 'court-')); process.on('exit', () => rmSync(dir, { recursive: true, force: true })); for (const f of readdirSync('axiom0-casino/floor')) if (/^(court-|underground-).*\.js$/.test(f) || ['kc-municipal-justice.js', 'kc-souls.js', 'kc-grid.js', 'kc-society.js', 'kc-living-core.js'].includes(f)) copyFileSync('axiom0-casino/floor/' + f, join(dir, f)); // the merged store also pulls its municipal-justice dependency closure writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
const store = new Map(); globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const floor = (f, q = '') => import(pathToFileURL(join(dir, f)).href + q), C = await floor('court-cases.js'), O = await floor('court-offences.js'), B = await floor('court-3d-core.js'), src = (f) => readFileSync('axiom0-casino/floor/' + f, 'utf8');
const all = Array.from({ length: 1000 }, (_, i) => C.caseAt(i + 1));

test('1,000 cases, no two alike even with the names, places and numbers taken out', () => {
  assert.equal(C.TOTAL, 1000); assert.equal(all.filter(Boolean).length, 1000); assert.equal(C.caseAt(0), null); assert.equal(C.caseAt(1001), null); assert.equal(C.caseAt(1.5), null);
  assert.equal(new Set(all.map((c) => c.offence + '/' + c.mix)).size, 1000, 'scene, evidence and defense never repeat together'); assert.equal(new Set(all.map((c) => c.scene + c.evidence + c.defense)).size, 1000); assert.deepEqual(C.caseAt(412), C.caseAt(412), 'the same number is the same case');
  for (const c of all) for (const l of [...C.caseLines(c), ...C.verdict(c, {}, () => 0).lines]) { assert.doesNotMatch(l.text, /[{}|]|undefined|NaN|null|\bin in\b| {2}/, c.id + ': ' + l.text); if (!l.verdict) assert.match(l.text, /[.?!]$/, c.id + ': ' + l.text); }
});
test('every charge is whole, and the docket has murder, rape, dope dealing and the city ordinances', () => {
  assert.ok(O.OFFENCE_LIST.length >= 125); assert.equal(new Set(O.OFFENCE_LIST.map((o) => o.id)).size, O.OFFENCE_LIST.length);
  for (const o of O.OFFENCE_LIST) { assert.match(o.cls, /^[LRABCDEabcM]$/, o.id); for (const pair of [o.scenes, o.evidence, o.defenses]) { assert.equal(pair.length, 2); assert.ok(pair.every((s) => s && s.length > 8), o.id); assert.notEqual(pair[0], pair[1]); } }
  for (const g of Object.keys(C.GROUPS)) assert.ok(C.countIn(g) >= 30, g); assert.equal(Object.keys(C.GROUPS).reduce((n, g) => n + C.countIn(g), 0), 1000);
  for (const id of ['murder1', 'rape1', 'fentdeal', 'crackdeal', 'mspeed', 'mdogloose', 'mweeds']) assert.ok(all.some((c) => c.offence === id), id); assert.ok(all.filter((c) => c.city).length > 400);
});
test('every victim of a sexual assault is an adult, and no defense attacks the survivor', () => {
  for (const o of O.OFFENCE_LIST.filter((x) => x.group === 'sexual')) { for (const s of o.scenes) assert.match(s, /adult/, o.id); for (const s of [...o.scenes, ...o.evidence, ...o.defenses]) assert.doesNotMatch(s, /child|minor|teen|student|girl|boy|asked for|wanted it|lying|dressed/i, o.id); }
});
test('Judge Howard presides over every case; the State has a jury and the City does not', () => {
  for (const c of all) { const L = C.caseLines(c); assert.ok(L.filter((l) => l.role === 'judge').every((l) => l.name === 'Judge Howard')); assert.match(L[0].text, /Judge Howard presiding/); assert.equal(L.at(-1).role, c.city ? 'judge' : 'jury'); assert.ok(L.at(-1).verdict); const w = L.filter((l) => l.canObject); assert.equal(w.length, 3); const bad = w.filter((l) => l.improper); assert.ok(bad.length >= 1 && bad.length <= 2); assert.ok(bad.every((l) => l.objection)); }
  assert.doesNotMatch(src('courtroom.js'), /Judge Vance|JUDGE VANCE/); assert.match(src('courtroom.js'), /JUDGE HOWARD/); assert.match(src('courtroom.js'), /Howard's mole, the right side/);
});
test('playing it well matters: good objections help, bad ones hurt, and nothing is certain', () => {
  let bare = 0, best = 0; for (const c of all) { const n = c.testimony.filter((t) => t.why).length, a = C.odds(c), b = C.odds(c, { struck: n }), w = C.odds(c, { missed: 2 }); assert.ok(b < a && w > a && b >= 0.04 && w <= 0.97); bare += a; best += b; } assert.ok(bare / 1000 > 0.6 && best / 1000 < 0.42, `${bare / 1000} ${best / 1000}`);
  assert.equal(C.verdict(all[0], {}, () => 0).guilty, true); assert.equal(C.verdict(all[0], {}, () => 0.999).guilty, false); for (const c of all.filter((x) => x.cls === 'L')) assert.equal(c.term, 'life without parole');
  const heard = []; for (let i = 0; i < 1000; i++) heard.push(C.nextCase(heard).n); assert.equal(new Set(heard).size, 1000, 'you hear all of them before one comes back'); assert.ok(C.nextCase(heard)); assert.equal(C.nextCase([], 'homicide').group, 'homicide');
});
test('guilty puts you in a cell in the Prison Block, even a full one; a new verdict replaces the old; not guilty lets you out', async () => {
  store.set('bb-underground-sentences', JSON.stringify(Array.from({ length: 60 }, (_, i) => ({ name: 'P' + i, offence: 'arson', days: 100 })))); const S = await floor('underground-store.js', '?a'), life = all.find((c) => c.cls === 'L'), weeds = all.find((c) => c.offence === 'mweeds'); assert.equal(S.inmate(), null);
  assert.equal(S.lockUp(life).facility, 'PRISON'); let me = S.cells().prison.filter((p) => p?.you); assert.equal(me.length, 1); assert.equal(me[0].term, 'life without parole'); assert.equal(me[0].offence.name, life.charge); assert.ok(S.roster(S.loadWorld()).rows.find((r) => r.name === 'You').term);
  S.lockUp(weeds); me = S.cells().prison.filter((p) => p?.you); assert.equal(me.length, 1); assert.equal(me[0].offence.name, weeds.charge); const again = await floor('underground-store.js', '?b'); assert.equal(again.inmate().n, weeds.n, 'still there after a reload');
  S.letOut(); assert.equal(S.cells().prison.filter((p) => p?.you).length, 0); store.set('bb-court-inmate', '{"charge":5}'); assert.equal((await floor('underground-store.js', '?c')).inmate(), null, 'a broken save is nobody');
  assert.match(src('courtroom.js'), /out\?\.guilty\) location\.href = '\/prison-sim'/); assert.match(src('prison-sim.js'), /cells\[0\]\.cellInteriorPos/);
});
test('the yard: real court size, a perfect release drops from anywhere, a bad one mostly misses, twos and threes are right', () => {
  const K = B.COURT; assert.deepEqual([K.W, K.L, K.RIM_Y, K.ARC], [15, 28, 3.05, 6.75]); const run = (x, z, q, rnd) => { const b = new B.Ball(rnd).stand(x, z); b.shoot(q); let made = false; for (let i = 0; i < 900 && b.live; i++) { if (b.step(1 / 60).includes('score')) made = true; assert.ok(Number.isFinite(b.p.x + b.p.y + b.p.z) && b.p.y >= K.BALL - 1e-6); } assert.equal(b.live, false, 'the ball always comes to rest'); return made; };
  for (let x = -7; x <= 7; x++) for (let z = -14; z <= 14; z++) assert.ok(run(x, z, 1), `perfect from ${x},${z}`); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; let bad = 0; for (let i = 0; i < 200; i++) bad += run((i % 13) - 6, 6 + (i % 5), 0, r); assert.ok(bad < 80, 'poor releases: ' + bad);
  assert.equal(B.points(0, -8.6, -1), 2); assert.equal(B.points(6.7, -13, -1), 3); assert.equal(B.points(5, -13, -1), 2); assert.equal(B.points(0, -5.6, -1), 3); assert.ok(B.touch(0.9 * B.SWEET) > 0.99); assert.equal(B.touch(0), 0);
});
