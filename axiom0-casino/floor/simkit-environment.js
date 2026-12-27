// Blueback SimKit — shared environment service (Simulation Standards, charter §6).
// One seeded environment for the whole SimKit line: ISA atmosphere (density,
// pressure, temperature), seeded wind/gust, and a JONSWAP / Pierson-Moskowitz
// spectral sea. Before this module the line had three disconnected
// environments — flight's qualitative wind/gust coupling, no density model
// anywhere in SimKit, and no ocean model at all (audit: Atmosphere/ocean 1).
//
// Models of record (stated, not gestured):
//   Atmosphere: ISO 2533 / U.S. Standard Atmosphere 1976 layers in
//     GEOPOTENTIAL altitude (0-11 km lapse -6.5 K/km, 11-20 km isothermal
//     216.65 K, 20-32 km +1.0 K/km). Published table values are the
//     referent; the battery checks p and rho within +/-0.8% at
//     0 / 5,000 / 11,000 / 20,000 m. Callers holding geometric altitude
//     convert with geopotential() first (at 20 km the difference is ~63 m
//     and ~1% of pressure — measured in the standards-work cycle 1).
//   Sea: PM spectrum S(f) with peak fp = 0.877*g/(2*pi*U19.5); JONSWAP is PM
//     times gamma^r(f) peak enhancement (gamma = 3.3 default). Significant
//     height Hs = 4*sqrt(m0). Component seas are built deterministically
//     from the replay harness's seeded PRNG: same seed, same sea.
//   Wind: mean speed with a sinusoidal gust factor whose phase is seeded
//     (never Math.random), advancing at the same 0.7 rad/s the flight core
//     uses, so an environment sampled at time t agrees with itself across
//     runs and across sims.
// Classroom models only: ISA is a published standard atmosphere, not a
// weather forecast; the sea spectra are the published deep-water forms,
// not a local river state; no NRLMSISE-00 or ITTC claim is made.
// Magnetic field (21st cycle, 2026-12-26): the KC declination is now a
// WMM2025-PINNED CONSTANT (KC_MAGNETIC below) — the model evaluated once
// at build time at the KC site point, not a coefficient evaluation in
// the runtime. Full WMM coefficient evaluation stays design-guide
// (charter §6); the pinned constant plus its stated secular variation
// is the (a)-class part, and it supersedes the charter Part 2 §6
// placeholder estimate (which read ≈ −0.5°…−1° — wrong sign; the
// evaluated value is EAST, +1.038°).
// House kernel rules (charter §8, in spirit): the sea's components are
// preallocated at construction; sample()/waveHeight() allocate nothing
// beyond their small return object and all loops have fixed bounds.
import { seededRandom, seededPhase } from './simkit-replay.js';

export const ISA_CONST = Object.freeze({
  T0: 288.15, P0: 101325, RHO0: 1.225,
  G: 9.80665, R: 287.05287, GAMMA: 1.4, RE: 6356766,
});

const LAYERS = [
  { hKm: 0, T: 288.15, lapse: -6.5 },
  { hKm: 11, T: 216.65, lapse: 0 },
  { hKm: 20, T: 216.65, lapse: 1.0 },
  { hKm: 32, T: 228.65, lapse: 2.8 },
];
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

/** Geometric altitude (m) -> geopotential altitude (m). */
export function geopotential(altM) { return ISA_CONST.RE * altM / (ISA_CONST.RE + altM); }

/** ISA sample at GEOPOTENTIAL altitude hM (m, clamped 0-32 km): { T, p, rho, a }. */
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

/** Density altitude (geopotential m) for a density: bisection, 40 fixed iterations. */
export function densityAltitude(rho) {
  let lo = 0, hi = 32000;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (sampleAtmosphere(mid).rho > rho) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

export const G = ISA_CONST.G;

// ---------------------------------------------------------------------------
// WMM-pinned KC magnetic declination (Simulation Standards, 21st cycle).
// Model of record: World Magnetic Model 2025 (WMM2025, NCEI/BGS, epoch
// 2025.0, valid 2025.0–2030.0, degree/order 12), evaluated at build time
// with pygeomag (bundled WMM2025.COF, header epoch 2025.0 / 11-13-2024)
// at the KC site point — the City Hall anchor the line's maps use
// (39.0997, −94.5786, ground level). Cross-checks at pin time: the
// independent WMMHR2025 evaluation at the same point reads +0.20° higher
// (crustal field the degree-12 model does not carry — WMM2025 is the
// model of record, the difference is inside the stated band); the
// published city-level figure for Nov 2026 (≈1.0° E, ≈4′/yr westward)
// agrees. Stated uncertainty band ±0.5° (NOAA's typical declination
// accuracy, 30 arc-minutes) — the constant is honest at city scale, and
// the spatial check in the battery shows why: declination varies
// ~0.35° over ±0.5° of longitude around the site, ~0.01° over ±0.5° of
// latitude, and <0.003° over the flight envelope's 0–3,000 m of
// altitude, so ONE constant serves the whole KC operating area.
// Secular variation is the model's own linear rate at the site,
// −0.065°/yr (westward), measured from the 2026.0→2027.0 evaluations.
// This is a pinned constant, NOT a WMM implementation: no spherical-
// harmonic evaluation ships in this runtime (charter §6, design-guide).
export const KC_MAGNETIC = Object.freeze({
  model: 'WMM2025', epoch: 2025.0, validFrom: 2025.0, validTo: 2030.0,
  latDeg: 39.0997, lonDeg: -94.5786, altKm: 0,
  pinnedAtDecimalYear: 2026.99, // 2026-12-26, this cycle's build date
  declinationDeg: 1.038, // + = east (magnetic north east of true north)
  secularVariationDegPerYear: -0.065,
  uncertaintyDeg: 0.5,
});

/** KC declination (deg, +east) at a decimal year inside the WMM2025
 *  validity window [2025.0, 2030.0); throws outside it — no silent
 *  extrapolation past the model's stated life. Linear in the pinned
 *  secular variation, exactly the model's own time dependence form. */
export function kcDeclinationDeg(decimalYear) {
  if (!Number.isFinite(decimalYear) || decimalYear < KC_MAGNETIC.validFrom || decimalYear >= KC_MAGNETIC.validTo) {
    throw new RangeError(`kcDeclinationDeg: year ${decimalYear} outside WMM2025 validity [${KC_MAGNETIC.validFrom}, ${KC_MAGNETIC.validTo})`);
  }
  return KC_MAGNETIC.declinationDeg + KC_MAGNETIC.secularVariationDegPerYear * (decimalYear - KC_MAGNETIC.pinnedAtDecimalYear);
}

const norm360 = (d) => ((d % 360) + 360) % 360;
/** True heading (deg) -> magnetic heading (deg) for a declination (deg, +east):
 *  magnetic = true − declination. Normalized to [0, 360). */
export function trueToMagneticDeg(trueDeg, declinationDeg) { return norm360(trueDeg - declinationDeg); }
/** Magnetic heading (deg) -> true heading (deg): true = magnetic + declination. */
export function magneticToTrueDeg(magneticDeg, declinationDeg) { return norm360(magneticDeg + declinationDeg); }
/** KC helpers at a decimal year (default: the pin date). */
export function kcTrueToMagneticDeg(trueDeg, decimalYear = KC_MAGNETIC.pinnedAtDecimalYear) { return trueToMagneticDeg(trueDeg, kcDeclinationDeg(decimalYear)); }
export function kcMagneticToTrueDeg(magneticDeg, decimalYear = KC_MAGNETIC.pinnedAtDecimalYear) { return magneticToTrueDeg(magneticDeg, kcDeclinationDeg(decimalYear)); }

/** Pierson-Moskowitz peak frequency (Hz) for wind U (m/s at 19.5 m). */
export function pmPeakHz(U) { return 0.877 * G / (2 * Math.PI * U); }

/** Pierson-Moskowitz spectrum S(f), m^2/Hz. */
export function pmSpectrum(f, U) {
  if (f <= 0 || U <= 0) return 0;
  const fp = pmPeakHz(U), alpha = 0.0081;
  return alpha * G * G / Math.pow(2 * Math.PI, 4) / Math.pow(f, 5)
    * Math.exp(-1.25 * Math.pow(fp / f, 4));
}

/** JONSWAP spectrum S(f), m^2/Hz; gamma = peak enhancement (default 3.3). */
export function jonswapSpectrum(f, U, gamma = 3.3) {
  if (f <= 0 || U <= 0) return 0;
  const fp = pmPeakHz(U);
  const sigma = f <= fp ? 0.07 : 0.09;
  const r = Math.exp(-Math.pow(f - fp, 2) / (2 * sigma * sigma * fp * fp));
  return pmSpectrum(f, U) * Math.pow(gamma, r);
}

/** Zeroth spectral moment m0 by trapezoid integration (fixed 4096 steps). */
export function moment0(spectrumFn, fLo = 0.02, fHi = 2.5, n = 4096) {
  let s = 0;
  const df = (fHi - fLo) / n;
  for (let i = 0; i <= n; i++) {
    const f = fLo + i * df, w = (i === 0 || i === n) ? 0.5 : 1;
    s += w * spectrumFn(f);
  }
  return s * df;
}

/** Significant wave height Hs = 4*sqrt(m0). */
export function significantHeight(spectrumFn) { return 4 * Math.sqrt(moment0(spectrumFn)); }

/**
 * Deterministic component sea from a spectrum: { eta(x, t), components, fp }.
 * Component phases draw from seededRandom(seed) in fixed order.
 */
export function buildSea(spectrumFn, { seed = 1, components = 64 } = {}) {
  let fp = 0.1, best = -1;
  for (let f = 0.02; f <= 2.0; f += 0.005) { const v = spectrumFn(f); if (v > best) { best = v; fp = f; } }
  const rng = seededRandom(seed);
  const fLo = fp / 3, fHi = fp * 4;
  const comps = [];
  for (let i = 0; i < components; i++) {
    const f = fLo * Math.pow(fHi / fLo, (i + 0.5) / components);
    const fA = fLo * Math.pow(fHi / fLo, i / components), fB = fLo * Math.pow(fHi / fLo, (i + 1) / components);
    const df = fB - fA, omega = 2 * Math.PI * f;
    comps.push({ f, omega, k: omega * omega / G, amp: Math.sqrt(2 * spectrumFn(f) * df), phase: rng() * 2 * Math.PI });
  }
  const eta = (x, t) => {
    let s = 0;
    for (let i = 0; i < comps.length; i++) { const c = comps[i]; s += c.amp * Math.cos(c.k * x - c.omega * t + c.phase); }
    return s;
  };
  return { eta, components: comps, fp };
}

/**
 * One seeded environment service. spec (frozen onto the instance):
 *   seed, windDir (rad), windSpeed (mean m/s), gust (0..1 fraction),
 *   seaWind (U19.5 for the spectra; defaults to windSpeed), gamma,
 *   seaComponents. sample(t, altGeomM) returns the full stated state at
 *   that instant; waveHeight(x, t) samples the spectral sea. Everything is
 *   a pure function of (spec, t) — no hidden mutable state — so any sim
 *   reading the same environment at the same t gets the same numbers.
 */
export function createEnvironment(spec = {}) {
  const model = Object.freeze({
    seed: spec.seed ?? 1,
    windDir: Number.isFinite(spec.windDir) ? spec.windDir : 0,
    windSpeed: Number.isFinite(spec.windSpeed) ? Math.max(0, spec.windSpeed) : 0,
    gust: Number.isFinite(spec.gust) ? Math.max(0, Math.min(1, spec.gust)) : 0,
    seaWind: Number.isFinite(spec.seaWind) ? Math.max(0, spec.seaWind) : (Number.isFinite(spec.windSpeed) ? Math.max(0, spec.windSpeed) : 0),
    gamma: Number.isFinite(spec.gamma) ? spec.gamma : 3.3,
    seaComponents: Number.isFinite(spec.seaComponents) ? Math.max(1, Math.trunc(spec.seaComponents)) : 64,
  });
  const gustPhase0 = seededPhase(model.seed);
  const spectrum = (f) => jonswapSpectrum(f, model.seaWind, model.gamma);
  const sea = model.seaWind > 0 ? buildSea(spectrum, { seed: model.seed, components: model.seaComponents }) : null;
  const hs = model.seaWind > 0 ? significantHeight(spectrum) : 0;
  function sample(t, altGeomM = 0) {
    const hGeo = geopotential(Math.max(0, altGeomM));
    const atmo = sampleAtmosphere(hGeo);
    const gustFactor = 1 + model.gust * 0.5 * Math.sin(gustPhase0 + t * 0.7);
    return {
      t, rho: atmo.rho, p: atmo.p, T: atmo.T, a: atmo.a,
      sigma: atmo.rho / ISA_CONST.RHO0,
      // In a standard atmosphere the density altitude of the sampled density
      // IS hGeo by definition (densityAltitude() inverts sampleAtmosphere to
      // within its 5 m test tolerance) — no 40-iteration bisection per sample.
      densityAltM: hGeo,
      windDir: model.windDir,
      windSpeed: model.windSpeed * gustFactor,
      gustFactor,
      hs,
    };
  }
  function waveHeight(x, t) { return sea ? sea.eta(x, t) : 0; }
  return Object.freeze({ model, sample, waveHeight, spectrum, sea, hs });
}
