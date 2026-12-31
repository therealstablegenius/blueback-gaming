'use strict';
/**
 * MYSTERY REELS — a Kansas City mystery-vault slot. Deterministic core engine + page UI.
 * Pattern follows the house slot (orbital-slots/src/engine.js):
 *  - Pure engine functions. No DOM, no timers, no I/O in the engine half.
 *  - Integer credits only. No floating-point money, ever.
 *  - Outcome is drawn once, at spin start, from the RNG. Animation and
 *    "stop" buttons can never change it (no illusion of control).
 *  - Symbol weights and paytable are exported constants: published odds.
 *  - No engineered near-misses. The grid shown is the grid drawn.
 *  - A payout below the bet is classified PARTIAL_RETURN (a net loss),
 *    never a win. The UI must not celebrate it.
 *  - Play credits only. No real money, no crypto, no payment code.
 *
 * KANSAS CITY ASSETS (copied in, masters untouched — house asset law):
 *  - Landmark names + WGS-84 coordinates: axiom0-casino/floor/kc-tour-data.js
 *    (Howard's HISTORY and GUIDE lists). Only entries carrying numeric
 *    [lat, lon] in that file are used as vault pins.
 *  - District names/coords for the map frame: axiom0-casino/floor/kc-grid.js
 *    (DISTRICTS). Projection frame: equirectangular over the landmark bounds.
 *  - Distance/bearing readouts use the haversine of axiom0-casino/floor/
 *    gps-mapper.js (GPSMapper.downrangeAndBearing), re-implemented pure here.
 *
 * SYMBOL RE-SKIN (paytable structure/ratios from the design brief):
 *  Crystal Skull -> Arabia Relic (the Arabia steamboat's recovered treasure,
 *    River Market — Kansas City's real buried treasure) as the top symbol.
 *  Golden Idol -> Union Station Clock; Treasure Map -> The Scout;
 *  Compass -> Liberty Torch; Emerald Gem -> Streetcar; Scarab -> Vine
 *  Saxophone; Ankh -> City Fountain; plus KC Barbecue, Missouri River, and
 *  generic Baseball / Football (no team marks). Stone royals A/K/Q stay.
 *  WILD: the Shuttlecock (Nelson-Atkins lawn icon) — EXPANDING: when it
 *    lands anywhere on a reel it fills the whole reel before evaluation.
 *  SCATTER: the Vault Door. BONUS: the Vault Key.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MysteryReels = factory();
})(typeof self !== 'undefined' ? self : globalThis, function () {

  var REELS = 5, ROWS = 3;

  /* 20 fixed paylines: row index per reel (0 top, 1 middle, 2 bottom). */
  var LINES = Object.freeze([
    [1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2],
    [0,0,1,0,0],[2,2,1,2,2],[1,0,0,0,1],[1,2,2,2,1],[0,1,1,1,0],
    [2,1,1,1,2],[1,0,1,0,1],[1,2,1,2,1],[0,1,0,1,0],[2,1,2,1,2],
    [1,1,0,1,1],[1,1,2,1,1],[0,2,0,2,0],[2,0,2,0,2],[1,0,2,0,1]
  ].map(function (l) { return Object.freeze(l.slice()); }));

  /* Published symbol weights (per cell, total 100). Every cell independent. */
  var WEIGHTS = Object.freeze({
    RELIC: 1, CLOCK: 2, SCOUT: 3, TORCH: 4, STREETCAR: 5, SAX: 6,
    FOUNTAIN: 8, BBQ: 10, RIVER: 9, BASEBALL: 7, FOOTBALL: 7,
    A: 10, K: 10, Q: 10, SHUTTLE: 3, VAULT: 3, KEY: 2
  });
  var SYMBOLS = Object.freeze(Object.keys(WEIGHTS));
  var WILD = 'SHUTTLE', SCATTER = 'VAULT', BONUS = 'KEY';

  var NAMES = Object.freeze({
    RELIC: 'Arabia Relic', CLOCK: 'Union Station Clock', SCOUT: 'The Scout',
    TORCH: 'Liberty Torch', STREETCAR: 'Streetcar', SAX: 'Vine Saxophone',
    FOUNTAIN: 'City Fountain', BBQ: 'KC Barbecue', RIVER: 'Missouri River',
    BASEBALL: 'Baseball', FOOTBALL: 'Football',
    A: 'Stone A', K: 'Stone K', Q: 'Stone Q',
    SHUTTLE: 'Shuttlecock · WILD', VAULT: 'Vault Door · SCATTER', KEY: 'Vault Key · BONUS'
  });

  /* Line pays per 1 credit bet ON THAT LINE (line bet = total bet / 20).
   * All values are even, and every bet option is a multiple of 50, so every
   * payout is an exact integer. 5-of-a-kind anchors at the 250 base bet:
   * RELIC 5000, CLOCK 2500, SCOUT 1000, TORCH 750, STREETCAR 500. */
  var PAYTABLE = Object.freeze({
    RELIC:    Object.freeze({3:166, 4:266, 5:400}),
    CLOCK:    Object.freeze({3:112, 4:160, 5:200}),
    SCOUT:    Object.freeze({3:46,  4:60,  5:80}),
    TORCH:    Object.freeze({3:36,  4:48,  5:60}),
    STREETCAR:Object.freeze({3:26,  4:32,  5:40}),
    SAX:      Object.freeze({3:20,  4:26,  5:30}),
    FOUNTAIN: Object.freeze({3:14,  4:20,  5:24}),
    BBQ:      Object.freeze({3:12,  4:16,  5:20}),
    RIVER:    Object.freeze({3:10,  4:14,  5:18}),
    BASEBALL: Object.freeze({3:8,   4:10,  5:12}),
    FOOTBALL: Object.freeze({3:8,   4:10,  5:12}),
    A:        Object.freeze({3:8,   4:12,  5:14}),
    K:        Object.freeze({3:8,   4:10,  5:12}),
    Q:        Object.freeze({3:8,   4:10,  5:12}),
    SHUTTLE:  Object.freeze({3:78,  4:164, 5:500})
  });
  /* Scatter pays as a multiple of TOTAL bet; 3+ also awards free spins. */
  var SCATTER_PAY = Object.freeze({3:2, 4:5, 5:20});
  var FREE_SPINS = Object.freeze({3:8, 4:12, 5:20});
  var MAX_FREE_SPINS = 20;               /* balance cap, retriggers included */
  var FS_LADDER = Object.freeze([1, 2, 3]); /* x per retrigger depth 0,1,2+ */
  /* Hard cap: one paid spin (base + its free spins + its vault bonus) can
   * never return more than 5000x the total bet. Enforced, never open-ended. */
  var MAX_WIN_MULTIPLIER = 5000;
  var BET_OPTIONS = Object.freeze([50, 100, 250, 500, 1000]);
  var PICKS = 3, PINS = 12;

  /* The KC vault: 12 landmark pins. name + [lat, lon] copied verbatim from
   * kc-tour-data.js (HISTORY/GUIDE entries with numeric coordinates). */
  var VAULT_SITES = Object.freeze([
    Object.freeze({ name: 'Union Station',          at: Object.freeze([39.0848,  -94.5853]) }),
    Object.freeze({ name: 'Liberty Memorial',       at: Object.freeze([39.08028, -94.58611]) }),
    Object.freeze({ name: 'The Scout',              at: Object.freeze([39.0757,  -94.5928]) }),
    Object.freeze({ name: '18th & Vine',            at: Object.freeze([39.09123, -94.56336]) }),
    Object.freeze({ name: 'City Hall',              at: Object.freeze([39.10057, -94.578]) }),
    Object.freeze({ name: 'Power & Light Building', at: Object.freeze([39.09751, -94.58474]) }),
    Object.freeze({ name: 'Municipal Auditorium',   at: Object.freeze([39.09835, -94.58642]) }),
    Object.freeze({ name: 'River Market',           at: Object.freeze([39.11241, -94.58413]) }),
    Object.freeze({ name: 'Arabia Steamboat',       at: Object.freeze([39.10978, -94.58149]) }),
    Object.freeze({ name: 'Kauffman Center',        at: Object.freeze([39.0937,  -94.58682]) }),
    Object.freeze({ name: 'Country Club Plaza',     at: Object.freeze([39.04132, -94.59181]) }),
    Object.freeze({ name: 'Nelson-Atkins Museum',   at: Object.freeze([39.04531, -94.58084]) })
  ]);
  /* Prize pool shuffled onto the 12 pins at trigger: 10 credit prizes
   * (multiples of the triggering total bet) + 2 multiplier tokens that
   * multiply the SUM of the credit prizes picked. */
  var VAULT_PRIZES = Object.freeze([
    Object.freeze({ kind: 'credits', x: 2 }),  Object.freeze({ kind: 'credits', x: 3 }),
    Object.freeze({ kind: 'credits', x: 4 }),  Object.freeze({ kind: 'credits', x: 5 }),
    Object.freeze({ kind: 'credits', x: 6 }),  Object.freeze({ kind: 'credits', x: 8 }),
    Object.freeze({ kind: 'credits', x: 10 }), Object.freeze({ kind: 'credits', x: 12 }),
    Object.freeze({ kind: 'credits', x: 15 }), Object.freeze({ kind: 'credits', x: 20 }),
    Object.freeze({ kind: 'mult', x: 2 }),     Object.freeze({ kind: 'mult', x: 3 })
  ]);
  /* Map frame for pins/backdrop: bounds covering every pin (from the data). */
  var MAP_BOUNDS = Object.freeze({ latMin: 39.03, latMax: 39.125, lonMin: -94.61, lonMax: -94.55 });

  function fail(code, msg) { var e = new Error(msg); e.code = code; throw e; }
  function isInt(n) { return typeof n === 'number' && Number.isInteger(n); }

  /* --- RNG (same discipline as orbital-slots) ---------------------------- */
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
    fail('RNG_RANGE', 'rng returned out-of-range value');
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

  /* Expanding wild: any reel containing the Shuttlecock becomes all-wild.
   * Pure: returns a new grid plus the list of expanded reels. */
  function expandWilds(grid) {
    var expanded = [];
    var out = grid.map(function (col, reel) {
      if (col.indexOf(WILD) === -1) return col;
      expanded.push(reel);
      return Object.freeze([WILD, WILD, WILD]);
    });
    return Object.freeze({ grid: Object.freeze(out), expandedReels: Object.freeze(expanded) });
  }

  function validateGrid(grid) {
    if (!Array.isArray(grid) || grid.length !== REELS) fail('BAD_GRID', 'grid must have 5 reels');
    grid.forEach(function (col) {
      if (!Array.isArray(col) || col.length !== ROWS) fail('BAD_GRID', 'each reel must have 3 rows');
      col.forEach(function (s) { if (!WEIGHTS[s]) fail('BAD_GRID', 'unknown symbol ' + s); });
    });
  }

  /**
   * Evaluate a grid at a total bet. Wild expansion is applied first.
   * Pure. Returns frozen result with line wins (best win per line),
   * scatter count/pay, free spins awarded, and bonus trigger flag.
   */
  function evaluate(rawGrid, totalBet) {
    validateGrid(rawGrid);
    if (BET_OPTIONS.indexOf(totalBet) === -1) fail('BAD_BET', 'bet must be one of ' + BET_OPTIONS.join('/'));
    var ex = expandWilds(rawGrid);
    var grid = ex.grid;
    var lineBet = totalBet / LINES.length;
    var lineWins = [], payout = 0;

    LINES.forEach(function (line, idx) {
      var cells = line.map(function (row, reel) { return grid[reel][row]; });
      var best = null;
      Object.keys(PAYTABLE).forEach(function (sym) {
        var count = 0;
        for (var i = 0; i < REELS; i++) {
          if (cells[i] === sym || cells[i] === WILD) count++;
          else break;
        }
        if (count >= 3) {
          var pay = PAYTABLE[sym][count] * lineBet;
          if (!best || pay > best.pay) best = { line: idx, symbol: sym, count: count, pay: pay };
        }
      });
      if (best) { lineWins.push(Object.freeze(best)); payout += best.pay; }
    });

    var scatterCount = 0, bonusCount = 0;
    grid.forEach(function (col) { col.forEach(function (s) {
      if (s === SCATTER) scatterCount++;
      if (s === BONUS) bonusCount++;
    }); });
    var scatterPay = scatterCount >= 3
      ? (SCATTER_PAY[Math.min(scatterCount, 5)] || 20) * totalBet : 0;
    payout += scatterPay;

    return Object.freeze({
      grid: grid,
      expandedReels: ex.expandedReels,
      lineWins: Object.freeze(lineWins),
      scatterCount: scatterCount,
      scatterPay: scatterPay,
      freeSpinsAwarded: scatterCount >= 3 ? FREE_SPINS[Math.min(scatterCount, 5)] : 0,
      bonusTriggered: bonusCount >= 3,
      bonusCount: bonusCount,
      basePayout: payout
    });
  }

  function classify(payout, totalBet) {
    if (!isInt(payout) || payout < 0) fail('BAD_PAYOUT', 'payout must be a non-negative integer');
    if (payout === 0) return 'LOSS';
    if (payout < totalBet) return 'PARTIAL_RETURN';
    if (payout === totalBet) return 'PUSH';
    return 'WIN';
  }

  /* Haversine distance + initial bearing, after gps-mapper.js. */
  function downrangeAndBearing(lat1, lon1, lat2, lon2) {
    var r = Math.PI / 180, p1 = lat1 * r, p2 = lat2 * r;
    var dl = (lon2 - lon1) * r, dp = (lat2 - lat1) * r;
    var a = Math.sin(dp / 2) * Math.sin(dp / 2) +
      Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
    var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    var y = Math.sin(dl) * Math.cos(p2);
    var x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return { meters: 6378137.0 * c, bearing: ((Math.atan2(y, x) * 180 / Math.PI) + 360) % 360 };
  }
  /* Equirectangular projection of a [lat, lon] into the map frame (0..1). */
  function project(at) {
    return {
      x: (at[1] - MAP_BOUNDS.lonMin) / (MAP_BOUNDS.lonMax - MAP_BOUNDS.lonMin),
      y: (MAP_BOUNDS.latMax - at[0]) / (MAP_BOUNDS.latMax - MAP_BOUNDS.latMin)
    };
  }

  function chainHash(prev, record) {
    var s = prev + '|' + record;
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(16);
  }

  function shuffle(arr, nextInt) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = nextInt(i + 1);
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* --- Session state machine ----------------------------------------------
   * States: READY -> (spin) -> READY | VAULT | ENDED
   * Free spins resolve inside spin() (auto-played at the locked bet, as in
   * orbital-slots). The vault bonus is the one interactive feature: spin()
   * parks the session in VAULT with a pre-shuffled prize board, and
   * pickRelic() reveals picks — the board was drawn once, at trigger.    */
  function createSession(opts) {
    opts = opts || {};
    var startBalance = opts.startBalance === undefined ? 2500 : opts.startBalance;
    var lossLimit = opts.lossLimit === undefined ? 1250 : opts.lossLimit;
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
      vault: null,
      spins: 0, totalWagered: 0, totalReturned: 0,
      biggestWin: 0, freeSpinRounds: 0, vaultRounds: 0,
      logHash: '0'
    });
  }

  function endSession(session) {
    if (!session || session.state === 'ENDED') return session;
    var copy = {};
    Object.keys(session).forEach(function (k) { copy[k] = session[k]; });
    copy.state = 'ENDED';
    return Object.freeze(copy);
  }

  /**
   * spin(session, totalBet, nextInt, nowMs) -> { session, result }
   * Resolves the base spin and the full free-spin round it triggers.
   * If the vault bonus triggers (on the base spin or any free spin), the
   * session parks in VAULT; result.vaultPending is true and the caller
   * drives pickRelic() to settle it. The 5000x cap spans the whole paid
   * spin: base + free spins + (later) the vault award.
   */
  function spin(session, totalBet, nextInt, nowMs) {
    if (!session || typeof session !== 'object') fail('BAD_SESSION', 'session required');
    if (session.state === 'ENDED') fail('SESSION_ENDED', 'session has ended; start a new one');
    if (session.state === 'VAULT') fail('VAULT_OPEN', 'settle the vault bonus before spinning again');
    if (typeof nextInt !== 'function') fail('BAD_RNG', 'rng function required');
    if (BET_OPTIONS.indexOf(totalBet) === -1) fail('BAD_BET', 'bet must be one of ' + BET_OPTIONS.join('/'));
    if (session.balance < totalBet) fail('INSUFFICIENT', 'balance below bet');
    if (nowMs !== undefined && session.startedAtMs !== null &&
        nowMs - session.startedAtMs > session.timeLimitMin * 60000) {
      fail('TIME_LIMIT', 'session time limit reached');
    }

    var cap = MAX_WIN_MULTIPLIER * totalBet;
    var balance = session.balance - totalBet;
    var returned = 0, capped = false;
    function credit(amount) {
      var room = cap - returned;
      if (amount > room) { capped = true; amount = Math.max(room, 0); }
      returned += amount;
      return amount;
    }

    var baseGrid = drawGrid(nextInt);
    var baseEv = evaluate(baseGrid, totalBet);
    credit(baseEv.basePayout);

    /* Free-spin round: queue of {depth} spins; retriggers append at the
     * next ladder depth; the balance of remaining spins never exceeds
     * MAX_FREE_SPINS. */
    var fsPlayed = 0, fsAwardedTotal = 0, fsReturn = 0, vaultPending = baseEv.bonusTriggered;
    var fsDetail = [];
    var queue = [];
    if (baseEv.freeSpinsAwarded > 0) {
      var n0 = Math.min(baseEv.freeSpinsAwarded, MAX_FREE_SPINS);
      fsAwardedTotal += n0;
      for (var i = 0; i < n0; i++) queue.push(0);
    }
    while (queue.length > 0) {
      var depth = queue.shift();
      var mult = FS_LADDER[Math.min(depth, FS_LADDER.length - 1)];
      var ev = evaluate(drawGrid(nextInt), totalBet);
      fsPlayed++;
      var fsCredited = credit(ev.basePayout * mult);
      fsReturn += fsCredited;
      fsDetail.push(Object.freeze({ grid: ev.grid, mult: mult, payout: fsCredited }));
      if (ev.bonusTriggered) vaultPending = true;
      if (ev.freeSpinsAwarded > 0) {
        /* Cap is on the round TOTAL: played + still queued + newly awarded
         * can never exceed MAX_FREE_SPINS. */
        var roomFs = MAX_FREE_SPINS - (fsPlayed + queue.length);
        var add = Math.min(ev.freeSpinsAwarded, Math.max(roomFs, 0));
        fsAwardedTotal += add;
        for (var k = 0; k < add; k++) queue.push(depth + 1);
      }
    }

    var vault = null;
    if (vaultPending) {
      vault = Object.freeze({
        board: Object.freeze(shuffle(VAULT_PRIZES, nextInt)),
        picksLeft: PICKS,
        picked: Object.freeze([]),
        bet: totalBet,
        priorReturn: returned,
        capped: capped
      });
    }

    balance += returned;
    var net = balance - session.startBalance;
    var ended = !vaultPending &&
      (balance < BET_OPTIONS[0] || net <= -session.lossLimit);
    var endReason = !ended ? null
      : (net <= -session.lossLimit ? 'LOSS_LIMIT' : 'BALANCE_EXHAUSTED');

    var record = [session.spins + 1, totalBet, baseGrid.map(function (c) { return c.join(','); }).join('/'),
      returned, balance, fsPlayed].join(':');
    var next = Object.freeze({
      state: ended ? 'ENDED' : (vaultPending ? 'VAULT' : 'READY'),
      balance: balance,
      startBalance: session.startBalance,
      lossLimit: session.lossLimit,
      timeLimitMin: session.timeLimitMin,
      startedAtMs: session.startedAtMs,
      vault: vault,
      spins: session.spins + 1,
      totalWagered: session.totalWagered + totalBet,
      totalReturned: session.totalReturned + returned,
      biggestWin: Math.max(session.biggestWin, returned),
      freeSpinRounds: session.freeSpinRounds + (fsPlayed > 0 ? 1 : 0),
      vaultRounds: session.vaultRounds + (vaultPending ? 1 : 0),
      logHash: chainHash(session.logHash, record)
    });

    var result = Object.freeze({
      grid: baseEv.grid, rawGrid: baseGrid,
      expandedReels: baseEv.expandedReels,
      bet: totalBet, cost: totalBet,
      payout: returned, netThisSpin: returned - totalBet,
      classification: classify(returned, totalBet),
      lineWins: baseEv.lineWins,
      scatterCount: baseEv.scatterCount, scatterPay: baseEv.scatterPay,
      freeSpinsPlayed: fsPlayed, freeSpinsAwarded: fsAwardedTotal, freeSpinReturn: fsReturn,
      fsDetail: Object.freeze(fsDetail),
      vaultPending: vaultPending,
      capped: capped,
      balanceAfter: balance, sessionNet: net,
      ended: ended, endReason: endReason, logHash: next.logHash
    });
    return Object.freeze({ session: next, result: result });
  }

  /**
   * pickRelic(session, pinIndex) -> { session, reveal }
   * Reveals one pin from the board drawn at trigger. On the final pick the
   * bonus settles: credit prizes sum, multiplier tokens multiply that sum,
   * the remainder of the paid spin's 5000x cap is enforced, and the award
   * is credited. Throws (no state change) on any invalid pick.
   */
  function pickRelic(session, pinIndex) {
    if (!session || session.state !== 'VAULT' || !session.vault) fail('NO_VAULT', 'no vault bonus is open');
    if (!isInt(pinIndex) || pinIndex < 0 || pinIndex >= PINS) fail('BAD_PIN', 'pin must be 0..' + (PINS - 1));
    var v = session.vault;
    if (v.picked.indexOf(pinIndex) !== -1) fail('PIN_TAKEN', 'that relic is already revealed');
    var prize = v.board[pinIndex];
    var picked = v.picked.concat([pinIndex]);
    var picksLeft = v.picksLeft - 1;

    if (picksLeft > 0) {
      var mid = Object.freeze({
        board: v.board, picksLeft: picksLeft, picked: Object.freeze(picked),
        bet: v.bet, priorReturn: v.priorReturn, capped: v.capped
      });
      var copyMid = {};
      Object.keys(session).forEach(function (k) { copyMid[k] = session[k]; });
      copyMid.vault = mid;
      return Object.freeze({
        session: Object.freeze(copyMid),
        reveal: Object.freeze({ pin: pinIndex, prize: prize, picksLeft: picksLeft, settled: false, award: 0 })
      });
    }

    /* Settle. */
    var creditSumX = 0, multProduct = 1;
    picked.forEach(function (p) {
      var pr = v.board[p];
      if (pr.kind === 'credits') creditSumX += pr.x; else multProduct *= pr.x;
    });
    var rawAward = creditSumX * v.bet * multProduct;
    var room = MAX_WIN_MULTIPLIER * v.bet - v.priorReturn;
    var award = rawAward, cappedNow = v.capped;
    if (award > room) { award = Math.max(room, 0); cappedNow = true; }
    var balance = session.balance + award;
    var net = balance - session.startBalance;
    var ended = balance < BET_OPTIONS[0] || net <= -session.lossLimit;
    var endReason = !ended ? null
      : (net <= -session.lossLimit ? 'LOSS_LIMIT' : 'BALANCE_EXHAUSTED');
    var record = ['vault', v.bet, picked.join(','), award, balance].join(':');
    var next = Object.freeze({
      state: ended ? 'ENDED' : 'READY',
      balance: balance,
      startBalance: session.startBalance,
      lossLimit: session.lossLimit,
      timeLimitMin: session.timeLimitMin,
      startedAtMs: session.startedAtMs,
      vault: null,
      spins: session.spins,
      totalWagered: session.totalWagered,
      totalReturned: session.totalReturned + award,
      biggestWin: Math.max(session.biggestWin, award),
      freeSpinRounds: session.freeSpinRounds,
      vaultRounds: session.vaultRounds,
      logHash: chainHash(session.logHash, record)
    });
    return Object.freeze({
      session: next,
      reveal: Object.freeze({
        pin: pinIndex, prize: prize, picksLeft: 0, settled: true,
        award: award, rawAward: rawAward, creditSumX: creditSumX,
        multProduct: multProduct, capped: cappedNow,
        balanceAfter: balance, ended: ended, endReason: endReason
      })
    });
  }

  return Object.freeze({
    REELS: REELS, ROWS: ROWS, LINES: LINES, WEIGHTS: WEIGHTS, SYMBOLS: SYMBOLS,
    NAMES: NAMES, PAYTABLE: PAYTABLE, SCATTER_PAY: SCATTER_PAY,
    FREE_SPINS: FREE_SPINS, MAX_FREE_SPINS: MAX_FREE_SPINS, FS_LADDER: FS_LADDER,
    MAX_WIN_MULTIPLIER: MAX_WIN_MULTIPLIER, BET_OPTIONS: BET_OPTIONS,
    PICKS: PICKS, PINS: PINS, VAULT_SITES: VAULT_SITES, VAULT_PRIZES: VAULT_PRIZES,
    MAP_BOUNDS: MAP_BOUNDS, WILD: WILD, SCATTER: SCATTER, BONUS: BONUS,
    cryptoRng: cryptoRng, seededRng: seededRng,
    drawGrid: drawGrid, expandWilds: expandWilds, evaluate: evaluate,
    classify: classify, downrangeAndBearing: downrangeAndBearing, project: project,
    createSession: createSession, spin: spin, pickRelic: pickRelic, endSession: endSession
  });
});

/* ============================ PAGE UI (browser only) ============================
 * Follows the orbital-slots page pattern: outcome drawn before the reels move,
 * honest banner language per outcome class, spin receipt, session limits locked
 * at start, reality check, exportable audit log. Sound is synthesized tones,
 * distinct per honest outcome class; a partial return never gets a win sound. */
if (typeof document !== 'undefined' && typeof window !== 'undefined') {
(function () {
'use strict';
var E = window.MysteryReels;
var GLYPH = { RELIC:'🏺', CLOCK:'🕐', SCOUT:'🐎', TORCH:'🔥', STREETCAR:'🚋', SAX:'🎷',
  FOUNTAIN:'⛲', BBQ:'🍖', RIVER:'🌊', BASEBALL:'⚾', FOOTBALL:'🏈',
  A:'A', K:'K', Q:'Q', SHUTTLE:'🏸', VAULT:'🚪', KEY:'🗝️' };
var $ = function (id) { return document.getElementById(id); };
var fmt = function (n) { return n.toLocaleString('en-US'); };
var signed = function (n) { return (n > 0 ? '+' : '') + fmt(n); };
var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

var session = null, bet = 250, spinning = false, skipAnim = false;
var autoLeft = 0, autoTotal = 0, paidSpins = 0;
var records = [], soundOn = true, turbo = false, audio = null, startWall = null, clockTimer = null;
var rng = E.cryptoRng();

/* --- grid --- */
var cells = [];
(function buildGrid() {
  var g = $('grid');
  for (var row = 0; row < 3; row++) for (var reel = 0; reel < 5; reel++) {
    var d = document.createElement('div'); d.className = 'cell';
    d.innerHTML = '<div class="g">🏺</div><div class="n">ARABIA RELIC</div>';
    g.appendChild(d); cells[reel * 3 + row] = d;
  }
})();
function paintCell(reel, row, sym, cls) {
  var c = cells[reel * 3 + row];
  c.className = 'cell' + (cls ? ' ' + cls : '');
  c.querySelector('.g').textContent = GLYPH[sym];
  c.querySelector('.n').textContent = E.NAMES[sym].toUpperCase();
}
function paintGrid(grid, winCells, scatterCells, wildReels) {
  for (var reel = 0; reel < 5; reel++) for (var row = 0; row < 3; row++) {
    var key = reel + ',' + row, cls = '';
    if (winCells && winCells[key]) cls = 'win';
    else if (scatterCells && scatterCells[key]) cls = 'scatter';
    else if (wildReels && wildReels.indexOf(reel) !== -1) cls = 'wildreel';
    paintCell(reel, row, grid[reel][row], cls);
  }
}

/* --- sound --- */
function tone(freq, dur, type, delay) {
  if (!soundOn) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    var t = audio.currentTime + (delay || 0), o = audio.createOscillator(), g = audio.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur);
  } catch (e) { /* sound is optional, never blocks play */ }
}
var sfx = {
  stop: function () { tone(220, .07, 'triangle'); },
  win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, .22, 'sine', i * .09); }); },
  big: function () { [523, 659, 784, 1047, 1319, 1568].forEach(function (f, i) { tone(f, .3, 'sine', i * .11); }); },
  partial: function () { tone(330, .15, 'sine'); },
  loss: function () {},
  bonus: function () { [392, 523, 659, 784].forEach(function (f, i) { tone(f, .25, 'triangle', i * .12); }); },
  pick: function () { tone(880, .12, 'triangle'); }
};

/* --- odds panel, generated from the engine's own constants --- */
(function odds() {
  var rows = Object.keys(E.PAYTABLE).map(function (s) {
    var p = E.PAYTABLE[s];
    return '<tr><td>' + GLYPH[s] + ' ' + E.NAMES[s] + '</td><td>' + E.WEIGHTS[s] + '%</td><td>' +
      fmt(p[3] * 250 / 20) + '</td><td>' + fmt(p[4] * 250 / 20) + '</td><td>' + fmt(p[5] * 250 / 20) + '</td></tr>';
  }).join('');
  rows += '<tr><td>🚪 Vault Door · SCATTER</td><td>' + E.WEIGHTS.VAULT + '%</td><td colspan="3">3+ anywhere: free spins (8/12/20) + 2×/5×/20× total bet</td></tr>';
  rows += '<tr><td>🗝️ Vault Key · BONUS</td><td>' + E.WEIGHTS.KEY + '%</td><td colspan="3">3+ anywhere: the KC Vault — pick 3 of 12 landmark relics</td></tr>';
  rows += '<tr><td>🏸 Shuttlecock · WILD</td><td>' + E.WEIGHTS.SHUTTLE + '%</td><td colspan="3">Substitutes for every symbol except SCATTER and BONUS, and EXPANDS to fill its reel</td></tr>';
  $('odds').innerHTML = '<table><tr><th>Symbol</th><th>Weight/cell</th><th>3 of a kind</th><th>4</th><th>5</th></tr>' + rows +
    '</table><p class="fine">Pays shown at the 250-credit base bet (line bet 12.5 × 20 lines — every pay is an exact ' +
    'integer at every bet option). Line pays are per credit on that line, left to right, best win per line only. ' +
    'Free spins play at the locked bet on a multiplier ladder of ×' + E.FS_LADDER.join('/×') +
    ' by retrigger depth; the free-spin balance can never exceed ' + E.MAX_FREE_SPINS + '. ' +
    'One paid spin — base game, its free spins and its vault bonus together — can never return more than ' +
    fmt(E.MAX_WIN_MULTIPLIER) + '× the total bet. The cap is enforced in the engine, not the display.</p>';
})();

function refreshStats() {
  if (!session) return;
  $('balance').textContent = fmt(session.balance);
  var net = session.balance - session.startBalance, el = $('net');
  el.textContent = signed(net); el.className = 'v ' + (net > 0 ? 'pos' : net < 0 ? 'neg' : '');
  $('spins').textContent = fmt(session.spins);
  $('betReadout').textContent = fmt(bet);
  $('betBox').textContent = fmt(bet);
}
function tickClock() {
  if (!startWall) return;
  var s = Math.floor((Date.now() - startWall) / 1000);
  $('clock').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
function banner(text, cls) { var b = $('banner'); b.textContent = text; b.className = cls || ''; }
function setControls() {
  var active = session && session.state !== 'ENDED';
  var inVault = session && session.state === 'VAULT';
  $('spinBtn').disabled = !active || inVault;
  $('spinBtn').textContent = !session ? 'START SESSION FIRST'
    : session.state === 'ENDED' ? 'SESSION ENDED'
    : inVault ? 'THE VAULT IS OPEN'
    : spinning ? 'SKIP ANIMATION' : 'SPIN · ' + fmt(bet);
  $('autoBtn').disabled = !active || spinning || inVault;
  $('autoBtn').textContent = autoLeft > 0 ? 'Stop auto (' + autoLeft + ')' : 'AUTO';
  $('endBtn').disabled = !active;
  $('betMinus').disabled = !active || spinning || inVault;
  $('betPlus').disabled = !active || spinning || inVault;
  $('maxBetBtn').disabled = !active || spinning || inVault;
}
function renderHistory() {
  if (!records.length) { $('history').innerHTML = '<p class="fine">No spins yet.</p>'; return; }
  var rows = records.slice(-8).reverse().map(function (r) {
    return '<tr><td>#' + r.n + '</td><td>' + fmt(r.bet) + '</td><td>' + fmt(r.payout) + '</td><td>' +
      signed(r.net) + '</td><td>' + r.cls.replace('_', ' ') + '</td></tr>';
  }).join('');
  $('history').innerHTML = '<table><tr><th>Spin</th><th>Bet</th><th>Returned</th><th>Net</th><th>Outcome</th></tr>' +
    rows + '</table><p class="fine">Log hash (tamper-evident chain): ' + (session ? session.logHash : '—') + '</p>';
}
function receiptValues(cost, returned) {
  var net = returned - cost;
  var kind = net > 0 ? 'Net win' : net < 0 ? (returned > 0 ? 'Partial return · net loss' : 'Net loss') : 'Push · net zero';
  return { cost: cost, returned: returned, net: net, kind: kind };
}
function renderReceipt(cost, returned) {
  var r = cost === undefined ? null : receiptValues(cost, returned);
  var show = function (n) { return n.toLocaleString('en-US'); };
  $('receipt-kind').textContent = r ? r.kind : 'No spin recorded';
  $('receipt-cost').textContent = r ? show(r.cost) : '—';
  $('receipt-return').textContent = r ? show(r.returned) : '—';
  $('receipt-net').textContent = r ? (r.net > 0 ? '+' : r.net < 0 ? '−' : '') + show(Math.abs(r.net)) : '—';
  $('receipt-net').dataset.outcome = !r || r.net === 0 ? 'neutral' : r.net > 0 ? 'positive' : 'negative';
}

function animate(grid) {
  return new Promise(function (resolve) {
    if (reduced || turbo) { paintGrid(grid); resolve(); return; }
    skipAnim = false;
    var reel = 0;
    var cycler = setInterval(function () {
      for (var r = reel; r < 5; r++) for (var row = 0; row < 3; row++)
        paintCell(r, row, E.SYMBOLS[Math.floor(Math.random() * E.SYMBOLS.length)], 'spinning');
    }, 70);
    var step = setInterval(function () {
      if (skipAnim) reel = 5;
      if (reel < 5) {
        for (var row = 0; row < 3; row++) paintCell(reel, row, grid[reel][row]);
        sfx.stop(); reel++;
      }
      if (reel >= 5) { clearInterval(step); clearInterval(cycler); paintGrid(grid); resolve(); }
    }, 190);
  });
}
function showGridHighlights(result) {
  var winCells = {}, scatterCells = {};
  result.lineWins.forEach(function (w) {
    for (var reel = 0; reel < w.count; reel++) winCells[reel + ',' + E.LINES[w.line][reel]] = true;
  });
  for (var reel = 0; reel < 5; reel++) for (var row = 0; row < 3; row++) {
    if (result.grid[reel][row] === 'VAULT') scatterCells[reel + ',' + row] = true;
    if (result.grid[reel][row] === 'KEY') scatterCells[reel + ',' + row] = true;
  }
  paintGrid(result.grid, winCells, scatterCells, result.expandedReels);
}

function showResult(result) {
  renderReceipt(result.cost, result.payout);
  $('totalWin').textContent = fmt(result.payout);
  showGridHighlights(result);
  var rv = receiptValues(result.cost, result.payout);
  if (result.vaultPending) {
    banner('🗝️ THE KC VAULT IS OPEN — pick 3 relics from the map. This spin returned ' + fmt(result.payout) + ' so far.', 'bonus');
    sfx.bonus();
  } else if (result.freeSpinsPlayed > 0) {
    banner('Free spins played out: ' + result.freeSpinsPlayed + ' spins returned ' + fmt(result.freeSpinReturn) +
      ' · total returned ' + fmt(result.payout) + ' · ' + rv.kind.toLowerCase() + '.', result.netThisSpin > 0 ? 'bonus' : 'partial');
    if (result.netThisSpin > 0) sfx.bonus(); else sfx.partial();
  } else if (result.classification === 'WIN') {
    banner('WIN +' + fmt(result.payout) + ' · net ' + signed(result.netThisSpin) + ' this spin', 'win');
    if (result.payout >= result.bet * 10) sfx.big(); else sfx.win();
    if (navigator.vibrate) navigator.vibrate(30);
  } else if (result.classification === 'PUSH') {
    banner('Returned ' + fmt(result.payout) + ' — exactly your bet back. Net 0.', 'partial'); sfx.partial();
  } else if (result.classification === 'PARTIAL_RETURN') {
    banner('Returned ' + fmt(result.payout) + ' of ' + fmt(result.bet) + ' — net ' + signed(result.netThisSpin) + ' this spin.', 'partial');
    sfx.partial();
  } else {
    banner('No return. Net ' + signed(result.netThisSpin) + ' this spin.', 'loss'); sfx.loss();
  }
  if (result.capped) banner($('banner').textContent + ' (Return reached the published ' + fmt(E.MAX_WIN_MULTIPLIER) + '× cap.)', $('banner').className);
}

/* --- the KC vault --- */
var vaultPicks = [];
function openVault() {
  vaultPicks = [];
  var pins = $('vaultPins'); pins.innerHTML = '';
  E.VAULT_SITES.forEach(function (site, i) {
    var p = E.project(site.at);
    var b = document.createElement('button');
    b.className = 'pin'; b.style.left = (p.x * 100) + '%'; b.style.top = (p.y * 100) + '%';
    b.textContent = '📍'; b.title = site.name;
    b.setAttribute('aria-label', 'Relic pin: ' + site.name);
    b.addEventListener('click', function () { pickPin(i, b); });
    pins.appendChild(b);
    var lab = document.createElement('span');
    lab.className = 'pinlabel'; lab.style.left = (p.x * 100) + '%'; lab.style.top = (p.y * 100) + '%';
    lab.textContent = site.name;
    pins.appendChild(lab);
  });
  $('vaultStatus').textContent = 'Pick 3 relics. Prizes were placed on the map when the vault opened — ' +
    'your picks reveal them. Distances are read from Union Station.';
  $('vaultLog').innerHTML = '';
  $('vaultDlg').showModal();
}
function pickPin(i, btn) {
  if (!session || session.state !== 'VAULT') return;
  var site = E.VAULT_SITES[i];
  var out;
  try { out = E.pickRelic(session, i); }
  catch (e) { $('vaultStatus').textContent = e.message; return; }
  session = out.session;
  var rv = out.reveal;
  vaultPicks.push(i);
  btn.disabled = true; btn.classList.add('picked');
  btn.textContent = rv.prize.kind === 'credits' ? '💰' : '✖️';
  var leg = E.downrangeAndBearing(E.VAULT_SITES[0].at[0], E.VAULT_SITES[0].at[1], site.at[0], site.at[1]);
  var km = (leg.meters / 1000).toFixed(1), brg = String(Math.round(leg.bearing) % 360).padStart(3, '0');
  var line = document.createElement('p');
  line.textContent = site.name + ' (' + site.at[0].toFixed(4) + ', ' + site.at[1].toFixed(4) + ' · ' + km +
    ' km from Union Station, bearing ' + brg + '°): ' +
    (rv.prize.kind === 'credits' ? '×' + rv.prize.x + ' bet in credits' : 'a ×' + rv.prize.x + ' multiplier token for the vault total');
  $('vaultLog').appendChild(line);
  sfx.pick();
  if (!rv.settled) {
    $('vaultStatus').textContent = rv.picksLeft + ' pick' + (rv.picksLeft === 1 ? '' : 's') + ' left.';
    return;
  }
  $('vaultStatus').textContent = 'VAULT SETTLED: credit picks ×' + rv.creditSumX + ' bet, multiplier ×' + rv.multProduct +
    ' → ' + fmt(rv.award) + ' credits' + (rv.capped ? ' (cap applied)' : '') + '. Balance ' + fmt(rv.balanceAfter) + '.';
  records.push({ n: session.spins, bet: 0, payout: rv.award, net: rv.award, cls: 'VAULT BONUS' });
  $('totalWin').textContent = fmt(rv.award);
  refreshStats(); renderHistory(); setControls();
  if (rv.award > 0) sfx.win();
  if (rv.ended) { setTimeout(function () { $('vaultDlg').close(); endSession('The vault settled the session: ' +
    (rv.endReason === 'LOSS_LIMIT' ? 'loss limit reached.' : 'balance below the minimum bet.')); }, 900); }
}

function realityCheck() {
  autoLeft = 0;
  var mins = Math.max(1, Math.round((Date.now() - startWall) / 60000));
  $('realityText').textContent = 'You have played ' + paidSpins + ' paid spins over about ' + mins +
    ' minute(s). Wagered ' + fmt(session.totalWagered) + ', returned ' + fmt(session.totalReturned) +
    ', session net ' + signed(session.balance - session.startBalance) + ' credits. ' +
    'Continuing is your choice — nothing is due, and the next spin is independent of the last.';
  $('reality').showModal();
}
function endSession(reason) {
  if (!session) return;
  autoLeft = 0; session = E.endSession(session);
  clearInterval(clockTimer); refreshStats(); setControls(); renderHistory();
  $('summaryText').textContent = (reason ? reason + ' ' : '') + 'Spins: ' + session.spins +
    ' · wagered ' + fmt(session.totalWagered) + ' · returned ' + fmt(session.totalReturned) +
    ' · final net ' + signed(session.balance - session.startBalance) + ' credits' +
    ' · biggest single return ' + fmt(session.biggestWin) +
    ' · free-spin rounds ' + session.freeSpinRounds + ' · vault rounds ' + session.vaultRounds + '.' +
    ' Start a new session below whenever you like — limits reset only between sessions.';
  ['startBalance', 'lossLimit', 'timeLimit'].forEach(function (id) { $(id).disabled = false; });
  $('startBtn').disabled = false;
  $('summary').showModal();
}

async function playFreeSpinGrids(result) {
  if (!result.fsDetail.length || reduced) return;
  for (var i = 0; i < result.fsDetail.length; i++) {
    var d = result.fsDetail[i];
    banner('Free spin ' + (i + 1) + ' of ' + result.fsDetail.length + ' · ladder ×' + d.mult +
      ' · returned ' + fmt(d.payout), 'bonus');
    paintGrid(d.grid);
    await new Promise(function (r) { setTimeout(r, turbo ? 60 : 260); });
  }
}

async function doSpin() {
  if (!session || spinning || session.state === 'ENDED' || session.state === 'VAULT') return;
  spinning = true; setControls();
  var out;
  try { out = E.spin(session, bet, rng, Date.now()); }
  catch (e) {
    spinning = false; autoLeft = 0; setControls();
    if (e.code === 'TIME_LIMIT') { endSession('Time limit reached.'); return; }
    if (e.code === 'INSUFFICIENT') { endSession('Balance below the bet.'); return; }
    banner(e.message, 'loss'); return;
  }
  session = out.session;
  var result = out.result;
  paidSpins++;
  records.push({ n: session.spins, bet: result.cost, payout: result.payout,
    net: result.netThisSpin, cls: result.classification, hash: result.logHash, grid: result.grid });
  await animate(result.grid);
  if (result.fsDetail.length) { await playFreeSpinGrids(result); paintGrid(result.grid); }
  showResult(result); refreshStats(); renderHistory();
  spinning = false; setControls();

  if (result.ended) {
    endSession(result.endReason === 'LOSS_LIMIT' ? 'Loss limit reached — session stopped as planned.'
      : 'Balance below the minimum bet.');
    return;
  }
  if (result.vaultPending) { autoLeft = 0; setControls(); openVault(); return; }
  if (paidSpins > 0 && paidSpins % 50 === 0) { realityCheck(); return; }
  if (autoLeft > 0) {
    if (result.freeSpinsPlayed > 0 || result.payout >= result.bet * 10) { autoLeft = 0; setControls(); return; } /* stop on feature */
    autoLeft--; setControls();
    if (autoLeft > 0) setTimeout(doSpin, reduced ? 60 : (turbo ? 120 : 650));
  }
}

$('startBtn').addEventListener('click', function () {
  try {
    session = E.createSession({
      startBalance: Number($('startBalance').value),
      lossLimit: Number($('lossLimit').value),
      timeLimitMin: Number($('timeLimit').value),
      nowMs: Date.now() });
  } catch (e) { banner(e.message, 'loss'); return; }
  renderReceipt(); records = []; paidSpins = 0; autoLeft = 0; startWall = Date.now();
  $('totalWin').textContent = '0';
  ['startBalance', 'lossLimit', 'timeLimit'].forEach(function (id) { $(id).disabled = true; });
  $('startBtn').disabled = true;
  clearInterval(clockTimer); clockTimer = setInterval(tickClock, 1000); tickClock();
  banner('Session started. Limits locked: down ' + fmt(session.lossLimit) + ' or ' +
    session.timeLimitMin + ' minutes, whichever comes first.', 'bonus');
  refreshStats(); renderHistory(); setControls();
});
$('spinBtn').addEventListener('click', function () {
  if (spinning) { skipAnim = true; return; }
  autoLeft = 0; doSpin();
});
$('betMinus').addEventListener('click', function () {
  var i = E.BET_OPTIONS.indexOf(bet);
  if (i > 0) { bet = E.BET_OPTIONS[i - 1]; refreshStats(); setControls(); }
});
$('betPlus').addEventListener('click', function () {
  var i = E.BET_OPTIONS.indexOf(bet);
  if (i < E.BET_OPTIONS.length - 1) { bet = E.BET_OPTIONS[i + 1]; refreshStats(); setControls(); }
});
$('maxBetBtn').addEventListener('click', function () {
  bet = E.BET_OPTIONS[E.BET_OPTIONS.length - 1]; refreshStats(); setControls();
});
$('autoBtn').addEventListener('click', function () {
  if (autoLeft > 0) { autoLeft = 0; setControls(); return; }
  var v = $('autoSel').value;
  autoTotal = v === 'inf' ? 9999 : Number(v);
  autoLeft = autoTotal; setControls(); doSpin();
});
$('turboBtn').addEventListener('click', function () {
  turbo = !turbo;
  this.textContent = turbo ? '⚡ Turbo on' : '⚡ Turbo off';
  this.setAttribute('aria-pressed', String(turbo));
});
$('soundBtn').addEventListener('click', function () {
  soundOn = !soundOn;
  this.textContent = soundOn ? '🔊 Sound on' : '🔇 Sound off';
  this.setAttribute('aria-pressed', String(soundOn));
});
$('endBtn').addEventListener('click', function () { endSession('You ended the session.'); });
$('realityContinue').addEventListener('click', function () { $('reality').close(); });
$('realityEnd').addEventListener('click', function () { $('reality').close(); endSession('You ended the session at the reality check.'); });
$('summaryClose').addEventListener('click', function () { $('summary').close(); });
$('vaultClose').addEventListener('click', function () {
  if (session && session.state === 'VAULT') { $('vaultStatus').textContent = 'The vault is still open — finish your 3 picks to settle it.'; return; }
  $('vaultDlg').close();
});
$('exportBtn').addEventListener('click', function () {
  var blob = new Blob([JSON.stringify({ game: 'mystery-reels', exportedAt: new Date().toISOString(),
    records: records }, null, 2)], { type: 'application/json' });
  var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = 'mystery-reels-session.json'; a.click(); URL.revokeObjectURL(a.href);
});
document.addEventListener('keydown', function (e) {
  if (e.code === 'Space' && !e.repeat && session && session.state === 'READY' &&
      !/INPUT|BUTTON|SELECT|SUMMARY/.test(document.activeElement.tagName)) {
    e.preventDefault(); if (spinning) skipAnim = true; else { autoLeft = 0; doSpin(); }
  }
});
setControls();
})();
}
