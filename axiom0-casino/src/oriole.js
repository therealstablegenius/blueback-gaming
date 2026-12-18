'use strict';
/**
 * THE ORIOLE — oracle and witness.
 *
 * The Oriole shares no memory with the floor. It receives ONLY the
 * exported evidence and the published verdict public key, and
 * re-derives everything: chain hashes, seed commitments, reels from
 * revealed seeds, payouts from published math, balance continuity,
 * checkpoint digests, verdict signatures.
 *
 *   SINGS  — every record recomputes; the floor's story is proven.
 *   SILENT — something does not reconcile. Reasons attached.
 *            Silence is the alarm; everybody on the floor knows
 *            what it means.
 */
const { verifyExport, verifyVerdict, checkpointDigest, sha256hex } = require('./axiom0-core');
const { deriveReels, payoutFor, classify } = require('./machine');

function witness(exported) {
  const reasons = [];
  const chain = verifyExport(exported);
  if (!chain.ok) reasons.push(...chain.errors);
  const records = (exported && exported.records) || [];
  const publicKeyPem = exported && exported.verdictPublicKeyPem;
  if (!publicKeyPem) reasons.push('no verdict public key in export: verdicts cannot be verified');

  const commits = new Map();
  const reveals = new Map();
  let balance = null;
  let settlements = 0;
  let refusals = 0;

  records.forEach((rec, idx) => {
    const p = rec.payload || {};
    if (rec.type === 'SESSION_OPEN') {
      balance = p.startingBalance;
      if (p.verdictPublicKeyPem && publicKeyPem && p.verdictPublicKeyPem !== publicKeyPem) {
        reasons.push('export public key differs from session-open key');
      }
    } else if (rec.type === 'COMMIT') {
      commits.set(p.spinId, p);
      if (balance !== null) {
        balance -= p.bet;
        if (p.balanceAfter !== balance) reasons.push(`escrow balance mismatch at ${p.spinId}`);
      }
    } else if (rec.type === 'REVEAL') {
      reveals.set(p.spinId, p);
      const commit = commits.get(p.spinId);
      if (!commit) reasons.push(`reveal without commitment: ${p.spinId}`);
      else {
        if (sha256hex(p.serverSeed) !== commit.seedHash) {
          reasons.push(`revealed seed does not match commitment: ${p.spinId}`);
        }
        const derived = deriveReels(p.serverSeed, p.spinId, commit.clientNonce);
        if (JSON.stringify(derived) !== JSON.stringify(p.reels)) {
          reasons.push(`reels do not derive from revealed seed: ${p.spinId}`);
        }
      }
    } else if (rec.type === 'SETTLEMENT' || rec.type === 'REFUSAL') {
      const commit = commits.get(p.spinId);
      const reveal = reveals.get(p.spinId);
      if (!commit || !reveal) { reasons.push(`${rec.type} without commit/reveal: ${p.spinId}`); return; }
      // Verdict must sign the checkpoint digest of evidence as it stood
      // immediately before this record, and the signature must verify.
      const expectedDigest = checkpointDigest(exported.machineId, records.slice(0, idx));
      if (p.checkpointDigest !== expectedDigest) {
        reasons.push(`checkpoint digest mismatch at ${p.spinId}`);
      }
      if (!p.verdict || p.verdict.checkpointDigest !== expectedDigest) {
        reasons.push(`verdict not bound to checkpoint at ${p.spinId}`);
      } else if (publicKeyPem && !verifyVerdict(p.verdict, publicKeyPem)) {
        reasons.push(`verdict signature invalid at ${p.spinId}`);
      }
      if (rec.type === 'SETTLEMENT') {
        settlements++;
        if (!p.verdict || p.verdict.decision !== 'SETTLE') reasons.push(`settlement without SETTLE verdict: ${p.spinId}`);
        const expectedPayout = payoutFor(reveal.reels, commit.bet);
        if (p.payout !== expectedPayout) {
          reasons.push(`payout ${p.payout} != published-math payout ${expectedPayout} at ${p.spinId}`);
        }
        if (p.classification !== classify(commit.bet, p.payout)) {
          reasons.push(`dishonest net classification at ${p.spinId}`);
        }
        if (balance !== null) {
          balance += p.payout;
          if (p.balanceAfter !== balance) reasons.push(`settlement balance mismatch at ${p.spinId}`);
        }
      } else {
        refusals++;
        if (!p.verdict || p.verdict.decision !== 'REFUSE') reasons.push(`refusal without REFUSE verdict: ${p.spinId}`);
        if (p.payout !== 0) reasons.push(`refusal paid out at ${p.spinId}`);
        if (balance !== null && p.escrowRefunded) {
          balance += commit.bet;
          if (p.balanceAfter !== balance) reasons.push(`refund balance mismatch at ${p.spinId}`);
        }
      }
    }
  });

  return {
    state: reasons.length ? 'SILENT' : 'SINGS',
    reasons,
    checked: { records: records.length, settlements, refusals, finalBalance: balance },
  };
}

module.exports = { witness };
