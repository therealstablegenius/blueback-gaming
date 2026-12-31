/**
 * How far to work, to groceries, to a hospital, to school. Drive times are estimates: straight-line distance made longer the way city streets do,
 * at city speeds first and highway speeds after. No traffic feed, so the panel links to live directions. Your work address stays on this device.
 */
const KEY = 'blueback_commute_v1', R = 3958.8, rad = Math.PI / 180;
export const START = Object.freeze({ work: null, days: 5, mpg: 25, gas: 3, rush: true });
export const WEEKS = 48;
export function line(a, b) { const q = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2; return 2 * R * Math.asin(Math.min(1, Math.sqrt(q))); }
/** Straight-line miles in, road miles and minutes out. Rush hour slows only the part of a drive long enough to use main roads. */
export function drive(straight, rush = false) {
  const miles = straight * 1.3, near = Math.min(miles, 1), mid = Math.min(Math.max(miles - 1, 0), 4), far = Math.max(miles - 5, 0);
  return { miles, minutes: Math.max(1, Math.round((1.5 * Math.min(1, miles) + near / 22 * 60 + (mid / 32 + far / 52) * 60 * (rush ? 1.3 : 1)))) };
}
export function cost(d, c) { const week = d.miles * 2 * c.days; return { month: week * WEEKS / 12 / c.mpg * c.gas, hours: d.minutes * 2 * c.days * WEEKS / 60 }; }
export const milesText = (m) => (m < 0.1 ? 'Under 0.1 mi' : (m < 10 ? m.toFixed(1) : Math.round(m)) + ' mi');
export const minutesText = (n) => (n < 60 ? n + ' min' : Math.floor(n / 60) + ' hr ' + (n % 60) + ' min');

const between = (v, a, b, d) => { const n = Number(v); return v !== '' && v !== null && Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : d; };
export function clean(o) { const w = o?.work, ok = w && typeof w.label === 'string' && Math.abs(w.lat) <= 90 && Math.abs(w.lon) <= 180; return { work: ok ? { label: w.label.slice(0, 120), lat: w.lat, lon: w.lon } : null, days: Math.round(between(o?.days, 1, 7, START.days)), mpg: between(o?.mpg, 5, 200, START.mpg), gas: between(o?.gas, 0, 20, START.gas), rush: o?.rush !== false }; }
let state = (() => { try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch { return clean(null); } })(); const heard = new Set();
export const commute = { get: () => state, set(more) { state = clean({ ...state, ...more }); try { state.work ? localStorage.setItem(KEY, JSON.stringify(state)) : localStorage.removeItem(KEY); } catch { /* private window: kept until the page closes */ } for (const f of heard) f(state); }, hear(f) { heard.add(f); return () => heard.delete(f); } };
export const toWork = (h) => (state.work ? drive(line(h, state.work), state.rush) : null);

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
/** The calculator. With a home, it answers for that home; without one, it sets up the drive time shown on every home in the list. */
export function commutePanel(home = null, find = async (q) => (await import('./kc-grid.js')).findPlace(q)) {
  const box = el('section', 'commute'), form = el('form', 'commute-find'), input = el('input'), go = el('button', '', 'Calculate'), note = el('p', 'commute-note'), choices = el('div', 'commute-choices'), out = el('div', 'commute-out');
  box.setAttribute('aria-label', 'Drive to work'); input.type = 'text'; input.maxLength = 100; input.autocomplete = 'off'; input.placeholder = 'Work address, or a corner'; input.setAttribute('aria-label', 'Work address, or a corner like 12th & Main'); go.type = 'submit'; note.setAttribute('role', 'status'); form.append(input, go); box.append(el('h4', '', 'Drive to work'), form, choices, note, out);
  const pick = (p) => { choices.replaceChildren(); note.textContent = ''; commute.set({ work: p }); };
  form.addEventListener('submit', async (e) => { e.preventDefault(); e.stopPropagation(); const q = input.value.trim(); if (!q) return; note.textContent = 'Looking up the address\u2026'; choices.replaceChildren(); try { const hits = await find(q); if (!hits.length) { note.textContent = 'No match in the Kansas City area. Try a street number and name, or a corner like 12th & Main.'; return; } if (hits.length === 1) return pick(hits[0]); note.textContent = 'Which one?'; choices.replaceChildren(...hits.map((h) => { const b = el('button', '', h.label); b.type = 'button'; b.addEventListener('click', () => pick(h)); return b; })); } catch (err) { note.textContent = err.message; } });
  form.addEventListener('input', (e) => e.stopPropagation());
  const field = (label, key, o) => { const l = el('label', '', label), i = el('input'); i.type = 'number'; i.inputMode = 'decimal'; Object.assign(i, o); i.value = state[key]; i.addEventListener('input', (e) => e.stopPropagation()); i.addEventListener('change', () => { commute.set({ [key]: i.value }); i.value = state[key]; }); l.append(i); return l; };
  const set = el('details', 'commute-set'), grid = el('div', 'commute-grid'), rush = el('label', 'commute-rush'), tick = el('input'); tick.type = 'checkbox'; tick.checked = state.rush; tick.addEventListener('input', (e) => e.stopPropagation()); tick.addEventListener('change', () => commute.set({ rush: tick.checked })); rush.append(tick, 'I drive at rush hour'); grid.append(field('Days a week', 'days', { min: 1, max: 7, step: 1 }), field('Miles per gallon', 'mpg', { min: 5, max: 200, step: 1 }), field('Gas, $ a gallon', 'gas', { min: 0, max: 20, step: 0.01 })); set.append(el('summary', '', 'Your car and schedule'), rush, grid);
  const draw = () => {
    if (!box.isConnected && box.dataset.shown) return stop(); box.dataset.shown = '1'; out.replaceChildren(); form.hidden = !!state.work; if (!state.work) { input.value = ''; return; } const clear = el('button', 'commute-clear', 'Change work address'); clear.type = 'button'; clear.addEventListener('click', () => { commute.set({ work: null }); input.focus(); });
    if (home) { const d = toWork(home), c = cost(d, state), big = el('p', 'commute-big'), dl = el('dl', 'sheet-lines'); big.append(el('b', '', minutesText(d.minutes)), el('span', '', state.rush ? 'each way at rush hour' : 'each way, light traffic'));
      for (const [k, v] of [['To', state.work.label], ['Distance', 'About ' + milesText(d.miles)], ['Behind the wheel', Math.round(c.hours).toLocaleString('en-US') + ' hours a year'], ['Gas', '$' + Math.round(c.month).toLocaleString('en-US') + ' a month']]) { const r = el('div'); r.append(el('dt', '', k), el('dd', '', v)); dl.append(r); }
      const live = el('a', '', 'Live traffic in Google Maps'); live.href = `https://www.google.com/maps/dir/?api=1&origin=${home.lat},${home.lon}&destination=${state.work.lat},${state.work.lon}&travelmode=driving`; live.target = '_blank'; live.rel = 'noopener noreferrer'; const row = el('div', 'commute-row'); row.append(live, clear); out.append(big, dl, set, row, el('p', 'commute-fine', `An estimate without live traffic, for ${WEEKS} work weeks a year.`)); }
    else { const row = el('div', 'commute-row'); row.append(clear); out.append(el('p', 'commute-to', 'Every home below shows its drive to ' + state.work.label + '.'), set, row); }
  };
  const stop = commute.hear(draw); draw(); delete box.dataset.shown; if (!state.work) note.textContent = 'Looked up once by the map\u2019s address search, then kept only on this device.'; return box;
}
