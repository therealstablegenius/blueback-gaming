// Blueback isolated research experiment, not imported by any game or Worker.
// Normalized manual USDM area-percent record; NOT a verified raw REST decoder.
export const USDM_SCOPE = "29095"; // Jackson County, Missouri, not Kansas City metro
export const USDM_SOURCE = "USDM county cumulative area percent";
export const USDM_ATTRIBUTION = "The U.S. Drought Monitor is jointly produced by the National Drought Mitigation Center at the University of Nebraska-Lincoln, the U.S. Department of Agriculture, the National Oceanic and Atmospheric Administration and NASA. Data courtesy of NDMC, via https://droughtmonitor.unl.edu.";
const DAY = 86400000;
const keys = ["none", "d0", "d1", "d2", "d3", "d4"];
// Date-only contract: source cutoff and Eastern calendar review date.
// No invented observation time, no UTC midnight masquerading as a measurement.
function dateDay(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const t = Date.parse(s + "T00:00:00Z");
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === s ? t : null;
}
function fail(reason) {
  return { status: "unavailable", reason, scope: USDM_SCOPE, classification: "weekly analyzed assessment", live: false, gameplay: false };
}
function basisPoints(v) {
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > 100) return null;
  const n = Math.round(v * 100);
  return Math.abs(v * 100 - n) <= 1e-7 ? n : null;
}
export function qualifyCountyAssessment(row, asOfEasternDate) {
  if (!row || typeof row !== "object" || Array.isArray(row)) return fail("record");
  if (row.scope !== USDM_SCOPE || row.source !== USDM_SOURCE) return fail("scope-or-source");
  if (row.format !== "traditional-cumulative" || row.unit !== "percent-of-area") return fail("format-or-unit");
  if (row.evidence !== "synthetic-fixture" && row.evidence !== "manual-reviewed") return fail("evidence");
  const cutoff = dateDay(row.mapDate);
  const reviewed = dateDay(row.reviewedOn);
  const asOf = dateDay(asOfEasternDate);
  if (cutoff === null || reviewed === null || asOf === null || new Date(cutoff).getUTCDay() !== 2) return fail("calendar");
  // Thursday releases are usual; conservatively require Fri or later for date-only evidence.
  // Holiday changes require human validation, not an inferred timestamp.
  if (reviewed < cutoff + 3 * DAY || reviewed > asOf || cutoff > asOf) return fail("chronology");
  const ageDays = (asOf - cutoff) / DAY;
  // A missing next weekly release is stale by the following Friday.
  if (ageDays > 9) return { ...fail("stale-weekly-assessment"), mapDate: row.mapDate, ageDays };
  const v = row.percent;
  if (!v || typeof v !== "object" || Array.isArray(v) ||
      Object.keys(v).length !== keys.length || !keys.every(k => Object.prototype.hasOwnProperty.call(v, k))) return fail("categories");
  const bp = keys.map(k => basisPoints(v[k]));
  if (bp.some(x => x === null)) return fail("percent-range-or-precision");
  const [none, d0, d1, d2, d3, d4] = bp;
  // At most 0.01 percentage-point rounding discrepancy in two independently rounded fields.
  if (Math.abs(none + d0 - 10000) > 1 || d0 < d1 || d1 < d2 || d2 < d3 || d3 < d4) return fail("cumulative-invariant");
  return {
    status: row.evidence === "synthetic-fixture" ? "fixture-only" : "manual-review-only",
    scope: USDM_SCOPE, classification: "weekly analyzed assessment", evidence: row.evidence,
    mapDate: row.mapDate, reviewedOn: row.reviewedOn, ageDays,
    droughtAreaPercent: d1 / 100, abnormallyDryOnlyPercent: (d0 - d1) / 100,
    severeOrWorseAreaPercent: d2 / 100,
    extremeOrWorseAreaPercent: d3 / 100,
    exceptionalAreaPercent: d4 / 100,
    attribution: USDM_ATTRIBUTION, live: false, gameplay: false
  };
}
