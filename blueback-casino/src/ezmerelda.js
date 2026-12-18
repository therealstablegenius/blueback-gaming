'use strict';
/**
 * EZMERALDA — casino host persona (AXIOM0 -> Ollama -> Ezmerelda stack).
 * Local brain: curated honest lines, works offline, always available.
 * Ollama brain: optional connector to Howard's own Ollama (Pi or local).
 *   - Only used after a successful connection test; never faked.
 *   - Rate-capped like Blueback Radio: 1 call / 10s, 200 calls / day.
 *   - Every generated line passes the guardrail filter; on any failure,
 *     timeout, or unsafe line, the local brain answers instead.
 * Guardrails: Ezmerelda never says a win is due, never calls a machine hot,
 * never urges another spin, a bigger bet, or chasing losses.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Ezmerelda = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  var LINES = Object.freeze({
    welcome: [
      "Welcome to the floor. I'm Ezmerelda. Set your limits first — then we play on your terms.",
      "Evening. Five cabinets, published odds, and AXIOM0 watching every spin with me."
    ],
    sevens: ["Lucky Sevens. The classic. High swings, honest math — the paytable is right there."],
    fruit: ["Fruit Fortune. Gentler swings, frequent small hits. A good warm-up cabinet."],
    pirate: ["Pirate's Gold. The bonus round is the treasure here — twelve free spins when the maps land."],
    neon: ["Neon Nights. Fewer bonuses, but they pay at four times. Patience cabinet."],
    royal: ["Royal Emerald. The high-roller cabinet. Biggest pool on the floor, biggest swings too."],
    win: [
      "There it is. A real net win — enjoy that one.",
      "Paid and counted. AXIOM0 has it in the ledger.",
      "That's a win by the numbers, not by the lights."
    ],
    bigwin: [
      "Now that is a hit. Take a breath and enjoy it — the machine will wait.",
      "Big return. The ledger and I both saw it."
    ],
    partial: [
      "That returned less than the bet, so we call it what it is: a net loss on that spin.",
      "Partial return. No win sounds from me — the numbers say otherwise."
    ],
    push: ["Exactly your bet back. Net zero, honestly reported."],
    loss: [
      "No return that spin. Each spin is independent — nothing is building up.",
      "Blank spin. The odds on the card are the odds, every time."
    ],
    bonus: ["Bonus round. Free spins at the multiplier on the card — sit back and watch."],
    jackpot: ["The progressive. Five on the line. AXIOM0 is sealing that record right now."],
    reality: [
      "Reality check. Look at the clock and the net, then decide with clear eyes.",
      "Pause with me a second. Your limits, your call — continuing is a choice, not a pull."
    ],
    limit: ["Your limit did its job. That's the system working exactly as you set it."],
    end: ["Session closed and summarized. The ledger is yours to export anytime."]
  });

  var BANNED = [
    /\bdue\b/i, /\bhot\b/i, /one more spin/i, /keep (going|spinning|playing)/i,
    /raise (your|the) bet/i, /bet (more|bigger)/i, /chase/i, /win it back/i,
    /guarantee/i, /can't lose/i, /due for/i, /almost had/i, /so close/i
  ];
  function isSafeLine(text) {
    if (typeof text !== 'string' || text.trim().length < 3 || text.length > 240) return false;
    return !BANNED.some(function (re) { return re.test(text); });
  }
  function pickLine(event, rand) {
    var pool = LINES[event] || LINES.loss;
    var i = Math.floor((rand ? rand() : Math.random()) * pool.length) % pool.length;
    return pool[i];
  }

  /* Rate cap mirroring Blueback Radio's Ezmerelda cap. */
  var RATE = Object.freeze({ minIntervalMs: 10000, dailyMax: 200 });
  function canCall(state, nowMs) {
    if (!state) return true;
    if (nowMs - (state.lastCallMs || 0) < RATE.minIntervalMs) return false;
    var day = new Date(nowMs).toISOString().slice(0, 10);
    if (state.day === day && (state.count || 0) >= RATE.dailyMax) return false;
    return true;
  }
  function recordCall(state, nowMs) {
    var day = new Date(nowMs).toISOString().slice(0, 10);
    var count = state && state.day === day ? (state.count || 0) + 1 : 1;
    return Object.freeze({ day: day, count: count, lastCallMs: nowMs });
  }

  var SYSTEM_PROMPT =
    'You are Ezmerelda, host of a play-credits casino. One short sentence, warm and sharp. ' +
    'Never say a win is due, never call a machine hot, never urge another spin, a bigger bet, ' +
    'or chasing losses. Partial returns are net losses; say so plainly.';

  function withTimeout(fetchFn, url, opts, ms) {
    return Promise.race([
      fetchFn(url, opts),
      new Promise(function (_, reject) { setTimeout(function () { reject(new Error('timeout')); }, ms); })
    ]);
  }
  /* Test a real Ollama endpoint. Resolves {ok, models} — never throws. */
  function testOllama(endpoint, fetchFn) {
    var f = fetchFn || (typeof fetch !== 'undefined' ? fetch : null);
    if (!f || !endpoint) return Promise.resolve({ ok: false, models: [] });
    return withTimeout(f, endpoint.replace(/\/$/, '') + '/api/tags', {}, 5000)
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)); })
      .then(function (j) {
        return { ok: true, models: (j.models || []).map(function (m) { return m.name; }) };
      })
      .catch(function () { return { ok: false, models: [] }; });
  }
  /* Ask Ollama for a host line; resolves null on any failure/unsafe output. */
  function ollamaLine(endpoint, model, event, context, fetchFn) {
    var f = fetchFn || (typeof fetch !== 'undefined' ? fetch : null);
    if (!f || !endpoint || !model) return Promise.resolve(null);
    var body = {
      model: model, stream: false,
      prompt: SYSTEM_PROMPT + '\nEvent: ' + event + '. Context: ' + (context || '') +
        '\nEzmerelda says:'
    };
    return withTimeout(f, endpoint.replace(/\/$/, '') + '/api/generate', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }, 8000)
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)); })
      .then(function (j) {
        var text = (j.response || '').trim().split('\n')[0].trim();
        return isSafeLine(text) ? text : null;
      })
      .catch(function () { return null; });
  }

  return Object.freeze({
    LINES: LINES, RATE: RATE, SYSTEM_PROMPT: SYSTEM_PROMPT,
    isSafeLine: isSafeLine, pickLine: pickLine,
    canCall: canCall, recordCall: recordCall,
    testOllama: testOllama, ollamaLine: ollamaLine
  });
});
