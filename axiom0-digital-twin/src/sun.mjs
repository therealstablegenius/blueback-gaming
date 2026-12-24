// Solar position from NOAA's published low-precision equations. This is computed, not NASA POWER data.
const RAD = Math.PI / 180;
/** Sun elevation and azimuth (clockwise from north) in degrees, without atmospheric refraction. */
export function solarPosition(timeMs, longitude, latitude) {
  if (![timeMs, longitude, latitude].every(Number.isFinite)) throw new RangeError('solarPosition needs a time and position');
  const jd = timeMs / 86400000 + 2440587.5, t = (jd - 2451545) / 36525;
  const L = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360, M = (357.52911 + t * (35999.05029 - 0.0001537 * t)) * RAD, e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const C = Math.sin(M) * (1.914602 - t * (0.004817 + 0.000014 * t)) + Math.sin(2 * M) * (0.019993 - 0.000101 * t) + Math.sin(3 * M) * 0.000289;
  const om = (125.04 - 1934.136 * t) * RAD, lam = (L + C - 0.00569 - 0.00478 * Math.sin(om)) * RAD;
  const eps = (23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(om)) * RAD, dec = Math.asin(Math.sin(eps) * Math.sin(lam));
  const y = Math.tan(eps / 2) ** 2, l2 = 2 * L * RAD, eq = 4 / RAD * (y * Math.sin(l2) - 2 * e * Math.sin(M) + 4 * e * y * Math.sin(M) * Math.cos(l2) - 0.5 * y * y * Math.sin(2 * l2) - 1.25 * e * e * Math.sin(2 * M));
  const minutes = ((timeMs / 60000) % 1440 + 1440) % 1440, ha = ((minutes + eq + 4 * longitude) / 4 - 180) * RAD, lat = latitude * RAD;
  const elevation = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha));
  const azimuth = Math.atan2(-Math.cos(dec) * Math.sin(ha), Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.sin(lat) * Math.cos(ha));
  return { elevation: elevation / RAD, azimuth: (azimuth / RAD + 360) % 360 };
}
