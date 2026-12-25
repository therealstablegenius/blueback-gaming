import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { CHAPTERS } from '../../public/genine/catalog.js';
import { HAUNTINGS } from '../../public/genine/hauntings.js';
import { allRoutes } from '../../public/genine/routes.js';
import { makeRun, start, steer, step, choose, sanitizeSave, markComplete } from '../../public/genine/core.js';
import {
  readMemory, rememberRun, echoFor, testimony, witness, omenFor, consequence
} from '../../public/genine/memory.js';

const source = file => readFileSync(new URL('../../public/genine/' + file, import.meta.url), 'utf8');
const branches = ['remember', 'release'];

test('81 distinct omens and 162 independent consequences fit the reading limits', () => {
  assert.equal(HAUNTINGS.length, 81);
  assert.equal(CHAPTERS.length, HAUNTINGS.length);
  const lines = new Set();
  for (const chapter of CHAPTERS) {
    const run = makeRun(chapter.id);
    const scene = HAUNTINGS[chapter.id - 1];
    assert.equal(omenFor(run), scene.omen);
    for (const choice of branches) assert.equal(consequence(run, choice), scene[choice]);
    for (const key of ['omen', ...branches]) {
      const line = scene[key];
      assert.equal(typeof line, 'string');
      assert.ok(line.trim() && line.length <= (key === 'omen' ? 85 : 155), chapter.title);
      lines.add(line.trim());
    }
  }
  assert.equal(lines.size, 243);
});

test('each testimony uses an actual pickup and exactly one impossible pickup, even after a replay', () => {
  const evidence = new Set(CHAPTERS.flatMap(ch => ch.clues));
  const positions = new Set();
  for (const route of allRoutes()) {
    const run = makeRun(route.chapterId, route.routeNumber);
    assert.equal(testimony(run), null);
    // The first clue may have been missed. A prior pickup could even be
    // that same missed clue, which must still be ineligible as a decoy.
    run.clues = run.chapter.clues.slice(1);
    run.phase = 'choice';
    const previous = CHAPTERS.find(ch => !run.chapter.clues.includes(ch.clues[0]));
    for (const id of [null, run.chapter.id, previous.id]) {
      run.memory = id && readMemory({id, index:0, choice:'release'});
      const q = testimony(run);
      assert.ok(q.prompt.trim());
      assert.equal(q.real, run.clues[0]);
      assert.deepEqual(testimony(run), q);
      assert.equal(q.choices.length, 2);
      assert.equal(new Set(q.choices).size, 2);
      assert.deepEqual(q.choices.filter(c => run.chapter.clues.includes(c)), [q.real]);
      const decoy = q.choices.find(c => c !== q.real);
      assert.ok(evidence.has(decoy));
      if (id === previous.id) assert.equal(decoy, previous.clues[0]);
      positions.add(q.choices.indexOf(q.real));
    }
  }
  assert.deepEqual([...positions].sort(), [0, 1]);
});

test('only a displayed answer can be given, once, before the final choice', () => {
  const run = makeRun(1);
  assert.equal(rememberRun(run), null);
  run.clues = [...run.chapter.clues];
  const {real, choices} = testimony(run);
  for (const phase of ['ready', 'drive', 'paused', 'failed', 'complete']) {
    run.phase = phase;
    assert.equal(witness(run, real), false);
  }
  run.phase = 'choice';
  for (const invalid of [null, 0, undefined, '', run.clues[1], 'remember', [real]]) {
    assert.equal(witness(run, invalid), false);
    assert.equal(run.statement, undefined);
  }
  assert.equal(choose(run, 'invalid'), false);
  assert.equal(witness(run, real), true);
  const statement = run.statement;
  assert.ok(statement.trim());
  for (const answer of choices) assert.equal(witness(run, answer), false);
  assert.equal(run.statement, statement);
  assert.equal(run.falseMemory, false);
  assert.equal(rememberRun(run), null);
  assert.equal(choose(run, 'release'), true);
  assert.equal(choose(run, 'remember'), false);
  assert.equal(run.choice, 'release');
});

test('both testimony outcomes and both bargains persist independently on all 100 streets', () => {
  const routes = allRoutes();
  assert.equal(new Set(routes.map(r => r.key)).size, 100);
  const prompts = new Set();
  for (const route of routes) {
    const run = makeRun(route.chapterId, route.routeNumber);
    start(run);
    // Drive to the bargain while deliberately missing the first clue.
    for (let tick = 0; tick < 1000 && run.phase === 'drive'; tick++) {
      const o = run.objects.find(o => !o.done);
      if (o && o.z - run.z < 40) {
        const avoid = o.kind === 'hazard' || o.id === 'clue0';
        steer(run, (avoid ? (o.lane + 1) % 3 : o.lane) - run.lane);
      }
      step(run, .05);
    }
    assert.equal(run.phase, 'choice', route.key);
    assert.deepEqual(run.clues, run.chapter.clues.slice(1));
    const q = testimony(run);
    prompts.add(q.prompt);
    const statements = new Set();
    for (const answer of q.choices) {
      for (const choice of branches) {
        const fork = {...run};
        assert.equal(witness(fork, answer), true);
        assert.equal(fork.falseMemory, answer !== q.real);
        assert.ok(fork.statement.trim());
        statements.add(fork.statement);
        assert.equal(choose(fork, choice), true);
        assert.equal(fork.phase, 'complete');
        assert.equal(fork.notice, HAUNTINGS[route.chapterId - 1][choice]);
        const memory = rememberRun(fork);
        const save = markComplete({memory}, route.chapterId, route.routeNumber);
        const restored = sanitizeSave(JSON.parse(JSON.stringify(save)));
        assert.deepEqual(restored.routeDone, [route.key]);
        assert.deepEqual(restored.memory, {id:route.chapterId, index:1, choice, falseMemory:answer !== q.real});
        const echo = echoFor(restored.memory);
        assert.ok(echo.includes(q.real));
        assert.match(echo, answer !== q.real ? /REPLICA/ : choice === 'remember' ? /kept/ : /let go/);
      }
    }
    assert.equal(statements.size, 2);
  }
  assert.equal(prompts.size, 9);
});

test('saves reject malformed IDs and choices and never trust stored prose', () => {
  assert.equal(echoFor(null), '');
  const base = {id:1, index:0, choice:'remember'};
  for (const invalid of [
    null, {}, {id:0}, {id:82}, {id:'1'}, {id:1.5}, {index:-1}, {index:3},
    {index:1.5}, {index:'0'}, {index:'length'}, {choice:'__proto__'}, {choice:['remember']}
  ]) {
    const memory = invalid === null || Object.keys(invalid).length === 0 ? invalid : {...base,...invalid};
    assert.equal(readMemory(memory), null);
    assert.equal(Object.hasOwn(sanitizeSave({memory}), 'memory'), false);
  }
  const fake = '<img src=x onerror="BAD">';
  const memory = {...base, falseMemory:'true', item:fake, statement:fake, omen:fake, clues:[fake]};
  const clean = sanitizeSave({memory, echo:fake, notice:fake});
  assert.deepEqual(clean.memory, {...base, falseMemory:false});
  assert.ok(!JSON.stringify(clean).includes('BAD'));
  assert.ok(!echoFor(clean.memory).includes(fake));
  assert.ok(echoFor(clean.memory).includes(CHAPTERS[0].clues[0]));
});

test('fresh HTML exposes an exit and a warning, with the game and sound gated', () => {
  const html = source('index.html');
  const scripts = html.match(/<script\b[^>]*>/gi);
  assert.equal(scripts.length, 1);
  assert.match(scripts[0], /src="\.\/entry\.js"/);
  assert.doesNotMatch(html, /<(audio|video|iframe)\b|\bautoplay\b|\bmodulepreload\b/i);
  assert.match(html, /<body[^>]*data-phase="warning"/);
  assert.match(html, /<div id="experience" hidden>/);
  const warning = html.slice(0, html.indexOf('<div id="experience"'));
  assert.match(warning, /<section id="warning" aria-labelledby="warningTitle">/);
  assert.match(warning, /<h2 id="warningTitle">Content warning/i);
  assert.match(warning, /psychological horror/i);
  assert.match(warning, /<a id="exitGame" href="\/#universe"/);
  assert.match(warning, /<button id="enterGame"[^>]*disabled>Continue/i);
  assert.match(html, /id="sound" aria-pressed="false">Sound off/);
  const [beforeClick,afterClick]=source('entry.js').split("button.addEventListener('click'");
  assert.doesNotMatch(beforeClick, /^\s*import\s+|\b(Audio|AudioContext|speechSynthesis)\b/m);
  assert.match(afterClick, /if\(withVoice\)try\{\s*context=new \(window.AudioContext/);
});

test('entry waits for a click even on a deep link, fails closed, then permits retry', async () => {
  // Substitute only the module loader, so this runs the entry code without
  // loading the actual WebGL, speech, or storage modules in the Node process.
  const entry = source('entry.js').replace(/\bimport\s*\(/g, 'load(');
  let onClick;
  const elements = {
    warning:{hidden:false}, experience:{hidden:true}, soft:{}, reduced:{}, entryError:{},
    enterGame:{disabled:true, addEventListener(type, fn) { assert.equal(type,'click'); onClick = fn; }}
  };
  const calls = [];
  const document = {body:{dataset:{phase:'warning'}}, getElementById:id => elements[id]};
  runInNewContext(entry, {
    document, window:{matchMedia:() => ({matches:true})}, location:{search:'?chapter=81&route=1'},
    console:{error() {}},
    async load(path) {
      calls.push(path);
      if (calls.length === 1) throw Error('simulated network interruption');
      return {enter() { calls.push('enter'); }};
    }
  });
  assert.deepEqual(calls, []);
  assert.equal(elements.enterGame.disabled, false);
  assert.equal(elements.reduced.checked, true);
  assert.equal(elements.experience.hidden, true);
  await onClick();
  assert.deepEqual(calls, ['./game.js']);
  assert.equal(elements.warning.hidden, false);
  assert.equal(elements.experience.hidden, true);
  assert.equal(elements.enterGame.disabled, false);
  assert.ok(elements.entryError.textContent);
  await onClick();
  assert.deepEqual(calls, ['./game.js', './game.js', 'enter']);
  assert.equal(elements.warning.hidden, true);
  assert.equal(elements.experience.hidden, false);
  assert.equal(elements.soft.checked, true);
});
