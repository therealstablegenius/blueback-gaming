// BB CREDITS — the shared play-credit wallet. One balance that follows
// the player across every Blueback surface: the casino floor, Kansas
// City in 3D / the Living City, Pinnacle Chess, Slaughterhouse 9,
// Truth Ave and the I-70 corridor. This is the cross-game persistence
// layer (register item L1-89) built on the members pattern
// (azure-casino/members/SCHEMA.md): a member document is the person,
// each game reads/writes its own slice under games.<gameId>, and the
// playCredits balance is shared.
//
// PLAY CREDITS ONLY. There is no money-shaped field anywhere in this
// module, by design, and the request guard refuses any record that
// tries to carry one. Play credits are never purchasable, never
// redeemable, never denominated in any currency, and are NOT AFK/GDK:
// no token contract, no chain, no wallet address exists here. Credits
// move only between a member's own banked and unbanked piles and the
// house, inside this ledger.
//
// The ledger is append-only, in the BoxOffice discipline
// (kc3d-tickets.js): corrections are new records, never edits. Every
// movement lands as an entry with the balance after it, so any balance
// can be re-proven by replaying the ledger from zero.

/** The surfaces a credit movement can be attributed to. */
export const CREDIT_GAMES = Object.freeze([
  'casino', 'kc3d', 'pinnacle-chess', 'slaughterhouse-9', 'truth-ave', 'corridor',
]);

/** New members start with 1,000 banked play credits (members SCHEMA). */
export const STARTING_CREDITS = 1000;

// A movement request is allowlisted, the way a guest record is at the
// box office: a display of exactly the fields the house accepts, and
// anything else — above all anything money-shaped — is refused, not
// stored.
const REQUEST_KEYS = Object.freeze(['memberId', 'game', 'amount', 'kind']);
const MONEY_SHAPED = /(usd|eur|gbp|fiat|currency|cash|card|iban|usdc|afk|gdk|token|wallet)/i;
export function assertCreditRequest(rec) {
  if (!rec || typeof rec !== 'object') throw Error('A credit request is required');
  for (const k of Object.keys(rec)) {
    if (MONEY_SHAPED.test(k)) throw Error(`Money-shaped field refused: ${k} — play credits only, no currency or token fields exist here`);
    if (!REQUEST_KEYS.includes(k)) throw Error(`Unexpected field in credit request: ${k}`);
  }
  if (typeof rec.memberId !== 'string' || !rec.memberId) throw Error('memberId is required');
  if (!CREDIT_GAMES.includes(rec.game)) throw Error('Unknown game surface: ' + rec.game);
  if (!Number.isInteger(rec.amount) || rec.amount <= 0) throw Error('Amount must be a positive integer of play credits');
  if (typeof rec.kind !== 'string' || !rec.kind) throw Error('A ledger kind is required');
  return rec;
}

export class SharedWallet {
  constructor({ now = () => Date.now() } = {}) {
    this.now = now;
    this.members = new Map(); // memberId -> { memberId, displayName, banked, unbanked, unlocks:Set, games:{} }
    this.ledger = [];         // append-only
    this.seq = 0;
  }

  register(memberId, displayName = '') {
    if (this.members.has(memberId)) throw Error('Member already registered: ' + memberId);
    const m = {
      memberId, displayName: String(displayName).slice(0, 24),
      banked: STARTING_CREDITS, unbanked: 0,
      unlocks: new Set(), games: {},
      createdAt: new Date(this.now()).toISOString(),
    };
    this.members.set(memberId, m);
    this.#record(m, 'house', STARTING_CREDITS, 'starting-balance', 'banked');
    return this.balance(memberId);
  }

  #member(memberId) {
    const m = this.members.get(memberId);
    if (!m) throw Error('Unknown member: ' + memberId);
    return m;
  }

  #record(m, game, amount, kind, pile) {
    m.games[game] = { ...(m.games[game] || {}), lastPlayedAt: new Date(this.now()).toISOString() };
    const entry = {
      seq: ++this.seq, memberId: m.memberId, game, amount, kind, pile,
      bankedAfter: m.banked, unbankedAfter: m.unbanked,
      at: new Date(this.now()).toISOString(),
    };
    this.ledger.push(entry);
    return entry;
  }

  balance(memberId) {
    const m = this.#member(memberId);
    return { banked: m.banked, unbanked: m.unbanked, total: m.banked + m.unbanked };
  }

  /** Ordinary earnings land banked, immediately spendable anywhere. */
  earn(rec) {
    assertCreditRequest(rec);
    const m = this.#member(rec.memberId);
    m.banked += rec.amount;
    return this.#record(m, rec.game, rec.amount, rec.kind, 'banked');
  }

  /** At-risk earnings (extraction runs) land unbanked until banked. */
  earnUnbanked(rec) {
    assertCreditRequest(rec);
    const m = this.#member(rec.memberId);
    m.unbanked += rec.amount;
    return this.#record(m, rec.game, rec.amount, 'unbanked:' + rec.kind, 'unbanked');
  }

  /** Move up to `amount` of unbanked credits into the banked pile. */
  bankAmount(memberId, amount, game = 'kc3d') {
    const m = this.#member(memberId);
    if (!Number.isInteger(amount) || amount <= 0) throw Error('Amount must be a positive integer');
    const moved = Math.min(amount, m.unbanked);
    if (moved === 0) return 0;
    m.unbanked -= moved;
    this.#record(m, game, -moved, 'banked-at-safe-house', 'unbanked');
    m.banked += moved;
    this.#record(m, game, moved, 'banked-at-safe-house', 'banked');
    return moved;
  }

  /** Bank everything unbanked. Returns the amount moved. */
  bank(memberId, game = 'kc3d') {
    const m = this.#member(memberId);
    return this.bankAmount(memberId, m.unbanked, game);
  }

  /** Remove up to `amount` of unbanked credits (a caught run). Banked is never touched. */
  loseUnbankedAmount(memberId, amount, game = 'kc3d', kind = 'lost-unbanked') {
    const m = this.#member(memberId);
    if (!Number.isInteger(amount) || amount <= 0) throw Error('Amount must be a positive integer');
    const lost = Math.min(amount, m.unbanked);
    if (lost === 0) return 0;
    m.unbanked -= lost;
    this.#record(m, game, -lost, kind, 'unbanked');
    return lost;
  }

  /** Spend banked credits. Unbanked credits cannot be spent — bank them first. */
  spend(rec) {
    assertCreditRequest(rec);
    const m = this.#member(rec.memberId);
    if (m.banked < rec.amount) throw Error(`Insufficient banked play credits: have ${m.banked}, need ${rec.amount}`);
    m.banked -= rec.amount;
    return this.#record(m, rec.game, -rec.amount, rec.kind, 'banked');
  }

  applyUnlock(memberId, unlockId) {
    const m = this.#member(memberId);
    m.unlocks.add(String(unlockId));
    return [...m.unlocks];
  }

  unlocks(memberId) { return [...this.#member(memberId).unlocks]; }

  /** Reprove a balance by replaying the ledger. The audit path. */
  replay(memberId) {
    let banked = 0, unbanked = 0;
    for (const e of this.ledger) {
      if (e.memberId !== memberId) continue;
      if (e.pile === 'banked') banked += e.amount; else unbanked += e.amount;
    }
    return { banked, unbanked, total: banked + unbanked };
  }

  /**
   * The members-shaped document (azure-casino/members/SCHEMA.md), so
   * the Azure members API can adopt this wallet without translation.
   * playCredits is the banked balance; unbankedPlayCredits is the one
   * additive field. No money-shaped field exists in the shape.
   */
  toMemberDoc(memberId) {
    const m = this.#member(memberId);
    return {
      id: m.memberId, memberId: m.memberId, displayName: m.displayName,
      playCredits: m.banked, unbankedPlayCredits: m.unbanked,
      unlocks: [...m.unlocks], games: m.games, createdAt: m.createdAt,
    };
  }

  export() {
    return JSON.stringify({
      members: [...this.members.values()].map((m) => ({ ...m, unlocks: [...m.unlocks] })),
      ledger: this.ledger, seq: this.seq,
    }, null, 2);
  }

  static import(json, opts) {
    const data = JSON.parse(json);
    const w = new SharedWallet(opts);
    for (const m of data.members) w.members.set(m.memberId, { ...m, unlocks: new Set(m.unlocks) });
    w.ledger = data.ledger; w.seq = data.seq;
    return w;
  }
}
