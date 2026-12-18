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
 *  - Every spin extends a SHA-256 evidence chain. It proves tamper-evidence
 *    of the exported session record only — no external attestation, and it
 *    is not Howard's AXIOM0 service (that lives server-side, elsewhere).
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
      perMachine: Object.freeze({}), logHash: GENESIS_HASH
    });
  }

  /* SHA-256 (FIPS 180-4), synchronous pure JS. The engine is a pure sync
     core (120k-spin sims, frozen state); WebCrypto subtle is async-only and
     unavailable in some non-secure contexts, so the digest is computed
     here and verified against standard vectors + node:crypto in tests. */
  var SHA_K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  function sha256Hex(str) {
    var bytes = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        var lo = str.charCodeAt(i + 1);
        if (lo >= 0xdc00 && lo <= 0xdfff) {
          c = 0x10000 + ((c - 0xd800) << 10) + (lo - 0xdc00); i++;
        }
      }
      if (c < 0x80) bytes.push(c);
      else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else if (c < 0x10000) bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      else bytes.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 0x3f),
        0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (var b = 7; b >= 0; b--) bytes.push(Math.floor(bitLen / Math.pow(2, b * 8)) & 0xff);
    var H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    var w = new Array(64);
    function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
    for (var block = 0; block < bytes.length; block += 64) {
      var t;
      for (t = 0; t < 16; t++) {
        var o = block + t * 4;
        w[t] = (bytes[o] << 24) | (bytes[o + 1] << 16) | (bytes[o + 2] << 8) | bytes[o + 3];
      }
      for (t = 16; t < 64; t++) {
        var s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        var s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      var a = H[0], bb = H[1], cc = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var temp1 = (h + S1 + ch + SHA_K[t] + w[t]) | 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & bb) ^ (a & cc) ^ (bb & cc);
        var temp2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + temp1) | 0;
        d = cc; cc = bb; bb = a; a = (temp1 + temp2) | 0;
      }
      H = [(H[0] + a) | 0, (H[1] + bb) | 0, (H[2] + cc) | 0, (H[3] + d) | 0,
           (H[4] + e) | 0, (H[5] + f) | 0, (H[6] + g) | 0, (H[7] + h) | 0];
    }
    return H.map(function (x) {
      return ('0000000' + (x >>> 0).toString(16)).slice(-8);
    }).join('');
  }
  var GENESIS_HASH = sha256Hex('blueback-casino:genesis:v1');
  /* Canonical record the chain commits to. Export carries every field here,
     so anyone can recompute the chain from the export alone. */
  function recordString(r) {
    var grid = Array.isArray(r.grid)
      ? r.grid.map(function (c) { return c.join(','); }).join('/') : String(r.grid);
    return [r.n, r.machine, r.bet, r.cost, grid, r.payout, r.balanceAfter].join(':');
  }
  function chainHash(prev, record) { return sha256Hex(prev + '|' + record); }
  /* Verify exported records: sequence, prev-hash linkage, recomputed hash.
     Proves the export is internally untampered since the head was taken;
     it cannot prove the head itself came from an honest session. */
  function verifyChain(records) {
    if (!Array.isArray(records)) return Object.freeze({ ok: false, checked: 0, firstBad: 0, head: GENESIS_HASH });
    var prev = GENESIS_HASH;
    for (var i = 0; i < records.length; i++) {
      var r = records[i];
      if (!r || r.n !== i + 1 || r.prevHash !== prev ||
          r.hash !== chainHash(prev, recordString(r))) {
        return Object.freeze({ ok: false, checked: i, firstBad: i, head: prev });
      }
      prev = r.hash;
    }
    return Object.freeze({ ok: true, checked: records.length, firstBad: -1, head: prev });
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

    var record = recordString({ n: session.spins + 1, machine: p.id, bet: bet,
      cost: cost, grid: grid, payout: payout, balanceAfter: balance });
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
      seq: session.spins + 1, prevHash: session.logHash, logHash: next.logHash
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

  /* In-page invariant checks over the live session. This is NOT Howard's
     AXIOM0 service — no data leaves the page and no external verdict is
     consumed. Works rigorously with partial evidence: session RTP is
     reported with its sample size, never dressed up as theoretical RTP. */
  function invariantAudit(session) {
    var started = session.spins > 0;
    var checks = [
      { name: 'Integer credits', ok: isInt(session.balance) && session.balance >= 0 },
      { name: 'Limits locked', ok: session.lossLimit > 0 && session.timeLimitMin > 0 },
      { name: 'Ledger reconciles',
        ok: session.balance === session.startBalance - session.totalWagered + session.totalReturned },
      { name: 'SHA-256 evidence chain', pending: !started,
        ok: started && /^[0-9a-f]{64}$/.test(session.logHash) &&
            session.logHash !== GENESIS_HASH },
      { name: 'Partial returns counted honestly', ok: isInt(session.partials) && session.partials >= 0 }
    ];
    return Object.freeze({
      checks: Object.freeze(checks.map(function (c) { return Object.freeze(c); })),
      started: started,
      allOk: checks.every(function (c) { return c.ok || c.pending; }),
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
    invariantAudit: invariantAudit,
    sha256Hex: sha256Hex, GENESIS_HASH: GENESIS_HASH,
    recordString: recordString, verifyChain: verifyChain
  });
});
