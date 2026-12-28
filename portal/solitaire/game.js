import * as R from './rules.js';
import { platform } from './platform.js';

const $ = id => document.getElementById(id);
const board = $('board');
const els = new Map();       // card id -> element
const where = new Map();     // card id -> { kind, i, index }
const slots = {};
let S, history = [], L, press = null, paused = false, muted = false, quiet = false, finishing = false, saveTick = 0;

/* ---------- sound: tiny synthesized clicks, no audio files ---------- */
let ac = null;
function tone(freq, dur = 0.06, type = 'triangle', vol = 0.08, when = 0) {
  if (muted || quiet || !platform.audioAllowed()) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
  } catch {}
}
const sfx = {
  place: () => tone(520, 0.05),
  found: () => { tone(660, 0.07); tone(880, 0.08, 'triangle', 0.07, 0.05); },
  draw: () => tone(340, 0.04, 'square', 0.03),
  bad: () => tone(160, 0.12, 'sawtooth', 0.04),
  win: () => [523, 659, 784, 1047].forEach((f, k) => tone(f, 0.22, 'triangle', 0.08, k * 0.12)),
};

/* ---------- building the table ---------- */
// Original, numbered French-suit layouts. Coordinates are CSS classes, not artwork.
// Keep all decoration out of hit testing and the accessibility tree.
function numberedPips(rank, suit) {
  const columns = rows => rows.flatMap(y => [['l', y], ['r', y]]);
  const center = (...rows) => rows.map(y => ['c', y]);
  const outer = columns([30, 70]), six = columns([30, 50, 70]), eight = columns([30, 42, 58, 70]);
  const layouts = {
    2: center(30, 70), 3: center(30, 50, 70), 4: outer, 5: [...outer, ...center(50)],
    6: six, 7: [...six, ...center(38)], 8: [...six, ...center(38, 62)],
    9: [...eight, ...center(50)], 10: [...eight, ...center(34, 66)]
  };
  return `<span class="number-pips${rank >= 9 ? ' dense' : ''}" aria-hidden="true">${layouts[rank].map(([x, y]) =>
    `<span class="number-pip p-${x} p-${y}${y > 50 ? ' p-inverted' : ''}">${suit}</span>`).join('')}</span>`;
}

function makeCard(c) {
  const el = document.createElement('div'), rank = R.RANKS[c.r - 1], suit = R.SUITS[c.s];
  el.className = 'card ' + (R.isRed(c) ? 'red' : 'black');
  el.dataset.id = R.cardId(c);
  const center = c.r > 10 ? `<span class="pip court" data-suit="${suit}">${rank}</span>` : c.r === 1 ? `<span class="pip">${suit}</span>` : numberedPips(c.r, suit);
  el.innerHTML = `<div class="face"><span class="corner tl">${rank}<i>${suit}</i></span>${center}<span class="corner br">${rank}<i>${suit}</i></span></div><div class="back"></div>`;
  el.setAttribute('aria-label', `${rank} of ${['spades', 'hearts', 'diamonds', 'clubs'][c.s]}`);
  board.appendChild(el);
  els.set(R.cardId(c), el);
}
function makeSlot(key, label, cls = '') {
  const el = document.createElement('div');
  el.className = 'slot ' + cls; el.textContent = label; el.dataset.slot = key;
  board.appendChild(el); slots[key] = el;
}
function build() {
  makeSlot('stock', '', 'stock');
  for (let i = 0; i < 4; i++) makeSlot('f' + i, 'A');
  for (let i = 0; i < 7; i++) makeSlot('t' + i, 'K');
  for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) makeCard({ s, r });
}

/* ---------- layout ---------- */
function layout() {
  const W = board.clientWidth, H = board.clientHeight;
  const gap = Math.max(6, Math.min(W, H * 1.8) * 0.014), pad = gap;
  const cw = Math.max(28, Math.min((W - pad * 2 - gap * 6) / 7, (H * 0.27) / 1.4));
  const ch = cw * 1.4, left = (W - (cw * 7 + gap * 6)) / 2;
  L = { cw, ch, gap, pad, H, W, x: i => left + i * (cw + gap), topY: pad, tabY: pad + ch + gap * 1.5 };
  board.style.setProperty('--cw', cw + 'px');
  const put = (el, x, y) => { el.style.transform = `translate(${x}px,${y}px)`; };
  put(slots.stock, L.x(0), L.topY);
  for (let i = 0; i < 4; i++) put(slots['f' + i], L.x(3 + i), L.topY);
  for (let i = 0; i < 7; i++) put(slots['t' + i], L.x(i), L.tabY);
  render();
}

function columnOffsets(col) {
  let down = L.ch * 0.12, up = L.ch * 0.27;
  const need = col.slice(0, -1).reduce((n, c) => n + (c.up ? up : down), 0);
  const room = L.H - L.tabY - L.ch - L.pad;
  if (need > room && need > 0) { const k = room / need; down *= k; up *= k; }
  return { down, up };
}

function render() {
  if (!L) return;
  where.clear();
  let z = 1;
  const place = (c, x, y, loc) => {
    const el = els.get(R.cardId(c));
    el.classList.toggle('up', c.up);
    el.style.transform = `translate(${x}px,${y}px)`;
    el.style.zIndex = z++;
    where.set(R.cardId(c), loc);
  };
  S.stock.forEach((c, k) => place(c, L.x(0) + Math.min(k, 6) * 0.4, L.topY - Math.min(k, 6) * 0.4, { kind: 'stock' }));
  slots.stock.classList.toggle('empty', !S.stock.length && !S.waste.length);
  const fan = S.draw === 3 ? 3 : 1, wl = S.waste.length;
  S.waste.forEach((c, k) => {
    const shown = Math.max(0, k - (wl - fan));
    place(c, L.x(1) + shown * L.cw * 0.24, L.topY, { kind: 'waste' });
  });
  S.found.forEach((pile, i) => pile.forEach(c => place(c, L.x(3 + i), L.topY, { kind: 'found', i })));
  S.tab.forEach((col, i) => {
    const o = columnOffsets(col);
    let y = L.tabY;
    col.forEach((c, index) => { place(c, L.x(i), y, { kind: 'tab', i, index }); y += c.up ? o.up : o.down; });
  });
  for (const [id, el] of els) el.style.visibility = where.has(id) ? '' : 'hidden';
  hud();
}

function fmt(t) { const m = Math.floor(t / 60), s = t % 60; return `${m}:${String(s).padStart(2, '0')}`; }
function hud() {
  $('score').textContent = S.score;
  $('moves').textContent = S.moves;
  $('time').textContent = fmt(S.time);
  $('btn-undo').disabled = !history.length || S.won;
  $('btn-draw').textContent = 'Draw ' + platform.load('draw', 1);
}

let toastTimer;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ---------- applying moves ---------- */
function apply(next, sound) {
  if (!next) return false;
  history.push(S); if (history.length > 300) history.shift();
  S = next;
  platform.gameplay(true);
  (sound || sfx.place)();
  render();
  platform.save('game', S);
  if (S.won) return win(), true;
  if (R.canAutoComplete(S)) autoFinish();
  return true;
}

function autoFinish() {
  if (finishing) return;
  finishing = true;
  const step = () => {
    const next = R.autoStep(S);
    if (!next) { finishing = false; return; }
    history.push(S); S = next; sfx.found(); render(); platform.save('game', S);
    if (S.won) { finishing = false; win(); } else setTimeout(step, 90);
  };
  setTimeout(step, 250);
}

function win() {
  platform.gameplay(false);
  platform.celebrate();
  sfx.win();
  board.classList.add('won');
  const best = platform.load('best', null);
  const isBest = !best || S.time < best.time;
  if (isBest) platform.save('best', { time: S.time, moves: S.moves, score: S.score });
  const wins = platform.load('wins', 0) + 1; platform.save('wins', wins);
  platform.save('game', null);
  $('r-time').textContent = fmt(S.time);
  $('r-moves').textContent = S.moves;
  $('r-score').textContent = S.score;
  $('r-best').textContent = isBest ? `New best time! · Wins: ${wins}` : `Best time ${fmt(best.time)} · Wins: ${wins}`;
  setTimeout(() => { $('overlay').hidden = false; $('btn-again').focus(); }, 900);
}

async function newGame() {
  const wasPlaying = S && S.moves > 0;
  $('overlay').hidden = true;
  board.classList.remove('won');
  if (wasPlaying) await platform.breakAd();
  S = R.deal(platform.load('draw', 1));
  history = []; finishing = false;
  platform.save('game', S);
  // Deal from the stock position so the cards fly out.
  for (const el of els.values()) { el.style.transition = 'none'; el.style.transform = `translate(${L.x(0)}px,${L.topY}px)`; el.classList.remove('up'); }
  void board.offsetWidth;
  for (const el of els.values()) el.style.transition = '';
  render();
}

function undo() {
  if (!history.length || S.won || finishing) return;
  S = history.pop(); sfx.draw(); render(); platform.save('game', S);
}

function hint() {
  const h = R.hints(S);
  if (!h.length) {
    if (S.stock.length || S.waste.length) { flash(slots.stock); toast('Draw from the stock'); }
    else toast('No moves left. Try a new game.');
    return;
  }
  // Prefer foundation moves, then moves that reveal a face-down card.
  const score = m => (m.to.kind === 'found' ? 3 : 0) + (m.from.kind === 'tab' && m.from.index > 0 && !S.tab[m.from.i][m.from.index - 1].up ? 2 : 0);
  const m = h.sort((a, b) => score(b) - score(a))[0];
  const src = m.from.kind === 'waste' ? R.pickable(S, m.from)[0] : S.tab[m.from.i][m.from.index];
  flash(els.get(R.cardId(src)));
  const pile = m.to.kind === 'found' ? S.found[m.to.i] : S.tab[m.to.i];
  flash(pile.length ? els.get(R.cardId(pile[pile.length - 1])) : slots[(m.to.kind === 'found' ? 'f' : 't') + m.to.i]);
}
function flash(el) { el.classList.remove('hint'); void el.offsetWidth; el.classList.add('hint'); setTimeout(() => el.classList.remove('hint'), 1500); }
function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); sfx.bad(); }

/* ---------- pointer input: tap to auto-move, drag to place ---------- */
function locOf(target) {
  const card = target.closest('.card');
  if (card) return { el: card, loc: where.get(+card.dataset.id) };
  const slot = target.closest('.slot');
  if (slot && slot.dataset.slot === 'stock') return { el: slot, loc: { kind: 'stock' } };
  return null;
}

board.addEventListener('pointerdown', e => {
  if (press || S.won || finishing || e.button !== 0) return;
  const hit = locOf(e.target);
  if (!hit || !hit.loc) return;
  if (hit.loc.kind === 'stock') {
    board.setPointerCapture(e.pointerId);
    press = { stock: true, pointerId: e.pointerId };
    return;
  }
  const cards = R.pickable(S, hit.loc);
  if (!cards) return;
  const ids = cards.map(R.cardId);
  board.setPointerCapture(e.pointerId);
  press = {
    from: hit.loc, ids, pointerId: e.pointerId, x: e.clientX, y: e.clientY, moved: false,
    base: ids.map(id => { const m = els.get(id).style.transform.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/); return m ? [+m[1], +m[2]] : [0, 0]; }),
  };
});

board.addEventListener('pointermove', e => {
  if (!press || press.pointerId !== e.pointerId || press.stock) return;
  const dx = e.clientX - press.x, dy = e.clientY - press.y;
  if (!press.moved && Math.hypot(dx, dy) < 7) return;
  if (!press.moved) press.ids.forEach((id, k) => { const el = els.get(id); el.classList.add('dragging'); el.style.zIndex = 1000 + k; });
  press.moved = true;
  press.ids.forEach((id, k) => { els.get(id).style.transform = `translate(${press.base[k][0] + dx}px,${press.base[k][1] + dy}px)`; });
});

function dropTarget(from, x, y) {
  // The pile whose area overlaps the dragged card the most.
  const r = { l: x, t: y, r: x + L.cw, b: y + L.ch }, areas = [];
  for (let i = 0; i < 4; i++) areas.push({ to: { kind: 'found', i }, l: L.x(3 + i), t: L.topY, r: L.x(3 + i) + L.cw, b: L.topY + L.ch });
  for (let i = 0; i < 7; i++) areas.push({ to: { kind: 'tab', i }, l: L.x(i), t: L.tabY, r: L.x(i) + L.cw, b: L.H });
  let best = null, bestArea = 0;
  for (const a of areas) {
    const w = Math.min(r.r, a.r) - Math.max(r.l, a.l), h = Math.min(r.b, a.b) - Math.max(r.t, a.t);
    if (w > 0 && h > 0 && w * h > bestArea && R.legal(S, from, a.to)) { best = a.to; bestArea = w * h; }
  }
  return best;
}

board.addEventListener('pointerup', e => {
  if (!press || press.pointerId !== e.pointerId) return;
  const p = press; press = null;
  if (p.stock) {
    // Capture also receives releases off the table; those are not stock taps.
    const r = board.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX >= r.right || e.clientY < r.top || e.clientY >= r.bottom) return;
    const next = R.drawStock(S); if (next) apply(next, sfx.draw); return;
  }
  p.ids.forEach(id => els.get(id).classList.remove('dragging'));
  if (p.moved) {
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    const to = dropTarget(p.from, p.base[0][0] + dx, p.base[0][1] + dy);
    if (!(to && apply(R.move(S, p.from, to), to.kind === 'found' ? sfx.found : sfx.place))) render();
    return;
  }
  const to = R.autoTarget(S, p.from);
  if (!(to && apply(R.move(S, p.from, to), to.kind === 'found' ? sfx.found : sfx.place))) shake(els.get(p.ids[0]));
});
function cancelPress(e) {
  if (!press || press.pointerId !== e.pointerId) return;
  const p = press; press = null;
  p.ids?.forEach(id => els.get(id).classList.remove('dragging'));
  render();
}
board.addEventListener('pointercancel', cancelPress);
board.addEventListener('lostpointercapture', e => {
  // Touch may transfer implicit capture from the card to the board.
  // Only actual loss of the board's capture ends this gesture.
  if (e.target === board) cancelPress(e);
});

/* ---------- controls ---------- */
$('btn-new').onclick = newGame;
$('btn-again').onclick = newGame;
$('btn-undo').onclick = undo;
$('btn-hint').onclick = hint;
$('btn-draw').onclick = () => {
  const d = platform.load('draw', 1) === 1 ? 3 : 1;
  platform.save('draw', d); hud();
  if (S.moves === 0) { S = R.deal(d); history = []; render(); platform.save('game', S); toast(`Draw ${d}`); }
  else toast(`Draw ${d} starts with your next game`);
};
$('btn-sound').onclick = () => { muted = !muted; platform.save('muted', muted); $('btn-sound').setAttribute('aria-pressed', String(!muted)); };
window.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
  else if (e.key === 'h') hint();
  else if (e.key === 'n') newGame();
  else if (e.key === ' ') {
    // Preserve native button/link activation when a control has keyboard focus.
    if (e.target instanceof Element && e.target.closest('button, a, input, select, textarea, [contenteditable]')) return;
    e.preventDefault(); const next = R.drawStock(S); if (next) apply(next, sfx.draw);
  }
});
window.addEventListener('resize', () => layout());
platform.on('pause', () => { paused = true; platform.save('game', S); });
platform.on('resume', () => { paused = false; });
platform.on('mute', m => { quiet = !!m; });

setInterval(() => {
  if (paused || !S || S.won || S.moves === 0) return;
  S.time++; $('time').textContent = fmt(S.time);
  if (++saveTick % 5 === 0) platform.save('game', S);
}, 1000);

/* ---------- start ---------- */
(async function start() {
  const bar = $('load');
  const progress = p => { bar.style.width = p + '%'; platform.progress(p); };
  await platform.init();
  progress(40);
  build();
  progress(70);
  muted = platform.load('muted', false);
  $('btn-sound').setAttribute('aria-pressed', String(!muted));
  const saved = platform.load('game', null);
  S = saved && saved.tab && saved.tab.length === 7 && !saved.won ? saved : R.deal(platform.load('draw', 1));
  layout();
  progress(100);
  platform.ready();
  setTimeout(() => $('splash').classList.add('gone'), 300);
  window.__solitaire = { get state() { return S; }, set state(v) { S = v; render(); }, apply, render };
})();
