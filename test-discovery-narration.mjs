// DISCOVERY FLIGHT NARRATION — tests.
// 1) Every scripted line has a clip, a generation-manifest entry, a clip-
//    manifest entry, and a DISCOVERY_CLIPS path — and the clip is real audio.
// 2) The sim's own lines (src: 'sim') match the sim sources verbatim.
// 3) Full flights in both modes: every logged line is voiced, in order,
//    no line from the other mode leaks in, and every beat resolves to a
//    clip through the house player (the floor Narrator) — not just the log.
// Floor files are staged into a tmp module tree (the house test pattern).
import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, readFileSync, statSync } from 'node:fs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WORK = dirname(fileURLToPath(import.meta.url));
const FLOOR = join(WORK, 'axiom0-casino', 'floor');
const dir = mkdtempSync(join(tmpdir(), 'discnarr-'));
process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
const STAGE = ['discovery-flight.js', 'discovery-narration.js', 'narrator.js', 'kmkc-action.js',
  'chamber-flight.js', 'jet-core.js', 'aerospace-core.js', 'simkit-core.js', 'standards/isa-atmosphere.js'];
for (const f of STAGE) cpSync(join(FLOOR, f), join(dir, f));
// Match the canonical assembler and the house simulator test pattern.
const three = join(WORK, 'node_modules', 'three', 'build', 'three.module.js');
const bundledThree = join(WORK, 'in-the-margin', 'game', 'js', 'three.module.js');
cpSync(existsSync(three) ? three : bundledThree, join(dir, 'three.module.js'));
import { writeFileSync } from 'node:fs';
writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
const F = (f) => import(pathToFileURL(join(dir, f)).href);

const { DiscoveryFlight, DISCOVERY_ROUTE } = await F('discovery-flight.js');
const { DISCOVERY_SCRIPT, DISCOVERY_CLIPS, DiscoveryVoice, attachDiscoveryVoice, lineText } = await F('discovery-narration.js');
const { Narrator, name } = await F('narrator.js');
const { STATIONS } = await F('kmkc-action.js');
const DT = 1 / 60;
// Read the recording manifests in the strict integrity test, so a missing
// recording inventory cannot mask independent narration sequencing results.

// ---------------------------------------------------------------- integrity
test('script: every line has a clip, both manifest entries, and a unique hash name', () => {
  const genPath = join(WORK, 'tools', 'narration-manifest.json');
  const clipPath = join(WORK, 'clip-manifest.json');
  assert.ok(existsSync(genPath), 'missing authored generation manifest: tools/narration-manifest.json');
  assert.ok(existsSync(clipPath), 'missing measured clip manifest: clip-manifest.json');
  const genManifest = JSON.parse(readFileSync(genPath, 'utf8'));
  const clipManifest = JSON.parse(readFileSync(clipPath, 'utf8'));
  const hashes = new Set();
  for (const l of DISCOVERY_SCRIPT) {
    const rel = DISCOVERY_CLIPS[l.id];
    assert.ok(rel, `${l.id} in DISCOVERY_CLIPS`);
    const p = join(FLOOR, rel);
    assert.ok(existsSync(p), `${l.id} clip exists (${rel})`);
    assert.ok(statSync(p).size > 3000, `${l.id} clip is non-trivial (${statSync(p).size} B)`);
    assert.equal(rel, 'discovery-voice/' + name(l.text) + '.mp3', `${l.id} clip follows the narrator name(text) convention`);
    assert.ok(!hashes.has(name(l.text)), `${l.id} text is unique (no shared clip)`);
    hashes.add(name(l.text));
    const g = genManifest.find(m => m.key === l.id);
    assert.ok(g && g.text === l.text, `${l.id} in the generation manifest, verbatim`);
    const c = clipManifest.clips.find(m => m.id === l.id);
    assert.ok(c && c.duration_s > 0.8 && c.voiced_thirds >= 2, `${l.id} in the clip manifest with measured speech (${c?.duration_s}s)`);
  }
  assert.equal(clipManifest.lines, DISCOVERY_SCRIPT.length);
});

test('script: mode accounting — guest hears the guest set, lesson the lesson set', () => {
  const n = (m) => DISCOVERY_SCRIPT.filter(l => l.mode === m || l.mode === 'both').length;
  assert.equal(n('guest'), 49);
  assert.equal(n('lesson'), 56);
  assert.equal(DISCOVERY_SCRIPT.length, 63);
});

// ------------------------------------------------------------- source truth
const decode = (s) => s.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
const srcFlight = decode(readFileSync(join(FLOOR, 'discovery-flight.js'), 'utf8'));
const srcWalk = decode(readFileSync(join(FLOOR, 'kmkc-action.js'), 'utf8'));
const srcChamber = decode(readFileSync(join(FLOOR, 'chamber-flight.js'), 'utf8'));
const allSrc = srcFlight + srcWalk + srcChamber;
test('script: the sim\u2019s own lines are verbatim in the sim sources; connective lines are literals in the flight', () => {
  for (const l of DISCOVERY_SCRIPT) {
    if (allSrc.includes(l.text)) continue;
    // template-rendered lines: the drift cues and the Next calls name the waypoint
    const templated = DISCOVERY_ROUTE.reduce((t, w) => t.replaceAll(w.name, '${wp.name}'), l.text);
    const templatedNx = DISCOVERY_ROUTE.reduce((t, w) => t.replaceAll(w.name, '${nx.name}'), l.text);
    assert.ok(srcFlight.includes(templated) || srcFlight.includes(templatedNx),
      `${l.id} text found verbatim or as the sim's own template`);
  }
});

// ------------------------------------------------------------------- voices
function recordingVoice() {
  const v = { played: [], texts: [], speak(text, id) { this.played.push(id); this.texts.push(text); return true; }, stop() {} };
  return v;
}
function lessonPreflight(f) {
  let pass = 0;
  while (!f.preflightDone && pass++ < 8) {
    for (const st of STATIONS) {
      if (f.walk.done.has(st.id) && !(st.finding && f.walk.found.has(st.finding))) continue;
      let g = 0;
      while (g++ < 60 * 60) {
        if (f.walk.working) { f.step(DT, {}); continue; }
        if (st.finding && f.walk.found.has(st.finding)) { f.walk.x = st.x; f.walk.z = st.z; f.remedy(); break; }
        if (f.walk.done.has(st.id)) break;
        const dx = st.x - f.walk.x, dz = st.z - f.walk.z;
        if (Math.hypot(dx, dz) > 1.5) f.step(DT, { x: Math.sign(dx), z: Math.sign(dz) }); else { if (!f.walk.work().ok) break; }
      }
    }
  }
}
const lineIds = (f) => f.log.map(e => e.line);
function assertVoicedInOrder(f, v) {
  assert.deepEqual(v.played, lineIds(f), 'every logged line voiced exactly once, in order');
  for (const e of f.log) assert.ok(e.line, `log entry carries a line id: "${e.text.slice(0, 40)}"`);
  for (const e of f.log) assert.equal(e.text, lineText(e.line), `log text matches the script for ${e.line}`);
}

test('GUEST flight: fully narrated end to end — no silent beat, no lesson line', () => {
  const v = recordingVoice();
  const f = new DiscoveryFlight({ mode: 'guest', voice: v });
  let g = 0;
  while (f.phase === 'preflight' && g++ < 60 * 180) f.step(DT, {});
  assert.ok(f.preflightDone);
  assert.ok(f.startFlight().ok);
  g = 0;
  while (f.phase === 'flight' && g++ < 60 * 60 * 25) f.step(1 / 30, {});
  assert.equal(f.phase, 'done');
  assertVoicedInOrder(f, v);
  const said = new Set(v.played);
  for (const id of ['df-g-welcome', 'df-both-weather-calm', 'df-st-prop', 'df-st-cowl', 'df-find-nest', 'df-remedy-nest',
    'df-st-wing-l', 'df-st-tire', 'df-find-soft-tire', 'df-remedy-soft-tire', 'df-st-sump', 'df-find-water',
    'df-remedy-water', 'df-st-sump-clean', 'df-st-tail', 'df-both-preflight-done', 'df-g-runup', 'df-leg-downtown',
    'df-both-rolling', 'df-g-liftoff', 'df-chat-downtown', 'df-next-riverfront', 'df-chat-riverfront', 'df-next-stadiums',
    'df-chat-stadiums', 'df-next-truth-ave', 'df-leg-eastside', 'df-chat-truth-ave', 'df-g-final',
    'df-both-shutdown', 'df-db-intro-guest', 'df-db-d1-ok', 'df-db-d2-ok', 'df-db-d4-guest', 'df-db-close-guest'])
    assert.ok(said.has(id), `guest beat voiced: ${id}`);
  assert.ok([...said].some(id => /^df-db-d3-(ok|no)$/.test(id)), 'arrival verdict voiced');
  assert.ok([...said].some(id => /^df-db-score-(high|mid|low)$/.test(id)), 'score line voiced');
  assert.ok([...said].some(id => /^df-both-td-(ok|firm)$/.test(id)), 'touchdown line voiced');
  for (const id of said) assert.ok(!id.startsWith('df-l-') && !id.endsWith('-lesson'), `no lesson line in guest mode: ${id}`);
});

test('FIRST LESSON: fully narrated — instruction, takeover, debrief; no guest line', () => {
  const v = recordingVoice();
  const f = new DiscoveryFlight({ mode: 'lesson', voice: v });
  lessonPreflight(f);
  assert.ok(f.preflightDone);
  assert.ok(f.startFlight().ok);
  let g = 0;
  while (f.liftoffKt === null && g++ < 60 * 60) { const j = f.jet; f.step(DT, { throttle: 1, pitch: j.gs >= j.ac.vr ? 1.0 : 0 }); }
  assert.ok(f.liftoffKt !== null);
  // enter the final through the real beat: arrive at the last waypoint and
  // let _nextWaypoint hand the student the aeroplane for the way home
  f.wpIndex = DISCOVERY_ROUTE.length - 1;
  const j = f.jet;
  const last = DISCOVERY_ROUTE[DISCOVERY_ROUTE.length - 1];
  j.pos.set(last.x, last.alt, last.z); j.vel.set(0, 0, -30); j.onGround = false; j.updateQuat();
  g = 0; while (!f.log.some(e => e.line === 'df-l-final') && g++ < 60 * 5) f.step(DT, { throttle: 0.6 });
  assert.ok(f.log.some(e => e.line === 'df-l-final'), 'the circuit-complete line fired at the last waypoint');
  j.pos.set(260, 55, -2600); j.vel.set(0, -1, -40); j.onGround = false; j.heading = 0; j.pitch = 0; j.roll = 0; j.updateQuat();
  g = 0;
  while (!f.instructorFlying && g++ < 60 * 20) f.step(DT, { throttle: 0.4, roll: 1 });
  assert.ok(f.instructorFlying && f.takeovers === 1);
  g = 0;
  while (f.phase === 'flight' && g++ < 60 * 60 * 12) f.step(1 / 30, {});
  assert.equal(f.phase, 'done');
  assertVoicedInOrder(f, v);
  const said = new Set(v.played);
  for (const id of ['df-l-welcome', 'df-l-runup', 'df-l-liftoff', 'df-l-final', 'df-l-takeover',
    'df-db-intro-lesson', 'df-db-d4-lesson', 'df-db-close-lesson'])
    assert.ok(said.has(id), `lesson beat voiced: ${id}`);
  for (const id of said) assert.ok(!id.startsWith('df-g-') && !id.endsWith('-guest'), `no guest line in lesson mode: ${id}`);
});

test('instructor cues: drift and cruise-band cues fire with the script\u2019s exact words', () => {
  const v = recordingVoice();
  const f = new DiscoveryFlight({ mode: 'lesson', voice: v });
  lessonPreflight(f);
  assert.ok(f.startFlight().ok);
  let g = 0;
  while (f.liftoffKt === null && g++ < 60 * 60) { const j = f.jet; f.step(DT, { throttle: 1, pitch: j.gs >= j.ac.vr ? 1.0 : 0 }); }
  const j = f.jet;
  const cue = (id) => f.log.find(e => e.line === id);
  // drift: park her far off the route, inside the cue cadence
  j.pos.set(3000, 300, 300); j.vel.set(0, 0, -30); j.onGround = false; j.updateQuat();
  g = 0; while (!cue('df-l-cue-drift-downtown') && g++ < 60 * 30) f.step(DT, { throttle: 0.6 });
  assert.ok(cue('df-l-cue-drift-downtown'), 'drift cue fired');
  assert.equal(cue('df-l-cue-drift-downtown').text, lineText('df-l-cue-drift-downtown'));
  // climb: near the waypoint, well under the cruise band
  j.pos.set(-1200, 120, -3000); j.vel.set(0, 0, -30); j.updateQuat();
  g = 0; while (!cue('df-l-cue-climb') && g++ < 60 * 30) f.step(DT, { throttle: 0.6 });
  assert.ok(cue('df-l-cue-climb'), 'climb cue fired');
  // descend: near the waypoint, well over it
  j.pos.set(-1200, 520, -3000); j.vel.set(0, 0, -30); j.updateQuat();
  g = 0; while (!cue('df-l-cue-descend') && g++ < 60 * 30) f.step(DT, { throttle: 0.4 });
  assert.ok(cue('df-l-cue-descend'), 'descend cue fired');
  assertVoicedInOrder(f, v);
});

test('refused start is spoken, not just shown', () => {
  const v = recordingVoice();
  const f = new DiscoveryFlight({ mode: 'guest', voice: v });
  assert.equal(f.startFlight().ok, false);
  assert.ok(v.played.includes('df-both-refused'));
});

test('the hard way down is spoken too', () => {
  const v = recordingVoice();
  const f = new DiscoveryFlight({ mode: 'lesson', voice: v });
  lessonPreflight(f);
  assert.ok(f.startFlight().ok);
  let g = 0;
  while (f.liftoffKt === null && g++ < 60 * 60) { const j = f.jet; f.step(DT, { throttle: 1, pitch: j.gs >= j.ac.vr ? 1.0 : 0 }); }
  const j = f.jet;
  j.pos.set(0, 25, -1500); j.vel.set(0, -55, -20); j.onGround = false; j.gear = false; j.updateQuat();
  g = 0; while (f.phase === 'flight' && g++ < 60 * 10) f.step(DT, {});
  assert.equal(f.phase, 'crashed');
  assert.ok(v.played.includes('df-both-crash'));
});

// ------------------------------------------------- the house player, itself
test('house wiring: attach speaks the disclaimer first, then the backlog, through the floor Narrator', () => {
  const els = [];
  const fakeAudio = () => { const el = { src: '', volume: 1, currentTime: 0, play: () => Promise.resolve(), pause() {}, onended: null, onerror: null }; els.push(el); return el; };
  const narrator = new Narrator({ have: new Set(DISCOVERY_SCRIPT.map(l => name(l.text))), audio: fakeAudio, from: 'dv/' });
  const voice = new DiscoveryVoice({ narrator, makeUtterance: (t) => ({ text: t, dispatchEvent() {} }) });
  const f = new DiscoveryFlight({ mode: 'guest' }); // no voice yet: welcome + weather wait in the log
  attachDiscoveryVoice(f, voice);
  // the Narrator starts one clip at a time; drain the queue as a browser would
  const drain = () => { for (let i = 0; i < 12 && els[0].onended && narrator.current; i++) els[0].onended(); };
  drain();
  assert.deepEqual(narrator.log.slice(0, 3),
    [name(lineText('df-both-disclaimer')), name(lineText('df-g-welcome')), name(lineText('df-both-weather-calm'))],
    'disclaimer, welcome, weather — in order, by the narrator\u2019s own clip names');
  assert.ok(els[0].src.endsWith(name(lineText('df-both-weather-calm')) + '.mp3'), 'the player walked the queue to the weather clip');
  // and live lines follow the same path
  f.startFlight();
  drain();
  assert.ok(narrator.log.includes(name(lineText('df-both-refused'))), 'live beats resolve to clips through the Narrator');
  voice.stop();
});

test('house wiring: a line with no recording falls back to the SimKit AudioEngine robot', () => {
  let robot = null;
  const voice = new DiscoveryVoice({
    narrator: new Narrator({ have: new Set(), audio: () => ({ play: () => Promise.resolve(), pause() {} }), from: 'dv/' }),
    engine: { speak: (t) => { robot = t; return true; }, stop() {} },
    makeUtterance: (t) => ({ text: t, dispatchEvent() {} }),
  });
  voice.speak('Some unrecorded sentence the game invents on the fly.');
  assert.equal(robot, 'Some unrecorded sentence the game invents on the fly.');
});
