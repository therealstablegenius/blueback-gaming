import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EzmereldaConversation, Stage, EZ_PRIORITY } from '../ezmerelda/conversation.js';
import { ZiggyConversation } from '../ezmerelda/ziggy.js';
import { VOICE_DNA, ZIGGY_VOICE_DNA } from '../ezmerelda/persona.js';
import { sanitizeVoiceDNA, CHANNEL_OWNER } from '../engine/src/AerospaceSpeechSuite.js';

/** One suite double, two channels (3 = Ezmerelda, 4 = Ziggy). Every
 *  speak asserts the integration rule: preempt exactly false. */
function fakeSuite() {
  const listeners = [];
  return {
    calls: [],
    dnaByChannel: {},
    speak(voiceId, text, opts) {
      assert.equal(opts.preempt, false, 'suite.speak must always receive preempt:false');
      this.calls.push({ voiceId, text });
      return true;
    },
    getChannelOwner() { return CHANNEL_OWNER.IDLE; },
    addUtteranceDoneListener(fn) { listeners.push(fn); },
    setVoiceDNA(id, dna) { this.dnaByChannel[id] = dna; },
    emitDone(voiceId) { for (const fn of listeners) fn(voiceId); }
  };
}

test('two voices, two distinct DNA identities, both sanitize-clean', () => {
  assert.notDeepEqual([...ZIGGY_VOICE_DNA], [...VOICE_DNA]);
  const out = sanitizeVoiceDNA(ZIGGY_VOICE_DNA);
  for (let i = 0; i < 12; i++) assert.equal(out[i], ZIGGY_VOICE_DNA[i], `ziggy dna[${i}]`);
});

test('the pair interleaves: one voice at a time, host wins the tie', () => {
  const suite = fakeSuite();
  const stage = new Stage();
  const ez = new EzmereldaConversation(suite, { stage });
  const zg = new ZiggyConversation(suite, { stage });
  assert.equal(suite.dnaByChannel[3], VOICE_DNA);
  assert.equal(suite.dnaByChannel[4], ZIGGY_VOICE_DNA);

  ez.greet();                                   // host opens — takes the floor
  zg.narrate('The first table lit up in 1962.'); // narration waits its turn
  ez.say('Two seats open at the far table.', { priority: EZ_PRIORITY.HOST });
  assert.deepEqual(suite.calls.map(c => c.text).length, 1, 'only the greeting is speaking');

  suite.emitDone(3); // greeting completes — HOST duty and NARRATION tie at RESPONSE; host takes it
  assert.equal(suite.calls[1].voiceId, 3);
  assert.match(suite.calls[1].text, /Two seats open/);

  suite.emitDone(3); // duty completes — the narrator's moment arrives, whole
  assert.equal(suite.calls[2].voiceId, 4);
  assert.match(suite.calls[2].text, /first table lit up/);

  suite.emitDone(4); // narration completes — floor is free, nothing cut off mid-line
  assert.equal(suite.calls.length, 3);
  assert.equal(stage.holder, null);
});

test('ziggy works scripted when his mind is unreachable', async () => {
  const suite = fakeSuite();
  const zg = new ZiggyConversation(suite, {});
  assert.equal(zg.mode, 'fallback');
  zg.open();
  assert.equal(suite.calls.length, 1);
  assert.equal(suite.calls[0].voiceId, 4);
  const turn = await zg.ask('Where does this story go?');
  assert.equal(turn.mode, 'fallback');
  assert.equal(zg.stats.fallbackTurns, 1);
});
