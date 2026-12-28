// Original data, no actual observations or geography.
export function toyParkSnapshot(year, values, overrides = {}) {
  const cells = values.map((value, i) => ({
    area: ["toy-north", "toy-central", "toy-south"][i],
    state: value === null ? "unavailable" : value === "withheld" ? "withheld" : "reported",
    value: typeof value === "number" ? value : null
  }));
  return {
    year, snapshotDate: `${year}-12-31`, releaseDate: `${year + 1}-01-15`,
    provenance: {
      authority: "original-synthetic-history-fixture",
      source: "Blueback GeoTwin original toy park exercise",
      license: "original-fixture-only",
      metric: "toy-park-area", unit: "toy-grid-square", scale: "fictional-region",
      reportingRule: "toy-explicit-withheld-or-unavailable-v1",
      releaseRevision: "toy-release-1", boundaryRevision: "toy-boundary-1"
    }, cells, ...overrides
  };
}
