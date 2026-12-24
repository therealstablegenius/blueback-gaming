// Directed roads from GeoJSON. Each LineString is one-way in the order of its points; the opposite
// direction is a separate feature. Nothing is invented: a missing id, node, speed or height is an error or null.
const text = (v) => typeof v === 'string' && v.trim().length > 0;

export class RoadNetwork {
  /**
   * Turns are allowed only where a feature lists the next feature ids in properties.next. A shared node id
   * on its own does not allow a turn.
   */
  constructor(geojson, { frame, source, revision, terrain = null, nodeToleranceMetres = 1 } = {}) {
    if (!frame?.toLocal) throw new TypeError('RoadNetwork needs a LocalFrame');
    if (!text(source) || !text(revision)) throw new TypeError('RoadNetwork needs a source and a revision');
    if (geojson?.type !== 'FeatureCollection' || !Array.isArray(geojson.features) || !geojson.features.length) throw new TypeError('Roads must be a GeoJSON FeatureCollection with features');
    this.source = source; this.revision = revision; this.frame = frame; this.terrain = terrain; this.edges = new Map();
    const nodes = new Map();
    for (const f of geojson.features) {
      const id = f?.id, p = f?.properties, c = f?.geometry?.coordinates;
      if (!(text(id) || Number.isInteger(id))) throw new TypeError('Every road needs its own id');
      const key = String(id), bad = (why) => { throw new RangeError(`Road ${key}: ${why}`); };
      if (this.edges.has(key)) bad('duplicate id');
      if (f.geometry?.type !== 'LineString' || !Array.isArray(c) || c.length < 2) bad('must be a LineString with at least 2 points');
      if (!text(p?.from) || !text(p?.to)) bad('needs from and to node ids');
      if (!Number.isFinite(p.speedMps) || p.speedMps <= 0 || p.speedMps > 60) bad('speedMps must be above 0 and at most 60');
      if (p.next !== undefined && !Array.isArray(p.next)) bad('next must be a list of road ids');
      const points = c.map((q) => {
        if (!Array.isArray(q) || q.length < 2) bad('has an invalid coordinate');
        if (q.length > 2 && q[2] !== null && !Number.isFinite(q[2])) bad('has an invalid height');
        return { ...frame.toLocal(q), surveyed: Number.isFinite(q[2]) };
      });
      const at = [0]; for (let i = 1; i < points.length; i++) { const d = Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z); if (d < 1e-3) bad('repeats a point'); at.push(at[i - 1] + d); }
      for (const [n, q] of [[p.from, points[0]], [p.to, points.at(-1)]]) {
        const o = nodes.get(n); if (!o) nodes.set(n, q); else if (Math.hypot(o.x - q.x, o.z - q.z) > nodeToleranceMetres) bad(`node ${n} is in two different places`);
      }
      this.edges.set(key, Object.freeze({ id: key, name: text(p.name) ? p.name : null, from: p.from, to: p.to, speedMps: p.speedMps, next: Object.freeze((p.next ?? []).map(String)), points, at, length: at.at(-1) }));
    }
    for (const e of this.edges.values()) for (const n of e.next) {
      const o = this.edges.get(n); if (!o) throw new RangeError(`Road ${e.id}: next road ${n} does not exist`);
      if (o.from !== e.to) throw new RangeError(`Road ${e.id}: next road ${n} does not start at node ${e.to}`);
    }
  }
  edge(id) { const e = this.edges.get(String(id)); if (!e) throw new RangeError(`Unknown road ${id}`); return e; }
  /** Check a route and return its edges with their distances along it. */
  route(ids) {
    if (!Array.isArray(ids) || !ids.length) throw new TypeError('A route needs at least one road id');
    const edges = ids.map((id) => this.edge(id)); const starts = []; let length = 0;
    edges.forEach((e, i) => { if (i && !edges[i - 1].next.includes(e.id)) throw new RangeError(`No permitted connection from road ${edges[i - 1].id} to road ${e.id}`); starts.push(length); length += e.length; });
    return Object.freeze({ edges, starts, length });
  }
  /** Position at a distance along one road. Heading is radians about Y, 0 facing south (+Z), positive toward east (+X). */
  sample(id, distance) {
    const e = this.edge(id); if (!Number.isFinite(distance)) throw new RangeError('Distance must be finite');
    const s = Math.min(e.length, Math.max(0, distance)); let i = 0; while (i < e.at.length - 2 && s >= e.at[i + 1]) i++;
    const a = e.points[i], b = e.points[i + 1], k = (s - e.at[i]) / (e.at[i + 1] - e.at[i]), x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k;
    const y = a.surveyed && b.surveyed ? a.y + (b.y - a.y) * k : this.terrain?.sample(x, z) ?? null;
    return { x, y, z, heading: Math.atan2(b.x - a.x, b.z - a.z) };
  }
}
