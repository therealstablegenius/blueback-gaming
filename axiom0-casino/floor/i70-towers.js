/**
 * I-70 WATER TOWERS — the town's name painted on the tank itself, twice, so it reads driving either way.
 * Two kinds: a four-legged tank with a cone roof (city and farm towns) and a single-pedestal tank (suburbs).
 * Shapes are numbers and the lettering is one painted sheet; no downloads. Each tower is one mesh and one draw.
 * Everything stays inside the 10 x 10 m footprint i70-scenery.js measures. In here +x faces the road and +z runs along it.
 */
export const HALF_FOOT = 5, TILE = Object.freeze({ w: 512, h: 208, cols: 4 });
const PEDESTAL = new Set(['12', '20', '126', '128A', '208', '217', '222', '228', '235C']), RAD = Math.PI / 180, mix = (a, b, t) => a + (b - a) * t;
export const towerName = (stop) => stop.town.split(' (')[0].split(' · ')[0];
/** One tile per different name, plus one plain white tile for everything unlettered. */
export function towerSheet(stops) { const names = [...new Set(stops.map(towerName))], rows = Math.ceil((names.length + 1) / TILE.cols); return { names, w: TILE.w * TILE.cols, h: TILE.h * rows, at: (i) => [(i % TILE.cols) * TILE.w, Math.floor(i / TILE.cols) * TILE.h] }; }
const COATS = [[0.86, 0.88, 0.88], [0.7, 0.8, 0.86], [0.9, 0.88, 0.8], [0.74, 0.83, 0.77]];

/** One tower as plain triangle lists. night: the tank is floodlit from below and carries a red lamp. */
export function buildTower(stop, i, sheet, detail, night = false) {
  const o = { position: [], normal: [], uv: [], color: [], index: [] }, blank = sheet.at(sheet.names.length), plain = [(blank[0] + TILE.w / 2) / sheet.w, 1 - (blank[1] + TILE.h / 2) / sheet.h], tile = sheet.at(sheet.names.indexOf(towerName(stop)));
  const coat = COATS[(i * 7 + stop.town.length) % COATS.length], steel = coat.map((v) => v * 0.8), dark = [0.2, 0.21, 0.22], kind = PEDESTAL.has(stop.exit) ? 'pedestal' : 'legs';
  const vert = (p, n, c, uv = plain) => { o.position.push(...p); o.normal.push(...n); o.color.push(...c); o.uv.push(...uv); return o.position.length / 3 - 1; };
  const flood = (c, y, under) => { const k = night ? mix(2.6, 1.3, Math.min(1, Math.max(0, (y - 19) / 9))) : under; return c.map((v) => v * k); };
  // the names: 90 degrees of tank each, centred 57 degrees either side of straight at the road
  const LABELS = [[12, 102], [258, 348]], fine = detail ? 8 : 6, turns = []; for (const [a, b, n] of [[12, 102, fine], [102, 258, detail ? 14 : 8], [258, 348, fine], [348, 372, 2]]) for (let k = 0; k < n; k++) turns.push(mix(a, b, k / n)); turns.push(372);
  /** Turn a profile of [radius, height] round the axis; label: the [low, high] heights the name fills. */
  function turned(profile, c, { label = null, lit = false, angles = turns, x = 0, z = 0 } = {}) {
    const slope = profile.map((p, k) => { const a = profile[Math.max(0, k - 1)], b = profile[Math.min(profile.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
    for (let k = 0; k + 1 < profile.length; k++) for (let t = 0; t + 1 < angles.length; t++) {
      const [r0, y0] = profile[k], [r1, y1] = profile[k + 1], a = angles[t] * RAD, b = angles[t + 1] * RAD, mid = (angles[t] + angles[t + 1]) / 2, l = label && y0 >= label[0] - 1e-6 && y1 <= label[1] + 1e-6 && LABELS.find(([p, q]) => mid > p && mid < q);
      const v = (r, y, ang, deg, s) => { const cs = Math.cos(ang), sn = Math.sin(ang), stain = lit && !l ? 0.96 + 0.04 * Math.sin(deg * 0.31 + i) : 1, uv = l ? [(tile[0] + 2 + (l[1] - deg) / (l[1] - l[0]) * (TILE.w - 4)) / sheet.w, 1 - (tile[1] + 2 + (label[1] - y) / (label[1] - label[0]) * (TILE.h - 4)) / sheet.h] : plain; return vert([x + cs * r, y, z + sn * r], [cs * s[0], s[1], sn * s[0]], (lit ? flood(c, y, s[1] < -0.2 ? 0.72 : 1) : c).map((q) => q * stain), uv); };
      const A = v(r0, y0, a, angles[t], slope[k]), B = v(r0, y0, b, angles[t + 1], slope[k]), C = v(r1, y1, b, angles[t + 1], slope[k + 1]), D = v(r1, y1, a, angles[t], slope[k + 1]); if (r0 > 1e-6) o.index.push(A, C, B); if (r1 > 1e-6) o.index.push(A, D, C);
    }
  }
  const round = (n) => Array.from({ length: n + 1 }, (_, k) => k / n * 360);
  /** A straight round bar between two points. */
  function bar(a, b, r, c, sides = 4) {
    const d = b.map((v, k) => v - a[k]), l = Math.hypot(...d), w = d.map((v) => v / l), h = Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], q = x(h, w), ql = Math.hypot(...q), u = q.map((v) => v / ql), v = x(w, u), ring = [];
    for (let k = 0; k <= sides; k++) { const t = k / sides * Math.PI * 2, n = u.map((e, j) => e * Math.cos(t) + v[j] * Math.sin(t)); ring.push(vert(a.map((e, j) => e + n[j] * r), n, c), vert(b.map((e, j) => e + n[j] * r), n, c)); }
    for (let k = 0; k < sides; k++) { const p = ring[k * 2], s = ring[k * 2 + 1], p2 = ring[k * 2 + 2], s2 = ring[k * 2 + 3]; o.index.push(p, p2, s, s, p2, s2); }
  }
  const arc = (n, f) => Array.from({ length: n + 1 }, (_, k) => f(k / n)), quarter = Math.PI / 2, n = detail ? 7 : 4; let top;
  if (kind === 'legs') {
    const R = 4.55, low = 21.7, high = 25.9; top = 28.5;
    turned(arc(n, (t) => [Math.sin(t * quarter) * R, low - Math.cos(t * quarter) * 2.5]), coat, { lit: true });
    turned([[R, low], [R, 22.35], [R, 25.25], [R, high]], coat, { lit: true, label: [22.35, 25.25] });
    turned([[R + 0.12, high - 0.02], [R + 0.12, high + 0.08]], steel, { lit: true }); turned([[R + 0.12, high + 0.08], [R * 0.55, high + 1.45], [0.35, top - 0.1], [0, top]], coat, { lit: true });
    // walkway round the tank, on the legs' line
    const deck = 21.62, out = 4.97; turned([[R - 0.1, deck - 0.14], [out, deck - 0.14]], dark); turned([[out, deck - 0.14], [out, deck]], steel); turned([[out, deck], [R - 0.05, deck]], steel);
    const posts = detail ? 24 : 12, rail = (t, y) => [Math.cos(t / posts * Math.PI * 2) * (out - 0.05), y, Math.sin(t / posts * Math.PI * 2) * (out - 0.05)];
    if (detail) for (let k = 0; k < posts; k++) { bar(rail(k, deck), rail(k, deck + 0.95), 0.025, steel, 3); for (const y of [0.5, 0.95]) bar(rail(k, deck + y), rail(k + 1, deck + y), 0.025, steel, 3); }
    const foot = 3.45, head = 3.1, legs = [[1, 1], [-1, 1], [-1, -1], [1, -1]], at = ([x, z], y) => { const r = mix(foot, head, y / 21.6); return [x * r, y, z * r]; };
    legs.forEach((l, k) => { const m = legs[(k + 1) % 4]; bar(at(l, 0.3), at(l, 21.7), 0.27, steel, detail ? 8 : 6); turned([[0.62, 0], [0.62, 0.32], [0.05, 0.34]], [0.5, 0.5, 0.48], { angles: round(4), x: l[0] * foot, z: l[1] * foot });
      for (const [a, b] of [[0.8, 7.6], [7.6, 14.4], [14.4, 21.2]]) { bar(at(l, a), at(m, b), 0.05, dark, 3); bar(at(m, a), at(l, b), 0.05, dark, 3); } for (const y of [7.6, 14.4]) bar(at(l, y), at(m, y), 0.12, steel, 4); });
    turned([[0.62, 0], [0.62, 19.35]], steel, { angles: round(detail ? 14 : 8) });
    if (detail) { const a = at([1, 1], 0.6), b = at([1, 1], 21.7); for (const d of [-0.2, 0.2]) bar([a[0] + 0.35, a[1], a[2] + d], [b[0] + 0.35, b[1], b[2] + d], 0.025, steel, 3); for (let k = 0; k < 42; k++) { const y = mix(1, 21.4, k / 41), p = at([1, 1], y); bar([p[0] + 0.35, y, p[2] - 0.2], [p[0] + 0.35, y, p[2] + 0.2], 0.018, steel, 3); } }
  } else {
    // one fluted-looking steel stem opening into a flattened ball
    const R = 4.9, mid = 24.4, rise = 3.9, ball = (a) => [Math.cos(a) * R, mid + Math.sin(a) * rise], lo = Math.asin(-0.36), hi = Math.asin(0.36); top = mid + rise;
    turned([[2.75, 0], [2.6, 0.5], [1.75, 2.6], [1.42, 5], [1.36, 16.5], [1.6, 18.6], [2.35, 20.4], ball(-0.98)], coat, { lit: false, angles: round(detail ? 28 : 16) });
    turned([...arc(detail ? 4 : 2, (t) => ball(mix(-0.98, lo, t))), ...arc(detail ? 6 : 4, (t) => ball(mix(lo, hi, t))).slice(1), ...arc(detail ? 7 : 4, (t) => { const p = ball(mix(hi, quarter, t)); return t === 1 ? [0, p[1]] : p; }).slice(1)], coat, { lit: true, label: [mid - 0.36 * rise, mid + 0.36 * rise] });
    // door, and a painted band where the stem meets the ground
    for (const [x, c] of [[2.02, dark]]) { const k = o.position.length / 3; for (const [z, y] of [[0.5, 0.35], [-0.5, 0.35], [-0.5, 2.45], [0.5, 2.45]]) vert([x + (2.45 - y) * 0.33 + 0.1, y, z], [0.95, 0.3, 0], c); o.index.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    if (detail) { const posts = 12, r = 1.5, y = Math.sqrt(1 - (r / R) ** 2) * rise + mid, rail = (t) => [Math.cos(t / posts * Math.PI * 2) * r, y, Math.sin(t / posts * Math.PI * 2) * r]; for (let k = 0; k < posts; k++) { const a = rail(k), b = rail(k + 1), up = (p, h) => [p[0], p[1] + h, p[2]]; bar(up(a, -0.05), up(a, 0.9), 0.025, steel, 3); bar(up(a, 0.9), up(b, 0.9), 0.025, steel, 3); } }
  }
  // vent, and the red lamp tall things carry
  turned([[0.42, top - 0.12], [0.42, top + 0.3], [0, top + 0.42]], steel, { angles: round(8) }); bar([0, top + 0.3, 0], [0, top + 1.15, 0], 0.05, steel, 4);
  turned([[0, top + 1.1], [0.17, top + 1.27], [0, top + 1.44]], night ? [7, 0.35, 0.25] : [0.5, 0.06, 0.05], { angles: round(6) });
  return { ...o, kind, triangles: o.index.length / 3, top };
}

/** The lettering: town names in the plain block capitals water towers wear, on white that takes the tank's own paint. */
function paintSheet(sheet, k) {
  const c = document.createElement('canvas'); c.width = sheet.w * k; c.height = sheet.h * k; const g = c.getContext('2d'); g.scale(k, k); g.fillStyle = '#fff'; g.fillRect(0, 0, sheet.w, sheet.h); g.textAlign = 'center'; g.textBaseline = 'middle';
  const face = '"Arial Black", "Helvetica Neue", Arial, sans-serif', inks = ['#14315c', '#7c1d22', '#17462f', '#1f2933'];
  sheet.names.forEach((name, i) => {
    const [x, y] = sheet.at(i), words = name.split(' '), lines = words.length < 2 ? [name] : [words.slice(0, -1).join(' '), words.at(-1)], big = lines.length > 1 ? 96 : 130; g.fillStyle = inks[(i * 3 + name.length) % inks.length];
    lines.forEach((t, n) => { let size = big; do g.font = `900 ${size}px ${face}`; while (g.measureText(t).width > TILE.w - 44 && (size -= 4) > 40); g.fillText(t, x + TILE.w / 2, y + TILE.h * (lines.length > 1 ? 0.27 + n * 0.49 : 0.52)); });
  });
  return c;
}

/** The towers for i70.js: puts one in each town's group. setDetail(true) swaps in the desktop shapes. */
export function createTowers({ THREE, NIGHT, stops, groups, small, anisotropy = 4 }) {
  const sheet = towerSheet(stops), map = new THREE.CanvasTexture(paintSheet(sheet, small ? 0.5 : 0.75)); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = anisotropy;
  const material = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.5, metalness: 0.05 });
  const shape = (i, detail) => { const d = buildTower(stops[i], i, sheet, detail, NIGHT), g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d[k], n)); g.setIndex(d.index); return g; };
  const light = stops.map((_, i) => shape(i, false)), full = [], meshes = groups.map((g, i) => { const m = new THREE.Mesh(light[i], material); m.name = 'i70-tower-' + stops[i].exit; m.castShadow = m.receiveShadow = true; g.add(m); return m; }); let detail = false;
  return { meshes, material, get detail() { return detail; }, setDetail(on) { if (on === detail) return; detail = on; meshes.forEach((m, i) => { m.geometry = on ? (full[i] ??= shape(i, true)) : light[i]; }); } };
}
