// GrandmasterMindSpace — reads the tactical geometry of a position for the arena:
// PIN / FORK / XRAY_DEFENSE / BATTERY filaments, pawn-proof outposts, the opening
// book, the immortal games for "Beat the GM", and fallback Gauntlet puzzles.
// Pure logic on a chess.js instance, so the node tests check it move for move.

export const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const FILES = 'abcdefgh';
export const sq = (f, r) => FILES[f] + (r + 1);
export const fr = (s) => [FILES.indexOf(s[0]), +s[1] - 1];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], ORTHO = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const slides = (type) => type === 'b' ? DIAG : type === 'r' ? ORTHO : type === 'q' ? [...DIAG, ...ORTHO] : [];

function grid(g) { const m = {}; for (const row of g.board()) for (const p of row) if (p) m[p.square] = p; return m; }
function walk(at, from, [df, dr], cb) {
  let [f, r] = fr(from);
  for (;;) { f += df; r += dr; if (f < 0 || f > 7 || r < 0 || r > 7) return; const s = sq(f, r); if (cb(s, at[s]) === false) return; }
}

/** Tactical filaments for both colours: [{type, color, path:[squares], targets:[squares]}]. */
export function filaments(g) {
  const at = grid(g), out = [];
  for (const [from, p] of Object.entries(at)) {
    const enemy = p.color === 'w' ? 'b' : 'w';
    // PIN and XRAY_DEFENSE along each slider ray; BATTERY when two compatible sliders line up.
    for (const dir of slides(p.type)) {
      const hits = []; walk(at, from, dir, (s, q) => { if (q) { hits.push({ s, q }); if (hits.length === 2) return false; } });
      const [a, b] = hits;
      if (a && b && a.q.color === enemy && b.q.color === enemy && a.q.type !== 'k' && (b.q.type === 'k' || VALUE[b.q.type] > VALUE[a.q.type]))
        out.push({ type: 'PIN', color: p.color, path: [from, a.s, b.s], targets: [a.s, b.s], absolute: b.q.type === 'k' });
      if (a && b && a.q.color === enemy && b.q.color === p.color && b.q.type !== 'k')
        out.push({ type: 'XRAY_DEFENSE', color: p.color, path: [from, a.s, b.s], targets: [b.s] });
      const diagonal = Math.abs(dir[0]) === Math.abs(dir[1]);
      if (a && a.q.color === p.color && (a.q.type === 'q' || a.q.type === (diagonal ? 'b' : 'r')) && p.type !== 'k' && from < a.s)
        out.push({ type: 'BATTERY', color: p.color, path: [from, a.s], targets: [a.s] });
    }
  }
  // FORK: one piece attacking two or more enemy pieces that are worth more or are undefended.
  for (const color of ['w', 'b']) {
    const enemy = color === 'w' ? 'b' : 'w';
    for (const [from, p] of Object.entries(at)) {
      if (p.color !== color) continue;
      const targets = [];
      for (const [s, q] of Object.entries(at)) {
        if (q.color !== enemy || !g.attackers(s, color).includes(from)) continue;
        if (q.type === 'k' || VALUE[q.type] > VALUE[p.type] || g.attackers(s, enemy).length === 0) targets.push(s);
      }
      if (targets.length >= 2) out.push({ type: 'FORK', color, path: [from, ...targets], targets });
    }
  }
  return out;
}

/** Squares on ranks 4–6 that no enemy pawn can ever attack and an own pawn defends. */
export function outposts(g) {
  const at = grid(g), res = { w: [], b: [] };
  for (const color of ['w', 'b']) {
    const enemy = color === 'w' ? 'b' : 'w', up = color === 'w' ? 1 : -1;
    for (let f = 0; f < 8; f++) for (let rr = 3; rr <= 5; rr++) {
      const r = color === 'w' ? rr : 7 - rr, s = sq(f, r);
      if (at[s] && at[s].type === 'p') continue;
      const guarded = [-1, 1].some((d) => { const pf = f + d, pr = r - up; const q = pf >= 0 && pf < 8 && pr >= 0 && pr < 8 && at[sq(pf, pr)]; return q && q.type === 'p' && q.color === color; });
      if (!guarded) continue;
      let safe = true;
      for (const d of [-1, 1]) { const pf = f + d; if (pf < 0 || pf > 7) continue;
        for (let pr = r + up; pr >= 0 && pr < 8; pr += up) { const q = at[sq(pf, pr)]; if (q && q.type === 'p' && q.color === enemy) safe = false; } }
      if (safe) res[color].push(s);
    }
  }
  return res;
}

/** Attack counts per square: [gold 0..63, obsidian 64..127] (a1 = 0). */
export function controlMap(g) {
  const out = new Uint8Array(128);
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const s = sq(f, r); out[r * 8 + f] = g.attackers(s, 'w').length; out[64 + r * 8 + f] = g.attackers(s, 'b').length; }
  return out;
}

/* ---------------- opening book (the local explorer; the masters database is asked first when it answers) ---------------- */
export const OPENINGS = [
  ['Ruy Lopez', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7'],
  ['Ruy Lopez: Berlin Defence', 'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4'],
  ['Italian Game', 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3'],
  ['Evans Gambit', 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4'],
  ['Scotch Game', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4'],
  ["King's Gambit", 'e4 e5 f4 exf4 Nf3'],
  ['Petrov Defence', 'e4 e5 Nf3 Nf6 Nxe5 d6'],
  ['Sicilian: Najdorf', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6'],
  ['Sicilian: Dragon', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6'],
  ['Sicilian: Sveshnikov', 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5'],
  ['Sicilian: Alapin', 'e4 c5 c3 Nf6 e5 Nd5'],
  ['French Defence', 'e4 e6 d4 d5 Nc3 Nf6 Bg5'],
  ['French: Advance', 'e4 e6 d4 d5 e5 c5 c3'],
  ['Caro-Kann', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5'],
  ['Scandinavian', 'e4 d5 exd5 Qxd5 Nc3 Qa5'],
  ['Pirc Defence', 'e4 d6 d4 Nf6 Nc3 g6'],
  ["Queen's Gambit Declined", 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7'],
  ["Queen's Gambit Accepted", 'd4 d5 c4 dxc4 Nf3 Nf6 e3'],
  ['Slav Defence', 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4'],
  ["King's Indian Defence", 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O'],
  ['Grünfeld Defence', 'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4'],
  ['Nimzo-Indian', 'd4 Nf6 c4 e6 Nc3 Bb4 e3'],
  ["Queen's Indian", 'd4 Nf6 c4 e6 Nf3 b6'],
  ['London System', 'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5'],
  ['Dutch Defence', 'd4 f5 g3 Nf6 Bg2 e6'],
  ['English Opening', 'c4 e5 Nc3 Nf6 g3 d5'],
  ['Réti Opening', 'Nf3 d5 c4 e6 g3'],
];
const key = (fen) => fen.split(' ').slice(0, 4).join(' ');
/** Builds {positionKey: [{san, uci, name, weight}]} with a chess.js constructor. */
export function buildBook(Chess) {
  const book = new Map();
  for (const [name, line] of OPENINGS) {
    const g = new Chess();
    for (const san of line.split(' ')) {
      const k = key(g.fen()), mv = g.move(san);
      if (!mv) throw Error(`Bad book move ${san} in ${name}`);
      const list = book.get(k) || []; book.set(k, list);
      const e = list.find((x) => x.san === mv.san);
      if (e) { e.weight++; if (!e.names.includes(name)) e.names.push(name); } else list.push({ san: mv.san, from: mv.from, to: mv.to, weight: 1, names: [name] });
    }
  }
  return book;
}
export function bookMoves(book, fen) { return (book.get(key(fen)) || []).slice().sort((a, b) => b.weight - a.weight); }
/** The deepest named opening that the game's moves follow. */
export function openingName(Chess, sans) {
  // The deepest line the game follows; a shared trunk (1.e4 e5) only names an opening once it is unambiguous.
  let best = 0, names = [];
  for (const [name, line] of OPENINGS) {
    const l = line.split(' '); let n = 0; while (n < l.length && n < sans.length && l[n] === sans[n]) n++;
    if (n < 2) continue; if (n > best) { best = n; names = [name]; } else if (n === best) names.push(name);
  }
  if (!names.length) return '';
  if (names.length === 1) return names[0];
  const family = names[0].split(':')[0]; return names.every((x) => x.split(':')[0] === family) ? family : '';
}

/* ---------------- Beat the GM: time capsules ---------------- */
export const GM_GAMES = [
  { id: 'opera', title: 'The Opera Game', white: 'Paul Morphy', black: 'Duke Karl & Count Isouard', year: 1858, place: 'Paris Opera',
    pgn: '1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8#',
    turning: [{ ply: 18, note: 'Morphy gives a knight to tear open the e8 king.' }, { ply: 30, note: 'The queen sacrifice that ends it.' }] },
  { id: 'immortal', title: 'The Immortal Game', white: 'Adolf Anderssen', black: 'Lionel Kieseritzky', year: 1851, place: 'London',
    pgn: '1. e4 e5 2. f4 exf4 3. Bc4 Qh4+ 4. Kf1 b5 5. Bxb5 Nf6 6. Nf3 Qh6 7. d3 Nh5 8. Nh4 Qg5 9. Nf5 c6 10. g4 Nf6 11. Rg1 cxb5 12. h4 Qg6 13. h5 Qg5 14. Qf3 Ng8 15. Bxf4 Qf6 16. Nc3 Bc5 17. Nd5 Qxb2 18. Bd6 Bxg1 19. e5 Qxa1+ 20. Ke2 Na6 21. Nxg7+ Kd8 22. Qf6+ Nxf6 23. Be7#',
    turning: [{ ply: 32, note: 'Anderssen lets both rooks go.' }, { ply: 34, note: 'Bd6!! — the bishop that ignores the rook.' }] },
  { id: 'evergreen', title: 'The Evergreen Game', white: 'Adolf Anderssen', black: 'Jean Dufresne', year: 1852, place: 'Berlin',
    pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Ba5 6. d4 exd4 7. O-O d3 8. Qb3 Qf6 9. e5 Qg6 10. Re1 Nge7 11. Ba3 b5 12. Qxb5 Rb8 13. Qa4 Bb6 14. Nbd2 Bb7 15. Ne4 Qf5 16. Bxd3 Qh5 17. Nf6+ gxf6 18. exf6 Rg8 19. Rad1 Qxf3 20. Rxe7+ Nxe7 21. Qxd7+ Kxd7 22. Bf5+ Ke8 23. Bd7+ Kf8 24. Bxe7#',
    turning: [{ ply: 36, note: 'A quiet rook move with the queen hanging.' }, { ply: 40, note: 'The queen sacrifice on d7.' }] },
  { id: 'century', title: 'The Game of the Century', white: 'Donald Byrne', black: 'Bobby Fischer', year: 1956, place: 'New York',
    pgn: '1. Nf3 Nf6 2. c4 g6 3. Nc3 Bg7 4. d4 O-O 5. Bf4 d5 6. Qb3 dxc4 7. Qxc4 c6 8. e4 Nbd7 9. Rd1 Nb6 10. Qc5 Bg4 11. Bg5 Na4 12. Qa3 Nxc3 13. bxc3 Nxe4 14. Bxe7 Qb6 15. Bc4 Nxc3 16. Bc5 Rfe8+ 17. Kf1 Be6 18. Bxb6 Bxc4+ 19. Kg1 Ne2+ 20. Kf1 Nxd4+ 21. Kg1 Ne2+ 22. Kf1 Nc3+ 23. Kg1 axb6 24. Qb4 Ra4 25. Qxb6 Nxd1 26. h3 Rxa2 27. Kh2 Nxf2 28. Re1 Rxe1 29. Qd8+ Bf8 30. Nxe1 Bd5 31. Nf3 Ne4 32. Qb8 b5 33. h4 h5 34. Ne5 Kg7 35. Kg1 Bc5+ 36. Kf1 Ng3+ 37. Ke1 Bb4+ 38. Kd1 Bb3+ 39. Kc1 Ne2+ 40. Kb1 Nc3+ 41. Kc1 Rc2#',
    turning: [{ ply: 21, note: 'Fischer, thirteen years old, lets the knight go: 11…Na4!' }, { ply: 33, note: '17…Be6!! — the queen is offered.' }] },
];

/* ---------------- Gauntlet fallback puzzles (used when Lichess is unreachable) ---------------- */
export const PUZZLES = [
  { id: 'backrank', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', solution: ['d1d8'], theme: 'Back-rank mate', rating: 600 },
  { id: 'smother', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', solution: ['g5f7'], theme: 'Smothered mate', rating: 700 },
  { id: 'scholar', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 1', solution: ['f3f7'], theme: 'The f7 point', rating: 500 },
  { id: 'arabian', fen: '7k/7p/5N2/8/8/8/8/6RK w - - 0 1', solution: ['g1g8'], theme: 'Arabian mate', rating: 800 },
  { id: 'opera17', fen: '1n1rkb1r/p4ppp/4q3/4p1B1/4P3/8/PPP2PPP/2KR4 w k - 0 17', solution: ['d1d8'], theme: "Morphy's finish", rating: 900 },
];
