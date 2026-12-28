// BB COSMETIC SHOP — the vanity shop (register item L1-99). Wraps,
// horns, decals, trails, titles: things that change how a runner
// looks and sounds, and nothing else. ZERO PAY-TO-WIN IS ENFORCED IN
// CODE, the way the box office enforces its gate: validateCatalog
// refuses any entry carrying a stat-shaped field (speed, grip,
// boost, armor…) or a money-shaped one, so a performance item cannot
// be added to this catalog by accident or by edit — the shop's
// innocence is a test, not a promise.
//
// Two ways to own a cosmetic, both live in this build:
//   • PLAY CREDITS — buy with the shared wallet (bb-credits.js).
//     The ordinary path, open today.
//   • STRIPE TEST MODE — the evidence path. This module never calls
//     Stripe and never holds a key (secrets via environment only,
//     and game code holds none): the Stripe test run is executed
//     through the connector and its result is recorded as an
//     evidence file. createTestCheckoutDescriptor() refuses to move
//     until that evidence is loaded and validates — every record
//     livemode:false, a succeeded test payment, a refund on record.
//     There is deliberately NO live-mode path in this module at all:
//     SHOP_STRIPE_MODE is the constant 'test', and an evidence record
//     claiming livemode is rejected on sight. This is the same
//     test-and-refund path the Chamber tickets gate
//     (STRIPE_TEST_AND_REFUND_PATH) has been waiting on; the evidence
//     file that satisfies this module is written to satisfy both.

export const SHOP_STRIPE_MODE = 'test';

const ENTRY_KEYS = Object.freeze(['id', 'name', 'kind', 'priceCredits', 'desc']);
export const COSMETIC_KINDS = Object.freeze(['wrap', 'horn', 'decal', 'trail', 'title']);
const STAT_SHAPED = /(speed|power|grip|boost|armor|armour|damage|handling|accel|nitro|horsepower|torque|downforce)/i;
const MONEY_SHAPED = /(usd|eur|gbp|fiat|currency|cash|card|iban|usdc|afk|gdk|token)/i;

export const COSMETIC_CATALOG = Object.freeze([
  Object.freeze({ id: 'wrap-midnight-gold', name: 'Midnight Gold Wrap', kind: 'wrap', priceCredits: 1200, desc: 'Deep black-gold finish for the midnight window.' }),
  Object.freeze({ id: 'wrap-truth-ave-teal', name: 'Truth Ave Teal Wrap', kind: 'wrap', priceCredits: 800, desc: 'The corridor teal, from the avenue that named it.' }),
  Object.freeze({ id: 'wrap-neon-ledger', name: 'Neon Ledger Wrap', kind: 'wrap', priceCredits: 0, desc: 'Referral milestone exclusive — earned at three friends, never sold.' }),
  Object.freeze({ id: 'horn-riverboat-calliope', name: 'Riverboat Calliope Horn', kind: 'horn', priceCredits: 600, desc: 'A steam calliope phrase, for the river crossings.' }),
  Object.freeze({ id: 'horn-midnight-train', name: 'Midnight Train Horn', kind: 'horn', priceCredits: 0, desc: 'Referral milestone exclusive — earned at five friends, never sold.' }),
  Object.freeze({ id: 'decal-arch-silhouette', name: 'Arch Silhouette Decal', kind: 'decal', priceCredits: 300, desc: 'The Gateway Arch in outline, rear quarter panel.' }),
  Object.freeze({ id: 'trail-comet-gold', name: 'Comet Gold Trail', kind: 'trail', priceCredits: 1500, desc: 'A gold comet trail at speed. Pure light, no grip.' }),
  Object.freeze({ id: 'title-night-runner', name: 'Night Runner (title)', kind: 'title', priceCredits: 500, desc: 'The title shows next to the callsign. That is all it does.' }),
]);

export function validateCatalog(catalog = COSMETIC_CATALOG) {
  const seen = new Set();
  for (const e of catalog) {
    for (const k of Object.keys(e)) {
      if (STAT_SHAPED.test(k)) throw Error(`Stat-shaped field refused in cosmetic catalog: ${e.id}.${k} — this shop sells vanity only, zero pay-to-win`);
      if (MONEY_SHAPED.test(k)) throw Error(`Money-shaped field refused in cosmetic catalog: ${e.id}.${k} — no currency or token fields exist here`);
      if (!ENTRY_KEYS.includes(k)) throw Error(`Unexpected field in cosmetic entry ${e.id}: ${k}`);
    }
    if (seen.has(e.id)) throw Error('Duplicate cosmetic id: ' + e.id);
    seen.add(e.id);
    if (!COSMETIC_KINDS.includes(e.kind)) throw Error(`Unknown cosmetic kind for ${e.id}: ${e.kind}`);
    if (!Number.isInteger(e.priceCredits) || e.priceCredits < 0) throw Error(`priceCredits for ${e.id} must be a non-negative integer of play credits`);
  }
  return catalog;
}
validateCatalog();

export const catalogEntry = (id, catalog = COSMETIC_CATALOG) => catalog.find((e) => e.id === id) || null;

export class TestEvidenceError extends Error {
  constructor(reason) {
    super(`STRIPE_TEST_EVIDENCE: ${reason}`);
    this.name = 'TestEvidenceError';
    this.code = 'STRIPE_TEST_EVIDENCE';
  }
}

/**
 * Validate a Stripe test-run evidence record (see
 * stripe-test/STRIPE-TEST-EVIDENCE.md for the run that produces it).
 * Every Stripe object in the record must self-report livemode:false;
 * the payment must have succeeded; a refund must be on record. A
 * record that fails any of this is not evidence — it is refused.
 */
export function validateTestEvidence(ev) {
  if (!ev || typeof ev !== 'object') throw new TestEvidenceError('no evidence record loaded');
  if (ev.mode !== 'test') throw new TestEvidenceError(`evidence mode is '${ev.mode}' — this shop runs Stripe in test mode only`);
  for (const field of ['product', 'price', 'paymentIntent', 'refund']) {
    const obj = ev[field];
    if (!obj || typeof obj.id !== 'string' || !obj.id) throw new TestEvidenceError(`evidence is missing its ${field} record`);
    if (obj.livemode !== false) throw new TestEvidenceError(`evidence ${field} does not self-report livemode:false — refused`);
  }
  if (ev.paymentIntent.status !== 'succeeded') throw new TestEvidenceError(`test payment status is '${ev.paymentIntent.status}', not 'succeeded'`);
  if (!['succeeded', 'pending'].includes(ev.refund.status)) throw new TestEvidenceError(`test refund status is '${ev.refund.status}' — a refund must be on record`);
  return ev;
}

export class CosmeticShop {
  constructor({ wallet, catalog = COSMETIC_CATALOG } = {}) {
    if (!wallet) throw Error('CosmeticShop requires the shared wallet');
    validateCatalog(catalog);
    this.wallet = wallet; this.catalog = catalog;
    this.purchases = []; // append-only
    this.seq = 0;
    this.testEvidence = null;
  }

  owns(memberId, itemId) { return this.wallet.unlocks(memberId).includes(itemId); }

  /** The ordinary path: buy a cosmetic with play credits. */
  buyWithCredits(memberId, itemId) {
    const e = catalogEntry(itemId, this.catalog);
    if (!e) throw Error('Unknown cosmetic: ' + itemId);
    if (e.priceCredits === 0) throw Error(`${e.name} is earned, never sold — it is a milestone exclusive`);
    if (this.owns(memberId, itemId)) throw Error('Already owned: ' + itemId);
    this.wallet.spend({ memberId, game: 'kc3d', amount: e.priceCredits, kind: 'cosmetic-purchase:' + itemId });
    this.wallet.applyUnlock(memberId, itemId);
    const rec = { id: 'cs-' + (++this.seq), memberId, itemId, priceCredits: e.priceCredits, via: 'play-credits' };
    this.purchases.push(rec);
    return rec;
  }

  /** Load the Stripe test-run evidence. Nothing test-shaped moves without it. */
  loadTestEvidence(ev) {
    this.testEvidence = validateTestEvidence(ev);
    return this.testEvidence;
  }

  /**
   * The test-mode checkout descriptor for a priced cosmetic. This
   * creates NO charge: the proven test PaymentIntent in the evidence
   * record is the transaction of record for the test path, and this
   * descriptor is what a front end would hand to Stripe.js in test
   * mode once Howard opens the real gate. Without valid evidence the
   * gate answers, naming what is missing — the connector run in
   * stripe-test/STRIPE-TEST-EVIDENCE.md.
   */
  createTestCheckoutDescriptor(itemId) {
    if (!this.testEvidence) {
      throw new TestEvidenceError('no Stripe test evidence loaded — run the test purchase + refund in stripe-test/STRIPE-TEST-EVIDENCE.md first. This is the STRIPE_TEST_AND_REFUND_PATH gate, and it stays shut until the evidence exists.');
    }
    const e = catalogEntry(itemId, this.catalog);
    if (!e) throw Error('Unknown cosmetic: ' + itemId);
    if (e.priceCredits === 0) throw Error(`${e.name} is earned, never sold — it is a milestone exclusive`);
    return {
      mode: SHOP_STRIPE_MODE, itemId,
      productId: this.testEvidence.product.id, priceId: this.testEvidence.price.id,
      evidencePaymentIntent: this.testEvidence.paymentIntent.id, evidenceRefund: this.testEvidence.refund.id,
      status: 'evidence-verified',
      note: 'Descriptor only. No charge is created by this module; the evidence record is the test transaction of record.',
    };
  }

  export() { return JSON.stringify({ purchases: this.purchases, seq: this.seq }, null, 2); }
}
