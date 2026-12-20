/** Compute a conservative footprint: the replacement never expands collision. */
export function landmarkFit(size, maxRadius, targetHeight, uniform = false) {
  if (![size.x,size.y,size.z,maxRadius,targetHeight].every(Number.isFinite) ||
      size.x <= 0 || size.y <= 0 || size.z <= 0 || maxRadius <= 0 || targetHeight <= 0) throw new Error('Invalid landmark bounds');
  const radius = Math.hypot(size.x, size.z) * .5;
  const s = Math.min(maxRadius / radius, targetHeight / size.y);
  return uniform ? [s,s,s] : [s, Math.min(targetHeight / size.y, s * 1.6), s];
}
