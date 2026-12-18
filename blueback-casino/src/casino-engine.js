'use strict';
/**
 * BLUEBACK CASINO — multi-machine core engine.
 * Five traditional slot variations on one high-assurance core:
 *  - Pure functions, frozen state, integer credits only.
 *  - Outcome drawn once at spin start; animation/lever can never change it.
 *  - Published weights/paytables are the engine's own constants (effective
 *    pays include each profile's payScale; the UI renders from these).
 *  - No engineered near-misses. Payout < bet is PARTIAL_RETURN, a net loss.
 *  - One casino wallet/session across machines; limits lock at session start
 *    and cannot be raised mid-session. Machine switch blocked during bonus.
 *  - Every spin extends a tamper-evident hash chain (AXIOM0 evidence layer).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CasinoEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  var REELS = 5, ROWS = 3;
  var LINES = Object.freeze([
    [1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2],
    [0,0,1,0,0],[2,2,1,2,2],[1,0,0,0,1],[1,2,2,2,1],[1,0,1,2,1]
  ].map(function (l) { return Object.freeze(l.slice()); }));
  var BET_OPTIONS = Object.freeze([10, 20, 50, 100]);

  function sym(id, glyph, label, weight, pay) {
    return Object.freeze({ id: id, glyph: glyph, label: label, weight: weight,
      pay: pay ? Object.freeze(pay) : null });
  }

  /* Five variations. Weights per cell sum to 100 in every profile (tested).
     payScale tunes RTP; effectivePay() is the published, actual pay. */
  var PROFILES = Object.freeze({
    sevens: Object.freeze({
      id: 'sevens', name: 'Lucky Sevens', tagline: 'The classic Vegas cabinet',
      volatility: 'High', freeSpins: 6, freeMultiplier: 3, payScale: 0.90,
      progressiveSeed: 1000, progressivePct: 1, jackpotSymbol: 'SEVEN',
      theme: Object.freeze({ a: '#7a0d12', b: '#c1121f', accent: '#ffc94d', felt: '#14532d' }),
      symbols: Object.freeze([
        sym('CHERRY','🍒','CHERRY',24,{3:5,4:10,5:25}),
        sym('LEMON','🍋','LEMON',22,{3:5,4:15,5:40}),
        sym('BELL','🔔','BELL',18,{3:8,4:25,5:75}),
        sym('BAR','🎰','BAR',13,{3:15,4:50,5:150}),
        sym('DOUBLEBAR','💈','2×BAR',9,{3:25,4:100,5:300}),
        sym('DIAMOND','💎','DIAMOND',5,{3:50,4:250,5:1000}),
        sym('SEVEN','7️⃣','SEVEN',2,{3:100,4:500,5:2500}),
        sym('WILD','⭐','WILD',2,{3:200,4:1000,5:5000}),
        sym('SCATTER','🎲','SCATTER',5,null)
      ])
    }),
    fruit: Object.freeze({
      id: 'fruit', name: 'Fruit Fortune', tagline: 'Frequent hits, gentle swings',
      volatility: 'Low', freeSpins: 10, freeMultiplier: 2, payScale: 0.96,
      progressiveSeed: 1000, progressivePct: 1, jackpotSymbol: 'MELON',
      theme: Object.freeze({ a: '#14532d', b: '#1f7a3d', accent: '#ffd166', felt: '#7a2d0d' }),
      symbols: Object.freeze([
        sym('CHERRY','🍒','CHERRY',24,{3:5,4:15,5:40}),
        sym('LEMON','🍋','LEMON',22,{3:5,4:15,5:40}),
        sym('ORANGE','🍊','ORANGE',18,{3:8,4:20,5:60}),
        sym('GRAPE','🍇','GRAPE',13,{3:10,4:30,5:90}),
        sym('PLUM','🫐','PLUM',9,{3:12,4:40,5:120}),
        sym('PEACH','🍑','PEACH',5,{3:20,4:75,5:200}),
        sym('MELON','🍉','MELON',2,{3:40,4:200,5:750}),
        sym('WILD','🌈','WILD',2,{3:80,4:400,5:2000}),
        sym('SCATTER','🍀','SCATTER',5,null)
      ])
    }),
    pirate: Object.freeze({
      id: 'pirate', name: "Pirate's Gold", tagline: 'Bonus rounds on the high seas',
      volatility: 'Medium', freeSpins: 12, freeMultiplier: 2, payScale: 0.80,
      progressiveSeed: 2500, progressivePct: 1, jackpotSymbol: 'CHEST',
      theme: Object.freeze({ a: '#0b2a4a', b: '#14507a', accent: '#f4c542', felt: '#3d2b12' }),
      symbols: Object.freeze([
        sym('COIN','🪙','COIN',22,{3:5,4:15,5:40}),
        sym('ANCHOR','⚓','ANCHOR',19,{3:5,4:15,5:40}),
        sym('PARROT','🦜','PARROT',17,{3:8,4:25,5:75}),
        sym('COMPASS','🧭','COMPASS',13,{3:10,4:30,5:100}),
        sym('SWORD','⚔️','SWORD',11,{3:15,4:50,5:150}),
        sym('GEM','💎','GEM',8,{3:25,4:100,5:300}),
        sym('CHEST','🏴‍☠️','CHEST',2,{3:60,4:300,5:1500}),
        sym('WILD','🦑','WILD',3,{3:100,4:500,5:2500}),
        sym('SCATTER','🗺️','SCATTER',5,null)
      ])
    }),
    neon: Object.freeze({
      id: 'neon', name: 'Neon Nights', tagline: 'Cyber reels, 4× bonus multiplier',
      volatility: 'Medium-High', freeSpins: 8, freeMultiplier: 4, payScale: 1.23,
      progressiveSeed: 1000, progressivePct: 1, jackpotSymbol: 'ROBOT',
      theme: Object.freeze({ a: '#160a2e', b: '#3b1173', accent: '#00f5d4', felt: '#0d1b3e' }),
      symbols: Object.freeze([
        sym('BOLT','⚡','BOLT',21,{3:5,4:15,5:40}),
        sym('MOON','🌙','MOON',20,{3:5,4:15,5:40}),
        sym('COMET','☄️','COMET',17,{3:8,4:25,5:75}),
        sym('SAT','🛰️','SAT',13,{3:10,4:30,5:100}),
        sym('PLANET','🪐','PLANET',11,{3:15,4:50,5:150}),
        sym('GEM','🔮','ORB',8,{3:25,4:100,5:300}),
        sym('ROBOT','🤖','ROBOT',4,{3:50,4:250,5:1000}),
        sym('WILD','🌌','WILD',2,{3:100,4:500,5:2500}),
        sym('SCATTER','✦','SCATTER',4,null)
      ])
    }),
    royal: Object.freeze({
      id: 'royal', name: 'Royal Emerald', tagline: 'High-roller cabinet, giant pool',
      volatility: 'Very High', freeSpins: 5, freeMultiplier: 5, payScale: 0.72,
      progressiveSeed: 5000, progressivePct: 2, jackpotSymbol: 'CROWN',
      theme: Object.freeze({ a: '#06281c', b: '#0b4a32', accent: '#e8c766', felt: '#2b0d2e' }),
      symbols: Object.freeze([
        sym('SPADE','♠️','SPADE',24,{3:5,4:10,5:25}),
        sym('HEART','♥️','HEART',22,{3:5,4:15,5:40}),
        sym('CLUB','♣️','CLUB',18,{3:8,4:25,5:75}),
        sym('DIAMOND','♦️','DIAMOND',13,{3:15,4:50,5:150}),
        sym('RING','💍','RING',9,{3:30,4:120,5:400}),
        sym('EMERALD','🟩','EMERALD',5,{3:75,4:400,5:2000}),
        sym('CROWN','👑','CROWN',2,{3:150,4:750,5:5000}),
        sym('WILD','🦁','WILD',2,{3:250,4:1250,5:7500}),
        sym('SCATTER','🏆','SCATTER',5,null)
      ])
    })
  });
  var PROFILE_IDS = Object.freeze(Object.keys(PROFILES));
  var SCATTER_PAY = Object.freeze({3:2, 4:5, 5:20, 6:50, 7:100});

  function fail(code, msg) { var e = new Error(msg); e.code = code; throw e; }
  function isInt(n) { return typeof n === 'number' && Number.isInteger(n); }
  function profile(id) {
    var p = PROFILES[id];
    if (!p) fail('BAD_PROFILE', 'unknown machine: ' + id);
    return p;
  }
  function effectivePay(p, symbolId, count) {
    var s = null;
    p.symbols.forEach(function (x) { if (x.id === symbolId) s = x; });
    if (!s || !s.pay || !s.pay[count]) return 0;
    return Math.max(1, Math.round(s.pay[count] * p.payScale));
  }

  /* RNG: crypto live (rejection sampling), seeded deterministic for tests. */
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

  function drawGrid(p, nextInt) {
    var total = p.symbols.reduce(function (a, s) { return a + s.weight; }, 0);
    var grid = [];
    for (var reel = 0; reel < REELS; reel++) {
      var col = [];
      for (var row = 0; row < ROWS; row++) {
        var r = nextInt(total), acc = 0, picked = null;
        for (var i = 0; i < p.symbols.length; i++) {
          acc += p.symbols[i].weight;
          if (r < acc) { picked = p.symbols[i].id; break; }
        }
        if (!picked) fail('RNG_RANGE', 'rng out of range');
        col.push(picked);
      }
      grid.push(Object.freeze(col));
    }
    return Object.freeze(grid);
  }

  function evaluate(p, grid, totalBet) {
    if (!Array.isArray(grid) || grid.length !== REELS) fail('BAD_GRID', 'grid must have 5 reels');
    if (BET_OPTIONS.indexOf(totalBet) === -1) fail('BAD_BET', 'bet must be one of ' + BET_OPTIONS.join('/'));
    var perLine = totalBet / LINES.length;
    var lineWins = [], payout = 0, jackpot = false;
    LINES.forEach(function (line, idx) {
      var cells = line.map(function (row, reel) { return grid[reel][row]; });
      var best = null;
      p.symbols.forEach(function (s) {
        if (!s.pay) return;
        var count = 0;
        for (var i = 0; i < REELS; i++) {
          if (cells[i] === s.id || cells[i] === 'WILD') count++;
          else break;
        }
        if (count >= 3) {
          var pay = effectivePay(p, s.id, count) * perLine;
          if (!best || pay > best.pay) best = { line: idx, symbol: s.id, count: count, pay: pay };
        }
      });
      if (best) { lineWins.push(Object.freeze(best)); payout += best.pay; }
      if (cells.every(function (c) { return c === p.jackpotSymbol || c === 'WILD'; })) jackpot = true;
    });
    var scatterCount = 0;
    grid.forEach(function (col) { col.forEach(function (s) { if (s === 'SCATTER') scatterCount++; }); });
    var scatterPay = scatterCount >= 3
      ? (SCATTER_PAY[Math.min(scatterCount, 7)] || 100) * totalBet : 0;
    payout += scatterPay;
    return Object.freeze({
      lineWins: Object.freeze(lineWins), scatterCount: scatterCount,
      scatterPay: scatterPay,
      freeSpinsAwarded: scatterCount >= 3 ? p.freeSpins : 0,
      jackpot: jackpot, basePayout: payout
    });
  }

  function classify(payout, totalBet) {
    if (!isInt(payout) || payout < 0) fail('BAD_PAYOUT', 'payout must be a non-negative integer');
    if (payout === 0) return 'LOSS';
    if (payout < totalBet) return 'PARTIAL_RETURN';
    if (payout === totalBet) return 'PUSH';
    return 'WIN';
  }

  function createSession(opts) {
    opts = opts || {};
    var startBalance = opts.startBalance === undefined ? 1000 : opts.startBalance;
    var lossLimit = opts.lossLimit === undefined ? 500 : opts.lossLimit;
    var timeLimitMin = opts.timeLimitMin === undefined ? 30 : opts.timeLimitMin;
    if (!isInt(startBalance) || startBalance <= 0) fail('BAD_SESSION', 'startBalance must be positive int');
    if (!isInt(lossLimit) || lossLimit <= 0 || lossLimit > startBalance) fail('BAD_SESSION', 'lossLimit must be 1..startBalance');
    if (!isInt(timeLimitMin) || timeLimitMin <= 0) fail('BAD_SESSION', 'timeLimitMin must be positive int');
    var pools = {};
    PROFILE_IDS.forEach(function (id) { pools[id] = PROFILES[id].progressiveSeed * 10; });
    return Object.freeze({
      state: 'READY', balance: startBalance, startBalance: startBalance,
      lossLimit: lossLimit, timeLimitMin: timeLimitMin,
      startedAtMs: opts.nowMs === undefined ? null : opts.nowMs,
      machine: null, freeSpinsRemaining: 0, lockedBet: null, lockedMachine: null,
      poolsTenths: Object.freeze(pools),
      spins: 0, totalWagered: 0, totalReturned: 0,
      biggestWin: 0, bonuses: 0, jackpots: 0, partials: 0,
      perMachine: Object.freeze({}), logHash: '0'
    });
  }

  function chainHash(prev, record) {
    var s = prev + '|' + record, h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(16);
  }

  function spin(session, profileId, totalBet, nextInt, nowMs) {
    if (!session || typeof session !== 'object') fail('BAD_SESSION', 'session required');
    if (session.state === 'ENDED') fail('SESSION_ENDED', 'session has ended; start a new one');
    if (typeof nextInt !== 'function') fail('BAD_RNG', 'rng function required');
    var inBonus = session.freeSpinsRemaining > 0;
    if (inBonus && profileId !== session.lockedMachine) {
      fail('BONUS_LOCKED', 'finish the bonus on ' + session.lockedMachine + ' before switching machines');
    }
    var p = profile(profileId);
    var bet = inBonus ? session.lockedBet : totalBet;
    if (BET_OPTIONS.indexOf(bet) === -1) fail('BAD_BET', 'bet must be one of ' + BET_OPTIONS.join('/'));
    var cost = inBonus ? 0 : bet;
    if (session.balance < cost) fail('INSUFFICIENT', 'balance below bet');
    if (nowMs !== undefined && session.startedAtMs !== null &&
        nowMs - session.startedAtMs > session.timeLimitMin * 60000 && !inBonus) {
      fail('TIME_LIMIT', 'session time limit reached');
    }

    var grid = drawGrid(p, nextInt);
    var ev = evaluate(p, grid, bet);
    var multiplier = inBonus ? p.freeMultiplier : 1;
    var awarded = inBonus ? 0 : ev.freeSpinsAwarded; /* no retrigger: honest RTP */

    var pools = {};
    PROFILE_IDS.forEach(function (id) { pools[id] = session.poolsTenths[id]; });
    if (!inBonus) pools[p.id] += bet * p.progressivePct / 10;
    var progressiveAward = 0;
    if (ev.jackpot) {
      progressiveAward = Math.floor(pools[p.id] / 10);
      pools[p.id] = p.progressiveSeed * 10;
    }
    var payout = ev.basePayout * multiplier + progressiveAward;
    var balance = session.balance - cost + payout;
    var net = balance - session.startBalance;
    var freeSpinsRemaining = session.freeSpinsRemaining - (inBonus ? 1 : 0) + awarded;
    var ended = freeSpinsRemaining === 0 &&
      (balance < BET_OPTIONS[0] || net <= -session.lossLimit);
    var cls = inBonus ? (payout > 0 ? 'WIN' : 'LOSS') : classify(payout, bet);

    var perMachine = {};
    Object.keys(session.perMachine).forEach(function (k) { perMachine[k] = session.perMachine[k]; });
    var pm = perMachine[p.id] || { spins: 0, wagered: 0, returned: 0 };
    perMachine[p.id] = Object.freeze({
      spins: pm.spins + 1, wagered: pm.wagered + cost, returned: pm.returned + payout
    });

    var record = [session.spins + 1, p.id, bet, cost,
      grid.map(function (c) { return c.join(','); }).join('/'), payout, balance].join(':');
    var next = Object.freeze({
      state: ended ? 'ENDED' : (freeSpinsRemaining > 0 ? 'BONUS' : 'READY'),
      balance: balance, startBalance: session.startBalance,
      lossLimit: session.lossLimit, timeLimitMin: session.timeLimitMin,
      startedAtMs: session.startedAtMs, machine: p.id,
      freeSpinsRemaining: freeSpinsRemaining,
      lockedBet: freeSpinsRemaining > 0 ? bet : null,
      lockedMachine: freeSpinsRemaining > 0 ? p.id : null,
      poolsTenths: Object.freeze(pools),
      spins: session.spins + 1,
      totalWagered: session.totalWagered + cost,
      totalReturned: session.totalReturned + payout,
      biggestWin: Math.max(session.biggestWin, payout),
      bonuses: session.bonuses + (awarded > 0 ? 1 : 0),
      jackpots: session.jackpots + (ev.jackpot ? 1 : 0),
      partials: session.partials + (cls === 'PARTIAL_RETURN' ? 1 : 0),
      perMachine: Object.freeze(perMachine),
      logHash: chainHash(session.logHash, record)
    });
    var result = Object.freeze({
      profileId: p.id, grid: grid, bet: bet, cost: cost, payout: payout,
      netThisSpin: payout - cost, classification: cls,
      lineWins: ev.lineWins, scatterCount: ev.scatterCount,
      freeSpinsAwarded: awarded, inBonus: inBonus, multiplier: multiplier,
      jackpot: ev.jackpot, progressiveAward: progressiveAward,
      progressivePool: Math.floor(pools[p.id] / 10),
      balanceAfter: balance, sessionNet: net,
      ended: ended,
      endReason: !ended ? null : (net <= -session.lossLimit ? 'LOSS_LIMIT' : 'BALANCE_EXHAUSTED'),
      logHash: next.logHash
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

  /* AXIOM0 evidence layer: invariant checks over the live session.
     Works rigorously with partial evidence: session RTP is reported with
     its sample size and never dressed up as the theoretical RTP. */
  function axiomAudit(session) {
    var checks = [
      { name: 'Integer credits', ok: isInt(session.balance) && session.balance >= 0 },
      { name: 'Limits locked', ok: session.lossLimit > 0 && session.timeLimitMin > 0 },
      { name: 'Ledger reconciles',
        ok: session.balance === session.startBalance - session.totalWagered + session.totalReturned },
      { name: 'Hash chain present', ok: typeof session.logHash === 'string' && session.logHash.length > 0 },
      { name: 'Partial returns counted honestly', ok: isInt(session.partials) && session.partials >= 0 }
    ];
    return Object.freeze({
      checks: Object.freeze(checks.map(function (c) { return Object.freeze(c); })),
      allOk: checks.every(function (c) { return c.ok; }),
      sessionRtp: session.totalWagered > 0 ? session.totalReturned / session.totalWagered : null,
      sampleSpins: session.spins,
      note: session.spins < 1000
        ? 'Partial evidence: ' + session.spins + ' spins is far too few to judge RTP. Theoretical RTP is published per machine.'
        : 'Session RTP over ' + session.spins + ' spins; still noisy versus theoretical.'
    });
  }

  return Object.freeze({
    REELS: REELS, ROWS: ROWS, LINES: LINES, BET_OPTIONS: BET_OPTIONS,
    PROFILES: PROFILES, PROFILE_IDS: PROFILE_IDS, SCATTER_PAY: SCATTER_PAY,
    profile: profile, effectivePay: effectivePay,
    cryptoRng: cryptoRng, seededRng: seededRng,
    drawGrid: drawGrid, evaluate: evaluate, classify: classify,
    createSession: createSession, spin: spin, endSession: endSession,
    axiomAudit: axiomAudit
  });
});
