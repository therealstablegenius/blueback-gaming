import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EzmereldaConversation, EZ_PRIORITY } from '../ezmerelda/conversation.js';
import { CHANNEL_OWNER } from '../engine/src/AerospaceSpeechSuite.js';

/** Suite double: records every speak, enforces the integration rule
 *  (preempt must be exactly false on every call), and lets the test
 *  drive utterance-done signals. */
function fakeSuite() {
  const listeners = [];
  return {
    calls: [],
    dnaSet: null,
    speak(voiceId, text, opts) {
      assert.equal(opts.preempt, false, 'suite.speak must always receive preempt:false');
      this.calls.push({ voiceId, text });
      return true;
    },
    getChannelOwner() { return CHANNEL_OWNER.IDLE; },
    addUtteranceDoneListener(fn) { listeners.push(fn); },
    setVoiceDNA(id, dna) { this.dnaSet = { id, dna }; },
    emitDone(voiceId) { for (const fn of listeners) fn(voiceId); }
  };
}

test('constructor installs her voice DNA on her channel', () => {
  const suite = fakeSuite();
  const convo = new EzmereldaConversation(suite, { voiceId: 3 });
  assert.equal(suite.dnaSet.id, 3);
  assert.equal(suite.dnaSet.dna.length, 12);
  assert.equal(convo.mode, 'fallback', 'no bridge means scripted mode, stated honestly');
});

test('one voice at a time, priority order on release', () => {
  const suite = fakeSuite();
  const convo = new EzmereldaConversation(suite, { voiceId: 3 });
  convo.say('First line.', { priority: EZ_PRIORITY.HOST });
  convo.say('A bit of color.', { priority: EZ_PRIORITY.CHATTER });
  convo.say('Second duty.', { priority: EZ_PRIORITY.HOST });
  assert.deepEqual(suite.calls.map(c => c.text), ['First line.']);
  suite.emitDone(3);
  assert.deepEqual(suite.calls.map(c => c.text), ['First line.', 'Second duty.']);
  suite.emitDone(3);
  assert.deepEqual(suite.calls.map(c => c.text), ['First line.', 'Second duty.', 'A bit of color.']);
});

test('stale chatter drops silently, safety never expires', () => {
  const suite = fakeSuite();
  let clock = 1000;
  const convo = new EzmereldaConversation(suite, { voiceId: 3, now: () => clock });
  convo.say('Holding line.', { priority: EZ_PRIORITY.HOST });
  convo.say('Old joke.', { priority: EZ_PRIORITY.CHATTER });
  convo.say('Safety note.', { priority: EZ_PRIORITY.SAFETY });
  clock += 60000; // a full minute passes while the first line speaks
  suite.emitDone(3);
  // Safety (queued ahead by priority) speaks despite its age; the
  // chatter behind it is then evaluated and dropped as stale.
  assert.deepEqual(suite.calls.map(c => c.text), ['Holding line.', 'Safety note.']);
  suite.emitDone(3);
  assert.deepEqual(suite.calls.map(c => c.text), ['Holding line.', 'Safety note.']);
  assert.equal(convo.stats.staleDropped, 1);
});

test('ask() falls back to scripted lines when the mind is unreachable', async () => {
  const suite = fakeSuite();
  const deadBridge = {
    onUtterance: null,
    async health() { return false; },
    async chat() { return { ok: false, error: 'unreachable' }; }
  };
  const convo = new EzmereldaConversation(suite, { bridge: deadBridge, voiceId: 3 });
  const turn = await convo.ask('What is open tonight?');
  assert.equal(turn.mode, 'fallback');
  assert.equal(convo.mode, 'fallback');
  assert.equal(convo.stats.fallbackTurns, 1);
  assert.equal(suite.calls.length, 1, 'bridge line speaks immediately');
  assert.match(suite.calls[0].text, /moment|breath|thought/);
});
