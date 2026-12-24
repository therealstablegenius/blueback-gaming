/* KC SKY — every Blueback game runs on real Kansas City time and weather.
 *  Time: the clock in America/Chicago. Day and night follow the real sunrise and sunset for Kansas City
 *  (Open-Meteo daily), so when it's night in KC it's night in the game, and day when it's day.
 *  Weather: the current conditions over downtown KCMO from Open-Meteo (WMO weather code, temperature,
 *  wind, cloud cover). Rain, snow, fog, storms and overcast show up in the game as they happen.
 *  If the weather can't be fetched it says "weather unavailable" and plays clear; it never makes weather up.
 *  ?sky=day|night and ?wx=clear|rain|snow|fog|storm|cloudy override it for testing.
 *
 *  Use:  const sky = createKCSky(THREE, { scene, sun, hemi, ambient, fog: true });  … each frame: sky.update(dt, camera)
 */
import { GROUND_LABEL, createGround, groundOf } from './kc-ground.js';
export const KCMO = Object.freeze({ lat: 39.0997, lon: -94.5786 });
const KEY = 'bb-kc-weather-v2', TTL = 10 * 60 * 1000;

export function kcClock(date = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: 'short', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date).map((q) => [q.type, q.value]));
  const hours = (+p.hour % 24) + (+p.minute) / 60, hh = Math.floor(hours);
  return { hours, time: `${((hh + 11) % 12) + 1}:${p.minute} ${hh < 12 ? 'AM' : 'PM'}`, date: `${p.weekday} ${p.month} ${p.day}, ${p.year}` };
}
// daylight 0 (night) … 1 (full day), with dawn and dusk ramps around the real sunrise / sunset (hours, KC time)
export function daylightAt(hours, rise = 7.4, set = 17.1) {
  const ramp = 0.75; if (hours <= rise - ramp || hours >= set + ramp) return 0;
  if (hours < rise + ramp) return (hours - (rise - ramp)) / (2 * ramp) * 0.85;
  if (hours > set - ramp) return ((set + ramp) - hours) / (2 * ramp) * 0.85;
  const mid = (rise + set) / 2, k = 1 - Math.abs(hours - mid) / ((set - rise) / 2); return 0.85 + 0.15 * k;
}
// WMO weather code → what the game shows
export function weatherKind(code) {
  if (code === null || code === undefined) return 'clear';
  if (code <= 1) return 'clear'; if (code === 2) return 'partly'; if (code === 3) return 'cloudy'; if (code === 45 || code === 48) return 'fog';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain'; if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm'; return 'cloudy';
}
export const WX_LABEL = Object.freeze({ clear: 'Clear', partly: 'Partly cloudy', cloudy: 'Overcast', fog: 'Fog', rain: 'Rain', snow: 'Snow', storm: 'Thunderstorm' });
const hm = (iso) => { const m = /T(\d\d):(\d\d)/.exec(iso || ''); return m ? +m[1] + +m[2] / 60 : null; };

/** The live reading (cached 10 min across every game). Resolves to { ok, kind, code, tempF, wind, cloud, rise, set, source }. */
export async function fetchKCWeather({ force = false } = {}) {
  try { const c = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!force && c && Date.now() - c.at < TTL) return c.w; } catch { /* */ }
  try { // the site's own reading first: the downtown airport's instruments, and what two days of weather left lying (src/kc-today.ts)
    const r = await fetch('/api/kc-today'), w = r.ok ? (await r.json()).weather : null;
    if (w?.ok) { try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), w })); } catch { /* */ } return w; }
  } catch { /* offline, or a copy of the page without the service */ }
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${KCMO.lat}&longitude=${KCMO.lon}&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m,precipitation,is_day&daily=sunrise,sunset&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America%2FChicago&forecast_days=1`;
    const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error(`HTTP ${r.status}`); const d = await r.json(), c = d.current || {};
    const w = { ok: true, code: c.weather_code, kind: weatherKind(c.weather_code), tempF: Math.round(c.temperature_2m), wind: Math.round(c.wind_speed_10m || 0), cloud: c.cloud_cover ?? 0, precip: c.precipitation || 0, rise: hm(d.daily?.sunrise?.[0]), set: hm(d.daily?.sunset?.[0]), source: 'Open-Meteo' };
    w.ground = groundOf(w.kind === 'snow' && w.tempF < 36 ? 'snow' : w.kind === 'rain' || w.kind === 'storm' ? 'wet' : 'dry', w.kind === 'snow' ? 1 : 0);
    try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), w })); } catch { /* */ }
    return w;
  } catch (e) { return { ok: false, kind: 'clear', code: null, tempF: null, wind: 0, cloud: 0, rise: null, set: null, source: 'weather unavailable', error: String(e && e.message || e) }; }
}

/** The look for a moment: sky colour, fog, light levels, precipitation (pure; tested). */
export function skyLook(daylight, kind) {
  const d = daylight, gloom = { clear: 0, partly: 0.15, cloudy: 0.45, fog: 0.5, rain: 0.55, snow: 0.4, storm: 0.75 }[kind] ?? 0;
  const dayC = [0.53 - gloom * 0.2, 0.72 - gloom * 0.25, 0.92 - gloom * 0.3], nightC = [0.02, 0.035, 0.08];
  const sky = dayC.map((v, i) => nightC[i] + (v - nightC[i]) * d);
  if (kind === 'snow') for (let i = 0; i < 3; i++) sky[i] = sky[i] * 0.7 + 0.25 * d + 0.04;
  const fogFar = kind === 'fog' ? 70 : kind === 'storm' ? 160 : kind === 'rain' || kind === 'snow' ? 220 : kind === 'cloudy' ? 420 : 900;
  return { sky, sun: d * (1 - gloom * 0.85), hemi: 0.22 + 0.78 * d * (1 - gloom * 0.4), fogFar, fogNear: fogFar * 0.08, rain: kind === 'rain' ? 1 : kind === 'storm' ? 1.6 : 0, snow: kind === 'snow' ? 1 : 0, lightning: kind === 'storm', night: d < 0.25 };
}

/** Attach the live KC sky to a three.js scene. Keeps the game's own light levels as the "full day" values. */
/** mode 'full' (default): sky, fog, sun and fill light follow KC time + weather. mode 'weather': the game keeps its own sky and sun
 *  (it already follows KC time) and gets the falling rain / snow, the lightning and the strip. fogDistance:false keeps the game's
 *  own fog distances (flight and river games set them every frame). camera + selfTick: runs on its own animation frame. */
export function createKCSky(THREE, { scene, sun = null, hemi = null, ambient = null, fog = true, chip = true, onChange = null, mode = 'full', fogDistance = true, camera = null, selfTick = false, ground = null, flakes = true } = {}) { // flakes false: the game draws its own falling snow
  if (!sun) sun = scene.children.find((o) => o.isDirectionalLight) || null; if (!hemi) hemi = scene.children.find((o) => o.isHemisphereLight) || null; // the game's own sun and fill
  const q = new URLSearchParams(location.search), force = q.get('sky'), forceWx = q.get('wx'), forceGround = q.get('ground');
  const base = { sun: sun ? sun.intensity : 0, hemi: hemi ? hemi.intensity : 0, ambient: ambient ? ambient.intensity : 0 };
  const state = { hours: 12, daylight: 1, kind: forceWx || 'clear', weather: null, look: null, night: false, label: '', extra: '', ground: groundOf('dry') };
  let lie = null; // what's lying about. ground: false = the game does its own; { roots, small, kindOf } = where to look; otherwise anything big and still
  const full = mode === 'full';
  if (full && fog && !scene.fog) scene.fog = new THREE.Fog(0x000000, 60, 900);
  if (full && !(scene.background && scene.background.isColor)) scene.background = new THREE.Color(0x88aacc);
  // precipitation: a box of streaks (rain) or flakes (snow) that follows the camera
  const N = 2600, pos = new Float32Array(N * 3), vel = new Float32Array(N); const R = 38, H = 26;
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 2 * R; pos[i * 3 + 1] = Math.random() * H; pos[i * 3 + 2] = (Math.random() - 0.5) * 2 * R; vel[i] = 0.7 + Math.random() * 0.6; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const rainM = new THREE.PointsMaterial({ color: 0xaecbe6, size: 0.09, transparent: true, opacity: 0.55, depthWrite: false });
  const snowM = new THREE.PointsMaterial({ color: 0xffffff, size: 0.16, transparent: true, opacity: 0.9, depthWrite: false });
  const precip = new THREE.Points(g, rainM); precip.frustumCulled = false; precip.visible = false; scene.add(precip);
  const flash = new THREE.HemisphereLight(0xdfe8ff, 0x445566, 0); scene.add(flash); let flashT = 0, nextBolt = 6;
  let el = null;
  if (chip && typeof document !== 'undefined') { el = document.createElement('div'); el.className = 'bb-kcsky'; Object.assign(el.style, { position: 'fixed', left: '50%', bottom: '8px', transform: 'translateX(-50%)', zIndex: 25, font: '700 11px ui-monospace, monospace', letterSpacing: '.06em', color: '#e5e7eb', background: 'rgba(8,10,16,.62)', border: '1px solid rgba(255,255,255,.14)', borderRadius: '999px', padding: '3px 10px', pointerEvents: 'none', whiteSpace: 'nowrap' }); document.body.append(el); }
  const apply = () => {
    const c = kcClock(); state.hours = c.hours;
    const w = state.weather, rise = w && w.rise != null ? w.rise : 7.4, set = w && w.set != null ? w.set : 17.1;
    state.daylight = force === 'day' ? 1 : force === 'night' ? 0 : daylightAt(c.hours, rise, set);
    state.kind = forceWx || (w ? w.kind : 'clear'); state.night = state.daylight < 0.25;
    state.ground = forceGround ? groundOf(forceGround) : forceWx ? groundOf(forceWx === 'snow' ? 'snow' : forceWx === 'rain' || forceWx === 'storm' ? 'wet' : 'dry') : w?.ground || groundOf('dry');
    if (ground !== false && (lie || state.ground.cover) && (w || forceWx || forceGround)) { lie ||= createGround(THREE, { roots: ground?.roots || [scene], small: !!ground?.small, night: state.night, kindOf: ground?.kindOf }); lie.set(state.ground); }
    const lying = GROUND_LABEL[state.ground.kind] ? ` · ${GROUND_LABEL[state.ground.kind]}` : '';
    const L = state.look = skyLook(state.daylight, state.kind);
    if (full) { scene.background.setRGB(...L.sky); if (scene.fog) { scene.fog.color.setRGB(...L.sky); if (scene.fog.isFog && fogDistance) { scene.fog.near = L.fogNear; scene.fog.far = L.fogFar; } }
      if (sun) sun.intensity = base.sun * L.sun; if (hemi) hemi.intensity = base.hemi * L.hemi; if (ambient) ambient.intensity = base.ambient * L.hemi; }
    precip.material = L.snow ? snowM : rainM; precip.visible = !!(L.rain || (L.snow && flakes));
    state.label = `KCMO · ${c.date} · ${c.time}${w && w.ok ? ` · ${w.tempF}°F · ${WX_LABEL[state.kind]}${lying}` : forceWx ? ` · ${WX_LABEL[state.kind] || state.kind}` : ' · weather unavailable'}${state.extra ? ` · ${state.extra}` : ''}`;
    if (el) el.textContent = state.label;
    onChange?.(state);
  };
  apply();
  fetchKCWeather().then((w) => { state.weather = w; apply(); });
  let tick = 0, wxTick = 0;
  const api = {
    state,
    update(dt, camera) {
      if ((tick -= dt) <= 0) { tick = 20; apply(); }
      if ((wxTick += dt) > 600) { wxTick = 0; fetchKCWeather().then((w) => { state.weather = w; apply(); }); }
      lie?.update(dt);
      const L = state.look; if (!L) return;
      if (precip.visible && camera) {
        const cp = camera.getWorldPosition ? camera.getWorldPosition(new THREE.Vector3()) : camera.position; precip.position.set(cp.x, cp.y - 6, cp.z);
        const fall = L.snow ? 1.6 : 14 * L.rain, drift = L.snow ? 0.8 : 0.2;
        for (let i = 0; i < N; i++) { let y = pos[i * 3 + 1] - fall * vel[i] * dt; if (y < 0) y += H; pos[i * 3 + 1] = y; if (L.snow) { pos[i * 3] += Math.sin(y * 0.7 + i) * drift * dt; } }
        g.attributes.position.needsUpdate = true;
      }
      if (L.lightning) { nextBolt -= dt; if (nextBolt <= 0) { nextBolt = 5 + Math.random() * 12; flashT = 0.35; } flashT = Math.max(0, flashT - dt); flash.intensity = flashT > 0 ? (Math.sin(flashT * 60) > 0 ? 3.5 : 0.6) : 0; } else flash.intensity = 0;
    },
    refresh: apply, get lying() { return lie; },
    dispose() { stop = true; scene.remove(precip, flash); el?.remove(); },
  };
  let stop = false;
  if (selfTick && camera) { let last = performance.now(); const tickF = (now) => { if (stop) return; requestAnimationFrame(tickF); const dt = Math.min(0.05, (now - last) / 1000); last = now; api.update(dt, camera); }; requestAnimationFrame(tickF); }
  return api;
}
