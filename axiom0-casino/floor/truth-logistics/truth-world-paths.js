// Truth Logistics — world paths [BUILD-COMPLETED, 2026-12-28].
//
// The fleet sim (truth-fleet.js) runs in route space: a unit is a
// distance along a named interstate route. The living world needs
// that distance as a place. This module builds each fleet route's
// WORLD PATH from the trip system's own frozen geometry
// (kc-trip-routes.js spines — OSRM/OSM centerlines, sampled every
// quarter mile), so a Truth rig drives the same drawn interstate the
// player's Trip routes use. No new geometry is invented.
//
// Coverage, honestly:
//   kc-stl   direct — the measured I-70 corridor spine (250.06 mi,
//            the fleet table's own number).
//   stl-chi  direct — the I-55 tail of the KC->CHI spine.
//   okc-kc   direct — the I-35 spine, reversed.
//   kc-chi   direct — the KC->CHI spine (I-70 + I-55). The fleet
//            table calls this "I-35 / I-80, 509 mi"; no I-80 geometry
//            exists in the world, so the drawn path is the built
//            I-70/I-55 line (553 mi of spine). Fraction mapping
//            absorbs the difference; the naming gap is recorded in
//            the integration report.
//   okc-stl  COMPOSITE via Kansas City (I-35 N + I-70 E). No I-44
//            STL<->OKC geometry exists in the world (i44-route.js is
//            Oklahoma City->Tulsa only) — the same limit the Grand
//            Circuit documents. Rigs visibly pass through KC without
//            stopping, which the sim's arrival bookkeeping never
//            sees (rendering only).
//   okc-chi  COMPOSITE via KC + St. Louis (I-35 N + I-70 E + I-55 N).
//
// Mapping is by FRACTION: the sim's s / route length becomes a
// fraction along the world path's own cumulative length, so sim
// bookkeeping (arrivals, dwell, conservation) is untouched.

import { oneWayRoute } from '../kc-trip-routes.js';
import { ROUTES } from './truth-logistics-data.js';

const havM = (a, b) => {
  const kx = 111320 * Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180), ky = 110540;
  return Math.hypot((b.lon - a.lon) * kx, (b.lat - a.lat) * ky);
};

function buildPath(pts) {
  const clean = [];
  for (const p of pts) { const last = clean[clean.length - 1]; if (!last || last.lat !== p.lat || last.lon !== p.lon) clean.push({ lat: p.lat, lon: p.lon }); }
  const cumM = [0];
  for (let i = 1; i < clean.length; i++) cumM.push(cumM[i - 1] + havM(clean[i - 1], clean[i]));
  return Object.freeze({ pts: Object.freeze(clean), cumM: Object.freeze(cumM), totalM: cumM[cumM.length - 1] });
}

function spineOf(route) { return route.spine.map(({ lat, lon }) => ({ lat, lon })); }

function buildWorldPaths() {
  const kcStl = buildPath(spineOf(oneWayRoute('STL')));
  const chiSpine = oneWayRoute('CHI');
  const kcChi = buildPath(spineOf(chiSpine));
  const stlChiPts = chiSpine.spine.filter((p) => p.mile >= chiSpine.legs[0].miles - 1e-9).map(({ lat, lon }) => ({ lat, lon }));
  const stlChi = buildPath(stlChiPts);
  const okcKc = buildPath(spineOf(oneWayRoute('OKC')).reverse());
  const join = (...paths) => buildPath(paths.flatMap((p) => p.pts));
  return Object.freeze({
    'kc-stl': Object.freeze({ path: kcStl, kind: 'direct', roads: 'I-70' }),
    'stl-chi': Object.freeze({ path: stlChi, kind: 'direct', roads: 'I-55' }),
    'okc-kc': Object.freeze({ path: okcKc, kind: 'direct', roads: 'I-35' }),
    'kc-chi': Object.freeze({ path: kcChi, kind: 'direct', roads: 'I-70 + I-55 (fleet table names I-35 / I-80; no I-80 geometry in the world)' }),
    'okc-stl': Object.freeze({ path: join(okcKc, kcStl), kind: 'composite', roads: 'I-35 N + I-70 E via Kansas City (no I-44 STL-OKC geometry in the world)' }),
    'okc-chi': Object.freeze({ path: join(okcKc, kcStl, stlChi), kind: 'composite', roads: 'I-35 N + I-70 E + I-55 N via Kansas City and St. Louis' }),
  });
}

export const WORLD_PATHS = buildWorldPaths();

/** Point + heading at a fraction along a built path. */
export function pointAt(path, frac) {
  const f = Math.max(0, Math.min(1, frac));
  const target = f * path.totalM, cum = path.cumM, pts = path.pts;
  let lo = 0, hi = cum.length - 1;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < target) lo = mid + 1; else hi = mid; }
  const i = Math.max(1, lo), t = (target - cum[i - 1]) / Math.max(1e-9, cum[i] - cum[i - 1]);
  const a = pts[i - 1], b = pts[i];
  const lat = a.lat + (b.lat - a.lat) * t, lon = a.lon + (b.lon - a.lon) * t;
  const kx = 111320 * Math.cos((lat * Math.PI) / 180), ky = 110540;
  const headingDeg = (Math.atan2((b.lon - a.lon) * kx, (b.lat - a.lat) * ky) * 180) / Math.PI;
  return { lat, lon, headingDeg };
}

/**
 * Where a fleet unit is in the world. routeId + dir come straight
 * from the sim (ROUTES index resolved by the caller); sM is the sim's
 * metres along the fleet route, routeLenM the fleet table's length.
 */
export function unitWorldPosition(routeId, dir, sM, routeLenM) {
  const wp = WORLD_PATHS[routeId];
  if (!wp) return null;
  const frac = routeLenM > 0 ? sM / routeLenM : 0;
  const p = pointAt(wp.path, dir > 0 ? frac : 1 - frac);
  if (dir < 0) p.headingDeg = (p.headingDeg + 180) % 360;
  return p;
}

export const fleetRouteLenM = (routeId) => {
  const r = ROUTES.find((x) => x.id === routeId);
  return r ? r.lengthMi * 1609.344 : 0;
};
