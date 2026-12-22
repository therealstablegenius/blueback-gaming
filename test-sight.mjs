import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, copyFileSync, mkdtempSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os'; import {join} from 'node:path'; import {pathToFileURL} from 'node:url';
import {sitePagePolicy} from './src/site-assets.ts';
const dir = mkdtempSync(join(tmpdir(), 'sight-')); writeFileSync(join(dir, 'package.json'), '{"type":"module"}'); copyFileSync('axiom0-casino/floor/bb-sight-core.js', join(dir, 'c.js'));
const {Sight, HowardSees, SEES, tidy} = await import(pathToFileURL(join(dir, 'c.js')).href);

/** A seated body as the camera sees it (unmirrored picture, 4:3). */
function body({x = 0.5, y = 0.35, s = 0.3, turn = 0, lean = 0, hand = null, hands = false, nose = 1} = {}) {
  const P = Array.from({length: 33}, () => ({x, y: y + s, visibility: 0.1})), a = 4 / 3, set = (i, dx, dy, v = 0.99) => { P[i] = {x: x + dx * s, y: y + dy * s * a, visibility: v}; };
  set(0, -lean + turn * 0.4, 0, nose); set(7, 0.2 - lean, -0.02); set(8, -0.2 - lean, -0.02); set(11, 0.5, 0.65); set(12, -0.5, 0.65); set(13, 0.6, 1.3); set(14, -0.6, 1.3); set(15, 0.4, 1.7); set(16, -0.4, 1.7);
  if (hand !== null) { set(14, -0.75, 1); set(16, -0.75 + hand, 0.35); } if (hands) { set(15, 0.7, -0.4); set(16, -0.7, -0.4); } return P;
}
/** script(t) → body options or null. Returns [[event, t]]. */
function watch(script, end, hz = 10, S = new Sight(), from = 0) { const out = []; for (let i = 0; i < end * hz; i++) { const t = from + i / hz, b = script(t); for (const e of S.see(t, b && body(b))) out.push([e, +t.toFixed(2)]); } out.S = S; return out; }
const names = (o) => o.map(([e]) => e);

test('sitting still says nothing, even with a shaky picture', () => { let n = 1; const r = () => ((n = n * 16807 % 2147483647) / 2147483647 - 0.5); for (const hz of [4, 10, 14]) assert.deepEqual(names(watch(() => ({x: 0.5 + r() * 0.012, y: 0.35 + r() * 0.012, s: 0.3 + r() * 0.012, turn: r() * 0.2}), 60, hz)), ['arrived']); });
test('a glimpse is nobody, a short gap is not leaving, two seconds is', () => { assert.deepEqual(names(watch((t) => (t < 0.3 ? {} : null), 5)), []); assert.deepEqual(names(watch((t) => (t > 3 && t < 4.5 ? null : {}), 8)), ['arrived']); assert.deepEqual(names(watch((t) => (t > 3 && t < 7 ? null : {}), 10)), ['arrived', 'left', 'arrived']); });
test('a wave is back and forth; a raised or resting hand is not', () => {
  for (const hz of [4, 6, 10, 14]) assert.ok(names(watch((t) => (t > 2 && t < 5 ? {hand: Math.sin(t * 9) * 0.35} : {}), 7, hz)).includes('wave'), hz + ' looks a second');
  assert.deepEqual(names(watch((t) => (t > 2 ? {hand: 0.1} : {}), 8)), ['arrived']); assert.deepEqual(names(watch((t) => (t > 2 ? {hand: t < 3 ? 0 : 0.5} : {}), 8)), ['arrived']); assert.equal(names(watch((t) => ({hand: Math.sin(t * 9) * 0.35}), 4)).filter((e) => e === 'wave').length, 1);
});
test('a hand held up in a shaky picture is not a wave', () => { let n = 9; const r = () => ((n = n * 16807 % 2147483647) / 2147483647 - 0.5); assert.deepEqual(names(watch((t) => (t > 2 ? {hand: 0.1 + r() * 0.12} : {}), 30)), ['arrived']); });
test('hands up, ducking, leaning and coming close', () => {
  assert.deepEqual(names(watch((t) => (t > 2 && t < 4 ? {hands: true} : {}), 6)), ['arrived', 'hands_up']); assert.deepEqual(names(watch((t) => (t > 2 && t < 3 ? {y: 0.68} : {}), 6)), ['arrived', 'duck', 'stood']);
  assert.deepEqual(names(watch((t) => (t > 2 && t < 4 ? {lean: 0.6} : {}), 6)), ['arrived', 'lean_right']); assert.deepEqual(names(watch((t) => (t > 2 && t < 4 ? {lean: -0.6} : {}), 6)), ['arrived', 'lean_left']);
  assert.deepEqual(names(watch((t) => ({s: t < 2 ? 0.25 : Math.min(0.4, 0.25 + (t - 2) * 0.15), y: 0.3}), 8)), ['arrived', 'closer']); assert.deepEqual(names(watch((t) => ({s: t < 2 ? 0.4 : 0.24}), 8)), ['arrived', 'backed_up']);
});
test('looking away and back; a glance at the keyboard does not count', () => { assert.deepEqual(names(watch((t) => (t > 2 && t < 4 ? {turn: 1} : {}), 6)), ['arrived', 'looked_away', 'looked_back']); assert.deepEqual(names(watch((t) => (t > 2 && t < 4 ? {nose: 0.1} : {}), 6)), ['arrived', 'looked_away', 'looked_back']); assert.deepEqual(names(watch((t) => (t > 2 && t < 2.4 ? {turn: 1} : {}), 6)), ['arrived']); });
test('your right is his picture\u2019s left', () => { const o = watch(() => ({x: 0.25}), 3); assert.ok(o.S.x > 0.4); assert.ok(watch(() => ({x: 0.75}), 3).S.x < -0.4); });
test('Howard speaks once, waits his turn, still moves when he is quiet, and never greets twice the same way', () => {
  const H = new HowardSees(null, () => 0); assert.equal(H.hear(1, ['arrived']).line, SEES.arrived[0]); assert.deepEqual(H.hear(2, ['wave']), {line: '', act: 'wave'}); assert.equal(H.hear(9, ['wave']).line, SEES.wave[0]); assert.equal(H.hear(20, ['wave']).line, SEES.wave[1]);
  assert.deepEqual(H.hear(30, ['duck'], {free: false}), {line: '', act: 'duck'}); assert.equal(H.hear(40, ['arrived']).line, SEES.arrived_again[0]); assert.equal(H.hear(50, []), null); assert.equal(H.hear(51, ['looked_away']).line, ''); assert.equal(H.hear(52, ['stood']).line, '');
  for (const pool of Object.values(SEES)) for (const l of pool) assert.ok(l.length < 130 && !/\b(smil\w*|sad|afraid|scared|young|old|pretty|wearing)\b/i.test(l), l);
});
test('memory: only what happened, in plain days, and junk is ignored', () => {
  const now = new Date(2026, 11, 22, 14).getTime(), H = new HowardSees(null, () => 0); assert.equal(H.note(now), null); H.hear(1, ['arrived']); H.hear(2, ['wave']); const n = H.note(now); assert.deepEqual(n, {visits: 1, last: now, waved: true, ducked: false});
  const say = (m, at) => new HowardSees(m).hear(1, ['arrived'], {now: at}).line; assert.match(say(n, now + 3600e3), /Earlier today\. You waved/); assert.match(say(n, now + 86400e3), /Yesterday/); assert.match(say({...n, waved: false, ducked: true}, now + 5 * 86400e3), /5 days ago\. You hid/); assert.match(say({...n, waved: false}, now + 90 * 86400e3), /A while ago\. You didn\u2019t wave/);
  for (const j of [null, 7, {}, {visits: -1, last: 1}, {visits: 1, last: 'x'}]) assert.equal(tidy(j), null);
});
test('pictures have nowhere to go: the page and the camera worker may reach this site only', () => {
  for (const f of ['howard-mall.html', 'bb-sight-worker.js']) { const p = sitePagePolicy('/casino-floor/' + f); assert.match(p, /connect-src 'self'(;|$)/); assert.doesNotMatch(p, /https?:|\*/); }
  const src = ['bb-sight.js', 'bb-sight-worker.js', 'bb-sight-core.js'].map((f) => readFileSync('axiom0-casino/floor/' + f, 'utf8')).join('\n'); assert.doesNotMatch(src, /fetch\(|WebSocket|XMLHttp|sendBeacon|toDataURL|toBlob|MediaRecorder|localStorage/); assert.match(src, /audio: false/); assert.doesNotMatch(src, /audio: true/);
  assert.ok(!/https?:\/\/[a-z0-9.-]*googleapis/.test(readFileSync('node_modules/@mediapipe/tasks-vision/vision_bundle.cjs', 'utf8')));
});
