// SYNTHETIC. These streets are made up for a diagnostic drawing. They are not Kansas City streets and have no names.
export const ORIGIN = [-94.5786, 39.0997, 0], SOURCE = 'Synthetic demo layout', REVISION = 'demo-1';
const at = (e, n) => [ORIGIN[0] + e / 86400, ORIGIN[1] + n / 111000, 0];
const P = { a: at(-300, 180), b: at(0, 180), c: at(300, 180), d: at(-300, -180), e: at(0, -180), f: at(300, -180) };
const road = (from, to, speedMps, next) => ({ type: 'Feature', id: from + to, properties: { from, to, speedMps, next }, geometry: { type: 'LineString', coordinates: [P[from], P[to]] } });
export const STREETS = { type: 'FeatureCollection', features: [
  road('a', 'b', 13, ['bc', 'be']), road('b', 'c', 13, ['cf']), road('c', 'f', 9, ['fe']), road('f', 'e', 13, ['ed', 'eb']),
  road('e', 'd', 13, ['da']), road('d', 'a', 9, ['ab']), road('b', 'e', 9, ['ed']), road('e', 'b', 9, ['bc']),
] };
export const LOOPS = [['ab', 'bc', 'cf', 'fe', 'ed', 'da'], ['cf', 'fe', 'eb', 'bc'], ['da', 'ab', 'be', 'ed']];
