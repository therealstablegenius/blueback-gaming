import { LocalFrame, RoadNetwork, CitySimulation, parsePOWER, sceneEnvironment } from '../src/index.mjs';
import { STREETS, ORIGIN, SOURCE, REVISION, LOOPS } from './synthetic-streets.mjs';
const $ = (id) => document.getElementById(id), g = $('view').getContext('2d');
const roads = new RoadNetwork(STREETS, { frame: new LocalFrame(ORIGIN), source: SOURCE, revision: REVISION });
const sim = new CitySimulation(roads);
LOOPS.forEach((loop, k) => { const route = Array.from({ length: 60 }, () => loop).flat(); for (let i = 0; i < 3; i++) sim.addVehicle({ id: `car-${k}-${i}`, route, startMetres: 20 + i * 40, desiredSpeedMps: 9 + i }); });
const get = async (p) => (await fetch(p)).json(), base = '../samples/nasa-power-kansas-city-20251101';
const [raw, about] = await Promise.all([get(`${base}.json`), get(`${base}.source.json`)]), weather = parsePOWER(raw, about);
let light = 0.5;
function show() {
  const e = sceneEnvironment(weather, weather.startMs + $('hour').value * 3600000), f = (q) => q.value === null ? 'unknown' : `${q.value} ${q.units}`; light = e.artistic.daylight ?? 0.5;
  $('data').replaceChildren(...[[e.label, new Date(e.dataHourMs).toISOString().slice(0, 16).replace('T', ' ') + ' UTC'], ['Temperature', f(e.temperature)], ['Wind', `${f(e.windSpeed)} from ${f(e.windDirection)}`], ['Precipitation', f(e.precipitation)], ['Sunlight', f(e.sunlight)]].flatMap(([a, b]) => { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = a; d.textContent = b; return [t, d]; }));
  $('credit').textContent = `Archived sample retrieved ${about.retrievedAt.slice(0, 10)}. The background shade is ${e.artistic.note.toLowerCase()}. ${e.notice}`;
}
$('hour').addEventListener('input', show); show();
let last = performance.now();
function frame(now) {
  const state = sim.advance(Math.max(0, (now - last) / 1000)); last = now; const l = Math.round(24 + light * 60);
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgb(${l},${l + 8},${l + 16})`; g.fillRect(0, 0, 900, 520); g.translate(450, 260); g.scale(1.25, 1.25);
  g.strokeStyle = '#566676'; g.lineWidth = 12; g.lineCap = 'round'; for (const e of roads.edges.values()) { g.beginPath(); e.points.forEach((p) => g.lineTo(p.x, p.z)); g.stroke(); }
  for (const v of sim.snapshot(state.alpha)) { g.save(); g.translate(v.x - Math.cos(v.heading) * 3, v.z + Math.sin(v.heading) * 3); g.rotate(-v.heading); g.fillStyle = v.id.startsWith('car-0') ? '#ffd24a' : v.id.startsWith('car-1') ? '#5ed0ff' : '#ff8f70'; g.fillRect(-1.6, -3.5, 3.2, 7); g.restore(); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#ffd24a'; g.font = '600 16px system-ui'; g.fillText('SYNTHETIC STREETS', 100, 76); g.fillStyle = '#dfe7ee'; g.font = '13px system-ui'; g.fillText(`Step ${state.tick}   dropped ${state.droppedSeconds.toFixed(2)} s`, 100, 98);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
