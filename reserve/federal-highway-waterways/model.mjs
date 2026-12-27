// Synthetic model units only; no real coordinates or navigation claims.
// Channel runs along X, with the partial dam occupying z >= -1.5.
export const channel = Object.freeze({ start: -13.4, end: 13.4, laneZ: -2.75, speed: 1.3 });
export const bargeDimensions = Object.freeze({ length: 3.2, width: 1.2 });
export function bargePosition(seconds, index = 0) {
  if (!Number.isFinite(seconds) || seconds < 0 || !Number.isInteger(index) || index < 0 || index > 1) throw new RangeError('Invalid simulation time or barge index');
  const span = channel.end - channel.start;
  const distance = (seconds * channel.speed + index * span / 2) % span;
  return { x: channel.start + distance, z: channel.laneZ };
}
export function advanceClock(seconds, delta, paused) {
  if (!Number.isFinite(seconds) || seconds < 0 || !Number.isFinite(delta) || delta < 0) throw new RangeError('Invalid clock');
  return paused ? seconds : seconds + Math.min(delta, 0.1);
}
