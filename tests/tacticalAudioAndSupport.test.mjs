import test from 'node:test';
import assert from 'node:assert/strict';
import { TacticalAudioEngine } from '../src/systems/tacticalAudioEngine.js';
import { buildSupportAttributes } from '../src/systems/tacticalSupportMatrix.js';
import { TACTICAL_SUPPORT_PROFILES } from '../src/data/policeRoster.js';

function createMockAudioContext(log) {
  return class MockAudioContext {
    constructor() {
      this.sampleRate = 48000;
      this.currentTime = 1.0;
      this.destination = { id: 'dest' };
    }
    createGain() {
      const gainNode = {
        gain: {
          value: 1,
          setValueAtTime(val, t) {
            log.push({ kind: 'gain.setValueAtTime', val, t });
          },
          exponentialRampToValueAtTime(val, t) {
            log.push({ kind: 'gain.expRamp', val, t });
          },
          setTargetAtTime(val, t, tc) {
            log.push({ kind: 'gain.setTargetAtTime', val, t, tc });
          }
        },
        connect(target) {
          log.push({ kind: 'gain.connect', target });
        }
      };
      return gainNode;
    }
    createOscillator() {
      const osc = {
        type: 'sine',
        frequency: {
          value: 440,
          setValueAtTime(v, t) {
            log.push({ kind: 'osc.setValueAtTime', v, t });
          },
          exponentialRampToValueAtTime(v, t) {
            log.push({ kind: 'osc.expRamp', v, t });
          },
          setTargetAtTime(v, t, tc) {
            log.push({ kind: 'osc.setTargetAtTime', v, t, tc });
          }
        },
        connect(target) {
          log.push({ kind: 'osc.connect', target });
        },
        start(t) {
          log.push({ kind: 'osc.start', t });
        },
        stop(t) {
          log.push({ kind: 'osc.stop', t });
        }
      };
      return osc;
    }
    createBuffer(channels, length, rate) {
      log.push({ kind: 'buffer.create', channels, length, rate });
      return { getChannelData: () => new Float32Array(length) };
    }
    createBufferSource() {
      return {
        buffer: null,
        connect(target) {
          log.push({ kind: 'src.connect', target });
        },
        start() {
          log.push({ kind: 'src.start' });
        }
      };
    }
    createBiquadFilter() {
      return {
        type: 'bandpass',
        frequency: { value: 0 },
        Q: { value: 0 },
        connect(target) {
          log.push({ kind: 'filter.connect', target });
        }
      };
    }
  };
}

test('buildSupportAttributes enforces non-kinetic doctrine and escalates trail relay', () => {
  const kc = TACTICAL_SUPPORT_PROFILES.kansas_city;
  const standby = buildSupportAttributes('kansas_city', 0, kc);
  assert.equal(standby.tier, 'STANDBY');
  assert.equal(standby.kineticActionsEnabled, false);
  assert.equal(standby.yieldTerminationGuarantee, true);
  assert.equal(standby.creditSettlementOnly, true);
  assert.equal(standby.supportUnits[1].status, 'STANDBY');

  const fleeing = buildSupportAttributes('kansas_city', 12, kc);
  assert.equal(fleeing.tier, 'CORRIDOR_BOX_ADVISORY');
  assert.equal(fleeing.supportUnits[1].status, 'TRACKING');
});

test('TacticalAudioEngine locks jurisdiction, plays squelch, attenuates siren, and mutes', (t) => {
  const log = [];
  const prevWindow = globalThis.window;
  globalThis.window = { AudioContext: createMockAudioContext(log) };
  t.after(() => {
    globalThis.window = prevWindow;
  });

  const engine = new TacticalAudioEngine();
  const profile = TACTICAL_SUPPORT_PROFILES.chicago.audioProfile;

  engine.playJurisdictionLock(profile);
  engine.playRadioSquelch(profile.squelchTailMs);
  engine.setPursuitSiren(true, 20, profile);
  engine.setPursuitSiren(true, 95, profile);

  const sirenTargets = log
    .filter((e) => e.kind === 'gain.setTargetAtTime')
    .map((e) => e.val);
  assert.ok(sirenTargets.length >= 2);
  assert.ok(sirenTargets[0] > sirenTargets[1], 'farther patrol should attenuate siren gain');

  engine.setMuted(true);
  engine.setPursuitSiren(true, 10, profile);
  const mutedCalls = log.filter((e) => e.kind === 'gain.setTargetAtTime' && e.val === 0);
  assert.ok(mutedCalls.length >= 1, 'muting should target zero master gain');
});
