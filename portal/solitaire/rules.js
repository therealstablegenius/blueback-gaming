// Silver Solitaire — Klondike rules. Pure functions, no DOM, so they run in tests.
// A card is { s: suit 0-3 (♠ ♥ ♦ ♣), r: rank 1-13, up: face up }.

export const SUITS = ['♠', '♥', '♦', '♣'];
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const isRed = c => c.s === 1 || c.s === 2;
export const cardId = c => c.s * 13 + c.r - 1;

function randomInt(n) {
  const c = globalThis.crypto;
  if (c && c.getRandomValues) {
    const buf = new Uint32Array(1), lim = Math.floor(0x100000000 / n) * n;
    do c.getRandomValues(buf); while (buf[0] >= lim);
    return buf[0] % n;
  }
  return Math.floor(Math.random() * n);
}

export function newDeck() {
  const d = [];
  for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) d.push({ s, r, up: false });
  for (let i = d.length - 1; i > 0; i--) { const j = randomInt(i + 1); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}

export function deal(draw = 1, deck = newDeck()) {
  const d = deck.map(c => ({ ...c, up: false })), tab = [];
  for (let i = 0; i < 7; i++) { const col = d.splice(0, i + 1); col[col.length - 1].up = true; tab.push(col); }
  return { stock: d, waste: [], found: [[], [], [], []], tab, draw, score: 0, moves: 0, passes: 0, time: 0, won: false };
}

const clone = s => JSON.parse(JSON.stringify(s));
const top = p => p[p.length - 1];

export function canFound(card, pile) {
  const t = top(pile);
  return t ? t.s === card.s && t.r === card.r - 1 : card.r === 1;
}
export function canTab(card, pile) {
  const t = top(pile);
  return t ? t.up && isRed(t) !== isRed(card) && t.r === card.r + 1 : card.r === 13;
}

// The cards a player may pick up from a location, or null.
export function pickable(s, from) {
  if (from.kind === 'waste') return s.waste.length ? [top(s.waste)] : null;
  if (from.kind === 'found') { const p = s.found[from.i]; return p.length ? [top(p)] : null; }
  if (from.kind === 'tab') {
    const col = s.tab[from.i], idx = from.index ?? col.length - 1;
    if (idx < 0 || idx >= col.length || !col[idx].up) return null;
    const run = col.slice(idx);
    for (let k = 1; k < run.length; k++) if (isRed(run[k]) === isRed(run[k - 1]) || run[k].r !== run[k - 1].r - 1) return null;
    return run;
  }
  return null;
}

export function legal(s, from, to) {
  const cards = pickable(s, from);
  if (!cards || s.won) return false;
  if (to.kind === 'found') return cards.length === 1 && !(from.kind === 'found' && from.i === to.i) && canFound(cards[0], s.found[to.i]);
  if (to.kind === 'tab') return !(from.kind === 'tab' && from.i === to.i) && canTab(cards[0], s.tab[to.i]);
  return false;
}

// Standard scoring: waste→tableau 5, to foundation 10, flip 5, foundation→tableau −15.
export function move(state, from, to) {
  if (!legal(state, from, to)) return null;
  const s = clone(state), n = pickable(s, from).length;
  const src = from.kind === 'waste' ? s.waste : from.kind === 'found' ? s.found[from.i] : s.tab[from.i];
  const cards = src.splice(src.length - n, n);
  (to.kind === 'found' ? s.found[to.i] : s.tab[to.i]).push(...cards);
  if (to.kind === 'found') s.score += 10;
  else if (from.kind === 'waste') s.score += 5;
  else if (from.kind === 'found') s.score = Math.max(0, s.score - 15);
  if (from.kind === 'tab' && src.length && !top(src).up) { top(src).up = true; s.score += 5; }
  s.moves++;
  s.won = s.found.every(f => f.length === 13);
  return s;
}

export function drawStock(state) {
  if (state.won) return null;
  const s = clone(state);
  if (!s.stock.length) {
    if (!s.waste.length) return null;
    s.stock = s.waste.reverse().map(c => ({ ...c, up: false }));
    s.waste = [];
    s.passes++;
    s.score = Math.max(0, s.score - (s.draw === 1 ? 100 : 20));
  } else {
    const n = Math.min(s.draw, s.stock.length);
    for (let k = 0; k < n; k++) { const c = s.stock.pop(); c.up = true; s.waste.push(c); }
  }
  s.moves++;
  return s;
}

// Where a tapped card should go: a foundation first, then a tableau column
// that already has cards, then an empty column.
export function autoTarget(s, from) {
  const cards = pickable(s, from);
  if (!cards) return null;
  if (cards.length === 1 && from.kind !== 'found') {
    for (let i = 0; i < 4; i++) if (legal(s, from, { kind: 'found', i })) return { kind: 'found', i };
  }
  let empty = null;
  for (let i = 0; i < 7; i++) {
    const to = { kind: 'tab', i };
    if (!legal(s, from, to)) continue;
    if (s.tab[i].length) return to;
    // Moving a king from the bottom of a column to another empty one does nothing.
    if (empty === null && !(from.kind === 'tab' && from.index === 0)) empty = to;
  }
  return empty;
}

// Useful moves, for the hint button and the stuck check.
export function hints(s) {
  const out = [], froms = [{ kind: 'waste' }];
  s.tab.forEach((col, i) => col.forEach((c, index) => { if (c.up) froms.push({ kind: 'tab', i, index }); }));
  for (const from of froms) {
    if (!pickable(s, from)) continue;
    for (let i = 0; i < 4; i++) { const to = { kind: 'found', i }; if (legal(s, from, to)) out.push({ from, to }); }
    for (let i = 0; i < 7; i++) {
      const to = { kind: 'tab', i };
      if (!legal(s, from, to)) continue;
      if (from.kind === 'tab') {
        const below = s.tab[from.i][from.index - 1];
        // Skip shuffles between columns that reveal nothing.
        if (from.index === 0 && !s.tab[i].length) continue;
        if (below && below.up && !s.tab[i].length) continue;
        if (below && below.up && from.index > 0 && s.tab[i].length) {
          const t = top(s.tab[i]);
          if (t.r === below.r && isRed(t) === isRed(below)) continue;
        }
      }
      out.push({ from, to });
    }
  }
  return out;
}

export const foundCount = s => s.found.reduce((n, f) => n + f.length, 0);
export const canAutoComplete = s => !s.won && !s.stock.length && !s.waste.length && s.tab.every(col => col.every(c => c.up));

// One step of auto-complete: the lowest card that can go to a foundation.
export function autoStep(s) {
  let best = null;
  s.tab.forEach((col, i) => {
    if (!col.length) return;
    const from = { kind: 'tab', i, index: col.length - 1 };
    for (let f = 0; f < 4; f++) if (legal(s, from, { kind: 'found', i: f }) && (!best || top(col).r < best.r)) best = { from, to: { kind: 'found', i: f }, r: top(col).r };
  });
  return best ? move(s, best.from, best.to) : null;
}
