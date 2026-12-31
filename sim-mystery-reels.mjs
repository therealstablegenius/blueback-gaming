// MYSTERY REELS — RTP / feature-rate simulation harness.
// Run: node sim-mystery-reels.mjs [spins] [seed] [bet]
// Loads the floor engine exactly as shipped (UMD via createRequire), plays
// full sessions spin by spin, auto-picks vault relics at random, and reports
// measured RTP and feature hit rates. Deterministic for a given seed.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const E = require('./axiom0-casino/floor/mystery-reels.js');

const SPINS = Number(process.argv[2] || 250000);
const SEED = Number(process.argv[3] || 20261227);
const BET = Number(process.argv[4] || 250);

const rng = E.seededRng(SEED);
let session = E.createSession({ startBalance: 1000000000, lossLimit: 1000000000, timeLimitMin: 100000000 });

let wagered = 0, returned = 0, spins = 0;
let fsRounds = 0, fsSpinsTotal = 0, fsReturn = 0, retriggers = 0;
let vaultRounds = 0, vaultReturn = 0;
let capHits = 0, hits = 0, partials = 0, expansions = 0, baseSpinsWithWild = 0;
let maxReturn = 0;

while (spins < SPINS) {
  const before = session;
  const out = E.spin(session, BET, rng);
  session = out.session;
  const r = out.result;
  spins++;
  wagered += r.cost;
  if (r.payout > 0) hits++;
  if (r.classification === 'PARTIAL_RETURN') partials++;
  if (r.expandedReels.length > 0) baseSpinsWithWild++;
  expansions += r.expandedReels.length;
  if (r.freeSpinsPlayed > 0) {
    fsRounds++;
    fsSpinsTotal += r.freeSpinsPlayed;
    fsReturn += r.freeSpinReturn;
    if (r.freeSpinsAwarded > r.freeSpinsPlayed) retriggers++; // approximation flag only
  }
  if (r.capped) capHits++;
  let spinTotal = r.payout;
  if (r.vaultPending) {
    vaultRounds++;
    const picks = new Set();
    while (session.state === 'VAULT') {
      let pin;
      do { pin = rng(12); } while (picks.has(pin));
      picks.add(pin);
      const pk = E.pickRelic(session, pin);
      session = pk.session;
      if (pk.reveal.settled) { vaultReturn += pk.reveal.award; spinTotal += pk.reveal.award; if (pk.reveal.capped) capHits++; }
    }
  }
  returned += spinTotal;
  if (spinTotal > maxReturn) maxReturn = spinTotal;
  if (session.state === 'ENDED') {
    session = E.createSession({ startBalance: 1000000000, lossLimit: 1000000000, timeLimitMin: 100000000 });
  }
  void before;
}

const pct = (n, d) => (100 * n / d);
console.log(JSON.stringify({
  game: 'mystery-reels',
  spins, bet: BET, seed: SEED,
  wagered, returned,
  rtpPct: +pct(returned, wagered).toFixed(3),
  hitRatePct: +pct(hits, spins).toFixed(2),
  partialReturnPct: +pct(partials, spins).toFixed(2),
  baseSpinWildReelRatePct: +pct(baseSpinsWithWild, spins).toFixed(2),
  expandedReelsPerSpin: +(expansions / spins).toFixed(3),
  freeSpins: {
    rounds: fsRounds,
    ratePer100Spins: +pct(fsRounds, spins).toFixed(3),
    oneIn: fsRounds ? +(spins / fsRounds).toFixed(1) : null,
    totalSpinsPlayed: fsSpinsTotal,
    avgSpinsPerRound: fsRounds ? +(fsSpinsTotal / fsRounds).toFixed(2) : 0,
    returnSharePct: +pct(fsReturn, returned).toFixed(2)
  },
  vaultBonus: {
    rounds: vaultRounds,
    ratePer100Spins: +pct(vaultRounds, spins).toFixed(3),
    oneIn: vaultRounds ? +(spins / vaultRounds).toFixed(1) : null,
    avgAwardXBet: vaultRounds ? +(vaultReturn / vaultRounds / BET).toFixed(2) : 0,
    returnSharePct: +pct(vaultReturn, returned).toFixed(2)
  },
  capHits,
  maxReturnXBet: +(maxReturn / BET).toFixed(1)
}, null, 2));
