// Original GeoTwin synthetic historical-style park-area comparisons; development only.
export function compareToyParkSnapshots(snapshots, selection) {
  // Development-only: this model has no actual-data admission path.
  const areas = ["toy-north", "toy-central", "toy-south"];
  const maxArea = 1000;
  const earliest = 2000, latest = 2025;
  const limit = 12;
  const asOf = "2026-12-28";
  const common = {
    authority: "original-synthetic-history-fixture",
    source: "Blueback GeoTwin original toy park exercise",
    license: "original-fixture-only",
    metric: "toy-park-area",
    unit: "toy-grid-square",
    scale: "fictional-region",
    reportingRule: "toy-explicit-withheld-or-unavailable-v1"
  };
  const allowed = (x, vals) => vals.includes(x);
  function exact(o, keys) {
    if (!o || typeof o !== "object" || Array.isArray(o) ||
        Object.getPrototypeOf(o) !== Object.prototype ||
        Reflect.ownKeys(o).length !== keys.length ||
        !keys.every(k => Object.prototype.hasOwnProperty.call(o, k) &&
          Object.getOwnPropertyDescriptor(o, k)?.get === undefined &&
          Object.getOwnPropertyDescriptor(o, k)?.set === undefined))
      throw new TypeError("invalid schema");
  }
  function year(y) {
    if (!Number.isInteger(y) || y < earliest || y > latest) throw new RangeError("invalid fixture year");
    return y;
  }
  function date(d) {
    if (typeof d !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(d) ||
        !Number.isFinite(Date.parse(d)) || new Date(d).toISOString().slice(0, 10) !== d)
      throw new TypeError("invalid release date");
    return d;
  }
  exact(selection, ["startYear", "endYear"]);
  const start = year(selection.startYear), end = year(selection.endYear);
  if (start >= end || end - start + 1 > limit) throw new RangeError("invalid selection range");
  if (!Array.isArray(snapshots) || snapshots.length > limit) throw new TypeError("invalid snapshot array");
  const parsed = new Map();
  for (const s of snapshots) {
    exact(s, ["year", "snapshotDate", "releaseDate", "provenance", "cells"]);
    const y = year(s.year);
    if (y < start || y > end || parsed.has(y)) throw new RangeError("duplicate or out-of-range snapshot year");
    if (s.snapshotDate !== `${y}-12-31` || date(s.releaseDate) < s.snapshotDate ||
        s.releaseDate > asOf) throw new RangeError("invalid snapshot chronology");
    const p = s.provenance;
    exact(p, [...Object.keys(common), "releaseRevision", "boundaryRevision"]);
    for (const [k, v] of Object.entries(common)) {
      if (p[k] !== v) throw new TypeError("only fixed synthetic provenance allowed");
    }
    if (!allowed(p.releaseRevision, ["toy-release-1", "toy-release-2"]) ||
        !allowed(p.boundaryRevision, ["toy-boundary-1", "toy-boundary-2"]))
      throw new TypeError("unknown synthetic version");
    if (!Array.isArray(s.cells) || s.cells.length > areas.length) throw new TypeError("invalid cell array");
    const cells = new Map();
    for (const c of s.cells) {
      exact(c, ["area", "state", "value"]);
      if (!allowed(c.area, areas) || cells.has(c.area) ||
          !allowed(c.state, ["reported", "unavailable", "withheld"]))
        throw new TypeError("invalid cell identity or state");
      if (c.state === "reported") {
        if (!Number.isInteger(c.value) || c.value < 0 || c.value > maxArea) throw new RangeError("invalid toy park area");
      } else if (c.value !== null) {
        throw new TypeError("unavailable/withheld value must be null");
      }
      cells.set(c.area, c.state === "reported" ? {state: c.state, value: c.value === 0 ? 0 : c.value} : {state: c.state, value: null});
    }
    const stateCounts = {reported: 0, unavailable: 0, withheld: 0};
    let sum = 0;
    for (const a of areas) {
      const c = cells.get(a) ?? {state: "unavailable", value: null};
      stateCounts[c.state]++;
      if (c.state === "reported") sum += c.value;
    }
    const complete = stateCounts.reported === areas.length;
    parsed.set(y, {
      year: y, snapshotDate: s.snapshotDate, releaseDate: s.releaseDate,
      releaseRevision: p.releaseRevision, boundaryRevision: p.boundaryRevision,
      coverage: stateCounts, status: complete ? "complete" : "incomplete",
      total: complete ? sum : null
    });
  }
  const timeline = [];
  for (let y = start; y <= end; y++) {
    timeline.push(parsed.get(y) ?? {
      year: y, snapshotDate: null, releaseDate: null, releaseRevision: null, boundaryRevision: null,
      coverage: {reported: 0, unavailable: areas.length, withheld: 0}, status: "snapshot-missing", total: null
    });
  }
  const baseline = timeline[0], comparison = timeline[timeline.length - 1];
  let hold = null;
  if (baseline.status !== "complete" || comparison.status !== "complete") hold = "missing-or-incomplete-endpoint";
  else if (baseline.boundaryRevision !== comparison.boundaryRevision) hold = "boundary-revision-mismatch";
  else if (baseline.releaseRevision !== comparison.releaseRevision) hold = "release-revision-mismatch";
  const delta = hold === null ? comparison.total - baseline.total : null;
  // Zero baselines are legitimate but cannot produce a percentage change.
  const percentChange = hold === null && baseline.total !== 0
    ? Math.round(delta / baseline.total * 10000) / 100 : null;
  return {
    label: "SYNTHETIC HISTORICAL-STYLE FIXTURE — NOT KC DATA",
    provenance: {...common, reviewAsOf: asOf, accuracy: "not-applicable-fictional-grid",
      playability: "not-mapped-or-verified", expectedCells: areas.length},
    timeline, comparison: {startYear: start, endYear: end, status: hold ?? "comparable-synthetic",
      delta, percentChange}
  };
}
