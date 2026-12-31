/** THE THINGS WE KEEP: the page. Thirteen houses played like Keeper of the Rage. Story by Howard Rice, word for word (keep-book.js).
 * Rules: keep-core.js. Houses: keep-levels.js. Picture: keep-view.js. Voice: keep-say.js. Saves where the old game did (twk-save). */
import { Run, DT, ending, fee } from './keep-core.js';
import { TALES, FINALE, ENDINGS, SHOP } from './keep-book.js';
import * as V from './keep-say.js';
import { Sound } from './keeper-sound.js';
import './narrator.js';
const $ = (id) => document.getElementById(id), KEY = 'twk-save', calm = matchMedia('(prefers-reduced-motion: reduce)').matches, sound = new Sound();
const fresh = () => ({ idx: 0, kept: [], haunt: 0, done: false, money: 50, score: 0, fled: 0, tools: {}, stock: { battery: 0, coffee: 0, sedative: 0 }, warned: false, best: {} });
function read() { const s = fresh(); try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && typeof o === 'object') { Object.assign(s, o); s.idx = Math.max(0, Math.min(12, Math.floor(+o.idx || 0))); s.kept = Array.isArray(o.kept) ? o.kept.filter((k) => typeof k === 'string').slice(0, 12) : []; s.stock = { ...fresh().stock, ...(o.stock || {}) }; s.tools = { ...(o.tools || {}) }; s.best = o.best || {}; } } catch { /* private window */ } return s; }
let S = read(); const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* play without saving */ } };
const taleOf = (n) => (n === 13 ? { n: 13, ...FINALE } : TALES[n - 1]);
const house = () => S.idx + 1;

/* ---- the picture ---- */
let view = null;
async function picture() {
  if (view) return view;
  try { const m = await import('./keep-view.js'); if (m.can3D()) { view = new m.View($('view'), { calm }); view.onlost = () => { view = null; $('nogl').hidden = false; }; } } catch (e) { console.warn('3D could not start:', e?.message || e); }
  if (!view) $('nogl').hidden = false; return view;
}
addEventListener('resize', () => view?.fit()); if (globalThis.ResizeObserver) new ResizeObserver(() => view?.fit()).observe($('stage'));

/* ---- the front page ---- */
const show = (...on) => { for (const k of ['home', 'warn', 'card', 'hud', 'pad']) $(k).hidden = !on.includes(k); };
function home() {
  run = null; mode = 'home'; sound.quiet(); V.speak(); show('home'); $('line').textContent = '';
  const list = $('houses'); list.replaceChildren(...Array.from({ length: 13 }, (_, i) => { const n = i + 1, t = taleOf(n), li = document.createElement('li'), done = n <= S.idx || S.done; li.className = (n === house() && !S.done ? 'now ' : '') + (done ? 'done' : ''); li.innerHTML = `<b>${n}</b><span><strong></strong><em></em></span><i>${S.best[n] ? S.best[n] : ''}</i>`; li.querySelector('strong').textContent = t.title; li.querySelector('em').textContent = t.place; return li; }));
  $('stats').textContent = S.done ? `All thirteen houses done. Score ${S.score}. Kept ${S.kept.length} of 12.` : `House ${house()} of 13. Money $${S.money}. Score ${S.score}. Kept ${S.kept.length}. Fled ${S.fled}.`;
  $('bag').textContent = S.kept.length ? S.kept.join(' \u00b7 ') : 'Empty. For now.';
  $('go').textContent = S.done ? 'Play again from house 1' : `Go into house ${house()}: ${taleOf(house()).title}`;
}
$('go').addEventListener('click', () => { sound.wake(); if (S.done) { const keep = { warned: true }; S = { ...fresh(), ...keep }; save(); } if (!S.warned) warn(); else brief(); });
$('shop-open').addEventListener('click', () => shop(home));
$('reset').addEventListener('click', () => { const b = $('reset'); if (b.dataset.sure) { delete b.dataset.sure; b.textContent = 'Start over'; S = { ...fresh(), warned: S.warned }; save(); home(); } else { b.dataset.sure = 1; b.textContent = 'Press again to erase'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Start over'; }, 3000); } });
$('mute').addEventListener('click', () => { sound.wake(); const off = sound.on; sound.mute(off); V.mute(off); $('mute').textContent = off ? 'Sound and voice: off' : 'Sound and voice: on'; });
addEventListener('click', (e) => { if (mode === 'home' && !V.talking() && !e.target.closest?.('button,a,summary')) V.speak([...V.WELCOME, ...V.INTRO]); }, { once: true });

/* ---- the warning, once ---- */
function warn() { mode = 'warn'; show('warn'); V.speak(V.WARNING); $('enter').focus(); }
$('enter').addEventListener('click', () => { S.warned = true; save(); brief(); });
$('notnow').addEventListener('click', home);

/* ---- cards ---- */
function card({ top = '', head = '', body = [], line = '', hint = '', row = [], solid = false }) {
  show('card'); $('card').classList.toggle('solid', solid); $('c-top').textContent = top; $('c-head').textContent = head; $('c-line').textContent = line; $('c-hint').textContent = hint;
  $('c-body').replaceChildren(...[body].flat().filter(Boolean).map((t) => { const p = document.createElement('p'); p.textContent = t; return p; }));
  $('c-row').replaceChildren(...row.map(([label, fn, main, sub]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (main ? ' main' : ''); b.innerHTML = '<span></span>' + (sub ? '<small></small>' : ''); b.firstChild.textContent = label; if (sub) b.lastChild.textContent = sub; b.addEventListener('click', fn); return b; }));
  $('c-row').querySelector('button')?.focus();
}

/* ---- a house ---- */
let run = null, mode = 'home', left = 0, last = 0, steps = 0, lineT = 0, tape = null; const held = {};
const say = (t, s = 4) => { $('line').textContent = t; lineT = s; };
function start() { const n = house(); run = new Run(n, { tools: S.tools, stock: S.stock, kept: S.kept.length, fled: S.fled }); for (const q of Object.keys(held)) held[q] = false; return run; }
async function brief() {
  mode = 'brief'; const n = house(), t = taleOf(n), r = start();
  card({ top: `Tale ${n} of 13 \u00b7 ${t.city}`, head: t.title, body: [t.place, n === 13 ? `In your bag, brought home across two cities: ${S.kept.length ? S.kept.join(' \u00b7 ') : 'nothing at all'}.` : `The job pays $${fee(n)} for a clean house.`], hint: V.GOAL, row: [['Go in', () => begin(r), 'main'], ['Shop first', () => shop(brief)], ['Back to the list', home]] });
  V.speak([`Tale ${n}.`, t.title, t.place, V.GOAL]);
  const v = await picture(); if (v && run === r) v.open(r);
}
function begin(r) { if (run !== r) return; mode = 'run'; left = 0; last = performance.now(); show('hud', 'pad'); hud(r); V.speak(); document.activeElement?.blur?.(); items(); }
function pause() { if (mode !== 'run') return; mode = 'paused'; sound.quiet(); const r = run; card({ head: 'Paused', body: [V.GOAL], hint: V.CONTROLS.join(' '), row: [['Keep working', () => { mode = 'run'; last = performance.now(); show('hud', 'pad'); }, 'main'], ['Start this house again', brief], ['Back to the list', home]] }); }
$('pause').addEventListener('click', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
const counts = {};
function heard(name, data) {
  view?.event(name, run); sound.play({ struck: 'hit', swarm: 'hit', drop: 'hit', fell: 'fell', dodged: 'block', truth: 'receipt', scrubbed: 'bench', tell: 'tell', stalk: 'patrol', thing: 'slam', jump: 'jump', land: 'land', crack: 'crack', sight: 'seen', stir: 'patrol', chill: 'seen', flicker: 'crack', room: 'land' }[name] || name);
  if (name === 'beat') { V.tell(data); say(data, 9); return; }
  if (name === 'room') { const c = $('roomcard'); c.textContent = data; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); return; }
  if (name === 'stir' || name === 'chill' || name === 'flicker') return; // the house answers the sentence; the picture and sound say it
  if (name === 'truth') { say('Truth documented: ' + data, 5); V.call('Truth. ' + data); return; }
  if (name === 'sight') { say(data, 5); V.call(data, true); return; }
  if (name === 'scrub') { say(data, 3); return; }
  const l = V.LINES[name]; if (l) { const i = (counts[name] = (counts[name] ?? -1) + 1); say(l[i % l.length], 3); V.call(l[i % l.length], ['tell', 'struck'].includes(name)); }
}
function over() {
  const r = run; mode = 'over'; sound.quiet(); for (const id of Object.keys(r.used)) S.stock[id] = Math.max(0, (S.stock[id] || 0) - r.used[id]);
  const res = r.results(); S.best[r.n] = S.best[r.n] && 'SABCD'.indexOf(S.best[r.n]) <= 'SABCD'.indexOf(res.grade) ? S.best[r.n] : res.grade;
  if (res.how !== 'decided') { if (res.how === 'fled') S.fled++; S.money += res.pay; S.score += res.score; if (r.n === 13) return finale(res); S.idx++; save(); setTimeout(() => results(res, res.how === 'fled' ? V.FLED : V.LEFT), calm ? 0 : 900); return; }
  if (r.n === 13) { S.money += res.pay; S.score += res.score; return finale(res); }
  const t = taleOf(r.n); V.speak([t.thing, t.item, t.line, V.CHOICE[0]]); $('game').classList.add('climax'); say(t.item, 9);
  setTimeout(() => { $('game').classList.remove('climax'); choiceCard(r, res, t); }, calm ? 0 : 2600);
}
function choiceCard(r, res, t) {
  card({ solid: true, top: `Tale ${r.n} \u00b7 ${t.title}`, head: t.item, body: [t.thing], line: t.line, hint: V.CHOICE[0], row: [[V.CHOICE[1], () => decide(r, res, 'keep'), 'main'], [V.CHOICE[2], () => decide(r, res, 'leave')], [V.CHOICE[3], () => decide(r, res, 'destroy')]] });
}
function decide(r, res, c) {
  const t = taleOf(r.n); if (c === 'keep') { S.kept.push(t.item); S.haunt = Math.min(100, S.haunt + 8); } if (c === 'destroy') S.haunt = Math.min(100, S.haunt + 2);
  S.money += res.pay; S.score += res.score; S.idx++; save(); V.speak([t[c]]);
  card({ solid: true, top: `${t.title} \u2014 ${c === 'keep' ? 'You kept it.' : c === 'leave' ? 'You left it.' : 'You destroyed it.'}`, head: '', body: [t[c]], hint: c === 'keep' ? `It goes in the bag. The bag goes home. Haunting: ${S.haunt}%` : `The bag stays lighter. Haunting: ${S.haunt}%`, row: [['Go on', () => results(res, ''), 'main']] });
}
function results(res, note) {
  V.speak([V.RESULTS[res.how], `Grade ${res.grade}.`]);
  card({ top: `Tale ${res.how && run ? run.n : ''} \u2014 ${V.RESULTS[res.how]}`, head: `Grade ${res.grade}`, body: [note, `Clean ${res.clean}%. Truths ${res.truths} of 3. Nerve ${res.nerve}. Strikes ${res.struck}, dodged ${res.dodged}. ${res.time} seconds.`, `Paid $${res.pay}. Score +${res.score}. Money $${S.money}.`], row: [['Next house', () => (S.idx >= 13 ? home() : brief()), 'main'], ['Shop', () => shop(brief)], ['Back to the list', home]] });
}
function finale(res) {
  const id = ending(S.kept.length, { fled: S.fled, score: S.score }), e = ENDINGS[id]; S.done = true; save(); V.speak([V.FINALE_THING, V.FINALE_LINE, e.title, e.body]);
  card({ solid: true, top: `Tale 13 \u00b7 ${FINALE.title}`, head: e.title, body: [V.FINALE_THING, e.body, `Kept ${S.kept.length} of 12 \u00b7 Fled ${S.fled} \u00b7 Score ${S.score} \u00b7 Haunting ${S.haunt}%`], line: V.FINALE_LINE, row: [['Back to the list', home, 'main']] });
}
function shop(back) {
  mode = 'shop'; const done = S.idx, row = SHOP.filter((it) => it.unlock <= done).map((it) => { const own = it.kind === 'tool' && S.tools[it.id], can = !own && S.money >= it.price; return [`${it.label} \u00b7 $${it.price}${own ? ' \u00b7 owned' : it.kind === 'consumable' ? ` \u00b7 have ${S.stock[it.id] || 0}` : ''}`, () => { if (!can) return; S.money -= it.price; if (it.kind === 'tool') S.tools[it.id] = true; else S.stock[it.id] = (S.stock[it.id] || 0) + 1; save(); shop(back); }, false, it.blurb]; });
  card({ head: 'Supply shop', body: [`Money $${S.money}. In-game money only.`], row: [...row, ['Done', back, 'main']] });
}
function items() { const box = $('items'); box.replaceChildren(...['battery', 'coffee', 'sedative'].map((id, k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = `${k + 1} ${id} ${run?.stock[id] || 0}`; b.disabled = !run?.stock[id]; b.addEventListener('click', () => { if (run?.use(id)) items(); }); return b; })); }
/* ---- hands ---- */
const KEYS = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'j', w: 'j', ' ': 'j', Shift: 'h', h: 'h', ArrowDown: 'h', s: 'h', f: 'f', Enter: 'f', e: 'f' }, keyOf = (e) => KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
addEventListener('keydown', (e) => { if (mode === 'run' && (e.key === 'p' || e.key === 'Escape')) { e.preventDefault(); return pause(); } if (mode !== 'run' || e.ctrlKey || e.metaKey || e.altKey) return; if ('123'.includes(e.key)) { if (run.use(['battery', 'coffee', 'sedative'][+e.key - 1])) items(); return; } const k = keyOf(e); if (k) { held[k] = true; e.preventDefault(); } });
addEventListener('keyup', (e) => { const k = keyOf(e); if (k) held[k] = false; });
for (const b of $('pad').querySelectorAll('button')) { const k = b.dataset.k, up = () => { held[k] = false; b.classList.remove('on'); }; b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); held[k] = true; b.classList.add('on'); navigator.vibrate?.(8); }); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up); }
/* ---- the clock ---- */
function hud(r) {
  for (const [k, v] of [['nerve', r.nerve], ['attention', r.attention], ['light', r.battery], ['clean', r.clean]]) { $('m-' + k).style.transform = `scaleX(${v / 100})`; $('n-' + k).textContent = Math.round(v); }
  $('count').textContent = `${r.got}/${r.L.need} truths \u00b7 ${r.clean}% clean`; const n = r.near(); $('act').textContent = !n ? '' : n.kind === 'stain' ? 'Hold WORK: ' + n.o.label : n.kind === 'truth' ? 'Hold WORK: document it' : n.kind === 'thing' ? 'Hold WORK: take the thing' : n.kind === 'door' ? 'Hold WORK: leave early' : 'Not yet';
  $('act').style.setProperty('--p', n && n.time && n.time < 9 ? Math.min(1, r.p.act / n.time) : n?.kind === 'stain' ? n.o.done / n.o.work : 0);
  $('room').textContent = (r.L.rooms.find((q) => r.p.x < q.x1) || r.L.rooms.at(-1)).name;
  $('game').classList.toggle('face', !!view?.close);
  $('game').classList.toggle('danger', r.thing && ['TELL', 'LUNGE'].includes(r.thing.state));
}
function frame(now) {
  requestAnimationFrame(frame); if (!run || mode === 'home' || mode === 'paused' || mode === 'warn') return; const gone = Math.min(0.25, (now - last) / 1000); last = now;
  if (mode === 'run') { left += Math.min(gone, 0.09); while (left >= DT && mode === 'run') { left -= DT; const i = tape ? tape.shift() || {} : held; run.step(i); steps++; if (run.p.ground && Math.abs(run.p.vx) > 60 && steps % 19 === 0) sound.play('step'); for (const [n, d] of run.ev.splice(0)) heard(n, d); if (run.done || run.lost) over(); } hud(run); lineT -= gone; if (lineT <= 0) $('line').textContent = ''; }
  if (view) try { view.draw(run, gone); } catch (e) { console.warn(e); }
}
requestAnimationFrame(frame); home();
globalThis.thingsWeKeep = { get run() { return run; }, get view() { return view; }, get mode() { return mode; }, get state() { return S; }, replay(l) { tape = l; }, begin: () => begin(run) };
