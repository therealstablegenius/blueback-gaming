/**
 * Spatial placement for sounds the games already have. It never creates, edits or replaces audio content.
 * Pass the game's own AudioContext and its muted output node, so the existing sound switch stays in charge.
 */
export class SpatialAudio {
  constructor({ context, output = context.destination, hrtf = true }) { this.context = context; this.output = output; this.hrtf = hrtf; this.sources = new Set(); }
  setHrtf(on) { this.hrtf = on; for (const s of this.sources) s.panner.panningModel = on ? 'HRTF' : 'equalpower'; }
  /** node: any AudioNode. Distances are metres. Returns a handle with move(), occlude() and remove(). */
  place(node, { x = 0, y = 0, z = 0, refDistance = 2, maxDistance = 80, rolloff = 1.2, gain = 1 } = {}) {
    const c = this.context, panner = c.createPanner(), filter = c.createBiquadFilter(), level = c.createGain();
    panner.panningModel = this.hrtf ? 'HRTF' : 'equalpower'; panner.distanceModel = 'inverse';
    panner.refDistance = refDistance; panner.maxDistance = maxDistance; panner.rolloffFactor = rolloff;
    filter.type = 'lowpass'; filter.frequency.value = 20000; level.gain.value = gain;
    node.connect(filter); filter.connect(panner); panner.connect(level); level.connect(this.output);
    const h = {
      panner,
      move: (px, py, pz) => glide(c, [[panner.positionX, px], [panner.positionY, py], [panner.positionZ, pz]]) || panner.setPosition?.(px, py, pz),
      /** 0 = clear line of sight, 1 = fully behind a wall. */
      occlude: (k) => { filter.frequency.setTargetAtTime(20000 * Math.pow(0.03, k), c.currentTime, .06); level.gain.setTargetAtTime(gain * (1 - .55 * k), c.currentTime, .06); },
      remove: () => { node.disconnect(filter); filter.disconnect(); panner.disconnect(); level.disconnect(); this.sources.delete(h); },
    };
    h.move(x, y, z); this.sources.add(h); return h;
  }
  /** Follow a Three.js camera; pass its matrixWorld.elements. */
  listen(e) {
    const l = this.context.listener;
    const pairs = [[l.positionX, e[12]], [l.positionY, e[13]], [l.positionZ, e[14]], [l.forwardX, -e[8]], [l.forwardY, -e[9]], [l.forwardZ, -e[10]], [l.upX, e[4]], [l.upY, e[5]], [l.upZ, e[6]]];
    if (!glide(this.context, pairs)) { l.setPosition?.(e[12], e[13], e[14]); l.setOrientation?.(-e[8], -e[9], -e[10], e[4], e[5], e[6]); } // older Safari / Firefox
  }
  dispose() { for (const h of [...this.sources]) h.remove(); }
}
function glide(c, pairs) {
  if (!pairs[0][0]?.setTargetAtTime) return false;
  for (const [p, v] of pairs) if (Number.isFinite(v)) p.setTargetAtTime(v, c.currentTime, .02);
  return true;
}
