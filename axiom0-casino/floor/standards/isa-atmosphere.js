/**
 * isa-atmosphere.js — ISO 2533 / U.S. Standard Atmosphere 1976, shared module.
 *
 * Charter §6: the jet kernel (aerospace-core.js) already samples a standard
 * atmosphere. This module is the small, table-verified, dependency-free copy
 * for the sims that do not carry the kernel — first customer is the
 * helicopter's density-altitude gap (see simulation-baseline-audit.md).
 * One atmosphere for the whole line: no sim grows a private density formula.
 *
 * Model: geopotential altitude layers of ISO 2533 —
 *   0–11 km  lapse −6.5 K/km · 11–20 km isothermal 216.65 K · 20–32 km +1.0 K/km
 * Validated in test/standards.test.mjs against published ISA table values
 * (0 / 5,000 / 11,000 / 20,000 m) within ±0.8 %.
 */

export const ISA_CONST = Object.freeze({
  T0: 288.15,        // K, sea level
  P0: 101325,        // Pa
  RHO0: 1.225,       // kg/m^3
  G: 9.80665,        // m/s^2
  R: 287.05287,      // J/(kg·K), dry air
  GAMMA: 1.4,
  RE: 6356766,       // m, earth radius for geopotential conversion
});

const LAYERS = [
  // { base geopotential km, base T (K), lapse (K/km) } — base pressures chained.
  { hKm: 0,  T: 288.15, lapse: -6.5 },
  { hKm: 11, T: 216.65, lapse: 0 },
  { hKm: 20, T: 216.65, lapse: 1.0 },
  { hKm: 32, T: 228.65, lapse: 2.8 },
];

// Base pressure at each layer base, chained from sea level (computed once).
const BASE_P = (() => {
  const { G, R } = ISA_CONST;
  const out = [ISA_CONST.P0];
  for (let i = 1; i < LAYERS.length; i++) {
    const prev = LAYERS[i - 1], dh = (LAYERS[i].hKm - prev.hKm) * 1000;
    if (prev.lapse === 0) out.push(out[i - 1] * Math.exp(-G * dh / (R * prev.T)));
    else out.push(out[i - 1] * Math.pow(LAYERS[i].T / prev.T, -G / (prev.lapse / 1000 * R)));
  }
  return out;
})();

/** Geometric altitude (m) → geopotential altitude (m). */
export function geopotential(altM) {
  const { RE } = ISA_CONST;
  return RE * altM / (RE + altM);
}

/**
 * Sample the standard atmosphere at GEOPOTENTIAL altitude hM (m, clamped
 * 0–32 km) — the altitude the standard itself is defined in, and the one its
 * published tables use. Callers holding geometric altitude convert with
 * geopotential() first (at 20 km the difference is ~63 m and ~1 % of pressure:
 * measured in cycle 1, and the reason this signature is explicit).
 * Returns { T (K), p (Pa), rho (kg/m^3), a (speed of sound, m/s) }.
 */
export function sampleAtmosphere(hM) {
  const { G, R, GAMMA } = ISA_CONST;
  const h = Math.max(0, Math.min(32000, hM));
  const hKm = h / 1000;
  let li = 0;
  for (let i = LAYERS.length - 1; i >= 0; i--) if (hKm >= LAYERS[i].hKm) { li = i; break; }
  const L = LAYERS[li], dh = h - L.hKm * 1000;
  const T = L.T + L.lapse / 1000 * dh;
  let p;
  if (L.lapse === 0) p = BASE_P[li] * Math.exp(-G * dh / (R * L.T));
  else p = BASE_P[li] * Math.pow(T / L.T, -G / (L.lapse / 1000 * R));
  const rho = p / (R * T);
  return { T, p, rho, a: Math.sqrt(GAMMA * R * T) };
}

/** Density altitude (geopotential m): the ISA altitude whose density equals rho. Bisection, 40 fixed iterations. */
export function densityAltitude(rho) {
  let lo = 0, hi = 32000;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (sampleAtmosphere(mid).rho > rho) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}
