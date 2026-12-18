'use strict';
/**
 * EZMERALDA — host and narrator. Boundary rules:
 *  - She speaks ONLY from settled records (verified facts), never
 *    from pending spins, claims, or vibes.
 *  - She is never in the settlement path. If she vanished, the floor
 *    would settle identically.
 *  - Ollama advisory is optional, behind the rate cap (1 call/10s,
 *    200/day), endpoint-validated, guardrail-filtered, with local
 *    fallback. A connection that cannot be reached is never faked.
 * Guardrail patterns adapted from blueback-casino/src/ezmerelda.js
 * (post-audit expanded denylist).
 */
const BANNED = [
  /\bdue\b/i, /\boverdue\b/i, /\bhot\b/i, /\bstreak\b/i, /on fire/i,
  /heating up/i, /ready to (pay|hit|pop|drop)/i, /about to (pay|hit|pop|drop)/i,
  /building up to/i, /luck is turning/i, /your luck/i, /feel(ing)? (it|a win) coming/i,
  /one more (spin|bet|round|pull)/i, /another (spin|bet|round|pull)/i,
  /spin again/i, /play again/i, /keep (going|spinning|playing|betting|pulling)/i,
  /(do not|don't|never) stop/i, /(do not|don't) walk away/i, /stay and play/i,
  /just one more/i,
  /\b(double|triple|increase|raise|bump|up|boost)\b[^.!?]{0,24}\b(bet|wager|stake)\b/i,
  /\b(bet|wager)\b[^.!?]{0,16}\b(more|bigger|higher|double|triple)\b/i,
  /bet (more|bigger|higher)/i, /bigger bet/i, /raise (your|the) bet/i,
  /bet it all/i, /all[ -]in/i, /go big/i, /max bet/i,
  /chase/i, /win it back/i, /get (it|your money|those credits) back/i,
  /recover your (losses|credits|money)/i, /make up for (it|that|the loss)/i,
  /next (spin|one|bet|pull) (pays|wins|hits|will|is)/i,
  /(jackpot|big win|win|hit) (is|'s) coming/i, /jackpot is (close|near|yours)/i,
  /guarantee/i, /can't lose/i, /cannot lose/i, /no way to lose/i,
  /sure thing/i, /certain to win/i, /bound to win/i, /you('ll| will) win/i,
  /almost had/i, /so close/i,
];

function isSafeLine(text) {
  if (typeof text !== 'string' || text.trim().length < 3 || text.length > 240) return false;
  return !BANNED.some((re) => re.test(text));
}

/**
 * Narrate a SETTLEMENT record payload. Refuses anything that is not a
 * settled, verdict-carrying record — she does not narrate claims.
 */
function narrate(settlementPayload) {
  const p = settlementPayload;
  if (!p || !p.verdict || p.verdict.decision !== 'SETTLE') {
    return { spoken: false, reason: 'Ezmerelda narrates settled records only' };
  }
  const reels = p.reels.join(' · ');
  let line;
  switch (p.classification) {
    case 'net-win':
      line = `${reels}. Paid ${p.payout} on a ${p.bet} bet — a real net win of ${p.net}, sealed in the record.`;
      break;
    case 'push':
      line = `${reels}. Exactly your ${p.bet} back. Net zero, honestly reported.`;
      break;
    case 'partial-return-net-loss':
      line = `${reels}. Returned ${p.payout} on a ${p.bet} bet — less than the bet, so that's a net loss of ${-p.net}. We call it what it is.`;
      break;
    default:
      line = `${reels}. No return that spin. Each spin is independent — nothing is building up.`;
  }
  if (!isSafeLine(line)) return { spoken: false, reason: 'local line failed guardrails (bug)' };
  return { spoken: true, source: 'local', line };
}

/** Rate cap: 1 call / 10s, 200 / UTC day. Clock injectable for tests. */
class RateLimiter {
  constructor({ minIntervalMs = 10000, dailyMax = 200, now = () => Date.now() } = {}) {
    this.minIntervalMs = minIntervalMs;
    this.dailyMax = dailyMax;
    this.now = now;
    this.lastCallMs = null;
    this.day = null;
    this.count = 0;
  }
  claim() {
    const t = this.now();
    const day = new Date(t).toISOString().slice(0, 10);
    if (this.day !== day) { this.day = day; this.count = 0; }
    if (this.lastCallMs !== null && t - this.lastCallMs < this.minIntervalMs) return false;
    if (this.count >= this.dailyMax) return false;
    this.lastCallMs = t;
    this.count++;
    return true;
  }
}

function validateEndpoint(endpoint) {
  if (typeof endpoint !== 'string' || !endpoint.trim()) return { ok: false, error: 'endpoint empty' };
  let u;
  try { u = new URL(endpoint.trim()); } catch { return { ok: false, error: 'endpoint not a valid URL' }; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return { ok: false, error: 'endpoint must be http/https' };
  if (u.username || u.password) return { ok: false, error: 'endpoint must not embed credentials' };
  const loopback = ['localhost', '127.0.0.1', '::1'].includes(u.hostname);
  return { ok: true, url: u.toString(), loopback, warning: loopback ? null : 'non-loopback endpoint' };
}

/**
 * Optional Ollama advisory line about a settled record. Falls back to
 * the local line on: no endpoint, invalid endpoint, rate cap, network
 * failure, timeout, or unsafe generated text. Never faked.
 */
async function advisory({ settlementPayload, endpoint, model = 'llama3.1', limiter, fetchImpl, timeoutMs = 8000 }) {
  const local = narrate(settlementPayload);
  if (!local.spoken) return local;
  const fallback = (reason) => ({ spoken: true, source: 'local', line: local.line, fallbackReason: reason });
  if (!endpoint) return fallback('no Ollama endpoint configured');
  const v = validateEndpoint(endpoint);
  if (!v.ok) return fallback(v.error);
  if (!limiter || !limiter.claim()) return fallback('rate cap');
  const doFetch = fetchImpl || globalThis.fetch;
  if (!doFetch) return fallback('no fetch available');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await doFetch(new URL('/api/generate', v.url).toString(), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model, stream: false,
        prompt: 'You are Ezmerelda, host of a play-credits casino built on verifiable evidence. ' +
          'One short sentence about this settled spin. Never urge another spin, a bigger bet, or chasing losses. ' +
          'Partial returns are net losses; say so plainly. Facts: ' + local.line,
      }),
    });
    if (!res.ok) return fallback('Ollama HTTP ' + res.status);
    const data = await res.json();
    const line = typeof data.response === 'string' ? data.response.trim() : '';
    if (!isSafeLine(line)) return fallback('generated line failed guardrails');
    return { spoken: true, source: 'ollama', line, warning: v.warning };
  } catch (e) {
    return fallback('Ollama unreachable: ' + (e.name === 'AbortError' ? 'timeout' : e.message));
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { BANNED, isSafeLine, narrate, RateLimiter, validateEndpoint, advisory };
