import assert from 'node:assert/strict';
import test from 'node:test';
import { DuctedCraft } from '../axiom0-casino/floor/aero-models.js';
import { KernelTrack } from '../axiom0-casino/floor/kc-flight.js';

const input = { ahead: .8, side: .1, up: .6, turn: .2, jets: true };
const ground = () => 0;
const blocked = () => false;
const make = (tracked = true) => {
  const c = new DuctedCraft(0, 4, 0, .12);
  return tracked ? c.withTrack(new KernelTrack({ mass: 1450 })) : c;
};
function snapshot(c) {
  const t = c.track;
  return { pose: { ...c }, kernel: t ? {
    snapshot: Array.from(t.snapshot(new Float64Array(48))),
    state: Array.from(t.core.state), out: Array.from(t.out),
    force: Array.from(t.core.externalForce), dt: t.core.dt,
    tick: t.core.tickCount, time: t.core.simTime, hash: t.hash,
    air: [t.tempK,t.rho,t.sigma,t.sos,t.mach,t.qBar,t.speed]
  } : null };
}
for (const tracked of [true,false]) {
  const name = tracked ? 'kernel-tracked' : 'untracked';
  test(name + ': duplicate frame time never moves state or invokes collision callbacks', () => {
    const c = make(tracked);
    c.step(1/60,input,ground,blocked);
    const before = snapshot(c);
    const last = 1000, now = last;
    const dt = Math.min(.05,(now-last)/1000);
    c.step(dt,input,()=>assert.fail('ground invoked'),()=>assert.fail('collision invoked'));
    assert.deepEqual(snapshot(c),before);
  });
  test(name + ': invalid timing no-op', () => {
    const c = make(tracked);
    const before = snapshot(c);
    for (const dt of [-.001, Number.MIN_VALUE, NaN, -Infinity]) {
      c.step(dt,input,()=>assert.fail('ground invoked'),()=>assert.fail('collision invoked'));
      assert.deepEqual(snapshot(c),before);
    }
  });
  test(name + ': positive infinity does not enter an unbounded substep loop', () => {
    const c = make(tracked), before = snapshot(c);
    c.step(Infinity,input,()=>assert.fail('ground invoked'),()=>assert.fail('collision invoked'));
    assert.deepEqual(snapshot(c),before);
  });
  test(name + ': valid motion resumes with exactly the uninterrupted state', () => {
    const a = make(tracked), b = make(tracked);
    for (const dt of [1/60, .05, 1/120, .01]) {
      a.step(dt,input,ground,blocked);
      b.step(dt,input,ground,blocked);
      b.step(0,input,()=>assert.fail('ground invoked'),()=>assert.fail('collision invoked'));
    }
    assert.deepEqual(snapshot(b),snapshot(a));
    assert.notEqual(a.y,4);
  });
}
