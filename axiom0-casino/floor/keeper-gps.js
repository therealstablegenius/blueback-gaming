/** KEEPER OF THE RAGE: where every step is on the real map. One run runs along one real street, 31 pixels to the metre. No screen. */
import { PLACES } from './keeper-places.js';
import { makeGeodesic } from './truth-ave-core.js';
import { GPSMapper } from './gps-mapper.js';
export { PLACES };
export const PX = 31;
const geos = PLACES.map((p) => makeGeodesic(p)), COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export const geoOf = (n) => geos[n];
/** The latitude and longitude he is standing on, x pixels into stage n. */
export function fix(n, x) { const [e, north] = PLACES[n].dir, m = x / PX; return geos[n].toLatLon(e * m, -north * m); }
export const heading = (n) => { const [e, north] = PLACES[n].dir, b = (Math.atan2(e, north) * 180 / Math.PI + 360) % 360; return { bearing: Math.round(b), compass: COMPASS[Math.round(b / 45) % 8] }; };
export const written = ({ lat, lon }) => `${Math.abs(lat).toFixed(5)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(5)}° ${lon < 0 ? 'W' : 'E'}`;
/** How far a person is from each of the nine corridors, nearest first. Worked out on their own device. */
export const from = (lat, lon) => PLACES.map((p, n) => { const { meters, bearing } = GPSMapper.downrangeAndBearing(lat, lon, p.lat, p.lon); return { n, miles: meters / 1609.344, compass: COMPASS[Math.round(bearing / 45) % 8] }; }).sort((a, b) => a.miles - b.miles);
