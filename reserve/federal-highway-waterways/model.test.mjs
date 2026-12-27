import test from 'node:test';
import assert from 'node:assert/strict';
import { bargePosition, advanceClock, channel, bargeDimensions } from './model.mjs';

test('barges remain wholly inside the illustrative channel, bypassing the partial dam', () => {
  for (let t = 0; t <= 100; t += 0.1) for (const i of [0, 1]) {
    const { x, z } = bargePosition(t, i);
    assert.ok(Math.abs(x) + bargeDimensions.length / 2 <= 15.000001);
    assert.ok(Math.abs(z) + bargeDimensions.width / 2 < 4);
    assert.ok(z + bargeDimensions.width / 2 < -1.5);
  }
});
test('two scripted barges are separated along the lane', () => {
  for (let t = 0; t <= 100; t += .1) {
    assert.ok(Math.abs(bargePosition(t, 0).x - bargePosition(t, 1).x) > bargeDimensions.length);
  }
});
test('pause freezes the simulation and resumed time is clamped', () => {
  assert.equal(advanceClock(2, .04, true), 2);
  assert.equal(advanceClock(2, 9, false), 2.1);
  assert.equal(advanceClock(2, .04, false), 2.04);
  assert.equal(bargePosition(0).x, channel.start);
});
test('invalid time and barge indices are rejected', () => {
  for (const t of [-1, NaN, Infinity]) assert.throws(() => bargePosition(t), RangeError);
  assert.throws(() => bargePosition(0, 2), RangeError);
  assert.throws(() => advanceClock(0, -1, false), RangeError);
});
