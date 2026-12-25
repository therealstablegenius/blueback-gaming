/** KEEPER OF THE RAGE: where every step is on the real map. One run runs along one real street, 31 pixels to the metre. No screen. */
import { PLACES as SAVED_PLACES } from './keeper-places.js';
import { makeGeodesic } from './truth-ave-core.js';
import { GPSMapper } from './gps-mapper.js';
// TIGER/Line 2025, Jackson County, Main Street junction and the first East 19th leg.
// Linear IDs 110381497391 (west) and 1106087325778 (east).
const CROSSROADS_STAGE = 5;
const MAIN_AT_19TH = { lat: 39.090420, lon: -94.583637 };
const EAST_19TH_POINT = { lat: 39.090380, lon: -94.582548 };
export const PX = 31;
const geos = SAVED_PLACES.map((p) => makeGeodesic(p));
const crossroadsGeo = geos[CROSSROADS_STAGE];
const main = crossroadsGeo.toMeters(MAIN_AT_19TH.lat, MAIN_AT_19TH.lon);
const east = crossroadsGeo.toMeters(EAST_19TH_POINT.lat, EAST_19TH_POINT.lon);
const dx = east.x - main.x, dz = east.z - main.z, length = Math.hypot(dx, dz);
export const PLACES = SAVED_PLACES.map((p, stage) =>
  stage === CROSSROADS_STAGE ? { ...p, dir: [dx / length, -dz / length] } : p
);
const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export const streetAt = (stage, lon) => {
  if (stage === CROSSROADS_STAGE && lon >= MAIN_AT_19TH.lon) return 'E 19th St';
  return PLACES[stage].street;
};
export const geoOf = (n) => geos[n];
/** The latitude and longitude he is standing on, x pixels into stage n. */
export function fix(n, x) { const [e, north] = PLACES[n].dir, m = x / PX; return geos[n].toLatLon(e * m, -north * m); }
export const heading = (n) => { const [e, north] = PLACES[n].dir, b = (Math.atan2(e, north) * 180 / Math.PI + 360) % 360; return { bearing: Math.round(b), compass: COMPASS[Math.round(b / 45) % 8] }; };
export const written = ({ lat, lon }) => `${Math.abs(lat).toFixed(5)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(5)}° ${lon < 0 ? 'W' : 'E'}`;
/** How far a person is from each of the nine corridors, nearest first. Worked out on their own device. */
export const from = (lat, lon) => PLACES.map((p, n) => { const { meters, bearing } = GPSMapper.downrangeAndBearing(lat, lon, p.lat, p.lon); return { n, miles: meters / 1609.344, compass: COMPASS[Math.round(bearing / 45) % 8] }; }).sort((a, b) => a.miles - b.miles);
