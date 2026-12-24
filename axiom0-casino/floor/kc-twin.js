/**
 * Kansas City in 3D, opt-in with ?twin=1: steps the map's own traffic at a fixed 60 times a second with smooth drawing
 * in between, and replays the light of one archived day of NASA POWER data. The page does not load this file otherwise.
 * It makes no network requests. Kernel coordinates never enter the scene, so ground heights are the map's own.
 */
import * as THREE from './three.module.js';
import { AD_AT } from './kc-traffic.js';
import { FixedClock, seededRandom } from '../../axiom0-digital-twin/src/clock.mjs';
import { parsePOWER, sceneEnvironment } from '../../axiom0-digital-twin/src/environment.mjs';
import SAMPLE from '../../axiom0-digital-twin/samples/nasa-power-kansas-city-20251101.json' with { type: 'json' };
import ABOUT from '../../axiom0-digital-twin/samples/nasa-power-kansas-city-20251101.source.json' with { type: 'json' };

const JUMP = 12, HOUR = 3600000, turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** Fixed steps for the existing Traffic, drawn part-way between the last two steps. */
export class SteadyTraffic {
  constructor(traffic, { seed = 20251101 } = {}) {
    this.traffic = traffic; this.clock = new FixedClock({ hz: 60, maxCatchUpSteps: 15 }); this.items = [];
    traffic.random = seededRandom(seed); traffic.cars = []; traffic.time = 0;
  }
  update(seconds, me) {
    const T = this.traffic, r = this.clock.advance(seconds); if (!me) return r;
    if (r.steps) {
      let before = null;
      for (let i = 0; i < r.steps; i++) { if (i === r.steps - 1) before = new Map(T.cars.map((c) => [c, { x: c.x, z: c.z, yaw: c.yaw }])); T.update(this.clock.step, me); }
      this.#collect(before);
    }
    this.#draw(r.alpha); return r;
  }
  /** Remember where the last step drew each car, its headlight pool and its banner. */
  #collect(before) {
    const T = this.traffic, slot = new Map(), many = [0, 0]; let n = 0; this.items = [];
    for (const [kind, p] of T.pools) for (let i = 0; i < p.used; i++) slot.set(p.who[i], { p, i, kind });
    const keep = (mesh, i) => { const base = new THREE.Matrix4(); mesh.getMatrixAt(i, base); return { mesh, i, base }; };
    for (const c of T.cars) {
      const s = slot.get(c); if (!s) continue; // no ground under it yet, so it was not drawn
      const parts = [keep(s.p.mesh, s.i), keep(T.beams, n++)]; if (AD_AT[s.kind]) parts.push(keep(T.ads[c.skin], many[c.skin]++));
      const was = before.get(c), go = was ? Math.hypot(c.x - was.x, c.z - was.z) : Infinity;
      this.items.push({ parts, p: s.p, i: s.i, turn: s.p.turns[s.i], roll: c.v * this.clock.step, now: { x: c.x, z: c.z, yaw: c.yaw }, was: go < JUMP ? was : null, y: parts[0].base.elements[13] });
    }
  }
  #draw(alpha) {
    const D = new THREE.Matrix4(), R = new THREE.Matrix4(), B = new THREE.Matrix4(), M = new THREE.Matrix4();
    for (const q of this.items) {
      const { now, was } = q, back = was ? 1 - alpha : 0, x = was ? was.x + (now.x - was.x) * alpha : now.x, z = was ? was.z + (now.z - was.z) * alpha : now.z, y = this.traffic.height(x, z) ?? q.y;
      D.makeTranslation(x, y, z).multiply(R.makeRotationY(was ? -turnTo(was.yaw, now.yaw) * back : 0)).multiply(B.makeTranslation(-now.x, -q.y, -now.z));
      for (const k of q.parts) k.mesh.setMatrixAt(k.i, M.multiplyMatrices(D, k.base));
      q.p.live.setX(q.i, q.turn - q.roll * back / q.p.r);
    }
    for (const k of [this.traffic.beams, ...this.traffic.ads, ...[...this.traffic.pools.values()].map((p) => p.mesh)]) k.instanceMatrix.needsUpdate = true;
    for (const p of this.traffic.pools.values()) p.live.needsUpdate = true;
  }
}

/* Sky looks by computed sun height, using the map's own four looks: night, dusk, golden hour, day. */
const STOPS = [[-12, 3], [-4, 2], [5, 1], [22, 0]], FILL = [0xe4efff, 0xd8dff0, 0x99adc8, 0x7e96bf], GREY = new THREE.Color(0x9aa3ab);
/** An artistic look for one moment. clouds is 0 to 1. */
export function lookAt(env, clouds, times, zenith) {
  const h = env.computed.sunElevation, az = env.computed.sunAzimuth * Math.PI / 180; let i = 0; while (i < STOPS.length - 2 && h > STOPS[i + 1][0]) i++;
  const [lo, a] = STOPS[i], [hi, b] = STOPS[i + 1], k = Math.min(1, Math.max(0, (h - lo) / (hi - lo))), num = (n) => times[a][n] + (times[b][n] - times[a][n]) * k, mix = (p, q) => new THREE.Color(p).lerp(new THREE.Color(q), k);
  const night = num(6), dull = (c) => c.lerp(GREY.clone().multiplyScalar(1 - night * 0.9), clouds * 0.7), el = Math.max(8, h) * Math.PI / 180;
  return { sky: dull(mix(times[a][1], times[b][1])), zenith: dull(mix(zenith[a], zenith[b])), light: mix(times[a][2], times[b][2]), power: num(3) * (1 - clouds * 0.7), hemi: mix(FILL[a], FILL[b]), fill: num(4), at: [Math.sin(az) * Math.cos(el) * 1000, Math.sin(el) * 1000, -Math.cos(az) * Math.cos(el) * 1000], night };
}
/** 0 to 1 from archived sunlight; null when the record cannot say. */
export const cloudsFrom = (env) => env.artistic.clearness === null ? null : Math.min(1, Math.max(0, (0.75 - env.artistic.clearness) / 0.6));

const el = (tag, text = '', style = {}) => { const n = document.createElement(tag); n.textContent = text; Object.assign(n.style, style); return n; };
const say = (q, places, unit) => q.value === null ? 'unknown' : `${q.value.toFixed(places)} ${unit}`;

/** Start on the 3D map. */
export function start({ traffic, scene, sun, hemi, night, times, zenith, gradient, low, still }) {
  const steady = new SteadyTraffic(traffic), weather = parsePOWER(SAMPLE, { url: ABOUT.url, retrievedAt: ABOUT.retrievedAt });
  let at = weather.startMs + 18 * HOUR, on = true, playing = false, clouds = null, painted = '', sky = null, lastText = 0;
  const box = el('section', '', { marginTop: '8px', padding: '8px 10px', borderRadius: '8px', background: 'rgba(8,14,22,.82)', color: '#eef3f7', fontSize: '12.5px', lineHeight: '1.4' }); box.id = 'twin'; box.setAttribute('aria-label', 'Day replay');
  const day = new Date(weather.startMs).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' });
  const title = el('strong', `Historical NASA POWER data: ${day}`), when = el('div'), facts = el('div'), row = el('div', '', { display: 'flex', gap: '8px', alignItems: 'center', margin: '4px 0' }), play = el('button', 'Play day', { minHeight: '44px', whiteSpace: 'nowrap' }), slide = el('input', '', { flex: '1', minWidth: '0', height: '44px' });
  const note = el('small', 'Light is artistic and the sun position is computed. Not affiliated with or endorsed by NASA.', { display: 'block', opacity: '.85' });
  slide.type = 'range'; slide.min = 0; slide.max = 95; slide.step = 1; slide.setAttribute('aria-label', 'Time of the replayed day'); play.type = 'button'; row.append(play, slide); box.append(title, when, facts, row, note); document.getElementById('say').after(box);
  const text = (env) => {
    const zone = (timeZone, o) => new Date(at).toLocaleTimeString('en-US', { timeZone, hour: 'numeric', minute: '2-digit', ...o }), utc = zone('UTC', { hourCycle: 'h23', hour: '2-digit' });
    when.textContent = on ? `${utc} UTC, ${zone('America/Chicago', { timeZoneName: 'short' })} in Kansas City` : 'Replay is off. The map is using its normal light.';
    facts.textContent = on ? `${say(env.temperature, 1, '°C')}, wind ${say(env.windSpeed, 1, 'm/s')} from ${say(env.windDirection, 0, '°').replace(' °', '°')}, precipitation ${say(env.precipitation, 2, 'mm/hour')}, sunlight ${say(env.sunlight, 0, 'Wh/m²')}` : '';
    play.textContent = playing ? 'Pause' : 'Play day'; slide.value = Math.round((at - weather.startMs) / 900000); slide.setAttribute('aria-valuetext', `${utc} UTC`);
  };
  const paint = (dt) => {
    const env = sceneEnvironment(weather, at), want = cloudsFrom(env) ?? 0; clouds = clouds === null || still || !playing ? want : clouds + (want - clouds) * Math.min(1, dt * 1.5);
    const key = `${Math.round(env.computed.sunElevation * 2)}|${Math.round(env.computed.sunAzimuth)}|${Math.round(clouds * 20)}`;
    if (key !== painted) {
      painted = key; const L = lookAt(env, clouds, times, zenith); if (low) scene.background.copy(L.sky); else { const old = sky; scene.background = sky = gradient(L.sky, L.zenith); old?.dispose(); }
      scene.fog.color.copy(L.sky); sun.color.copy(L.light); sun.intensity = L.power; hemi.color.copy(L.hemi); hemi.intensity = L.fill; sun.userData.at = L.at; night.value = L.night;
    }
    return env;
  };
  const show = () => { on = true; painted = ''; clouds = null; text(paint(0)); };
  play.addEventListener('click', () => { playing = !(playing && on); if (playing && at >= weather.endMs - 1) at = weather.startMs; if (!on) show(); text(sceneEnvironment(weather, at)); });
  slide.addEventListener('input', () => { playing = false; at = weather.startMs + slide.value * 900000; show(); });
  show();
  return {
    steady, weather,
    /** seconds is the real frame time, not the page's capped one. */
    frame(seconds, me, now) { if (on && playing) { at = Math.min(weather.endMs - 1, at + Math.min(seconds, 0.5) * HOUR / 4); if (at >= weather.endMs - 1) playing = false; const env = paint(seconds); if (now - lastText > 250 || !playing) { lastText = now; text(env); } } if (traffic.group.visible) steady.update(Math.max(0, seconds), me); },
    /** The time-of-day control takes over again. */
    stopReplay() { if (!on) return; on = playing = false; text(sceneEnvironment(weather, at)); sky?.dispose(); sky = null; },
    get replay() { return { on, playing, at }; },
  };
}
