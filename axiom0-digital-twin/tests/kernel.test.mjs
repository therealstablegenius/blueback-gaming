import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { WGS84, LocalFrame, geodeticToECEF, ecefToGeodetic, terrainGrid, FixedClock, seededRandom, RoadNetwork, CitySimulation, parsePOWER, powerURL, fetchPOWER, sceneEnvironment, solarPosition, applyVehicleTransforms, gameFrame } from '../src/index.mjs';
import { createHost } from '../src/worker.mjs';
import { STREETS, ORIGIN, LOOPS } from '../examples/synthetic-streets.mjs';

const near = (a, b, tol, what = '') => assert.ok(Math.abs(a - b) <= tol, `${what} ${a} vs ${b} (tolerance ${tol})`);
const frame = new LocalFrame(ORIGIN), meta = { frame, source: 'Synthetic', revision: 't1' };
const line = (id, from, to, coordinates, extra = {}) => ({ type: 'Feature', id, properties: { from, to, speedMps: 13, ...extra }, geometry: { type: 'LineString', coordinates } });
const fc = (...features) => ({ type: 'FeatureCollection', features }), clone = (o) => JSON.parse(JSON.stringify(o));
const [LON, LAT] = ORIGIN, long = line('m', 'a', 'b', [[LON, LAT, 0], [LON + 0.02, LAT, 0]]);
const raw = JSON.parse(readFileSync(new URL('../samples/nasa-power-kansas-city-20251101.json', import.meta.url)));
const about = JSON.parse(readFileSync(new URL('../samples/nasa-power-kansas-city-20251101.source.json', import.meta.url)));

test('GEO-01 WGS84 constants, known ECEF points, local axes and round trips', () => {
  assert.equal(WGS84.a, 6378137); near(WGS84.b, 6356752.314245, 1e-6); near(WGS84.e2, 0.00669437999014, 1e-14);
  geodeticToECEF([0, 0, 0]).forEach((v, i) => near(v, [WGS84.a, 0, 0][i], 1e-8)); geodeticToECEF([90, 0, 10]).forEach((v, i) => near(v, [0, WGS84.a + 10, 0][i], 1e-8)); geodeticToECEF([0, 90, 0]).forEach((v, i) => near(v, [0, 0, WGS84.b][i], 1e-8));
  const e = frame.toLocal([LON + 0.001, LAT, 0]), n = frame.toLocal([LON, LAT + 0.001, 0]), u = frame.toLocal([LON, LAT, 25]);
  assert.ok(e.x > 80 && Math.abs(e.z) < 0.01, 'east is +X'); assert.ok(n.z < -100 && Math.abs(n.x) < 1e-6, 'north is -Z'); near(u.y, 25, 1e-8, 'up is +Y');
  for (const p of [[LON, LAT, 0], [LON + 0.3, LAT - 0.3, 412.5], [-94.784, 39.4, 200]]) { const q = frame.toGeodetic(frame.toLocal(p)); near(q[0], p[0], 1e-11); near(q[1], p[1], 1e-11); near(q[2], p[2], 1e-6); }
  ecefToGeodetic(geodeticToECEF([12, 89.9, 5])).forEach((v, i) => near(v, [12, 89.9, 5][i], 1e-6));
});

test('GEO-02 unknown height stays unknown; there is no default ground', () => {
  assert.equal(frame.toLocal([LON, LAT]).y, null); assert.equal(frame.toLocal([LON, LAT, null]).y, null);
  assert.throws(() => new LocalFrame([LON, LAT]), TypeError); assert.throws(() => geodeticToECEF([LON, LAT]), RangeError); assert.throws(() => frame.toGeodetic({ x: 0, y: null, z: 0 }), RangeError);
  const g = { units: 'LOCAL_ENU_METERS', originX: 0, originZ: 0, spacing: 10, columns: 3, rows: 2, values: [0, 10, -999, 20, 30, 40], noData: -999 }, t = terrainGrid(g);
  assert.equal(t.sample(5, 5), 15); assert.equal(t.sample(10, 0), 10); assert.equal(t.sample(20, 10), 40); assert.equal(t.sample(15, 5), null, 'missing corner'); assert.equal(t.sample(-0.1, 0), null); assert.equal(t.sample(20.1, 0), null);
  assert.throws(() => terrainGrid({ ...g, units: 'NAVD88' }), TypeError); assert.throws(() => terrainGrid({ ...g, values: [1] }), RangeError);
  const flat = new RoadNetwork(fc(line('r', 'a', 'b', [[LON, LAT], [LON + 0.001, LAT]])), meta); assert.equal(flat.sample('r', 5).y, null);
  const over = new RoadNetwork(fc(line('r', 'a', 'b', [[LON, LAT], [LON + 0.001, LAT]])), { ...meta, terrain: terrainGrid({ ...g, originZ: -5, columns: 2, values: [7, 7, 7, 7] }) }); assert.equal(over.sample('r', 5).y, 7); assert.equal(over.sample('r', 50).y, null);
});

test('MAP-01 source and revision are required, and bad roads or connections are rejected', () => {
  const ok = new RoadNetwork(STREETS, meta); assert.equal(ok.source, 'Synthetic'); assert.equal(ok.edge('ab').name, null, 'no invented names'); for (const l of LOOPS) ok.route([...l, l[0]]);
  assert.throws(() => new RoadNetwork(STREETS, { frame, revision: '1' }), /source/); assert.throws(() => new RoadNetwork(STREETS, { frame, source: 'x' }), /revision/);
  assert.throws(() => ok.route(['ab', 'cf']), /No permitted connection/); assert.throws(() => ok.route(['be', 'eb']), /No permitted connection/, 'a shared node is not permission'); assert.throws(() => ok.route(['zz']), /Unknown/); assert.throws(() => ok.route([]));
  const a = [LON, LAT, 0], b = [LON + 0.001, LAT, 0], c = [LON + 0.002, LAT, 0], bad = (why, ...f) => assert.throws(() => new RoadNetwork(fc(...f), meta), why);
  bad(/duplicate/, line('r', 'a', 'b', [a, b]), line('r', 'b', 'c', [b, c])); bad(/own id/, line(undefined, 'a', 'b', [a, b])); bad(/from and to/, line('r', '', 'b', [a, b])); bad(/speedMps/, line('r', 'a', 'b', [a, b], { speedMps: undefined }));
  bad(/does not exist/, line('r', 'a', 'b', [a, b], { next: ['q'] })); bad(/does not start at/, line('r', 'a', 'b', [a, b], { next: ['q'] }), line('q', 'c', 'a', [c, a])); bad(/two different places/, line('r', 'a', 'b', [a, b]), line('q', 'b', 'c', [c, a]));
  bad(/at least 2/, line('r', 'a', 'b', [a])); bad(/height/, line('r', 'a', 'b', [a, [LON, LAT + 1, 'x']])); bad(/repeats/, line('r', 'a', 'b', [a, a])); bad(RangeError, line('r', 'a', 'b', [a, [200, 0]]));
});

const scene = () => { const s = new CitySimulation(new RoadNetwork(STREETS, meta), { hz: 60, scenarioEpochMs: Date.UTC(2025, 10, 1) }); LOOPS.forEach((l, k) => { for (let i = 0; i < 3; i++) s.addVehicle({ id: `${k}-${i}`, route: Array(12).fill(l).flat(), startMetres: 10 + i * 35, desiredSpeedMps: 8 + i * 2 }); }); return s; };
test('SIM-01 the same result at 15, 30, 60, 120 and 144 frames a second, and with uneven frames', () => {
  const run = (frames) => { const s = scene(); let r; for (const dt of frames) r = s.advance(dt); assert.equal(r.droppedSeconds, 0); return { r, state: s.snapshot(1), smooth: s.snapshot(r.alpha) }; };
  const want = run(Array(1800).fill(1 / 60)); assert.equal(want.r.tick, 1800); assert.equal(want.r.timeMs, Date.UTC(2025, 10, 1) + 30000); assert.ok(want.state.every((v) => v.distance > 100), 'vehicles moved');
  for (const fps of [15, 30, 120, 144]) { const got = run(Array(30 * fps).fill(1 / fps)); assert.equal(got.r.tick, 1800); assert.deepEqual(got.state, want.state, `${fps} fps`); got.smooth.forEach((v, i) => near(v.distance, want.smooth[i].distance, 1e-6)); }
  const rnd = seededRandom(7), uneven = []; let t = 0; while (t < 29.8) { const d = 0.004 + rnd() * 0.08; uneven.push(d); t += d; } uneven.push(30 - t); assert.deepEqual(run(uneven).state, want.state, 'uneven frames');
  const a = scene(), b = scene(); assert.deepEqual([a.advance(0.1), a.snapshot(0.5)], [b.advance(0.1), b.snapshot(0.5)]);
  const one = scene(); one.advance(1 / 60); one.advance(1 / 60); const [p, m, q] = [0, 0.5, 1].map((k) => one.snapshot(k)[0].distance); near(m, (p + q) / 2, 1e-12, 'halfway'); assert.ok(q > p);
});

test('SIM-02 inputs are checked, catch-up is bounded and dropped time is reported', () => {
  const s = scene(); for (const v of [-1, NaN, Infinity, '1', undefined]) assert.throws(() => s.advance(v), RangeError);
  const r = s.advance(10); assert.equal(r.steps, 15); near(r.dropped, 9.75, 1e-9); assert.equal(s.clock.tick, 15); const n = s.advance(1 / 60); assert.equal(n.steps, 1); assert.equal(n.dropped, 0); near(n.droppedSeconds, 9.75, 1e-9);
  for (const o of [{ hz: 0 }, { hz: NaN }, { maxCatchUpSteps: 0 }, { maxCatchUpSteps: 1.5 }]) assert.throws(() => new FixedClock(o), RangeError);
  assert.throws(() => new CitySimulation(null), TypeError); assert.throws(() => s.snapshot(2), RangeError); const v = { id: 'new', route: ['ab'], startMetres: 200 };
  assert.throws(() => s.addVehicle({ ...v, id: '0-0' }), /already/); assert.throws(() => s.addVehicle({ ...v, id: '' }), TypeError); assert.throws(() => s.addVehicle({ ...v, route: ['ab', 'cf'] }), RangeError); assert.throws(() => s.addVehicle({ ...v, startMetres: 1e6 }), RangeError); assert.throws(() => s.addVehicle({ ...v, desiredSpeedMps: -1 }), RangeError); assert.throws(() => scene().addVehicle({ ...v, startMetres: 11 }), /overlap/);
});

test('TRA-01 two cars on the same road keep their spacing for 40 seconds and stop at the end', () => {
  const s = new CitySimulation(new RoadNetwork(fc(long), meta)); s.addVehicle({ id: 'slow', route: ['m'], startMetres: 40, desiredSpeedMps: 5 }).addVehicle({ id: 'fast', route: ['m'], startMetres: 10, speedMps: 13, desiredSpeedMps: 13 });
  let least = Infinity; for (let i = 0; i < 2400; i++) { s.advance(1 / 60); const [a, b] = s.snapshot(1); least = Math.min(least, a.distance - b.distance - 4.6); }
  const [slow, fast] = s.snapshot(1); assert.ok(least >= 2 - 1e-6, `closest bumper gap ${least}`); assert.ok(slow.distance > 200); near(fast.speedMps, 5, 0.2, 'the follower matches the car ahead'); console.log(`TRA-01 closest bumper gap in 40 s: ${least.toFixed(3)} m`);
  s.vehicles.get('slow').want = 0; for (let i = 0; i < 1200; i++) s.advance(1 / 60); const [p, q] = s.snapshot(1); assert.equal(q.speedMps < 0.01, true); assert.ok(p.distance - q.distance - 4.6 >= 2 - 1e-6, 'stops behind a stopped car');
  const e = new CitySimulation(new RoadNetwork(fc(long), meta)); e.addVehicle({ id: 'x', route: ['m'] }); let top = 0; for (let i = 0; i < 60 * 180; i++) { e.advance(1 / 60); top = Math.max(top, e.snapshot(1)[0].speedMps); } assert.ok(top <= 13 + 1e-9, 'obeys the road speed'); const end = e.snapshot(1)[0]; near(end.distance, e.roads.edge('m').length, 0.2, 'stops at the end'); assert.ok(end.speedMps < 0.05);
});

test('ENV-01 archived NASA POWER sample: provenance, UTC hours, units and values', async () => {
  const bytes = readFileSync(new URL('../samples/nasa-power-kansas-city-20251101.json', import.meta.url)); assert.equal(createHash('sha256').update(bytes).digest('hex'), about.sha256); assert.match(about.url, /^https:\/\/power\.larc\.nasa\.gov\/api\/temporal\/hourly\/point\?/);
  const w = parsePOWER(raw, about); assert.equal(w.hours.length, 24); assert.deepEqual(w.warnings, []); assert.equal(w.startMs, Date.UTC(2025, 10, 1)); assert.equal(w.retrievedAt, '2026-12-24T02:06:59Z');
  const e = sceneEnvironment(w, Date.UTC(2025, 10, 1, 18, 30)); assert.equal(e.dataHourMs, Date.UTC(2025, 10, 1, 18)); assert.equal(e.label, 'Historical NASA POWER data');
  assert.deepEqual([e.temperature, e.windSpeed, e.windDirection, e.precipitation, e.sunlight].map((q) => [q.value, q.units]), [[9.65, 'C'], [5.34, 'm/s'], [315.7, 'Degrees'], [0.02, 'mm/hour'], [297.88, 'Wh/m^2']]); assert.match(e.artistic.note, /not measured/);
  const u = new URL(powerURL({ start: '20251101' })); assert.equal(u.searchParams.get('time-standard'), 'UTC'); assert.equal(u.searchParams.get('start'), '20251101');
  let calls = 0; const got = await fetchPOWER({ start: '20251101', fetchImpl: async (q) => { calls++; assert.equal(q, u.href); return { ok: true, json: async () => raw }; } }); for (let i = 0; i < 100; i++) sceneEnvironment(got, got.startMs + i * 60000); assert.equal(calls, 1, 'no request per frame');
  await assert.rejects(fetchPOWER({ start: '20251101', fetchImpl: async () => ({ ok: false, status: 503 }) }), /503/);
});

test('ENV-02 missing, stale, implausible and wrongly labelled readings stay unknown', () => {
  const r = clone(raw), p = r.properties.parameter; p.T2M['2025110118'] = -999; p.WS10M['2025110118'] = -4; p.WD10M['2025110118'] = 'north'; delete p.PRECTOTCORR['2025110118']; p.ALLSKY_SFC_SW_DWN['2025110118'] = 9999; const e = sceneEnvironment(parsePOWER(r), Date.UTC(2025, 10, 1, 18));
  for (const k of ['temperature', 'windSpeed', 'windDirection', 'precipitation', 'sunlight']) assert.equal(e[k].value, null, k); assert.equal(e.artistic.daylight, null); assert.equal(e.artistic.clearness, null);
  const w = parsePOWER(raw); for (const t of [w.startMs - 1, w.endMs]) { const o = sceneEnvironment(w, t); assert.equal(o.known, false); assert.equal(o.temperature.value, null); assert.equal(o.dataHourMs, null); }
  const f = clone(raw); f.parameters.T2M.units = 'F'; const q = parsePOWER(f); assert.ok(q.hours.every((h) => h.temperature === null)); assert.match(q.warnings[0], /T2M units are F/);
  const l = clone(raw); l.header.time_standard = 'LST'; assert.throws(() => parsePOWER(l), /UTC/); assert.throws(() => parsePOWER({}), TypeError); assert.throws(() => powerURL({ start: '20250230' }), RangeError); assert.throws(() => powerURL({ start: '20251102', end: '20251101' }), RangeError); assert.throws(() => sceneEnvironment(w, NaN), RangeError);
});

const mesh = () => ({ visible: true, at: null, position: { set(...a) { this.owner.at = a; } }, rotation: { y: 0 } }), make = () => { const m = mesh(); m.position.owner = m; return m; };
test('REN-01 vehicles with unknown height are hidden unless preview is asked for', () => {
  const s = new CitySimulation(new RoadNetwork(fc(line('u', 'a', 'b', [[LON, LAT], [LON + 0.01, LAT]]), line('k', 'c', 'd', [[LON, LAT + 0.01, 9], [LON + 0.01, LAT + 0.01, 9]])), meta)); s.addVehicle({ id: 'unknown', route: ['u'] }).addVehicle({ id: 'known', route: ['k'] });
  const m = new Map([['unknown', make()], ['known', make()]]), snap = s.snapshot(1); assert.deepEqual(applyVehicleTransforms(snap, m), { shown: 1, hidden: 1 });
  assert.equal(m.get('unknown').visible, false); assert.equal(m.get('unknown').at, null, 'not moved to a made-up ground'); assert.equal(m.get('known').visible, true); near(m.get('known').rotation.y, Math.PI / 2, 0.01, 'eastbound');
  assert.deepEqual(applyVehicleTransforms(snap, Object.fromEntries(m), { preview: true, previewHeight: 3 }), { shown: 2, hidden: 0 }); assert.equal(m.get('unknown').at[1], 3); assert.equal(m.get('unknown').visible, true);
});

test('SUN-01 computed sun height agrees with US Naval Observatory times for the sample day', () => {
  const at = (h, m) => solarPosition(Date.UTC(2025, 10, 1, h, m), LON, LAT); // USNO rounds to the minute; the sun moves about 0.2 degrees a minute
  near(at(12, 46).elevation, -0.833, 0.25, 'sunrise'); near(at(23, 17).elevation, -0.833, 0.25, 'sunset'); near(at(12, 19).elevation, -6, 0.25, 'dawn'); near(at(23, 45).elevation, -6, 0.25, 'dusk'); near(at(18, 2).azimuth, 180, 0.4, 'transit');
});

test('ALN-01 game map conversion round trips, and heights stay null without a geoid value', async () => {
  const { makeGeodesic } = await import('./game-projection.mjs'), geo = makeGeodesic({ lat: 39.1068, lon: -94.5558 }), N = -32.535, f = new LocalFrame([-94.5558, 39.1068, 225 + N]), c = gameFrame(geo, f, { geoidUndulation: N });
  const o = c.gameToKernel({ x: 0, y: 0, z: 0 }); for (const k of 'xyz') near(o[k], 0, 1e-6); assert.equal(c.verticalDatum, 'UNVERIFIED');
  for (const p of [{ x: 100, y: 12, z: -250 }, { x: -19000, y: 60, z: 31000 }, { x: 18000, y: 5, z: -32000 }]) { const q = c.kernelToGame(c.gameToKernel(p)); for (const k of 'xyz') near(q[k], p[k], 1e-5, k); }
  assert.equal(gameFrame(geo, f).gameToKernel({ x: 1, y: 2, z: 3 }).y, null); assert.equal(c.gameToKernel({ x: 1, z: 3 }).y, null);
});

test('WRK-01 the worker host runs the same simulation', () => {
  const h = createHost(); assert.equal(h({ type: 'advance', seconds: 1 }).type, 'error'); assert.equal(h({ type: 'init', roads: STREETS, origin: ORIGIN, source: 'Synthetic', revision: 't1' }).type, 'ready');
  const s = new CitySimulation(new RoadNetwork(STREETS, meta)), v = { id: 'x', route: ['ab', 'bc'] }; s.addVehicle(v); h({ type: 'add', vehicle: v }); const a = s.advance(0.2); assert.deepEqual(h({ type: 'advance', seconds: 0.2 }).vehicles, s.snapshot(a.alpha)); assert.equal(h({ type: 'add', vehicle: v }).type, 'error');
});
