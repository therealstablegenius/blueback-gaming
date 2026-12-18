'use strict';
/**
 * THE SETTLEMENT GATE — invariants are gates, not decoration.
 *
 * Lifecycle: COMMIT (seed hash sealed, bet escrowed) -> REVEAL (seed
 * published into evidence) -> VERDICT (checkpoint digest in, signed
 * verdict out) -> SETTLE or REFUSE.
 *
 * The machine cannot pay what the record doesn't prove:
 *  - chain must recompute clean before any verdict,
 *  - revealed seed must hash to the committed seedHash,
 *  - reels and payout are recomputed from published math, never taken
 *    from the cabinet's claim,
 *  - a REFUSE verdict refunds the escrow and pays nothing,
 *  - a broken chain freezes the floor: no settle, no refund, no
 *    silent overwrite — the discrepancy is the record.
 */
const crypto = require('node:crypto');
const { EvidenceChain, VerdictAuthority, verifyExport, sha256hex } = require('./axiom0-core');
const { MACHINE, rtpLabel, deriveReels, payoutFor, classify } = require('./machine');

class CasinoFloor {
  constructor({ mode, privateKeyPem, startingBalance = 1000, seedSource } = {}) {
    this.authority = new VerdictAuthority({ mode, privateKeyPem });
    this.mode = this.authority.mode;
    this.chain = new EvidenceChain(MACHINE.id);
    this.balance = startingBalance;
    this.pending = new Map(); // spinId -> {bet, clientNonce, serverSeed, seedHash}
    this.settled = new Set();
    this.frozen = false;
    this.spinCounter = 0;
    this.seedSource = seedSource || (() => crypto.randomBytes(32).toString('hex'));
    this.chain.append('SESSION_OPEN', {
      machineId: MACHINE.id, machineName: MACHINE.name, rtp: rtpLabel(),
      mode: this.mode, startingBalance, currency: 'play-credits',
      verdictPublicKeyPem: this.authority.publicKeyPem,
    });
  }

  /** Commit: seed hash sealed into evidence BEFORE the bet is live. */
  commitSpin({ bet, clientNonce = 'player' } = {}) {
    if (this.frozen) throw new Error('floor frozen: evidence discrepancy unresolved');
    if (!Number.isInteger(bet) || bet <= 0) throw new TypeError('bet must be a positive integer (play credits)');
    if (bet > this.balance) throw new Error('insufficient play-credit balance');
    const spinId = 'spin-' + (++this.spinCounter);
    const serverSeed = this.seedSource();
    const seedHash = sha256hex(serverSeed);
    this.balance -= bet; // escrow
    this.pending.set(spinId, { bet, clientNonce, serverSeed, seedHash });
    const rec = this.chain.append('COMMIT', {
      spinId, bet, clientNonce, seedHash, balanceAfter: this.balance,
    });
    return { spinId, seedHash, commitSeq: rec.seq, balance: this.balance };
  }

  /**
   * Reveal + verdict + settle/refuse. `claim` simulates what a cabinet
   * asserts ({reels, payout}); the gate recomputes everything and
   * refuses on any mismatch. Honest cabinets pass no claim.
   */
  revealAndSettle(spinId, claim) {
    const pend = this.pending.get(spinId);
    if (!pend) throw new Error('unknown or already-resolved spin: ' + spinId);
    if (this.settled.has(spinId)) throw new Error('spin already settled: ' + spinId);

    const reels = deriveReels(pend.serverSeed, spinId, pend.clientNonce);
    this.chain.append('REVEAL', { spinId, serverSeed: pend.serverSeed, reels });

    const reasons = [];
    const chainCheck = verifyExport(this.chain.export());
    if (!chainCheck.ok) reasons.push('evidence chain failed recomputation: ' + chainCheck.errors.join('; '));
    if (sha256hex(pend.serverSeed) !== pend.seedHash) reasons.push('revealed seed does not match commitment');
    const payout = payoutFor(reels, pend.bet);
    if (claim) {
      if (claim.reels && JSON.stringify(claim.reels) !== JSON.stringify(reels)) {
        reasons.push(`cabinet claimed reels ${claim.reels} but record derives ${reels}`);
      }
      if (claim.payout !== undefined && claim.payout !== payout) {
        reasons.push(`cabinet claimed payout ${claim.payout} but published math derives ${payout}`);
      }
    }

    const digest = this.chain.checkpoint();
    const brokenChain = reasons.some((r) => r.startsWith('evidence chain'));
    const verdict = this.authority.issue({
      checkpointDigest: digest, spinId,
      decision: reasons.length ? 'REFUSE' : 'SETTLE', reasons,
    });
    this.pending.delete(spinId);
    this.settled.add(spinId);

    if (verdict.decision === 'SETTLE') {
      this.balance += payout;
      const rec = this.chain.append('SETTLEMENT', {
        spinId, bet: pend.bet, reels, payout, net: payout - pend.bet,
        classification: classify(pend.bet, payout),
        balanceAfter: this.balance, checkpointDigest: digest, verdict,
      });
      return { settled: true, spinId, reels, payout, net: payout - pend.bet, balance: this.balance, verdict, record: rec };
    }

    // REFUSE: pay nothing. Refund escrow only if the chain itself is
    // trustworthy; a broken chain freezes the floor instead.
    if (brokenChain) this.frozen = true;
    else this.balance += pend.bet;
    const rec = this.chain.append('REFUSAL', {
      spinId, bet: pend.bet, reels, payout: 0, escrowRefunded: !brokenChain,
      floorFrozen: brokenChain, balanceAfter: this.balance,
      checkpointDigest: digest, verdict,
    });
    return { settled: false, spinId, reels, payout: 0, reasons, balance: this.balance, verdict, record: rec };
  }

  exportEvidence() {
    return this.chain.export({ mode: this.mode, verdictPublicKeyPem: this.authority.publicKeyPem });
  }
}

module.exports = { CasinoFloor };
