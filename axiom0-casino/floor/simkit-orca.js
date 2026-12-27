// Blueback SimKit — ORCA reciprocal collision avoidance (Simulation
// Standards, charter §5). Ported this cycle from the proven standards-work
// copy (floor/standards/orca-lite.js, Cycle 1: head-on min separation
// 0.706 m, 8-agent antipodal swap all arrive) into the canonical simkit-v2
// tree — one canonical copy per function from here on; the standards-work
// copy is now the duplicate, not the source.
//
// Model of record: RVO2 ORCA (van den Berg et al.) for 2D disc agents on
// the ground plane (x, z). Each agent gets, per neighbour, an ORCA
// half-plane of allowed velocities; a linear program picks the allowed
// velocity closest to the agent's preferred velocity. Under the
// algorithm's assumptions (disc agents, every agent running ORCA, shared
// responsibility) the chosen velocities are collision-free for the time
// horizon tau. Deterministic: neighbours are sorted by id before solving,
// and the solver uses no RNG.
//
// House rules learned in Cycle 1 and kept mandatory for callers:
//  - Snapshot-compute-apply: velocities for a whole crowd must be computed
//    from ONE snapshot, then applied. Sequential in-place updates break
//    reciprocity and measurably degrade separation. `stepCrowd` below is
//    the sanctioned way to advance a crowd; `OrcaAgent.step` is for a
//    single agent against already-moved (or static) neighbours only.
//  - Keep-right tie-break: pure ORCA deadlocks under perfect symmetry
//    (head-on pair parked at the midpoint; 8-agent ring frozen at exactly
//    0.700 m separation — safe, but nobody arrives). computeVelocity
//    biases the optimization target toward the agent's own right by
//    `keepRight` (default 0.1) of the preferred speed. The chosen velocity
//    still comes from ORCA's allowed set, so the collision-free property
//    is untouched — only the tie-breaking changes, the way real sidewalk
//    traffic breaks the tie.
// LP3 fallback (7th cycle, 2026-12-26): when LP2 reports the ORCA
// half-planes infeasible (dense pile-ups), linearProgram3 finds the
// least-penetration velocity per RVO2's third stage — projected lines
// between the failing line and each earlier line, re-solved with LP2 in
// direction-optimization mode. That promotion also fixed LP1's dirOpt
// branch (a cross-product test, dead code until LP3 used it; RVO2 uses
// the dot product). Effect, measured in sim-agents.test.mjs: the
// 32-agent exact-centre pile-up goes from 0.069 m to 0.697 m minimum
// separation (radii sum 0.700 m). Cost: LP3 runs only on infeasible
// steps; the 64x300 timing budget still passes (see test diagnostics).
// Step-refinement behaviour (18th cycle, 2026-12-26, proven in
// sim-orca-refinement.test.mjs via the shared harness): in feasible
// scenarios the crowd step CONVERGES under dt halving — snapshot
// positions ~first order, trajectory minimum separation to the radii
// sum. In the infeasible LP3 pile-up regime, positions and separation
// still converge (minSep rises toward the radii sum, order ~2.1) but
// trajectory INTEGRALS (total path length, mean arrival time) do NOT
// converge on dt in [1/30, 1/120] — finer steps walk farther in the
// least-penetration shuffle. Callers must not budget effort from path
// length or arrival time in dense crowds; positions/separation are
// the dt-stable observables. Pinned by a characterization test there.
// Extension (20th cycle, sim-orca-refinement-ext.test.mjs): the ladder
// extended to dt 1/240 shows the integrals REVERSE direction (path
// length and mean arrival both peak at 1/120) while their moves GROW
// (1.469% / 2.330%) — non-monotonic dt-sensitivity, a property of the
// LP3 regime, not a ladder artifact. Geometry keeps converging
// (minSep 0.699959 m at 1/240, order ~2.2). The budgeting rule stands.
// Scope/honesty: citizens are semi-soul / wake-on-talk; this module moves
// discs on a plane — it is a movement layer only and claims nothing about
// minds or sentience. No sim's citizen step calls it yet: standalone,
// ready to compose (KC3D citizen step is the named first customer, via
// its owners' pass). Neighbour search is the caller's job (radius query);
// solver cost is bounded by the neighbour count the caller passes in.

const EPS = 1e-5;

function det(ax, az, bx, bz) { return ax * bz - az * bx; }

/** One ORCA half-plane: velocities on the left of (point, direction) are allowed. */
function orcaLine(agent, other, tau, dt) {
  const relPx = other.p.x - agent.p.x, relPz = other.p.z - agent.p.z;
  const relVx = agent.v.x - other.v.x, relVz = agent.v.z - other.v.z;
  const R = agent.radius + other.radius;
  const distSq = relPx * relPx + relPz * relPz;
  const line = { point: { x: 0, z: 0 }, direction: { x: 0, z: 0 } };
  let ux, uz;
  if (distSq > R * R) {
    // No collision yet: velocity obstacle truncated by the horizon.
    const wx = relVx - relPx / tau, wz = relVz - relPz / tau;
    const wLenSq = wx * wx + wz * wz;
    const dot1 = wx * relPx + wz * relPz;
    if (dot1 < 0 && dot1 * dot1 > R * R * wLenSq) {
      // Project on the cut-off circle.
      const wLen = Math.sqrt(wLenSq), uwx = wx / wLen, uwz = wz / wLen;
      line.direction = { x: uwz, z: -uwx };
      const s = R / tau - wLen;
      ux = s * uwx; uz = s * uwz;
    } else {
      // Project on the legs of the VO cone.
      const leg = Math.sqrt(distSq - R * R);
      if (det(relPx, relPz, wx, wz) > 0) {
        // Left leg.
        line.direction = {
          x: (relPx * leg - relPz * R) / distSq,
          z: (relPx * R + relPz * leg) / distSq,
        };
      } else {
        // Right leg.
        line.direction = {
          x: -(relPx * leg + relPz * R) / distSq,
          z: -(-relPx * R + relPz * leg) / distSq,
        };
      }
      const dot2 = relVx * line.direction.x + relVz * line.direction.z;
      ux = dot2 * line.direction.x - relVx;
      uz = dot2 * line.direction.z - relVz;
    }
  } else {
    // Already overlapping: separate over one time step.
    const invDt = 1 / dt;
    const wx = relVx - relPx * invDt, wz = relVz - relPz * invDt;
    const wLen = Math.sqrt(wx * wx + wz * wz) || EPS;
    const uwx = wx / wLen, uwz = wz / wLen;
    line.direction = { x: uwz, z: -uwx };
    const s = R * invDt - wLen;
    ux = s * uwx; uz = s * uwz;
  }
  line.point = { x: agent.v.x + 0.5 * ux, z: agent.v.z + 0.5 * uz };
  return line;
}

function linearProgram1(lines, lineNo, radius, optV, dirOpt, result) {
  const line = lines[lineNo];
  const dotProduct = line.point.x * line.direction.x + line.point.z * line.direction.z;
  const discriminant = dotProduct * dotProduct + radius * radius
    - (line.point.x * line.point.x + line.point.z * line.point.z);
  if (discriminant < 0) return false; // Max speed circle fully invalidates this line.
  const sqrtDisc = Math.sqrt(discriminant);
  let tLeft = -dotProduct - sqrtDisc, tRight = -dotProduct + sqrtDisc;
  for (let i = 0; i < lineNo; i++) {
    const denom = det(line.direction.x, line.direction.z, lines[i].direction.x, lines[i].direction.z);
    const numer = det(lines[i].direction.x, lines[i].direction.z,
      line.point.x - lines[i].point.x, line.point.z - lines[i].point.z);
    if (Math.abs(denom) <= EPS) {
      if (numer < 0) return false;
      continue;
    }
    const t = numer / denom;
    if (denom >= 0) tRight = Math.min(tRight, t); else tLeft = Math.max(tLeft, t);
    if (tLeft > tRight) return false;
  }
  if (dirOpt) {
    // Optimize direction: pick the endpoint furthest along optV (RVO2
    // LP1: dot(opt, direction) > 0 -> tRight, else tLeft). This branch
    // was dead code until LP3 called LP2 with dirOpt=true; the previous
    // cross-product test here was wrong and is fixed with LP3.
    if (optV.x * line.direction.x + optV.z * line.direction.z > 0) {
      result.x = line.point.x + tRight * line.direction.x;
      result.z = line.point.z + tRight * line.direction.z;
    } else {
      result.x = line.point.x + tLeft * line.direction.x;
      result.z = line.point.z + tLeft * line.direction.z;
    }
  } else {
    // Optimize closest point to optV.
    const t = line.direction.x * (optV.x - line.point.x) + line.direction.z * (optV.z - line.point.z);
    if (t < tLeft) { result.x = line.point.x + tLeft * line.direction.x; result.z = line.point.z + tLeft * line.direction.z; }
    else if (t > tRight) { result.x = line.point.x + tRight * line.direction.x; result.z = line.point.z + tRight * line.direction.z; }
    else { result.x = line.point.x + t * line.direction.x; result.z = line.point.z + t * line.direction.z; }
  }
  return true;
}

function linearProgram3(lines, numObstLines, beginLine, radius, result) {
  // RVO2 third stage: when LP2 fails the feasible set is empty; find the
  // velocity that violates the constraints the least (least penetration).
  // Projects earlier agent lines onto each failing line in turn, re-solves
  // LP2 in the projected space, and keeps the point of minimum violation
  // for that line. Deterministic: fixed iteration order, no RNG, no alloc
  // beyond the projected line list (bounded by lines.length^2).
  let distance = 0;
  for (let i = beginLine; i < lines.length; i++) {
    const li = lines[i];
    // Penetration of result into li, in this solver's sign convention
    // (LP2 treats det(dir, point-result) > 0 as a violation).
    if (det(li.direction.x, li.direction.z, li.point.x - result.x, li.point.z - result.z) > distance) {
      const projLines = lines.slice(0, numObstLines);
      for (let j = numObstLines; j < i; j++) {
        const lj = lines[j];
        const line = { point: { x: 0, z: 0 }, direction: { x: 0, z: 0 } };
        const d = det(li.direction.x, li.direction.z, lj.direction.x, lj.direction.z);
        if (Math.abs(d) <= EPS) {
          if (li.direction.x * lj.direction.x + li.direction.z * lj.direction.z > 0) continue;
          line.point = { x: 0.5 * (li.point.x + lj.point.x), z: 0.5 * (li.point.z + lj.point.z) };
        } else {
          const s = det(lj.direction.x, lj.direction.z, li.point.x - lj.point.x, li.point.z - lj.point.z) / d;
          line.point = { x: li.point.x + s * li.direction.x, z: li.point.z + s * li.direction.z };
        }
        let dx = lj.direction.x - li.direction.x, dz = lj.direction.z - li.direction.z;
        const len = Math.hypot(dx, dz) || EPS;
        line.direction = { x: dx / len, z: dz / len };
        projLines.push(line);
      }
      const prev = { x: result.x, z: result.z };
      const opt = { x: -li.direction.z, z: li.direction.x };
      if (linearProgram2(projLines, radius, opt, true, result) < projLines.length) {
        result.x = prev.x; result.z = prev.z;
      } else {
        distance = det(li.direction.x, li.direction.z, li.point.x - result.x, li.point.z - result.z);
      }
    }
  }
}

function linearProgram2(lines, radius, optV, dirOpt, result) {
  const optLenSq = optV.x * optV.x + optV.z * optV.z;
  if (dirOpt) { result.x = optV.x * radius; result.z = optV.z * radius; }
  else if (optLenSq > radius * radius) {
    const s = radius / Math.sqrt(optLenSq);
    result.x = optV.x * s; result.z = optV.z * s;
  } else { result.x = optV.x; result.z = optV.z; }
  for (let i = 0; i < lines.length; i++) {
    if (det(lines[i].direction.x, lines[i].direction.z,
        lines[i].point.x - result.x, lines[i].point.z - result.z) > 0) {
      const prev = { x: result.x, z: result.z };
      if (!linearProgram1(lines, i, radius, optV, dirOpt, result)) {
        result.x = prev.x; result.z = prev.z;
        return i;
      }
    }
  }
  return lines.length;
}

/**
 * An ORCA agent. p/v/pref are {x, z}. Neighbours must be sorted by id before
 * the call (determinism rule) — computeVelocity sorts a copy of indices itself.
 */
export class OrcaAgent {
  constructor(id, x, z, radius = 0.35, maxSpeed = 1.4) {
    this.id = id;
    this.p = { x, z };
    this.v = { x: 0, z: 0 };
    this.pref = { x: 0, z: 0 };
    this.radius = radius;
    this.maxSpeed = maxSpeed;
  }

  /**
   * Compute the collision-avoiding velocity closest to this.pref.
   * keepRight (default 0.1): see the header — the pedestrian keep-right
   * convention that breaks pure ORCA's perfect-symmetry deadlock without
   * leaving ORCA's allowed velocity set.
   */
  computeVelocity(neighbors, tau = 2.0, dt = 1 / 30, keepRight = 0.1) {
    const sorted = [...neighbors].sort((a, b) => a.id - b.id);
    const lines = sorted.map((o) => orcaLine(this, o, tau, dt));
    const out = { x: 0, z: 0 };
    let opt = this.pref;
    const sp = Math.hypot(this.pref.x, this.pref.z);
    if (keepRight > 0 && sp > EPS) {
      const s = keepRight * sp / sp; // bias magnitude = keepRight * |pref|, direction = right of travel
      opt = { x: this.pref.x + this.pref.z * s, z: this.pref.z - this.pref.x * s };
    }
    const fail = linearProgram2(lines, this.maxSpeed, opt, false, out);
    if (fail < lines.length) linearProgram3(lines, 0, fail, this.maxSpeed, out);
    return out;
  }

  step(dt, neighbors, tau = 2.0) {
    const nv = this.computeVelocity(neighbors, tau, dt);
    this.v = nv;
    this.p = { x: this.p.x + nv.x * dt, z: this.p.z + nv.z * dt };
    return nv;
  }
}

/**
 * Advance a whole crowd one step the sanctioned way: every agent's new
 * velocity is computed from the same pre-step snapshot, then all positions
 * are applied. Each agent's `pref` must already be set by the caller (the
 * schedule/decision layer owns where a citizen wants to go; this module
 * only owns how they avoid each other getting there).
 * neighborRadius (default 6 m): agents farther apart than this are not
 * passed to each other's solver — at tau = 2 s and walking speeds, agents
 * beyond ~6 m cannot collide inside the horizon.
 * Returns the minimum pairwise separation AFTER the step (a number the
 * caller's harness can assert on), or Infinity for fewer than 2 agents.
 */
export function stepCrowd(agents, dt, { tau = 2.0, neighborRadius = 6, keepRight = 0.1 } = {}) {
  const n = agents.length;
  const newV = new Array(n);
  for (let i = 0; i < n; i++) {
    const a = agents[i];
    const near = [];
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const o = agents[j];
      const dx = o.p.x - a.p.x, dz = o.p.z - a.p.z;
      if (dx * dx + dz * dz < neighborRadius * neighborRadius) near.push(o);
    }
    newV[i] = a.computeVelocity(near, tau, dt, keepRight);
  }
  let minSep = Infinity;
  for (let i = 0; i < n; i++) {
    agents[i].v = newV[i];
    agents[i].p = { x: agents[i].p.x + newV[i].x * dt, z: agents[i].p.z + newV[i].z * dt };
  }
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const d = Math.hypot(agents[i].p.x - agents[j].p.x, agents[i].p.z - agents[j].p.z);
    if (d < minSep) minSep = d;
  }
  return minSep;
}
