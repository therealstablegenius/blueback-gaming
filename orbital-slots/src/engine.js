'use strict';
/**
 * ORBITAL SLOTS — deterministic core engine.
 * High-assurance rules:
 *  - Pure functions. No DOM, no timers, no I/O. Same input => same output.
 *  - Integer credits only. No floating-point money, ever.
 *  - Outcome is drawn once, at spin start, from the RNG. Animation and
 *    "stop" buttons can never change it (no illusion of control).
 *  - Symbol weights and paytable are exported constants: published odds.
 *  - No engineered near-misses. The grid shown is the grid drawn.
 *  - A payout below the bet is classified PARTIAL_RETURN (a net loss),
 *    never a win. The UI must not celebrate it.
 *  - Fail-safe: any invalid input throws before any state changes.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OrbitalEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  var REELS = 5, ROWS = 3;
  var LINES = Object.freeze([
    [1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2],
    [0,0,1,0,0],[2,2,1,2,2],[1,0,0,0,1],[1,2,2,2,1],[1,0,1,2,1]
  ].map(function (l) { return Object.freeze(l.slice()); }));

  /* Published symbol weights (per cell, total 100). Every cell independent. */
  var WEIGHTS = Object.freeze({
    STAR: 20, MOON: 19, COMET: 17, SAT: 13, PLANET: 11,
    GEM: 8, ROCKET: 4, WILD: 3, SCATTER: 5
  });
  var SYMBOLS = Object.freeze(Object.keys(WEIGHTS));

  /* Line pays per 1 credit on that line, left to right, best win per line. */
  var PAYTABLE = Object.freeze({
    STAR:   Object.freeze({3:5,   4:15,  5:40}),
    MOON:   Object.freeze({3:5,   4:15,  5:40}),
    COMET:  Object.freeze({3:8,   4:25,  5:75}),
    SAT:    Object.freeze({3:10,  4:30,  5:100}),
    PLANET: Object.freeze({3:15,  4:50,  5:150}),
    GEM:    Object.freeze({3:25,  4:100, 5:300}),
    ROCKET: Object.freeze({3:50,  4:250, 5:1000}),
    WILD:   Object.freeze({3:100, 4:500, 5:2500})
  });
  /* Scatter pays as a multiple of TOTAL bet; 3+ also awards free spins. */
  var SCATTER_PAY = Object.freeze({3:2, 4:5, 5:20, 6:50, 7:100});
  var FREE_SPINS_AWARDED = 8;
  var FREE_SPIN_MULTIPLIER = 2;
  var BET_OPTIONS = Object.freeze([10, 20, 50, 100]); /* total bet, 10 lines */
  var PROGRESSIVE_SEED = 1000;
  var PROGRESSIVE_CONTRIBUTION_PCT = 1; /* of each paid bet */

  function fail(code, msg) { var e = new Error(msg); e.code = code; throw e; }
  function isInt(n) { return typeof n === 'number' && Number.isInteger(n); }

  /* --- RNG -----------------------------------------------------------------
   * Live play: crypto.getRandomValues (rejection sampling, no modulo bias).
   * Tests/simulation: seeded mulberry32, fully deterministic.            */
  function cryptoRng() {
    var buf = new Uint32Array(1);
    return function nextInt(bound) {
      if (!isInt(bound) || bound <= 0) fail('BAD_BOUND', 'bound must be positive int');
      var limit = Math.floor(0x100000000 / bound) * bound;
      do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
      return buf[0] % bound;
    };
  }
  function seededRng(seed) {
    if (!isInt(seed)) fail('BAD_SEED', 'seed must be an integer');
    var a = seed >>> 0;
    return function nextInt(bound) {
      if (!isInt(bound) || bound <= 0) fail('BAD_BOUND', 'bound must be positive int');
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) % bound;
    };
  }

  var CUMULATIVE = (function () {
    var acc = 0, out = [];
    SYMBOLS.forEach(function (s) { acc += WEIGHTS[s]; out.push({ symbol: s, upto: acc }); });
    return Object.freeze(out);
  })();
  var TOTAL_WEIGHT = CUMULATIVE[CUMULATIVE.length - 1].upto; /* 100 */

  function drawSymbol(nextInt) {
    var r = nextInt(TOTAL_WEIGHT);
    for (var i = 0; i < CUMULATIVE.length; i++) if (r < CUMULATIVE[i].upto) return CUMULATIVE[i].symbol;
    fail('RNG_RANGE', 'rng returned out-of-range value'); /* unreachable if rng honours bound */
  }
  function drawGrid(nextInt) {
    var grid = [];
    for (var reel = 0; reel < REELS; reel++) {
      var col = [];
      for (var row = 0; row < ROWS; row++) col.push(drawSymbol(nextInt));
      grid.push(Object.freeze(col));
    }
    return Object.freeze(grid);
  }

  function validateGrid(grid) {
    if (!Array.isArray(grid) || grid.length !== REELS) fail('BAD_GRID', 'grid must have 5 reels');
    grid.forEach(function (col) {
      if (!Array.isArray(col) || col.length !== ROWS) fail('BAD_GRID', 'each reel must have 3 rows');
      col.forEach(function (s) { if (!WEIGHTS[s]) fail('BAD_GRID', 'unknown symbol ' + s); });
    });
  }

  /**
   * Evaluate a grid at a total bet. Pure. Returns frozen result:
   * { lineWins:[{line,symbol,count,pay}], scatterCount, scatterPay,
   *   freeSpinsAwarded, jackpot, basePayout }
   * basePayout excludes any progressive award and free-spin multiplier.
   */
  function evaluate(grid, totalBet) {
    validateGrid(grid);
    if (BET_OPTIONS.indexOf(totalBet) === -1) fail('BAD_BET', 'bet must be one of ' + BET_OPTIONS.join('/'));
    var perLine = totalBet / LINES.length;
    var lineWins = [], payout = 0, jackpot = false;

    LINES.forEach(function (line, idx) {
      var cells = line.map(function (row, reel) { return grid[reel][row]; });
      var best = null;
      Object.keys(PAYTABLE).forEach(function (sym) {
        var count = 0;
        for (var i = 0; i < REELS; i++) {
          if (cells[i] === sym || cells[i] === 'WILD') count++;
          else break;
        }
        if (count >= 3) {
          var pay = PAYTABLE[sym][count] * perLine;
          if (!best || pay > best.pay) best = { line: idx, symbol: sym, count: count, pay: pay };
        }
      });
      if (best) { lineWins.push(Object.freeze(best)); payout += best.pay; }
      var rockets = cells.every(function (c) { return c === 'ROCKET' || c === 'WILD'; });
      if (rockets) jackpot = true;
    });

    var scatterCount = 0;
    grid.forEach(function (col) { col.forEach(function (s) { if (s === 'SCATTER') scatterCount++; }); });
    var scatterPay = scatterCount >= 3
      ? (SCATTER_PAY[Math.min(scatterCount, 7)] || 100) * totalBet : 0;
    payout += scatterPay;

    return Object.freeze({
      lineWins: Object.freeze(lineWins),
      scatterCount: scatterCount,
      scatterPay: scatterPay,
      freeSpinsAwarded: scatterCount >= 3 ? FREE_SPINS_AWARDED : 0,
      jackpot: jackpot,
      basePayout: payout
    });
  }

  /* Honest outcome classification. A partial return is a net loss. */
  function classify(payout, totalBet) {
    if (!isInt(payout) || payout < 0) fail('BAD_PAYOUT', 'payout must be a non-negative integer');
    if (payout === 0) return 'LOSS';
    if (payout < totalBet) return 'PARTIAL_RETURN';
    if (payout === totalBet) return 'PUSH';
    return 'WIN';
  }

  /* --- Session state machine ----------------------------------------------
   * States: READY -> (spin) -> READY | BONUS | ENDED
   * Limits are fixed at session start and cannot be raised mid-session;
   * raising a limit requires ending the session (anti-chase invariant).  */
  function createSession(opts) {
    opts = opts || {};
    var startBalance = opts.startBalance === undefined ? 1000 : opts.startBalance;
    var lossLimit = opts.lossLimit === undefined ? 500 : opts.lossLimit;
    var timeLimitMin = opts.timeLimitMin === undefined ? 30 : opts.timeLimitMin;
    if (!isInt(startBalance) || startBalance <= 0) fail('BAD_SESSION', 'startBalance must be positive int');
    if (!isInt(lossLimit) || lossLimit <= 0 || lossLimit > startBalance) fail('BAD_SESSION', 'lossLimit must be 1..startBalance');
    if (!isInt(timeLimitMin) || timeLimitMin <= 0) fail('BAD_SESSION', 'timeLimitMin must be positive int');
    return Object.freeze({
      state: 'READY',
      balance: startBalance,
      startBalance: startBalance,
      lossLimit: lossLimit,
      timeLimitMin: timeLimitMin,
      startedAtMs: opts.nowMs === undefined ? null : opts.nowMs,
      freeSpinsRemaining: 0,
      lockedBet: null,
      progressiveTenths: PROGRESSIVE_SEED * 10,
      spins: 0, totalWagered: 0, totalReturned: 0,
      biggestWin: 0, bonuses: 0, jackpots: 0,
      logHash: '0'
    });
  }

  /* FNV-1a hash chain over the spin log: tamper-evident session record. */
  function chainHash(prev, record) {
    var s = prev + '|' + record;
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(16);
  }

  /**
   * spin(session, totalBet, nextInt, nowMs) -> { session: newSession, result }
   * Never mutates the input session. Throws (no state change) on any
   * invalid bet, insufficient balance, ended session, or breached limit.
   */
  function spin(session, totalBet, nextInt, nowMs) {
    if (!session || typeof session !== 'object') fail('BAD_SESSION', 'session required');
    if (session.state === 'ENDED') fail('SESSION_ENDED', 'session has ended; start a new one');
    if (typeof nextInt !== 'function') fail('BAD_RNG', 'rng function required');
    var inBonus = session.freeSpinsRemaining > 0;
    var bet = inBonus ? session.lockedBet : totalBet;
    if (BET_OPTIONS.indexOf(bet) === -1) fail('BAD_BET', 'bet must be one of ' + BET_OPTIONS.join('/'));
    var cost = inBonus ? 0 : bet;
    if (session.balance < cost) fail('INSUFFICIENT', 'balance below bet');
    if (nowMs !== undefined && session.startedAtMs !== null &&
        nowMs - session.startedAtMs > session.timeLimitMin * 60000 && !inBonus) {
      fail('TIME_LIMIT', 'session time limit reached');
    }

    var grid = drawGrid(nextInt);
    var ev = evaluate(grid, bet);
    var multiplier = inBonus ? FREE_SPIN_MULTIPLIER : 1;
    /* No retrigger during bonus: keeps the published RTP honest. */
    var awarded = inBonus ? 0 : ev.freeSpinsAwarded;

    var progressiveTenths = session.progressiveTenths +
      (inBonus ? 0 : bet * PROGRESSIVE_CONTRIBUTION_PCT / 10); /* 1% of bet, in tenths */
    var progressiveAward = 0;
    if (ev.jackpot) {
      progressiveAward = Math.floor(progressiveTenths / 10);
      progressiveTenths = PROGRESSIVE_SEED * 10;
    }
    var payout = ev.basePayout * multiplier + progressiveAward;
    var balance = session.balance - cost + payout;
    var net = balance - session.startBalance;
    var freeSpinsRemaining = session.freeSpinsRemaining - (inBonus ? 1 : 0) + awarded;
    var ended = freeSpinsRemaining === 0 &&
      (balance < BET_OPTIONS[0] || net <= -session.lossLimit);
    var endReason = !ended ? null
      : (net <= -session.lossLimit ? 'LOSS_LIMIT' : 'BALANCE_EXHAUSTED');

    var record = [session.spins + 1, bet, cost, grid.map(function (c) { return c.join(','); }).join('/'),
      payout, balance].join(':');
    var next = Object.freeze({
      state: ended ? 'ENDED' : (freeSpinsRemaining > 0 ? 'BONUS' : 'READY'),
      balance: balance,
      startBalance: session.startBalance,
      lossLimit: session.lossLimit,
      timeLimitMin: session.timeLimitMin,
      startedAtMs: session.startedAtMs,
      freeSpinsRemaining: freeSpinsRemaining,
      lockedBet: freeSpinsRemaining > 0 ? bet : null,
      progressiveTenths: progressiveTenths,
      spins: session.spins + 1,
      totalWagered: session.totalWagered + cost,
      totalReturned: session.totalReturned + payout,
      biggestWin: Math.max(session.biggestWin, payout),
      bonuses: session.bonuses + (awarded > 0 ? 1 : 0),
      jackpots: session.jackpots + (ev.jackpot ? 1 : 0),
      logHash: chainHash(session.logHash, record)
    });

    var result = Object.freeze({
      grid: grid, bet: bet, cost: cost, payout: payout,
      netThisSpin: payout - cost,
      classification: inBonus ? (payout > 0 ? 'WIN' : 'LOSS') : classify(payout, bet),
      lineWins: ev.lineWins, scatterCount: ev.scatterCount,
      freeSpinsAwarded: awarded, inBonus: inBonus, multiplier: multiplier,
      jackpot: ev.jackpot, progressiveAward: progressiveAward,
      progressivePool: Math.floor(next.progressiveTenths / 10),
      balanceAfter: balance, sessionNet: net,
      ended: ended, endReason: endReason, logHash: next.logHash
    });
    return Object.freeze({ session: next, result: result });
  }

  function endSession(session) {
    if (!session || session.state === 'ENDED') return session;
    var copy = {};
    Object.keys(session).forEach(function (k) { copy[k] = session[k]; });
    copy.state = 'ENDED';
    return Object.freeze(copy);
  }

  return Object.freeze({
    REELS: REELS, ROWS: ROWS, LINES: LINES, WEIGHTS: WEIGHTS, SYMBOLS: SYMBOLS,
    PAYTABLE: PAYTABLE, SCATTER_PAY: SCATTER_PAY,
    FREE_SPINS_AWARDED: FREE_SPINS_AWARDED, FREE_SPIN_MULTIPLIER: FREE_SPIN_MULTIPLIER,
    BET_OPTIONS: BET_OPTIONS, PROGRESSIVE_SEED: PROGRESSIVE_SEED,
    cryptoRng: cryptoRng, seededRng: seededRng,
    drawGrid: drawGrid, evaluate: evaluate, classify: classify,
    createSession: createSession, spin: spin, endSession: endSession
  });
});
