import { FixedClock } from './clock.mjs';

const number = (v, name, min, max) => { if (!Number.isFinite(v) || v < min || v > max) throw new RangeError(`${name} must be from ${min} to ${max}`); return v; };

/** Vehicles following supplied routes at a fixed step. Same inputs in the same order give the same result. */
export class CitySimulation {
  constructor(roads, { hz = 60, scenarioEpochMs = 0, maxCatchUpSteps = 15 } = {}) {
    if (!roads?.route || !roads?.sample) throw new TypeError('CitySimulation needs a RoadNetwork');
    if (!Number.isFinite(scenarioEpochMs)) throw new RangeError('scenarioEpochMs must be finite');
    this.roads = roads; this.clock = new FixedClock({ hz, maxCatchUpSteps }); this.scenarioEpochMs = scenarioEpochMs; this.vehicles = new Map();
  }
  get timeMs() { return this.scenarioEpochMs + this.clock.tick / this.clock.hz * 1000; }

  addVehicle({ id, route, startMetres = 0, speedMps = 0, desiredSpeedMps = 60, accelMps2 = 2, brakeMps2 = 4, lengthMetres = 4.6, minGapMetres = 2 } = {}) {
    if (typeof id !== 'string' || !id) throw new TypeError('A vehicle needs an id'); if (this.vehicles.has(id)) throw new RangeError(`Vehicle ${id} already exists`);
    const path = this.roads.route(route);
    const v = { id, path, s: number(startMetres, 'startMetres', 0, path.length), v: number(speedMps, 'speedMps', 0, 60), want: number(desiredSpeedMps, 'desiredSpeedMps', 0, 60), accel: number(accelMps2, 'accelMps2', 0.1, 10), brake: number(brakeMps2, 'brakeMps2', 0.1, 12), length: number(lengthMetres, 'lengthMetres', 0.5, 40), minGap: number(minGapMetres, 'minGapMetres', 0, 50) };
    v.prev = v.s; this.#place(v);
    for (const o of this.vehicles.values()) if (o.edge === v.edge && Math.abs(o.along - v.along) < (o.length + v.length) / 2) throw new RangeError(`Vehicle ${id} would overlap ${o.id}`);
    this.vehicles.set(id, v); return this;
  }
  removeVehicle(id) { return this.vehicles.delete(id); }

  advance(seconds) {
    const r = this.clock.advance(seconds); for (let i = 0; i < r.steps; i++) this.#step(this.clock.step);
    return { ...r, timeMs: this.timeMs };
  }

  #place(v) { let i = v.path.edges.length - 1; while (i > 0 && v.s < v.path.starts[i]) i--; v.leg = i; v.edge = v.path.edges[i].id; v.along = v.s - v.path.starts[i]; }

  #step(dt) {
    const all = [...this.vehicles.values()], byEdge = new Map();
    for (const v of all) (byEdge.get(v.edge) ?? byEdge.set(v.edge, []).get(v.edge)).push(v);
    // Speeds are all chosen from the same starting state, then everyone moves.
    const next = all.map((v) => {
      const { edges, starts, length } = v.path, stopIn = (gap, end = 0) => { const g = gap + end * end / (2 * v.brake); return g <= 0 ? 0 : v.brake * (Math.sqrt(dt * dt + 2 * g / v.brake) - dt); };
      let limit = Math.min(v.want, edges[v.leg].speedMps, stopIn(length - v.s));
      for (let i = v.leg; i < edges.length && starts[i] - v.s < 200; i++) {
        if (i > v.leg) limit = Math.min(limit, stopIn(starts[i] - v.s, edges[i].speedMps));
        let lead = null; for (const o of byEdge.get(edges[i].id) ?? []) if (o !== v && (i > v.leg || o.along > v.along) && (!lead || o.along < lead.along)) lead = o;
        if (lead) { limit = Math.min(limit, stopIn(starts[i] + lead.along - v.s - (lead.length + v.length) / 2 - v.minGap + lead.v ** 2 / (2 * lead.brake))); break; }
      }
      return Math.max(0, v.v + Math.max(-v.brake * dt, Math.min(v.accel * dt, limit - v.v)));
    });
    all.forEach((v, i) => { v.prev = v.s; v.v = next[i]; v.s = Math.min(v.path.length, v.s + v.v * dt); if (v.s >= v.path.length) v.v = 0; this.#place(v); });
  }

  /** Vehicle poses, interpolated along each route between the last two steps. */
  snapshot(alpha = 1) {
    number(alpha, 'alpha', 0, 1);
    return [...this.vehicles.values()].map((v) => {
      const s = v.prev + (v.s - v.prev) * alpha, { edges, starts } = v.path; let i = edges.length - 1; while (i > 0 && s < starts[i]) i--;
      return { id: v.id, road: edges[i].id, distance: s, speedMps: v.v, ...this.roads.sample(edges[i].id, s - starts[i]) };
    });
  }
}
