import test from 'node:test';
import assert from 'node:assert/strict';
import { HyperAerospaceCore, ISA } from './axiom0-casino/floor/aerospace-core.js';

test('switching out of autopilot restores manual force and torque without a stale command', () => {
  const c = new HyperAerospaceCore();
  c.state[1] = 20;
  c.force[0] = -c.mass;
  c.torque[2] = -100;
  c.gnc.setTargetWaypoint(150, 20, 0);
  c.gnc.targetQuat.set([Math.SQRT1_2, 0, 0, Math.SQRT1_2]);
  c.autopilotEngaged = true;
  c.step();
  const vx = c.state[3], yawRate = c.state[12];
  assert.ok(vx > 0 && yawRate > 0);
  assert.ok(Math.hypot(...c.gnc.cmdForce) <= c.maxThrust + 1e-8);
  c.autopilotEngaged = false;
  c.step();
  assert.ok(c.state[3] < vx && c.state[12] < yawRate);
  assert.equal(c.force[0], -c.mass);
  assert.equal(c.torque[2], -100);
});

test('body-relative external force rotates independently of the world-space command', () => {
  const c = new HyperAerospaceCore();
  c.state.set([Math.SQRT1_2, 0, 0, Math.SQRT1_2], 6);
  c.externalForceBodyFrame = true;
  c.externalForce[0] = 2 * c.mass;
  c.force[0] = 3 * c.mass;
  const k = new Float64Array(13);
  c._evalDerivative(c.state, k);
  assert.ok(Math.abs(k[3] - 3) < 1e-10);
  assert.ok(Math.abs(k[4] - (2 - ISA.G0)) < 1e-10);
  c.externalForceBodyFrame = false;
  c._evalDerivative(c.state, k);
  assert.ok(Math.abs(k[3] - 5) < 1e-10);
  assert.ok(Math.abs(k[4] + ISA.G0) < 1e-10);
});

test('ground contact is recorded before telemetry, preserves lateral motion and allows takeoff', () => {
  const c = new HyperAerospaceCore();
  c.groundHeight = -5;
  c.state[1] = -4.99;
  c.state[3] = 2;
  c.state[4] = -10;
  c.step();
  assert.equal(c.state[1], -5);
  assert.equal(c.telemetry[0], -5);
  assert.equal(c.fixedState[1], -5n * (1n << 32n));
  assert.equal(c.state[4], 0);
  assert.ok(c.state[3] > 0);
  c.force[1] = 2 * c.mass * ISA.G0;
  c.step();
  assert.ok(c.state[1] > -5 && c.state[4] > 0);
});

test('the v6.20 lift limit and post-stall drag still act with guidance disabled', () => {
  const c = new HyperAerospaceCore();
  c.state[3] = 80;
  c.cl0 = 1.4;
  const free = new Float64Array(13), limited = new Float64Array(13), stalled = new Float64Array(13);
  c._evalDerivative(c.state, free);
  c.clMax = 0.7;
  c._evalDerivative(c.state, limited);
  c.stallDrag = 0.4;
  c._evalDerivative(c.state, stalled);
  assert.ok(Math.abs((free[4] + ISA.G0) / 2 - (limited[4] + ISA.G0)) < 1e-9);
  assert.equal(limited[4], stalled[4]);
  assert.ok(stalled[3] < limited[3]);
});
