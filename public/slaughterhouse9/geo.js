// WGS-84 GPS <-> Local ENU (East-North-Up) Tangent Plane for Kansas City, MO
const WGS84_A = 6378137.0;
const WGS84_F = 1 / 298.257223563;
const WGS84_E2 = WGS84_F * (2 - WGS84_F);

export const KCMO_ORIGIN = Object.freeze({
  latDeg: 39.0310,
  lonDeg: -94.5786,
  altM: 270.0
});

export const KCMO_WAYPOINTS = Object.freeze({
  INDEPENDENCE_AVE: { name: 'Independence Ave', lat: 39.1067, lon: -94.5501, alt: 275 },
  CAVE_95TH_STREET: { name: '95th St. Cave Mansion', lat: 38.9554, lon: -94.5786, alt: 268 }
});

function degToRad(d) { return (d * Math.PI) / 180; }
function radToDeg(r) { return (r * 180) / Math.PI; }

export function geodeticToECEF(latDeg, lonDeg, altM) {
  const lat = degToRad(latDeg), lon = degToRad(lonDeg);
  const sinLat = Math.sin(lat), cosLat = Math.cos(lat);
  const N = WGS84_A / Math.sqrt(1 - WGS84_E2 * sinLat * sinLat);
  return [
    (N + altM) * cosLat * Math.cos(lon),
    (N + altM) * cosLat * Math.sin(lon),
    (N * (1 - WGS84_E2) + altM) * sinLat
  ];
}

export class KcmoEnuTransform {
  constructor(origin = KCMO_ORIGIN) {
    this.origin = origin;
    this.lat0 = degToRad(origin.latDeg);
    this.lon0 = degToRad(origin.lonDeg);
    this.sinLat0 = Math.sin(this.lat0);
    this.cosLat0 = Math.cos(this.lat0);
    this.sinLon0 = Math.sin(this.lon0);
    this.cosLon0 = Math.cos(this.lon0);
    this.ecef0 = geodeticToECEF(origin.latDeg, origin.lonDeg, origin.altM);
  }

  gpsToLocal(latDeg, lonDeg, altM) {
    const [x, y, z] = geodeticToECEF(latDeg, lonDeg, altM);
    const dx = x - this.ecef0[0], dy = y - this.ecef0[1], dz = z - this.ecef0[2];
    const east  = -this.sinLon0 * dx + this.cosLon0 * dy;
    const north = -this.sinLat0 * this.cosLon0 * dx - this.sinLat0 * this.sinLon0 * dy + this.cosLat0 * dz;
    const up    =  this.cosLat0 * this.cosLon0 * dx + this.cosLat0 * this.sinLon0 * dy + this.sinLat0 * dz;
    return [east, up, -north];
  }

  // Reverse the ECEF rotation before solving for the geodetic latitude.
  localToGps(east, up, negNorth) {
    const a=this.cosLat0*up + this.sinLat0*negNorth;
    const x=this.ecef0[0] + this.cosLon0*a - this.sinLon0*east;
    const y=this.ecef0[1] + this.sinLon0*a + this.cosLon0*east;
    const z=this.ecef0[2] + this.sinLat0*up - this.cosLat0*negNorth;
    const r=Math.hypot(x,y);
    let lat=Math.atan2(z,r*(1-WGS84_E2));
    const radius=()=>WGS84_A/Math.sqrt(1-WGS84_E2*Math.sin(lat)**2);
    for(let i=0;i<5;i++)lat=Math.atan2(z+WGS84_E2*radius()*Math.sin(lat),r);
    return {latDeg:radToDeg(lat),lonDeg:radToDeg(Math.atan2(y,x)),altM:r/Math.cos(lat)-radius()};
  }
}
