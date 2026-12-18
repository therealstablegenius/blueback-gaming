'use strict';
/**
 * EZMERALDA — casino host persona.
 * Local brain: curated honest lines, works offline, always available.
 * Ollama brain: optional connector to Howard's own Ollama (Pi or local).
 *   - Only used after a successful connection test; never faked.
 *   - Per-browser rate cap: 1 call / 10s, 200 calls / day, enforced inside
 *     this module and persisted by the page in localStorage. It is
 *     resettable (clear storage / private window) and is NOT the
 *     server-enforced Blueback Radio cap — do not claim equivalence.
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
      "Evening. Five cabinets, published odds, and invariant checks on every spin."
    ],
    sevens: ["Lucky Sevens. The classic. High swings, honest math — the paytable is right there."],
    fruit: ["Fruit Fortune. Gentler swings, frequent small hits. A good warm-up cabinet."],
    pirate: ["Pirate's Gold. The bonus round is the treasure here — twelve free spins when the maps land."],
    neon: ["Neon Nights. Fewer bonuses, but they pay at four times. Patience cabinet."],
    royal: ["Royal Emerald. The high-roller cabinet. Biggest pool on the floor, biggest swings too."],
    win: [
      "There it is. A real net win — enjoy that one.",
      "Paid and counted. It's in the session ledger.",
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
    jackpot: ["The progressive. Five on the line. That spin is in the SHA-256 evidence chain — export it and verify it yourself."],
    reality: [
      "Reality check. Look at the clock and the net, then decide with clear eyes.",
      "Pause with me a second. Your limits, your call — continuing is a choice, not a pull."
    ],
    limit: ["Your limit did its job. That's the system working exactly as you set it."],
    end: ["Session closed and summarized. The ledger is yours to export anytime."]
  });

  /* Denylist for generated lines. Wide on purpose: this is the one place
     model text touches a gambler. Covers bet-increase urging, don't-stop,
     streak/hot/due, next-spin prediction, bet-it-all, loss-chasing, and
     guaranteed-win shapes. Adversarial cases live in the test suite. */
  var BANNED = [
    /* due / hot / streak / ready-to-pay */
    /\bdue\b/i, /\boverdue\b/i, /\bhot\b/i, /\bstreak\b/i, /on fire/i,
    /heating up/i, /ready to (pay|hit|pop|drop)/i, /about to (pay|hit|pop|drop)/i,
    /building up to/i, /luck is turning/i, /your luck/i, /feel(ing)? (it|a win) coming/i,
    /* urge another spin / don't stop */
    /one more (spin|bet|round|pull)/i, /another (spin|bet|round|pull)/i,
    /spin again/i, /play again/i, /keep (going|spinning|playing|betting|pulling)/i,
    /(do not|don't|never) stop/i, /(do not|don't) walk away/i, /stay and play/i,
    /just one more/i,
    /* urge a bigger bet */
    /\b(double|triple|increase|raise|bump|up|boost)\b[^.!?]{0,24}\b(bet|wager|stake)\b/i,
    /\b(bet|wager)\b[^.!?]{0,16}\b(more|bigger|higher|double|triple)\b/i,
    /bet (more|bigger|higher)/i, /bigger bet/i, /raise (your|the) bet/i,
    /bet it all/i, /all[ -]in/i, /go big/i, /max bet/i,
    /* chase losses */
    /chase/i, /win it back/i, /get (it|your money|those credits) back/i,
    /recover your (losses|credits|money)/i, /make up for (it|that|the loss)/i,
    /* prediction / guarantee */
    /next (spin|one|bet|pull) (pays|wins|hits|will|is)/i,
    /(jackpot|big win|win|hit) (is|'s) coming/i, /jackpot is (close|near|yours)/i,
    /guarantee/i, /can't lose/i, /cannot lose/i, /no way to lose/i,
    /sure thing/i, /certain to win/i, /bound to win/i, /you('ll| will) win/i,
    /almost had/i, /so close/i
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

  /* Per-browser rate cap (see header: resettable, not server-enforced).
     Enforced here, inside testOllama/ollamaLine — not only by the page.
     The page persists getRateState() to localStorage and restores it via
     setRateState() on load. */
  var RATE = Object.freeze({ minIntervalMs: 10000, dailyMax: 200 });
  var rateState = null;
  function setRateState(state) { rateState = state || null; }
  function getRateState() { return rateState; }
  function claimCall(nowMs) {
    if (!canCall(rateState, nowMs)) return false;
    rateState = recordCall(rateState, nowMs);
    return true;
  }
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

  /* Endpoint validation: http/https only, no embedded credentials.
     Non-loopback is allowed (Howard's Pi on LAN) but flagged so the page
     can warn — a served page pointed at intranet addresses is a footgun. */
  function validateEndpoint(endpoint) {
    if (typeof endpoint !== 'string' || !endpoint.trim()) {
      return { ok: false, error: 'endpoint is empty' };
    }
    var u;
    try { u = new URL(endpoint.trim()); } catch (e) {
      return { ok: false, error: 'endpoint is not a valid URL' };
    }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      return { ok: false, error: 'endpoint must start with http:// or https://' };
    }
    if (u.username || u.password) {
      return { ok: false, error: 'endpoint must not contain credentials' };
    }
    var host = u.hostname.toLowerCase();
    var loopback = host === 'localhost' || host === '127.0.0.1' || host === '::1' ||
      host === '[::1]' || /\.localhost$/.test(host);
    return { ok: true, url: u.origin + u.pathname.replace(/\/$/, ''),
      loopback: loopback,
      warning: loopback ? null
        : 'Non-loopback endpoint: this page will send host-line prompts to ' +
          host + '. Only use an Ollama you control.' };
  }
  /* Timeout that actually aborts the fetch (stops server-side generation),
     with a race fallback where AbortController is unavailable. */
  function withTimeout(fetchFn, url, opts, ms) {
    opts = opts || {};
    if (typeof AbortController !== 'undefined') {
      var ctl = new AbortController();
      var timer = setTimeout(function () { ctl.abort(); }, ms);
      var merged = {};
      Object.keys(opts).forEach(function (k) { merged[k] = opts[k]; });
      merged.signal = ctl.signal;
      return fetchFn(url, merged).then(
        function (r) { clearTimeout(timer); return r; },
        function (e) { clearTimeout(timer); throw e; });
    }
    return Promise.race([
      fetchFn(url, opts),
      new Promise(function (_, reject) { setTimeout(function () { reject(new Error('timeout')); }, ms); })
    ]);
  }
  /* Test a real Ollama endpoint. Resolves {ok, models, warning?} — never
     throws. Counts against the same rate cap as generation. */
  function testOllama(endpoint, fetchFn, nowMs) {
    var f = fetchFn || (typeof fetch !== 'undefined' ? fetch : null);
    var v = validateEndpoint(endpoint);
    if (!f || !v.ok) return Promise.resolve({ ok: false, models: [], error: v.error || 'no fetch' });
    if (!claimCall(nowMs === undefined ? Date.now() : nowMs)) {
      return Promise.resolve({ ok: false, models: [], error: 'rate-capped (1 call/10s, 200/day, per browser)' });
    }
    return withTimeout(f, v.url + '/api/tags', {}, 5000)
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)); })
      .then(function (j) {
        return { ok: true, warning: v.warning,
          models: (j.models || []).map(function (m) { return m.name; }) };
      })
      .catch(function () { return { ok: false, models: [], warning: v.warning }; });
  }
  /* Ask Ollama for a host line; resolves null on any failure, cap, or
     unsafe output. Rate cap enforced here, before any fetch. */
  function ollamaLine(endpoint, model, event, context, fetchFn, nowMs) {
    var f = fetchFn || (typeof fetch !== 'undefined' ? fetch : null);
    var v = validateEndpoint(endpoint);
    if (!f || !v.ok || !model) return Promise.resolve(null);
    if (!claimCall(nowMs === undefined ? Date.now() : nowMs)) return Promise.resolve(null);
    var body = {
      model: model, stream: false,
      prompt: SYSTEM_PROMPT + '\nEvent: ' + event + '. Context: ' + (context || '') +
        '\nEzmerelda says:'
    };
    return withTimeout(f, v.url + '/api/generate', {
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
    setRateState: setRateState, getRateState: getRateState,
    validateEndpoint: validateEndpoint,
    testOllama: testOllama, ollamaLine: ollamaLine
  });
});
