// Shared by the road mesh, street readout, minimap, lots, game traffic and transit.
// The Census layer provides geometry, not lane widths, turn rules or bridge levels.
import { lines } from './kc-centerlines.js';

const widths = { 'Independence Ave': 18, 'The Paseo': 12, 'Prospect Ave': 16, 'E Truman Rd': 10, 'E 18th St': 15, 'Cliff Dr': 10 };
const key = (x, z) => Math.floor(x / 100) + ':' + Math.floor(z / 100);

export function makeKCMap(geo) {
  const paths = [], nodes = new Map(), cells = new Map(), seen = new Set();
  for (const [name, parts] of Object.entries(lines)) {
    for (const [id, ...pairs] of parts) {
      const path = { name, id, width: widths[name] || 8, arterial: !!widths[name], segments: [] };
      let prev;
      for (let i = 0; i < pairs.length; i += 2) {
        const a = pairs[i], b = pairs[i + 1], code = a + ',' + b;
        if (!nodes.has(code)) nodes.set(code, { ...geo.toMeters(39.088 + b / 1e6, -94.564 + a / 1e6), code, names: new Set() });
        const p = nodes.get(code);
        p.names.add(name);
        if (prev && prev !== p) {
          const link = name + [prev.code, code].sort().join('/');
          const r = { x1: prev.x, z1: prev.z, x2: p.x, z2: p.z, width: path.width, streetName: name.toUpperCase(), duplicate: seen.has(link) };
          path.segments.push(r);
          if (!r.duplicate) {
            seen.add(link);
            for (let x = Math.floor((Math.min(r.x1,r.x2)-45)/100); x <= Math.floor((Math.max(r.x1,r.x2)+45)/100); x++)
              for (let z = Math.floor((Math.min(r.z1,r.z2)-45)/100); z <= Math.floor((Math.max(r.z1,r.z2)+45)/100); z++) {
                const k = x + ':' + z;
                if (!cells.has(k)) cells.set(k, []);
                cells.get(k).push(r);
              }
          }
        }
        prev = p;
      }
      if (path.segments.length) paths.push(path);
    }
  }
  // Only a shared source vertex is evidence of a junction. Do not infer
  // intersections just because two lines cross in the top-down view.
  const junctions = [...nodes.values()].filter(p => p.names.size > 1);
  function locate(x, z) {
    let nearest, distance = 40;
    for (const r of cells.get(key(x,z)) || []) {
      const dx = r.x2-r.x1, dz = r.z2-r.z1;
      const t = Math.max(0, Math.min(1, ((x-r.x1)*dx + (z-r.z1)*dz)/(dx*dx+dz*dz)));
      const d = Math.hypot(x-r.x1-t*dx, z-r.z1-t*dz);
      if (d < distance) { nearest = r; distance = d; }
    }
    if (!nearest) return { street: 'OFF STREET', cross: '' };
    let cross = '', limit = 180;
    for (const j of junctions) {
      const d = Math.hypot(x-j.x, z-j.z);
      if (d >= limit) continue;
      const names = [...j.names].map(s => s.toUpperCase());
      if (!names.includes(nearest.streetName)) continue;
      cross = names.find(n => n !== nearest.streetName) + ' · ' + Math.round(d) + ' m';
      limit = d;
    }
    return { street: nearest.streetName, cross };
  }
  // Game lanes use continuous stretches only. The two Truman carriageways
  // are separate. No shortcut between the two clipped pieces of Cliff Drive.
  const lanes = [];
  for (const p of paths) {
    if (!['110381524857','110381488106','1106087449270','1108310723747','110381509763'].includes(p.id)) continue;
    const alongZ = p.name === 'Prospect Ave' || p.name === 'The Paseo';
    const segments = p.segments.map(r => {
      const [a,b,c,d] = alongZ ? [r.z1,r.z2,r.x1,r.x2] : [r.x1,r.x2,r.z1,r.z2];
      return { a,b,c,slope:(d-c)/(b-a) };
    }).filter(s => Number.isFinite(s.slope));
    const lo = Math.min(...segments.flatMap(s => [s.a,s.b])), hi = Math.max(...segments.flatMap(s => [s.a,s.b]));
    const divided = p.name === 'E Truman Rd';
    const directions = divided ? [segments[0].a < segments[0].b ? 1 : -1] : [1,-1];
    for (const dir of directions) {
      const sample = (s, side = divided ? 0 : dir * p.width / 4) => {
        const u = Math.max(lo, Math.min(hi,s));
        const seg = segments.find(k => (u-k.a)*(u-k.b) <= 0);
        const v = seg.c + (u-seg.a)*seg.slope + (alongZ ? -side : side);
        const norm = Math.hypot(1,seg.slope);
        return { x: alongZ ? v : u, z: alongZ ? u : v, dx: (alongZ ? seg.slope : 1)/norm, dz: (alongZ ? 1 : seg.slope)/norm };
      };
      lanes.push({ alongZ, dir, lo, hi, name:p.name.toUpperCase(), sample, width:p.width });
    }
  }
  return { paths, lanes, locate, count: Object.keys(lines).length, junctions };
}
