'use strict';
/**
 * THE MACHINE — published math, nothing hidden.
 * One cabinet: "Oriole Classic", 3 reels, weighted symbols, integer
 * multipliers. RTP is computed EXACTLY by enumerating every outcome
 * (20^3 = 8000 weighted combinations) — not simulated, not estimated.
 * Outcome derivation is deterministic from the revealed server seed,
 * so any witness can recompute the reels from the record alone.
 */
const crypto = require('node:crypto');

const MACHINE = Object.freeze({
  id: 'oriole-classic-3reel/v1',
  name: 'Oriole Classic',
  reels: 3,
  weights: Object.freeze({ seven: 1, bell: 2, bar: 3, cherry: 5, lemon: 6, blank: 3 }),
  payThree: Object.freeze({ seven: 250, bell: 50, bar: 20, cherry: 10, lemon: 6 }),
  payPair: Object.freeze({ seven: 10, bell: 5, bar: 3, cherry: 2, lemon: 1 }), // first two reels
  payCherryFirst: 1, // cherry on reel 1 (when no pair/three) returns the bet
});

const TOTAL_WEIGHT = Object.values(MACHINE.weights).reduce((a, b) => a + b, 0);
const SYMBOLS = Object.keys(MACHINE.weights);

function multiplierFor(reels) {
  const [a, b, c] = reels;
  if (a === b && b === c) return MACHINE.payThree[a] || 0;
  if (a === b) return MACHINE.payPair[a] || 0;
  if (a === 'cherry') return MACHINE.payCherryFirst;
  return 0;
}

/** Exact RTP by full enumeration. Returns a fraction, e.g. 0.937375. */
function exactRtp() {
  let ev = 0;
  for (const a of SYMBOLS) for (const b of SYMBOLS) for (const c of SYMBOLS) {
    const p = (MACHINE.weights[a] * MACHINE.weights[b] * MACHINE.weights[c]) / TOTAL_WEIGHT ** 3;
    ev += p * multiplierFor([a, b, c]);
  }
  return ev;
}

function rtpLabel() {
  return 'exact RTP ' + (exactRtp() * 100).toFixed(2) + '% (enumerated, not simulated)';
}

/**
 * Derive reels from revealed seed. HMAC-SHA256(serverSeed, spinId:nonce)
 * byte stream, rejection sampling per reel — no modulo bias.
 */
function deriveReels(serverSeedHex, spinId, clientNonce) {
  const reels = [];
  let counter = 0;
  let pool = Buffer.alloc(0);
  const nextByte = () => {
    if (pool.length === 0) {
      pool = crypto.createHmac('sha256', Buffer.from(serverSeedHex, 'hex'))
        .update(`${spinId}:${clientNonce}:${counter++}`).digest();
    }
    const byte = pool[0];
    pool = pool.subarray(1);
    return byte;
  };
  const limit = 256 - (256 % TOTAL_WEIGHT);
  for (let r = 0; r < MACHINE.reels; r++) {
    let byte;
    do { byte = nextByte(); } while (byte >= limit);
    let pick = byte % TOTAL_WEIGHT;
    for (const sym of SYMBOLS) {
      if (pick < MACHINE.weights[sym]) { reels.push(sym); break; }
      pick -= MACHINE.weights[sym];
    }
  }
  return reels;
}

function payoutFor(reels, bet) {
  if (!Number.isInteger(bet) || bet <= 0) throw new TypeError('bet must be a positive integer (play credits)');
  return multiplierFor(reels) * bet;
}

/** Honest net classification. A partial return is a net loss, said plainly. */
function classify(bet, payout) {
  if (payout > bet) return 'net-win';
  if (payout === bet) return 'push';
  if (payout > 0) return 'partial-return-net-loss';
  return 'loss';
}

module.exports = { MACHINE, TOTAL_WEIGHT, multiplierFor, exactRtp, rtpLabel, deriveReels, payoutFor, classify };
