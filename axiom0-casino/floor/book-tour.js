/** The booking form for the history tour. It reserves over the same live line as the game and keeps the seat in the same browser, so the game finds it. */
import * as T from './tour-core.js';
import { LiveLine } from './drag-live.js';
import { PAID_FOR } from './kc-tour-lines.js';
import { bookings, credits, icsLink, invite, keepBookings, saved, setName, spend, when } from './kc-tour-book.js';
const $ = (id) => document.getElementById(id), say = (t) => { $('msg').textContent = t; }; let booked = {}, tries = 0;
$('paid').textContent = PAID_FOR + '.'; $('name').value = saved().name || '';
const line = new LiveLine((m) => {
  if (m.t === 'tally') { booked = m.booked || {}; times(); }
  else if (m.t === 'booked') { spend(T.FARE); keepBookings([...bookings(), { dep: m.dep, seat: m.seat, code: m.code }]); say(`You\u2019re on. Seat ${m.seat + 1}, ${when(m.dep)}.`); mine(); times(); }
  else if (m.t === 'nobook') { say({ full: 'That tour just filled up. Pick another hour.', enough: 'That\u2019s three reservations, the most one person can hold.', gone: 'That tour has closed. Pick another hour.' }[m.why]); times(); }
  else if (m.t === 'canceled') { const had = bookings().some((b) => b.dep === m.dep); keepBookings(bookings().filter((b) => b.dep !== m.dep)); if (m.ok && had) spend(-T.FARE); say(m.ok ? 'Canceled. Your credits are back.' : 'That reservation was already gone.'); mine(); times(); }
  else if (m.t === 'down') { $('go').disabled = true; say('The connection dropped. Reconnecting\u2026'); dial(); }
}, location.origin.replace(/^http/, 'ws') + '/tour/ws');
const now = () => (line.best < Infinity ? performance.now() + line.offset : Date.now());
function times() {
  const s = $('time'), was = s.value, have = new Set(bookings().map((b) => b.dep)); s.replaceChildren(...T.departures(now()).map((n) => { const o = document.createElement('option'), left = Math.max(0, T.SEATS - (booked[n] || 0)); o.value = n; o.textContent = `${when(n)} \u00b7 ${have.has(n) ? 'you\u2019re booked' : left ? left + ' seats open' : 'full'}`; o.disabled = !left || have.has(n); return o; }));
  if ([...s.options].some((o) => o.value === was && !o.disabled)) s.value = was; else { const o = [...s.options].find((q) => !q.disabled); if (o) s.value = o.value; } s.disabled = false; $('go').disabled = !line.open;
}
function mine() {
  $('mine').replaceChildren(...bookings().map((b) => { const d = document.createElement('div'), t = document.createElement('b'), r = document.createElement('div'); d.className = 'seat'; r.className = 'row'; t.textContent = `${when(b.dep)}, seat ${b.seat + 1}`; const add = (x, f) => { const q = document.createElement('button'); q.type = 'button'; q.textContent = x; q.addEventListener('click', f); r.append(q); }; add('Go to the tour', () => { location.href = '/history-tour'; }); add('Add to calendar', () => icsLink(b)); add('Invite a friend', () => invite(b.dep).then((x) => x && say(x))); add('Cancel', () => line.send({ t: 'cancel', dep: b.dep, code: b.code })); d.append(t, r); return d; }));
}
async function dial() { try { await line.connect(); tries = 0; say(''); } catch { say('Couldn\u2019t reach the ticket window. Trying again\u2026'); setTimeout(dial, Math.min(20000, 1500 * 2 ** tries++)); } }
$('book').addEventListener('submit', (e) => { e.preventDefault(); const n = $('name').value.trim(); if (n && !/^[\p{L}\p{N} ._'-]{2,20}$/u.test(n)) return say('Use 2 to 20 letters or numbers for your name.'); setName(n); if (credits() < T.FARE) return say('You\u2019re out of play credits. You can ride standby for free ten minutes before any tour.'); line.send({ t: 'book', dep: +$('time').value, seat: 8 + Math.floor(Math.random() * 12) }); });
$('share').addEventListener('click', () => invite().then((x) => x && say(x))); mine(); dial(); setInterval(() => { if (line.open && document.activeElement !== $('time')) times(); }, 30000);
