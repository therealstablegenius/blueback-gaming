// Offline candidate qualifier; no requests, polling, or gameplay wiring.
const DAY = 86400000;
const ENDPOINT = "https://apps.glerl.noaa.gov/erddap/tabledap/glerlIce.json";
const SOURCE = "NOAA GLERL glerlIce";
const SCOPE = "Lake Michigan (whole lake)";
function dateAtMidnight(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}T00:00:00Z$/.test(s)) return null;
  const n = Date.parse(s);
  return Number.isFinite(n) && new Date(n).toISOString() === s.replace("Z", ".000Z") ? n : null;
}
function reviewDate(asOf) {
  return typeof asOf === "string" ? dateAtMidnight(asOf + "T00:00:00Z") : null;
}
function utcDate(n) { return new Date(n).toISOString().slice(0, 10); }
function same(a, b) { return Array.isArray(a) && a.length === b.length && b.every((v,i) => a[i] === v); }
function result(status, reason, detail = {}) {
  return Object.freeze({ source: SOURCE, scope: SCOPE, sourceClass: "daily-derived-analysis",
    status, reason, live: false, activation: "blocked", navigationUse: false, ...detail });
}
// Explicit UTC date, never uses a player's clock/location or accepts user-selected scope.
export function lakeMichiganIceReviewUrl(asOf) {
  const end = reviewDate(asOf);
  if (end === null || end < 2 * DAY || end > Date.parse("9999-12-31T00:00:00Z")) return null;
  return ENDPOINT + "?time,Michigan&time%3E=" + utcDate(end - 2 * DAY) +
    "T00:00:00Z&time%3C=" + asOf + "T00:00:00Z";
}
// Header conventions based on NOAA ERDDAP documentation; exact response unverified.
// Midnight UTC is a conservative provisional daily-label contract, NOT sensor time.
export function qualifyLakeMichiganIce(payload, asOf) {
  const end = reviewDate(asOf);
  if (end === null || !lakeMichiganIceReviewUrl(asOf)) return result("unavailable", "invalid-review-date");
  const t = payload?.table;
  if (!t || !same(t.columnNames, ["time", "Michigan"]) ||
      !same(t.columnUnits, ["UTC", "percent"]) ||
      !Array.isArray(t.columnTypes) || t.columnTypes.length !== 2 ||
      t.columnTypes[0] !== "String" || !["float", "double", "int"].includes(t.columnTypes[1])) {
    return result("unavailable", "unverified-schema");
  }
  if (!Array.isArray(t.rows) || t.rows.length === 0 || t.rows.length > 3)
    return result("unavailable", "invalid-row-count");
  const dates = new Set();
  let latest = null;
  for (const row of t.rows) {
    if (!Array.isArray(row) || row.length !== 2) return result("unavailable", "invalid-row");
    const date = dateAtMidnight(row[0]);
    if (date === null || date > end || date < end - 2 * DAY) return result("unavailable", "invalid-analysis-date");
    if (dates.has(date)) return result("unavailable", "duplicate-date");
    dates.add(date);
    const value = row[1];
    // null is documented ERDDAP missing data; never convert it to zero.
    if (value !== null && (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100 ||
        (t.columnTypes[1] === "int" && !Number.isInteger(value))))
      return result("unavailable", "invalid-percent");
    if (!latest || date > latest.date) latest = {date, value};
  }
  const ageDays = (end - latest.date) / DAY;
  const detail = {analysisDateUtc: utcDate(latest.date), ageCalendarDays: ageDays};
  if (latest.value === null) return result("unavailable", "latest-value-missing", detail);
  if (ageDays > 1) return result("stale", "analysis-older-than-one-utc-day", detail);
  return result("candidate", "within-provisional-review-window", {...detail, icePercent: latest.value});
}
