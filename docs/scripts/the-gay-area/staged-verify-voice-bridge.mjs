import assert from 'node:assert/strict';
import createVoiceBridge, { VOICE_BRIDGE_META } from './kc_voice_bridge.js';

assert.equal(VOICE_BRIDGE_META.externalNetwork, false);

const bridge = createVoiceBridge();
const cue = await bridge.playCue({ cueId: 'KC-M-0001', line: 'Test cue', holdMs: 5 });
assert.equal(cue.mode, 'silent-hold');
assert.equal(cue.cueId, 'KC-M-0001');

bridge.stop();
const stopped = await bridge.playCue({ cueId: 'KC-M-0002', line: 'Ignored', holdMs: 5 });
assert.equal(stopped.mode, 'stopped');

bridge.dispose();
console.log('PASS kc_voice_bridge.js', bridge.getStatus());
