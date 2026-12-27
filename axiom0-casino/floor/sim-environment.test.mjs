// Simulation Standards cycle 2026-12-26 (4th) — atmosphere / ocean (charter §6).
// Queue item 1: density + weather as explicit seeded environment data with
// paired calm-vs-coupled tests, a shared table-verified ISA module, and the
// JONSWAP/PM spectrum as model of record for wave height. Before this cycle
// SimKit had NO density model and NO ocean model (audit: Atmosphere/ocean 1);
// flight's wind/gust was qualitative only. simkit-environment.js is one
// seeded service — ISA atmosphere + gust wind + spectral sea — and this
// battery proves its numbers against published referents: the ISA table
// (p, rho within +/-0.8% at 0/5k/11k/20k m), the PM peak frequency, the
// JONSWAP peak ratio = gamma, Hs(U10) vs the published ~2.14 m, built-sea
// variance vs m0, plus paired calm-vs-coupled wind/density tests and full
// determinism (sample-stream hash x3). Classroom models only: ISA is a
// standard atmosphere, not weather; the spectra are published deep-water
// forms, not a river state; no sim reads the module yet (ready to compose).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as env from './simkit-environment.js';
import * as replay from './simkit-replay.js';

// Published ISA table (geopotential altitude): T (K), p (Pa), rho (kg/m^3).
const ISA_TABLE = [
  [0, 288.15, 101325, 1.2250],
  [5000, 255.68, 54019, 0.73643],
  [11000, 216.65, 22632, 0.36392],
  [20000, 216.65, 5474.9, 0.088035],
];

test('ISA sea level: exact stated constants and sound speed 340.3 m/s', () => {
  const s = env.sampleAtmosphere(0);
  assert.equal(s.T, 288.15); assert.equal(s.p, 101325);
  assert.ok(Math.abs(s.rho - 1.225) / 1.225 < 1e-6, `rho ${s.rho}`); // p/(R*T) with the stated R lands 1.5e-8 off 1.225
  assert.ok(Math.abs(s.a - 340.3) < 0.5, `sound speed ${s.a.toFixed(2)} vs 340.3`);
});

test('ISA table: p and rho within +/-0.8% of published values at 4 altitudes', (t) => {
  for (const [h, T, p, rho] of ISA_TABLE) {
    const s = env.sampleAtmosphere(h);
    const ep = Math.abs(s.p - p) / p, er = Math.abs(s.rho - rho) / rho;
    t.diagnostic(`ISA ${h} m: p err ${(ep * 100).toFixed(3)}%, rho err ${(er * 100).toFixed(3)}%, T ${s.T.toFixed(2)} vs ${T}`);
    assert.ok(Math.abs(s.T - T) < 0.6, `T at ${h}: ${s.T} vs ${T}`);
    assert.ok(ep <= 0.008, `p at ${h}: err ${(ep * 100).toFixed(3)}% > 0.8%`);
    assert.ok(er <= 0.008, `rho at ${h}: err ${(er * 100).toFixed(3)}% > 0.8%`);
  }
});

test('density: strictly decreasing with altitude; densityAltitude inverts sampleAtmosphere', () => {
  let prev = Infinity;
  for (let h = 0; h <= 20000; h += 1000) {
    const { rho } = env.sampleAtmosphere(h);
    assert.ok(rho < prev, `rho not decreasing at ${h} m`);
    prev = rho;
  }
  for (const h of [0, 1500, 3000, 8000, 15000]) {
    const da = env.densityAltitude(env.sampleAtmosphere(h).rho);
    assert.ok(Math.abs(da - h) < 5, `densityAltitude(sample(${h})) = ${da.toFixed(1)}`);
  }
});

test('geopotential: conversion is explicit — ~63 m below geometric at 20 km', () => {
  const gp = env.geopotential(20000);
  assert.ok(Math.abs((20000 - gp) - 63) < 3, `20 km geometric -> ${gp.toFixed(1)} geopotential`);
  assert.equal(env.geopotential(0), 0);
});

test('PM spectrum: peak sits at the published fp and Hs(U10) matches ~2.14 m', (t) => {
  const U = 10, fp = env.pmPeakHz(U);
  let fBest = 0, vBest = -1;
  for (let f = 0.02; f <= 1; f += 0.001) { const v = env.pmSpectrum(f, U); if (v > vBest) { vBest = v; fBest = f; } }
  t.diagnostic(`PM: fp published ${fp.toFixed(4)} Hz, numeric peak ${fBest.toFixed(4)} Hz`);
  assert.ok(Math.abs(fBest - fp) / fp < 0.02, `peak ${fBest} vs fp ${fp}`);
  const hs = env.significantHeight((f) => env.pmSpectrum(f, U));
  t.diagnostic(`PM: Hs(U10) ${hs.toFixed(3)} m vs published ~2.14 m`);
  assert.ok(Math.abs(hs - 2.14) / 2.14 < 0.05, `Hs ${hs.toFixed(3)} vs 2.14 (5% band)`);
});

test('JONSWAP: peak ratio over PM at fp equals gamma within 1%', () => {
  const U = 10, fp = env.pmPeakHz(U);
  const ratio = env.jonswapSpectrum(fp, U, 3.3) / env.pmSpectrum(fp, U);
  assert.ok(Math.abs(ratio - 3.3) / 3.3 < 0.01, `ratio ${ratio.toFixed(4)} vs gamma 3.3`);
  // away from the peak the enhancement decays toward 1
  const tail = env.jonswapSpectrum(fp * 3, U, 3.3) / env.pmSpectrum(fp * 3, U);
  assert.ok(tail > 0.99 && tail < 1.05, `tail ratio ${tail.toFixed(4)} should be ~1`);
});

test('built sea: variance of eta matches the component band variance within 20%', (t) => {
  const U = 10;
  const sea = env.buildSea((f) => env.jonswapSpectrum(f, U), { seed: 4 });
  const m0 = env.moment0((f) => env.jonswapSpectrum(f, U));
  // Variance referent: the component band's own sum of amp^2/2 (the band
  // fp/3..4*fp in fact carries 99.7% of the full m0 — measured). Sampling
  // must be a 2-D grid: a diagonal (x,t) lattice aliases against the
  // component set and reads ~0.78x low (measured in this cycle — a sampling
  // artifact, not a sea defect).
  const bandVar = sea.components.reduce((a, c) => a + c.amp * c.amp / 2, 0);
  const xs = [];
  for (let xi = 0; xi < 64; xi++) for (let ti = 0; ti < 64; ti++) xs.push(sea.eta(xi * 37.3, ti * 2.93));
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const variance = xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length;
  t.diagnostic(`sea: grid sample variance ${variance.toFixed(4)} vs band variance ${bandVar.toFixed(4)}; band/full m0 ratio ${(bandVar / m0).toFixed(3)}`);
  assert.ok(Math.abs(variance - bandVar) / bandVar < 0.15, `variance ${variance.toFixed(4)} vs band ${bandVar.toFixed(4)}`);
  assert.ok(Math.abs(variance - m0) / m0 < 0.15, `variance ${variance.toFixed(4)} vs full m0 ${m0.toFixed(4)}`);
});

test('paired calm vs coupled — wind: gust 0 is exactly constant; gust varies in its stated band about the same mean', (t) => {
  const calm = env.createEnvironment({ seed: 3, windSpeed: 8, gust: 0 });
  const coupled = env.createEnvironment({ seed: 3, windSpeed: 8, gust: 0.6 });
  for (let i = 0; i < 600; i++) assert.equal(calm.sample(i / 60).windSpeed, 8);
  // one full gust period is 2*pi/0.7 s; sample 10 periods for the mean
  const period = 2 * Math.PI / 0.7, xs = [];
  for (let i = 0; i < 6000; i++) xs.push(coupled.sample((i / 5999) * 10 * period).windSpeed);
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const lo = Math.min(...xs), hi = Math.max(...xs);
  t.diagnostic(`gust: mean ${mean.toFixed(3)} vs 8, range [${lo.toFixed(3)}, ${hi.toFixed(3)}] vs stated [5.6, 10.4]`);
  assert.ok(Math.abs(mean - 8) / 8 < 0.02, `gust mean ${mean.toFixed(3)} vs 8`);
  assert.ok(lo >= 5.6 - 1e-9 && hi <= 10.4 + 1e-9, `gust range [${lo}, ${hi}] outside stated band`);
  assert.ok(hi - lo > 4, 'gust coupling must measurably move the wind');
});

test('paired calm vs coupled — density: sigma at 3,000 m is the ISA ratio and density altitude reads back', () => {
  const e = env.createEnvironment({ seed: 1 });
  const sl = e.sample(0, 0), alt = e.sample(0, 3000);
  const isaRatio = env.sampleAtmosphere(env.geopotential(3000)).rho / env.ISA_CONST.RHO0;
  assert.ok(Math.abs(alt.sigma - isaRatio) < 1e-12, `sigma ${alt.sigma} vs ISA ratio ${isaRatio}`);
  assert.ok(alt.sigma < 0.75 && Math.abs(sl.sigma - 1) < 1e-6, `sigma SL ${sl.sigma}, 3000 m ${alt.sigma.toFixed(4)}`);
  assert.ok(Math.abs(alt.densityAltM - env.geopotential(3000)) < 5, `densityAlt ${alt.densityAltM.toFixed(1)}`);
});

test('determinism: sample-stream hash identical x3; different seed changes the sea, never the ISA', () => {
  const run = (seed) => {
    const e = env.createEnvironment({ seed, windSpeed: 9, gust: 0.5, seaWind: 11 });
    const stream = [];
    for (let i = 0; i < 600; i++) {
      const s = e.sample(i / 60, 1200);
      stream.push({ windSpeed: s.windSpeed, rho: s.rho, eta: e.waveHeight(i * 0.8, i / 60) });
    }
    return replay.stateHash(stream);
  };
  const h = run(7);
  assert.equal(run(7), h); assert.equal(run(7), h);
  assert.notEqual(run(8), h, 'different seed must give a different sea/gust stream');
  const a = env.createEnvironment({ seed: 1 }), b = env.createEnvironment({ seed: 99 });
  assert.equal(a.sample(0, 5000).rho, b.sample(0, 5000).rho, 'ISA is seed-independent');
  assert.ok(Object.isFrozen(a.model));
});

test('timing budget: 600 environment samples + wave heights under 50 ms', () => {
  const e = env.createEnvironment({ seed: 2, windSpeed: 9, gust: 0.5, seaWind: 11 });
  const t0 = performance.now();
  let acc = 0;
  for (let i = 0; i < 600; i++) { acc += e.sample(i / 60, 800).windSpeed + e.waveHeight(i * 0.5, i / 60); }
  const ms = performance.now() - t0;
  assert.ok(Number.isFinite(acc));
  assert.ok(ms < 50, `600 samples took ${ms.toFixed(2)} ms`);
});
