import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The casino package is CommonJS, while the flight code runs as browser modules.
// Load the same source as test-aerospace.mjs, resolving the worker's local imports.
const read = name => readFileSync(new URL('./axiom0-casino/floor/' + name, import.meta.url), 'utf8');
const inline = source => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
const { HyperAerospaceCore, ISA } = await import(inline(read('aerospace-core.js')));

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

test('the flight worker reports the applied forces across control mode changes', async t => {
  let advance, snapshot;
  const original = Object.getOwnPropertyDescriptor(globalThis, 'self');
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'self', original);
    else delete globalThis.self;
  });
  globalThis.self = { postMessage: msg => { snapshot = msg.stateSnapshot.slice(); } };
  t.mock.method(globalThis, 'setInterval', callback => { advance = callback; return 1; });
  const worker = read('aerospace-worker.js').replace(
    /from ['"]\.\/(aerospace-[\w-]+\.js)['"]/g, (_, name) => "from '" + inline(read(name)) + "'"
  );
  await import(inline(worker));
  const send = data => self.onmessage({data});
  send({type: 'INIT', hz: 240, isShared: false});
  send({type: 'CTRL', controls: [0,0,0,0, 200,0,0]});
  advance();
  assert.ok(snapshot[19] > 0 && snapshot[19] < 200);
  send({type: 'CTRL', controls: [1,-50,100,0, 200,0,0]});
  advance();
  assert.ok(snapshot[19] < 0 && snapshot[20] > 0, 'the autopilot takes over from the previous thrust');
  const initial = snapshot[1];
  for (let i = 0; i < 180; i++) advance();
  assert.ok(snapshot[1] > initial && snapshot[0] < 0);
  assert.ok(snapshot.every(Number.isFinite));
  assert.ok(snapshot.slice(25,28).every(v => Math.abs(v) <= 120));
  send({type: 'CTRL', controls: [0,0,0,0, 0,300,0]});
  advance();
  assert.equal(snapshot[20], 300);
  assert.equal(snapshot[41], 4 * 183);
});
