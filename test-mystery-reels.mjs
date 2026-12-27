// MYSTERY REELS — battery. Proves: payline evaluation against hand-computed
// grids; expanding-wild behavior; free-spins trigger, ladder and the 20-spin
// round cap; vault bonus picks and settle math; the 5000x total-win cap;
// credit accounting (bet deducted, wins credited, balance never negative);
// GPS landmark integrity against the house tour data; and the campaign/money
// scan. Run: node --test test-mystery-reels.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const E = require('./axiom0-casino/floor/mystery-reels.js');
const F = 'axiom0-casino/floor/';
const read = (f) => readFileSync(f, 'utf8');

const BET = 250, LINE_BET = BET / 20; // 12.5 — every paytable value is even, so all pays are integers

/* A grid with no line wins, no scatters, no keys (hand-verified line by line). */
const BLANK = [
  ['K', 'A', 'Q'],
  ['K', 'A', 'Q'],
  ['Q', 'BASEBALL', 'K'],
  ['K', 'A', 'Q'],
  ['K', 'Q', 'A']
];
/* Scripted RNG: symbol base values in the cumulative weight table. */
const R = { RELIC: 0, CLOCK: 1, SCOUT: 3, TORCH: 6, STREETCAR: 10, SAX: 15, FOUNTAIN: 21,
  BBQ: 29, RIVER: 39, BASEBALL: 48, FOOTBALL: 55, A: 62, K: 72, Q: 82, SHUTTLE: 92, VAULT: 95, KEY: 98 };
function scriptedRng(values) {
  let i = 0;
  return function nextInt(bound) {
    const v = values[i % values.length]; i++;
    return bound === 100 ? v : v % bound;
  };
}
const gridDraws = (grid) => grid.flatMap((col) => col.map((s) => R[s]));
const blankDraws = gridDraws(BLANK);
function freshSession(balance = 2500) {
  return E.createSession({ startBalance: balance, lossLimit: balance, timeLimitMin: 100000 });
}

test('paytable anchors: the brief\'s five-of-a-kind values at the 250 base bet', () => {
  assert.equal(E.PAYTABLE.RELIC[5] * LINE_BET, 5000);
  assert.equal(E.PAYTABLE.CLOCK[5] * LINE_BET, 2500);
  assert.equal(E.PAYTABLE.SCOUT[5] * LINE_BET, 1000);
  assert.equal(E.PAYTABLE.TORCH[5] * LINE_BET, 750);
  assert.equal(E.PAYTABLE.STREETCAR[5] * LINE_BET, 500);
});

test('integer invariant: every pay at every bet option is an exact integer', () => {
  for (const bet of E.BET_OPTIONS)
    for (const sym of Object.keys(E.PAYTABLE))
      for (const n of [3, 4, 5])
        assert.ok(Number.isInteger(E.PAYTABLE[sym][n] * bet / 20), `${sym} x${n} @ ${bet}`);
  const total = Object.values(E.WEIGHTS).reduce((a, b) => a + b, 0);
  assert.equal(total, 100);
  assert.equal(E.LINES.length, 20);
});

test('hand-computed: five Arabia Relics on the middle line pay exactly 5000', () => {
  const grid = [
    ['A', 'RELIC', 'K'],
    ['K', 'RELIC', 'Q'],
    ['Q', 'RELIC', 'A'],
    ['BASEBALL', 'RELIC', 'FOOTBALL'],
    ['FOOTBALL', 'RELIC', 'BASEBALL']
  ];
  const ev = E.evaluate(grid, BET);
  assert.equal(ev.basePayout, 5000);
  assert.deepEqual(ev.lineWins.map((w) => [w.line, w.symbol, w.count, w.pay]), [[0, 'RELIC', 5, 5000]]);
  assert.equal(ev.scatterCount, 0);
  assert.equal(ev.bonusTriggered, false);
});

test('hand-computed: the blank grid pays nothing and triggers nothing', () => {
  const ev = E.evaluate(BLANK, BET);
  assert.equal(ev.basePayout, 0);
  assert.equal(ev.lineWins.length, 0);
  assert.equal(ev.scatterCount, 0);
  assert.equal(ev.bonusTriggered, false);
});

test('expanding wild: one Shuttlecock fills its reel and completes 3-of-a-kind lines', () => {
  const grid = [
    ['A', 'SCOUT', 'K'],
    ['K', 'SCOUT', 'Q'],
    ['SHUTTLE', 'TORCH', 'A'],
    ['BASEBALL', 'Q', 'FOOTBALL'],
    ['FOOTBALL', 'Q', 'BASEBALL']
  ];
  const ex = E.expandWilds(grid);
  assert.deepEqual(ex.expandedReels, [2]);
  assert.deepEqual(ex.grid[2], ['SHUTTLE', 'SHUTTLE', 'SHUTTLE']);
  const ev = E.evaluate(grid, BET);
  // Lines 0, 15 and 16 each read SCOUT, SCOUT, SHUTTLE(wild), Q, Q -> SCOUT x3 = 46 x 12.5 = 575.
  // Line 18 reads K, K, SHUTTLE(wild), BASEBALL, BASEBALL -> K x3 = 8 x 12.5 = 100.
  assert.equal(ev.basePayout, 1825);
  assert.deepEqual(ev.lineWins.map((w) => [w.line, w.symbol, w.count, w.pay]),
    [[0, 'SCOUT', 3, 575], [15, 'SCOUT', 3, 575], [16, 'SCOUT', 3, 575], [18, 'K', 3, 100]]);
  // The original grid object is not mutated by expansion.
  assert.equal(grid[2][1], 'TORCH');
});

test('wild does not substitute for scatter or bonus symbols', () => {
  const grid = [
    ['SHUTTLE', 'A', 'Q'],
    ['SHUTTLE', 'A', 'Q'],
    ['Q', 'BASEBALL', 'K'],
    ['K', 'A', 'Q'],
    ['K', 'Q', 'A']
  ];
  const ev = E.evaluate(grid, BET);
  assert.equal(ev.scatterCount, 0);
  assert.equal(ev.bonusTriggered, false);
});

test('hand-computed: three Vault Doors pay 2x total bet and award 8 free spins', () => {
  const grid = [
    ['VAULT', 'A', 'K'],
    ['K', 'Q', 'A'],
    ['Q', 'VAULT', 'BASEBALL'],
    ['BASEBALL', 'FOOTBALL', 'Q'],
    ['FOOTBALL', 'A', 'VAULT']
  ];
  const ev = E.evaluate(grid, BET);
  assert.equal(ev.scatterCount, 3);
  assert.equal(ev.scatterPay, 500);
  assert.equal(ev.freeSpinsAwarded, 8);
  assert.equal(ev.basePayout, 500);
});

test('free spins resolve inside spin() at the locked bet with the ladder applied', () => {
  // Base grid: 3 scatters (case above). Then 8 blank free spins.
  const scatterGrid = [
    ['VAULT', 'A', 'K'],
    ['K', 'Q', 'A'],
    ['Q', 'VAULT', 'BASEBALL'],
    ['BASEBALL', 'FOOTBALL', 'Q'],
    ['FOOTBALL', 'A', 'VAULT']
  ];
  const draws = [...gridDraws(scatterGrid), ...Array(8).fill(blankDraws).flat()];
  const out = E.spin(freshSession(), BET, scriptedRng(draws));
  assert.equal(out.result.freeSpinsPlayed, 8);
  assert.equal(out.result.freeSpinsAwarded, 8);
  assert.equal(out.result.freeSpinReturn, 0); // blank free spins return nothing
  assert.equal(out.result.payout, 500);       // the scatter pay only
  assert.equal(out.session.balance, 2500 - 250 + 500);
});

test('free-spin round cap: a 20-spin award with constant retriggers still plays exactly 20', () => {
  const fiveScatter = [
    ['VAULT', 'A', 'Q'],
    ['VAULT', 'A', 'Q'],
    ['VAULT', 'BASEBALL', 'K'],
    ['VAULT', 'A', 'Q'],
    ['VAULT', 'Q', 'A']
  ];
  const one = gridDraws(fiveScatter);
  const draws = [...one, ...Array(20).fill(one).flat()];
  const out = E.spin(freshSession(100000), BET, scriptedRng(draws));
  assert.equal(out.result.freeSpinsAwarded, 20);
  assert.equal(out.result.freeSpinsPlayed, 20);
});

test('vault bonus: 3 Keys park the session, picks reveal the pre-drawn board, settle math is exact', () => {
  const keyGrid = [
    ['KEY', 'A', 'Q'],
    ['KEY', 'A', 'Q'],
    ['KEY', 'BASEBALL', 'K'],
    ['K', 'A', 'Q'],
    ['K', 'Q', 'A']
  ];
  // Grid draws, then shuffle draws all zero (deterministic board rotation).
  const draws = [...gridDraws(keyGrid), ...Array(11).fill(0)];
  const out = E.spin(freshSession(), BET, scriptedRng(draws));
  assert.equal(out.result.vaultPending, true);
  assert.equal(out.session.state, 'VAULT');
  assert.equal(out.session.balance, 2500 - 250); // bet taken, nothing returned yet
  assert.throws(() => E.spin(out.session, BET, scriptedRng(blankDraws)), (e) => e.code === 'VAULT_OPEN');
  assert.throws(() => E.pickRelic(out.session, 12), (e) => e.code === 'BAD_PIN');

  const board = out.session.vault.board;
  assert.equal(board.length, 12);
  let s = out.session, last = null;
  for (const pin of [0, 1, 2]) {
    const pk = E.pickRelic(s, pin);
    s = pk.session; last = pk.reveal;
    if (pin === 0) assert.throws(() => E.pickRelic(s, 0), (e) => e.code === 'PIN_TAKEN');
  }
  assert.equal(last.settled, true);
  // Independent recomputation of the settle from the exposed board.
  let creditSumX = 0, multProduct = 1;
  for (const pin of [0, 1, 2]) {
    const pr = board[pin];
    if (pr.kind === 'credits') creditSumX += pr.x; else multProduct *= pr.x;
  }
  assert.equal(last.creditSumX, creditSumX);
  assert.equal(last.multProduct, multProduct);
  assert.equal(last.award, creditSumX * BET * multProduct);
  assert.equal(s.balance, 2500 - 250 + last.award);
  assert.equal(s.state, 'READY');
  assert.equal(s.vault, null);
});

test('the 5000x cap binds across base + free spins and reports itself', () => {
  const fiveScatter = [
    ['VAULT', 'A', 'Q'],
    ['VAULT', 'A', 'Q'],
    ['VAULT', 'BASEBALL', 'K'],
    ['VAULT', 'A', 'Q'],
    ['VAULT', 'Q', 'A']
  ];
  const allWild = Array(15).fill(R.SHUTTLE); // every free-spin grid all-wild: 20 lines x 500 x 12.5 = 125,000 each
  const draws = [...gridDraws(fiveScatter), ...Array(20).fill(allWild).flat()];
  const out = E.spin(freshSession(100000), BET, scriptedRng(draws));
  assert.equal(out.result.capped, true);
  assert.equal(out.result.payout, E.MAX_WIN_MULTIPLIER * BET);
});

test('credit accounting: bet deducted once, wins credited, balance never negative', () => {
  const s0 = freshSession(250);
  const out = E.spin(s0, BET, scriptedRng(blankDraws));
  assert.equal(out.session.balance, 0);
  assert.equal(out.session.totalWagered, 250);
  assert.equal(out.session.totalReturned, 0);
  assert.equal(out.result.classification, 'LOSS');
  assert.throws(() => E.spin(out.session, BET, scriptedRng(blankDraws)), (e) => e.code === 'SESSION_ENDED');
  assert.throws(() => E.spin(freshSession(), 60, scriptedRng(blankDraws)), (e) => e.code === 'BAD_BET');
  assert.throws(() => E.spin(freshSession(100), BET, scriptedRng(blankDraws)), (e) => e.code === 'INSUFFICIENT');
  // Input session is never mutated.
  assert.equal(s0.balance, 250);
  assert.equal(s0.spins, 0);
});

test('honest classification: a return below the bet is a partial return, never a win', () => {
  assert.equal(E.classify(0, 250), 'LOSS');
  assert.equal(E.classify(100, 250), 'PARTIAL_RETURN');
  assert.equal(E.classify(250, 250), 'PUSH');
  assert.equal(E.classify(300, 250), 'WIN');
});

test('GPS integrity: vault pins are the house tour-data coordinates, inside the map frame', () => {
  // Spot-checked verbatim against axiom0-casino/floor/kc-tour-data.js.
  const byName = Object.fromEntries(E.VAULT_SITES.map((s) => [s.name, s.at]));
  assert.deepEqual(byName['Union Station'], [39.0848, -94.5853]);
  assert.deepEqual(byName['Liberty Memorial'], [39.08028, -94.58611]);
  assert.deepEqual(byName['The Scout'], [39.0757, -94.5928]);
  assert.deepEqual(byName['18th & Vine'], [39.09123, -94.56336]);
  assert.deepEqual(byName['Arabia Steamboat'], [39.10978, -94.58149]);
  assert.deepEqual(byName['Country Club Plaza'], [39.04132, -94.59181]);
  assert.equal(E.VAULT_SITES.length, 12);
  for (const site of E.VAULT_SITES) {
    const p = E.project(site.at);
    assert.ok(p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1, site.name);
  }
  // Union Station -> Liberty Memorial is ~0.5 km, bearing roughly south.
  const leg = E.downrangeAndBearing(39.0848, -94.5853, 39.08028, -94.58611);
  assert.ok(leg.meters > 400 && leg.meters < 650, `meters=${leg.meters}`);
  assert.ok(leg.bearing > 170 && leg.bearing < 200, `bearing=${leg.bearing}`);
});

test('determinism: same seed, same session history', () => {
  const run = () => {
    let s = freshSession(100000);
    const rng = E.seededRng(99);
    for (let i = 0; i < 200; i++) {
      const out = E.spin(s, BET, rng); s = out.session;
      while (s.state === 'VAULT') { s = E.pickRelic(s, 0).session; if (s.state === 'VAULT') s = E.pickRelic(s, 1).session; if (s.state === 'VAULT') s = E.pickRelic(s, 2).session; }
      if (s.state === 'ENDED') break;
    }
    return [s.balance, s.logHash, s.spins];
  };
  assert.deepEqual(run(), run());
});

test('mini-sim smoke: seeded RTP over 50,000 spins sits in a sane band', () => {
  const rng = E.seededRng(31337);
  let s = freshSession(1000000000);
  let wagered = 0, returned = 0;
  for (let i = 0; i < 50000; i++) {
    const out = E.spin(s, BET, rng); s = out.session;
    wagered += BET; returned += out.result.payout;
    const pickedPins = new Set();
    while (s.state === 'VAULT') {
      let pin; do { pin = rng(12); } while (pickedPins.has(pin));
      pickedPins.add(pin);
      const pk = E.pickRelic(s, pin); s = pk.session;
      if (pk.reveal.settled) returned += pk.reveal.award;
    }
    if (s.state === 'ENDED') s = freshSession(1000000000);
  }
  const rtp = returned / wagered;
  assert.ok(rtp > 0.86 && rtp < 1.04, `rtp=${rtp}`);
});

test('campaign / money scan: no campaign content, no payment rails, credits-only language present', () => {
  const js = read(F + 'mystery-reels.js');
  const html = read(F + 'mystery-reels.html');
  const both = js + '\n' + html;
  for (const bad of [/howardricefor3rd/i, /campaign/i, /candidate/i, /vote for/i, /3rd district/i,
                     /stripe/i, /paypal/i, /venmo/i, /bitcoin/i, /ethereum/i, /usdc/i, /solana/i,
                     /checkout/i, /buy credits/i, /cash out/i, /withdraw/i]) {
    assert.ok(!bad.test(both), `forbidden pattern ${bad}`);
  }
  assert.match(both, /play credits only/i);
  assert.match(html, /no cash value/i);
  // No external resources: the page is self-contained.
  assert.ok(!/src="http|href="http|url\(http/.test(html), 'external resource reference');
  assert.ok(!/cdn/i.test(both), 'CDN reference');
});

test('page wiring: every element id the UI script looks up exists in the page', () => {
  const js = read(F + 'mystery-reels.js');
  const html = read(F + 'mystery-reels.html');
  const ids = new Set([...js.matchAll(/\$\('([A-Za-z]+)'\)/g)].map((m) => m[1]));
  assert.ok(ids.size > 20, `ids found: ${ids.size}`);
  for (const id of ids) assert.ok(html.includes(`id="${id}"`), `missing #${id}`);
  assert.match(html, /mystery-reels\.js/);
});
