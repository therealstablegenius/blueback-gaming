// Physics thread for the Operating Room. No SharedArrayBuffer (the site does
// not send cross-origin isolation headers): positions travel as a transferred
// Float32Array, and the page hands the same buffer back for the next step.
import { SoftTissueMPM } from './operating-room-mpm.js';

let mpm = null, out = null, tool = null, generation = 0;

self.onmessage = e => {
  const m = e.data;
  if (m.type === 'init') {
    generation = m.generation;
    mpm = new SoftTissueMPM({ maxParticles: m.particles.length / 3, youngsModulus: m.stiffness || 1.4e4 });
    for (let i = 0; i < m.particles.length; i += 3) mpm.addParticle(m.particles[i], m.particles[i + 1], m.particles[i + 2]);
    out = new Float32Array(mpm.particleCount * 3);
    tick();
  } else if (m.type === 'tool') {
    tool = m;
  } else if (m.type === 'buffer' && m.generation === generation && mpm) {
    out = m.buffer;                     // the page is ready for another frame
    tick();
  }
};

function tick() {
  if (!mpm || !out) return;
  if (tool) {
    mpm.toolActive = tool.active; mpm.toolGrab = tool.grab; mpm.toolRadius = tool.radius;
    mpm.toolPos.set(tool.pos); mpm.toolVel.set(tool.vel);
  }
  const t0 = performance.now();
  mpm.step(1e-3, 8);
  out.set(mpm.pos.subarray(0, mpm.particleCount * 3));
  const buf = out; out = null;
  self.postMessage({ type: 'frame', generation, buffer: buf, ms: performance.now() - t0 }, [buf.buffer]);
}
