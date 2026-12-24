// Conversion between the Kansas City 3D map's coordinates and a kernel LocalFrame.
// The map uses a flat projection about its anchor (x east, z south) with y = 0 at a fixed elevation.
// It goes through longitude and latitude, so the only approximation is the map's own projection.
/**
 * @param geo the map's makeGeodesic() object, with toMeters(lat, lon) and toLatLon(x, z)
 * @param baseElevation elevation in metres of the map's y = 0
 * @param geoidUndulation metres from the ellipsoid up to the elevation datum (negative in Kansas City). Without it,
 *   heights cannot be converted and stay null. A single value is used for the whole map.
 */
export function gameFrame(geo, frame, { baseElevation = 225, geoidUndulation = null } = {}) {
  if (!geo?.toLatLon || !geo?.toMeters || !frame?.toLocal) throw new TypeError('gameFrame needs the map projection and a LocalFrame');
  if (geoidUndulation !== null && !Number.isFinite(geoidUndulation)) throw new RangeError('geoidUndulation must be a number or null');
  if (!Number.isFinite(baseElevation)) throw new RangeError('baseElevation must be finite');
  const N = geoidUndulation;
  return Object.freeze({
    verticalDatum: 'UNVERIFIED',
    gameToKernel({ x, y = null, z }) { const { lat, lon } = geo.toLatLon(x, z); return frame.toLocal([lon, lat, y === null || N === null ? null : y + baseElevation + N]); },
    kernelToGame({ x, y, z }) { const [lon, lat, h] = frame.toGeodetic({ x, y, z }), p = geo.toMeters(lat, lon); return { x: p.x, y: N === null ? null : h - N - baseElevation, z: p.z }; },
  });
}
