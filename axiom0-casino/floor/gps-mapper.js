/** WGS-84 geodetic -> ECEF -> local ENU (Three.js: X east, Y up, Z -north), float64 until the last step. Pure, no DOM. */
export const WGS84 = Object.freeze({ A: 6378137.0, E2: 0.0066943799901413165, DEG2RAD: Math.PI / 180, RAD2DEG: 180 / Math.PI });
export class GPSMapper {
  constructor(lat = 0, lon = 0, alt = 0) { this.o = new Float64Array(3); this.m = new Float64Array(9); this._e = new Float64Array(3); this.setOrigin(lat, lon, alt); }
  setOrigin(latDeg, lonDeg, alt = 0) {
    this.geodeticToECEF(latDeg, lonDeg, alt, this.o); const la = latDeg * WGS84.DEG2RAD, lo = lonDeg * WGS84.DEG2RAD, sa = Math.sin(la), ca = Math.cos(la), so = Math.sin(lo), co = Math.cos(lo), m = this.m;
    m[0] = -so; m[1] = co; m[2] = 0; m[3] = -sa * co; m[4] = -sa * so; m[5] = ca; m[6] = ca * co; m[7] = ca * so; m[8] = sa;
  }
  geodeticToECEF(latDeg, lonDeg, alt, out) {
    const la = latDeg * WGS84.DEG2RAD, lo = lonDeg * WGS84.DEG2RAD, sa = Math.sin(la), ca = Math.cos(la), N = WGS84.A / Math.sqrt(1 - WGS84.E2 * sa * sa);
    out[0] = (N + alt) * ca * Math.cos(lo); out[1] = (N + alt) * ca * Math.sin(lo); out[2] = (N * (1 - WGS84.E2) + alt) * sa; return out;
  }
  /** Returns {x, y, z} metres relative to the origin (east, up, -north). */
  gpsToLocal(latDeg, lonDeg, alt = 0, out = { x: 0, y: 0, z: 0 }) {
    this.geodeticToECEF(latDeg, lonDeg, alt, this._e); const dx = this._e[0] - this.o[0], dy = this._e[1] - this.o[1], dz = this._e[2] - this.o[2], m = this.m;
    out.x = m[0] * dx + m[1] * dy + m[2] * dz; out.z = -(m[3] * dx + m[4] * dy + m[5] * dz); out.y = m[6] * dx + m[7] * dy + m[8] * dz; return out;
  }
  /** Great-circle distance (m) and initial bearing (deg, 0 = north) between two fixes. */
  static downrangeAndBearing(lat1, lon1, lat2, lon2) {
    const r = WGS84.DEG2RAD, p1 = lat1 * r, p2 = lat2 * r, dl = (lon2 - lon1) * r, dp = (lat2 - lat1) * r;
    const a = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2, c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const y = Math.sin(dl) * Math.cos(p2), x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return { meters: WGS84.A * c, bearing: ((Math.atan2(y, x) * WGS84.RAD2DEG) + 360) % 360 };
  }
}
/** Dead-reckoning tracker for a live device fix (navigator.geolocation). Used only by the optional "LIVE" readout. */
export class LiveGPS {
  constructor(mapper = new GPSMapper()) { this.mapper = mapper; this.fix = null; this.id = null; this.status = 'off'; }
  start() {
    if (!('geolocation' in navigator)) { this.status = 'unavailable'; return false; }
    this.status = 'waiting'; this.id = navigator.geolocation.watchPosition((p) => { const c = p.coords; this.fix = { lat: c.latitude, lon: c.longitude, speed: c.speed, heading: c.heading, acc: c.accuracy, t: p.timestamp }; this.status = 'locked'; }, (e) => { this.status = 'denied: ' + e.message; }, { enableHighAccuracy: true, maximumAge: 0, timeout: 8000 }); return true;
  }
  stop() { if (this.id != null) navigator.geolocation.clearWatch(this.id); this.id = null; this.status = 'off'; }
}
