// The narrator: every game read out loud, from recordings, in the games' own words.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import * as L from './deploy/narrate-lines.mjs';
const N = await import('data:text/javascript;base64,' + readFileSync('axiom0-casino/floor/narrator.js').toString('base64'));
class El extends EventTarget { constructor() { super(); this.plays = []; this.currentTime = 0; } play() { this.plays.push(this.src); return Promise.resolve(); } pause() { this.paused = true; } }
const make = (lines, now = {t: 0}) => { const el = new El(), n = new N.Narrator({have: new Set(lines.map(N.name)), audio: () => el, from: 'v/', now: () => now.t}); n.awake = true; return {n, el, now}; };
test('a caption, a quote and a speech call for the same words find the same recording', () => { assert.equal(N.name('\u201cYou can\u2019t stop.\u201d'), N.name("You can't stop!")); assert.equal(N.name('📻 Hold the line.'), N.name('Hold the line')); assert.notEqual(N.name('Hold the line'), N.name('Hold that line')); });
test('lines take turns, aren\u2019t repeated for a while, and stale ones are dropped', () => {
  const {n, el, now} = make(['One is here.', 'Two is here.', 'Three is here.']); assert.ok(n.read('One is here.')); assert.ok(n.read('Two is here.')); assert.equal(el.plays.length, 1); assert.equal(n.read('One is here.'), false); el.onended(); assert.equal(el.plays.length, 2); n.read('Three is here.'); now.t = 9000; el.onended(); assert.equal(el.plays.length, 2, 'too old to say now'); assert.equal(n.read('Nobody recorded this.'), false); now.t = 60000; assert.ok(n.read('One is here.'));
});
test('a game that calls the browser\u2019s speech gets the recording, with the same events; anything else goes through untouched', () => {
  const {n, el} = make(['The gate is open.']), robot = [], synth = {speak: (u) => robot.push(u.text), cancel() { robot.push('cancel'); }, pause() {}, resume() {}, speaking: false, pending: false}; N.takeOver(synth, n); const got = [], u = Object.assign(new EventTarget(), {text: 'The gate is open.', volume: 0.6}); for (const k of ['start', 'end']) u.addEventListener(k, () => got.push(k));
  synth.speak(u); assert.equal(synth.speaking, true); assert.equal(el.volume, 0.6); assert.match(el.plays[0], /^v\/.+\.mp3$/); el.onended(); assert.equal(synth.speaking, false); assert.ok(got.includes('end')); synth.speak({text: 'You have 1,204 points.'}); assert.deepEqual(robot, ['You have 1,204 points.']); synth.speak(u); synth.cancel(); assert.equal(synth.speaking, false); assert.equal(got.filter((k) => k === 'end').length, 2);
});
test('off is off, and a missing file never leaves a game waiting', () => { const {n, el} = make(['One is here.']); n.off = true; assert.equal(n.read('One is here.'), false); n.off = false; n.read('One is here.'); el.onerror(); assert.equal(n.current, null); assert.equal(n.failed, 1); });
const said = L.said(), lines = [...said.values()];
test('the lines come from the games themselves, thousands of them, and every speaker has a voice with fire in it', () => {
  assert.ok(lines.length > 2400, String(lines.length)); for (const f of ['gate70-core.js', 'she-devil-story.js', 'salt-core.js', 'ales-core.js', 'truth-ave.js', 'estates.js', 'i70.js', 'paseo-core.js', 'prospect-core.js', 'heist.js', 'river-run.js', 'ozark-dive.js', 'killa-city.js', 'diesel-core.js', 'underground-core.js', 'crossing-core.js', 'drag.js']) assert.ok(lines.filter((l) => l.file === f).length >= 5, f);
  for (const l of lines) { const v = L.castOf(l.who); assert.match(v.voice, /^[abp][mf]_|^\w+\+\w+:/); assert.ok(v.fire >= 1.3, l.who); assert.ok(!/[<>{}]|https?:/.test(l.text), l.text); }
  assert.equal(L.castOf('HOWARD').voice, 'am_eric'); assert.deepEqual(L.castOf('Officer Reed'), L.castOf('OFFICER REED')); assert.ok(!Object.values(L.CAST).some((v) => /howard/i.test(v.voice)), 'nobody real');
});
test('every game page loads it, except the five with their own player', async () => { const src = readFileSync('deploy/build-casino.mjs', 'utf8'); assert.match(src, /addNarrator\(out\);/); assert.match(src, /OWN_VOICE=new Set\(\['heavell\.html','stl-nights\.html','badly-broken\.html','fleet\.html','wicked\.html'\]\)/); });
test('the recordings are there: every line the state file calls done has its file, and said.json lists exactly those files', () => {
  const dir = 'axiom0-casino/floor/', state = JSON.parse(readFileSync('deploy/voice-state.json', 'utf8')); for (const k of Object.keys(state)) assert.ok(existsSync(dir + k + '.mp3'), k); if (process.env.RECORDING) return;
  const files = readdirSync(dir + 'said-voice').filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)).sort(); assert.deepEqual(JSON.parse(readFileSync(dir + 'said.json', 'utf8')).said.split(' ').sort(), files); const missing = [...said.keys()].filter((k) => !files.includes(k)); assert.ok(missing.length < said.size * 0.05, `${missing.length} lines wait for the voice worker`);
});
test('the narrator switch stands on its own and keeps off the controls of a game', () => {
  const src = readFileSync('axiom0-casino/floor/narrator.js', 'utf8'); assert.doesNotMatch(src, /BBStation/); assert.match(src, /bb-say/);
  assert.deepEqual(N.spot(390, 844, 90, 44, []), [292, 8]); const taken = [[200, 0, 390, 60]], [x, y] = N.spot(390, 844, 90, 44, taken); assert.ok(x + 90 <= 200 || y >= 60); assert.ok(x >= 8 && y >= 8 && x + 90 <= 390 && y + 44 <= 844);
});
