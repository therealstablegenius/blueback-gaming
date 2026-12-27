/**
 * [STAGED / GENERATED — NOT AUTHOR'S ORIGINAL CODE]
 * Local Web Audio API cable-strain & snap-recoil hookup with one-pole smoothing.
 */

export function createCableTensionAudio({ maxGain = 0.14 } = {}) {
  let ctx = null;
  let osc = null;
  let filter = null;
  let gain = null;
  let env = 0;
  let armed = false;

  async function arm() {
    if (armed) return;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;

    ctx = new AudioCtor();
    if (ctx.state === 'suspended') await ctx.resume();

    osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 64;

    filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 180;
    filter.Q.value = 3.2;

    gain = ctx.createGain();
    gain.gain.value = 0.0001;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    armed = true;
  }

  function update(tension, dtSec = 0.016) {
    if (!armed || !ctx) return;
    // Asymmetric follower: fast attack on cable snap, slower release
    const coeff = tension > env ? 0.35 : 0.06;
    env += (tension - env) * Math.min(1, coeff * (dtSec * 60));

    const now = ctx.currentTime;
    osc.frequency.setTargetAtTime(58 + env * 115, now, 0.04);
    filter.frequency.setTargetAtTime(160 + env * 1400, now, 0.05);
    gain.gain.setTargetAtTime(Math.min(maxGain, env * maxGain), now, 0.04);
  }

  function dispose() {
    if (!ctx) return;
    try { osc?.stop(); ctx.close(); } catch {}
    armed = false;
    ctx = null;
  }

  return { arm, update, dispose };
}
