// The Pinnacle Game: server-validated tables, the immortal games, puzzles, tactics,
// flow/XP, broadcast parsing, CSP and the build.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdtempSync, existsSync, statSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {Chess} from 'chess.js';
import {ChessHall, CONTROLS, publicTable} from './src/chess.ts';
import {sitePagePolicy} from './src/site-assets.ts';
import {openStore} from './local.mjs';

// The floor modules are browser ES modules inside a CommonJS package: load copies as .mjs.
const dir = mkdtempSync(join(tmpdir(), 'oc-'));
const three = pathToFileURL(resolve('node_modules/three/build/three.module.js')).href;
async function floor(name) {
 const src = readFileSync(join('axiom0-casino/floor', name), 'utf8').replaceAll("'./three.module.js'", `'${three}'`).replace(/from '\.\/([\w-]+)\.js'/g, (m, n) => `from './${n}.mjs'`);
 writeFileSync(join(dir, name.replace(/\.js$/, '.mjs')), src);
 return import(pathToFileURL(join(dir, name.replace(/\.js$/, '.mjs'))).href);
}
const T = await floor('chess-tactics.js');
const O = await floor('chess-oracle.js');
const B = await floor('chess-broadcast.js');

const peer = (id, name) => ({id, name});
function hall(now = {t: 1_000_000}) { const store = openStore(); return {store, now, h: new ChessHall(store, () => now.t)}; }

test('a visitor table seats two players, validates every move and keeps Fischer clocks', () => {
 const {h, now} = hall(); const replies = {a: [], b: [], c: []};
 const R = (k) => (m) => replies[k].push(m);
 h.handle(peer('a', 'Howard'), {t: 'chess-sit', id: 1, control: 'blitz'}, R('a'));
 assert.equal(replies.a.at(-1).t, 'chess-seat'); assert.equal(replies.a.at(-1).side, 'w');
 assert.equal(h.table(1).status, 'open');
 h.handle(peer('b', 'Guest'), {t: 'chess-sit', id: 1}, R('b'));
 assert.equal(replies.b.at(-1).side, 'b'); assert.equal(h.table(1).status, 'playing');
 // Wrong side, illegal move, spectator move: all refused.
 h.handle(peer('b', 'Guest'), {t: 'chess-move', id: 1, from: 'e7', to: 'e5'}, R('b')); assert.match(replies.b.at(-1).error, /Not your move/);
 h.handle(peer('a', 'Howard'), {t: 'chess-move', id: 1, from: 'e2', to: 'e5'}, R('a')); assert.match(replies.a.at(-1).error, /Illegal/);
 h.handle(peer('c', 'Spy'), {t: 'chess-move', id: 1, from: 'e2', to: 'e4'}, R('c')); assert.match(replies.c.at(-1).error, /not playing/);
 now.t += 4_000;
 const out = h.handle(peer('a', 'Howard'), {t: 'chess-move', id: 1, from: 'e2', to: 'e4'}, R('a'));
 assert.equal(out[0].t, 'chess-table'); assert.equal(out[0].san, 'e4');
 assert.equal(h.table(1).clock.w, CONTROLS.blitz.base - 4_000 + CONTROLS.blitz.inc);
 assert.ok(!JSON.stringify(out).includes(h.table(1).white.token), 'seat tokens never broadcast');
 // Fool's mate ends the game on the server.
 for (const [p, f, t] of [['b', 'f7', 'f6'], ['a', 'd2', 'd3'], ['b', 'g7', 'g5'], ['a', 'd1', 'h5']]) h.handle(peer(p, ''), {t: 'chess-move', id: 1, from: f, to: t}, R(p));
 assert.equal(h.table(1).status, 'over'); assert.equal(h.table(1).result, '1-0'); assert.equal(h.table(1).reason, 'checkmate');
});

test('tables survive a restart, a reconnecting player resumes with the private token, and clocks flag', () => {
 const {store, h, now} = hall(); const got = [];
 h.handle(peer('a', 'A'), {t: 'chess-sit', id: 2, control: 'blitz'}, (m) => got.push(m));
 const token = got.at(-1).token;
 h.handle(peer('b', 'B'), {t: 'chess-sit', id: 2}, () => {});
 h.handle(peer('a', 'A'), {t: 'chess-move', id: 2, from: 'd2', to: 'd4'}, () => {});
 const h2 = new ChessHall(store, () => now.t);
 assert.equal(h2.table(2).moves, 1); assert.equal(h2.table(2).status, 'playing');
 const back = []; h2.handle(peer('a2', 'A'), {t: 'chess-resume', id: 2, token}, (m) => back.push(m));
 assert.equal(back[0].t, 'chess-seat'); assert.equal(h2.table(2).white.peer, 'a2');
 const bad = []; h2.handle(peer('x', 'X'), {t: 'chess-resume', id: 2, token: 'guess'}, (m) => bad.push(m)); assert.equal(bad[0].t, 'chess-error');
 now.t += CONTROLS.blitz.base + 1;                       // Black never moves
 const out = h2.handle(peer('x', 'X'), {t: 'chess-flag', id: 2}, () => {});
 assert.equal(h2.table(2).status, 'over'); assert.equal(h2.table(2).result, '1-0'); assert.equal(h2.table(2).reason, 'time');
 assert.equal(out[0].table.status, 'over');
 assert.equal(publicTable(h2.table(2)).white, 'A');
});

test('draws by agreement need both players; a player who leaves mid-game resigns', () => {
 const {h} = hall();
 h.handle(peer('a', 'A'), {t: 'chess-sit', id: 3}, () => {}); h.handle(peer('b', 'B'), {t: 'chess-sit', id: 3}, () => {});
 h.handle(peer('a', 'A'), {t: 'chess-draw', id: 3}, () => {}); assert.equal(h.table(3).drawOffer, 'w');
 h.handle(peer('b', 'B'), {t: 'chess-draw', id: 3}, () => {}); assert.equal(h.table(3).result, '1/2-1/2');
 h.handle(peer('a', 'A'), {t: 'chess-sit', id: 4}, () => {}); h.handle(peer('b', 'B'), {t: 'chess-sit', id: 4}, () => {});
 h.handle(peer('b', 'B'), {t: 'chess-leave', id: 4}, () => {}); assert.equal(h.table(4).result, '1-0');
});

test('chess messages ride the presence socket and are rate limited', async () => {
 const {WorldHub} = await import('./src/world.ts');
 const {h} = hall();
 const mk = (p) => ({sent: [], att: p, send(d) { this.sent.push(JSON.parse(d)); }, serializeAttachment(v) { this.att = v; }, deserializeAttachment() { return this.att; }});
 const base = {x: 0, y: 1.7, z: 0, yaw: 0, m: 'walk', lastPos: 0, lastChat: 0, lastEmote: 0};
 const a = mk({id: 'aaaa', name: 'A', color: '#ffcf6e', ...base}), b = mk({id: 'bbbb', name: 'B', color: '#ffcf6e', ...base});
 const hub = new WorldHub({acceptWebSocket() {}, getWebSockets: () => [a, b]}, h);
 hub.message(a, JSON.stringify({t: 'chess-list'}));
 assert.equal(a.sent.at(-1).t, 'chess-tables'); assert.equal(a.sent.at(-1).tables.length, 4);
 hub.message(a, JSON.stringify({t: 'chess-sit', id: 1}));          // within 120 ms of the last chess message: dropped
 assert.equal(h.table(1).white, null);
 a.att.lastChess = 0; hub.message(a, JSON.stringify({t: 'chess-sit', id: 1}));
 assert.equal(h.table(1).white.name, 'A');
 assert.equal(b.sent.at(-1).t, 'chess-table');                     // everyone sees the table change
});

test('the four immortal games replay legally to checkmate and their turning points are the famous moves', () => {
 const famous = {opera: ['Nxb5', 'Qb8+'], immortal: ['Nd5', 'Bd6'], evergreen: ['Rad1', 'Qxd7+'], century: ['Na4', 'Be6']};
 for (const gm of T.GM_GAMES) {
  const g = new Chess(); g.loadPgn(gm.pgn); assert.ok(g.isCheckmate(), gm.id);
  assert.deepEqual(gm.turning.map((t) => g.history()[t.ply]), famous[gm.id], gm.id);
 }
});

test('every fallback Gauntlet puzzle is legal and its solution mates', () => {
 for (const p of T.PUZZLES) {
  const g = new Chess(p.fen);
  for (const u of p.solution) g.move({from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q'});
  assert.ok(g.isCheckmate(), p.id);
 }
});

test('the opening book is built from legal lines and names the opening', () => {
 const book = T.buildBook(Chess);
 const first = T.bookMoves(book, new Chess().fen()).map((m) => m.san);
 assert.deepEqual(first.slice(0, 2), ['e4', 'd4']);
 assert.equal(T.openingName(Chess, ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6']), 'Sicilian: Najdorf');
});

test('mind space finds pins, forks, x-rays and batteries; outposts are pawn-proof', () => {
 const pin = T.filaments(new Chess('4k3/8/8/1b6/8/3N4/8/5K2 w - - 0 1')).find((f) => f.type === 'PIN');
 assert.deepEqual(pin.path, ['b5', 'd3', 'f1']);
 assert.ok(!T.filaments(new Chess('4k3/8/8/1b6/8/8/3N4/5K2 w - - 0 1')).some((f) => f.type === 'PIN'), 'off the diagonal: no pin');
 const p2 = T.filaments(new Chess('4k3/8/8/8/1b6/8/3N4/4K3 w - - 0 1')).find((f) => f.type === 'PIN');
 assert.deepEqual(p2.path, ['b4', 'd2', 'e1']); assert.ok(p2.absolute);
 const fork = T.filaments(new Chess('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1'));
 assert.ok(!fork.some((f) => f.type === 'FORK' && f.color === 'w'));
 const fork2 = T.filaments(new Chess('r3k3/2N5/8/8/8/8/8/4K3 w - - 0 1')).find((f) => f.type === 'FORK' && f.color === 'w');
 assert.deepEqual(fork2.targets.sort(), ['a8', 'e8']);
 const bat = T.filaments(new Chess('4k3/8/8/8/8/8/4R3/4R1K1 w - - 0 1')).find((f) => f.type === 'BATTERY');
 assert.ok(bat);
 const xr = T.filaments(new Chess('4k3/8/8/4r3/8/8/4R3/4R1K1 w - - 0 1')).find((f) => f.type === 'XRAY_DEFENSE' && f.color === 'b');
 assert.ok(!xr);
 const op = T.outposts(new Chess('4k3/8/8/3P4/2P5/8/8/4K3 w - - 0 1'));
 for (const sq of ['b5', 'c6', 'e6']) assert.ok(op.w.includes(sq), sq);
 assert.ok(!op.w.includes('d5'), 'a pawn on the square is not an outpost');
 const op2 = T.outposts(new Chess('4k3/pp4pp/8/8/4P3/8/8/4K3 w - - 0 1'));
 assert.ok(op2.w.includes('d5') && !op2.w.includes('f5'), 'g7 can still come to g6 and hit f5');
 const ctl = T.controlMap(new Chess());
 assert.equal(ctl[21], 3); assert.equal(ctl[64 + 45], 3);
});

test('flow, multipliers, overdrive and ranks', () => {
 const mem = new Map(), store = {getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v)};
 const f = new O.FlowMomentumEngine(store);
 assert.equal(f.multiplier, 1);
 for (let i = 0; i < 3; i++) f.record('good');
 assert.equal(f.multiplier, 2);
 let od = null; for (let i = 0; i < 7; i++) { const r = f.record('brilliant'); if (r.overdrive) od = r; }
 assert.ok(od, 'flow fills into overdrive'); assert.equal(f.multiplier, 8);
 f.record('blunder'); assert.equal(f.streak, 0); assert.equal(f.multiplier, 1); assert.equal(f.overdrive, 0);
 assert.equal(new O.FlowMomentumEngine(store).xp, f.xp, 'XP persists in this browser');
 assert.deepEqual(O.RANKS.map((r) => r.name), ['NEOPHYTE OF THE GRID', '18TH & VINE TACTICIAN', 'BRONZE ARCHITECT', 'CYBER-GRIOT MASTER', 'SOVEREIGN ORACLE']);
 assert.equal(O.rankFor(40000).name, 'SOVEREIGN ORACLE');
 assert.equal(O.grade(5), 'brilliant'); assert.equal(O.grade(300), 'blunder');
 assert.equal(O.narrative([200, 250, 300, 50], ['good', 'good', 'good', 'blunder']), 'TRAGIC_OVERREACH');
 assert.equal(O.narrative([-300, -320, -400], ['good']), 'DESPERATE_IMPROVISATION');
 const m = new O.HowardMemory(store); m.result('win', 'Italian Game', 'e4');
 assert.match(new O.HowardMemory(store).greeting(), /beat me/);
});

test('Howard talks trash without crossing lines; every paragraph fits the subtitles', () => {
 const all = [...Object.values(O.LINES).flat()];
 for (const l of all) { assert.ok(l.length <= 140, l); assert.ok(!/\b(stupid|idiot|dumb|loser|trash)\b/i.test(l), l); }
 const p = new O.OracleProsodyEngine();
 for (const a of Object.keys(O.ARCHETYPES)) for (let i = 0; i < 4; i++) assert.ok(p.paragraph(a, {opening: 'Ruy Lopez'}).length < 400);
});

test('broadcast PGN parsing: round ids, games, clocks and the LIVE / EXPLORE timeline', () => {
 assert.equal(B.roundIdFrom('https://lichess.org/broadcast/tata-steel-2026/round-3/AbCd1234'), 'AbCd1234');
 assert.equal(B.roundIdFrom('AbCd1234'), 'AbCd1234'); assert.equal(B.roundIdFrom('https://evil.example/AbCd1234'), null);
 const pgn = '[Event "Test Open"]\n[White "Gold"]\n[Black "Obsidian"]\n[Result "*"]\n\n1. e4 { [%clk 1:30:00] } 1... e5 { [%clk 1:29:58] } 2. Nf3 { [%clk 1:29:40] } *\n\n\n[Event "Test Open"]\n[White "C"]\n[Black "D"]\n[Result "1-0"]\n\n1. d4 d5 1-0\n';
 const games = B.splitPgn(pgn); assert.equal(games.length, 2);
 const f = B.frames(Chess, games[0]); assert.equal(f.frames.length, 4); assert.equal(f.frames[3].san, 'Nf3'); assert.equal(f.frames[1].clock, 5400);
 const tl = new B.BroadcastTimelineController(); tl.load(f.frames.slice(0, 3)); assert.equal(tl.index, 2);
 tl.scrub(0); assert.equal(tl.live, false); tl.load(f.frames); assert.equal(tl.unseen, 1); assert.equal(tl.index, 0);
 tl.goLive(); assert.equal(tl.index, 3); assert.equal(tl.unseen, 0);
});

test('policies: the floor and the Stockfish worker may compile WebAssembly, nothing may eval', () => {
 const p = sitePagePolicy('/casino-floor/index.html');
 assert.match(p, /script-src 'self' 'wasm-unsafe-eval'/); assert.doesNotMatch(p, /'unsafe-eval'/);
 const w = sitePagePolicy('/casino-floor/stockfish-19-lite-single.js');
 assert.match(w, /script-src 'self' 'wasm-unsafe-eval'/); assert.doesNotMatch(w, /'unsafe-eval'|https:/);
});

test('the build ships the chess modules, Stockfish with its GPL licence, and chess.js', async () => {
 const {buildCasino} = await import('./deploy/build-casino.mjs');
 const {out} = buildCasino(), cf = join(out, 'casino-floor');
 for (const f of ['chess-game.js', 'chess-arena.js', 'chess-engine.js', 'chess-audio.js', 'chess-tactics.js', 'chess-oracle.js', 'chess-broadcast.js', 'chess-rules.js', 'stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm', 'STOCKFISH-LICENSE.txt', 'CHESSJS-LICENSE.txt'])
  assert.ok(existsSync(join(cf, f)), f);
 assert.ok(statSync(join(cf, 'stockfish-19-lite-single.wasm')).size > 1_000_000);
 assert.match(readFileSync(join(cf, 'STOCKFISH-LICENSE.txt'), 'utf8'), /GNU GENERAL PUBLIC LICENSE/);
 const rules = readFileSync(join(cf, 'chess-rules.js'), 'utf8'); assert.ok(!/from\s*["']chess\.js["']/.test(rules));
 const html = readFileSync(join(cf, 'index.html'), 'utf8');
 assert.ok(html.includes('STOCKFISH-LICENSE.txt') && html.includes('github.com/nmrugg/stockfish.js'), 'GPL source offer is linked in Help');
 assert.ok(html.includes("'wasm-unsafe-eval'"));
});

test('the AFROTRON promo ships web-sized and is mounted in the world', async () => {
 const {buildCasino} = await import('./deploy/build-casino.mjs');
 const {out} = buildCasino();
 const mp4 = join(out, 'media', 'afrotron-promo.mp4');
 assert.ok(existsSync(mp4) && existsSync(join(out, 'media', 'afrotron-promo.webp')));
 assert.ok(statSync(mp4).size < 25 * 1024 * 1024, 'Cloudflare assets must stay under 25 MiB');
 assert.ok(existsSync(join(out, 'casino-floor', 'promo-screen.js')));
 const walk = readFileSync(join(out, 'casino-floor', 'walk.js'), 'utf8');
 assert.ok(walk.includes('buildPromoScreen(scene') && walk.includes("u.kind === 'promo'"));
});
