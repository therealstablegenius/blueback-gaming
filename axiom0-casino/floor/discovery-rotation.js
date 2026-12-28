// DISCOVERY FLIGHT — SITUATION ROTATION (R8-C). The expanded library holds
// up to a dozen recorded variants for one situation (one beat slug). This
// module decides WHICH variant a moment gets, on aerospace discipline:
//
//   - SEEDED, NEVER RANDOM. One xorshift32 stream seeded from the session
//     seed (the same PRNG family the Aerospace Speech Engine resets per
//     utterance for bit-exact replay). No Math.random anywhere in this
//     file — grep it. Same seed + same sequence of situation requests =
//     the identical clip sequence, provable by sequenceHash().
//   - DECKS, NOT DICE. Each situation's variants are shuffled once into
//     a deck and dealt in order: every variant is heard before any
//     variant repeats. When a deck runs out it is reshuffled from the
//     same stream, and the first card of the new deck is never the last
//     card of the old one (with two or more variants) — no immediate
//     repeat while unused variants remain, including across the seam.
//   - LAZY DECKS. A situation's deck is built on its first request, from
//     the shared stream, so the request ORDER is part of the sequence —
//     replay the same session script against the same seed and the draws
//     reproduce exactly.
//
// The rotation chooses among RECORDED lines only. It never invents text
// and never overrides a recorded original: the original 63 stay primary
// (discovery-conversation.js enforces that); this module serves the
// expansion library's variants for the moments the originals don't cover.
import { DISCOVERY_SCRIPT_EXPANDED, EXPANDED_SITUATIONS } from './discovery-narration-expanded.js';

/** FNV-1a 32-bit over a string — the seed fold and the sequence hash. */
export function fnv1a(str) {
  let a = 2166136261;
  for (let i = 0; i < str.length; i++) a = Math.imul(a ^ str.charCodeAt(i), 16777619);
  return a >>> 0;
}

/** Hash of a drawn id sequence, for replay verification. */
export const hashIds = (ids) => fnv1a(ids.join(',')).toString(16).padStart(8, '0');

/** xorshift32 — deterministic, seedable, no platform entropy. A zero
 *  state is the one fixed point of the generator, so it is folded to
 *  the golden-ratio constant instead. */
export class SeededRandom {
  constructor(seed = 1) {
    let s = typeof seed === 'string' ? fnv1a(seed) : (seed >>> 0);
    this.state = s === 0 ? 0x9E3779B9 : s;
  }
  nextUint() {
    let x = this.state;
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    this.state = x >>> 0;
    return this.state;
  }
  /** Float in [0, 1) from the stream. */
  next() { return this.nextUint() / 4294967296; }
  /** Integer in [0, n). */
  below(n) { return Math.floor(this.next() * n); }
}

export class SituationRotation {
  constructor({ seed = 1, library = DISCOVERY_SCRIPT_EXPANDED } = {}) {
    this.rng = new SeededRandom(seed);
    this.pools = new Map(); // beat -> [line, ...] in library order
    for (const l of library) {
      if (!this.pools.has(l.beat)) this.pools.set(l.beat, []);
      this.pools.get(l.beat).push(l);
    }
    this.decks = new Map(); // beat -> { order: [id...], at: n }
    this.lastByBeat = new Map(); // beat -> last id dealt
    this.draws = []; // every id dealt, in order — the replay record
  }

  /** Situations this rotation can serve. */
  situations() { return [...this.pools.keys()].sort(); }
  poolSize(beat) { return this.pools.get(beat)?.length || 0; }
  /** Variants of this situation not yet dealt from the current deck. */
  remaining(beat) {
    const d = this.decks.get(beat);
    if (!d) return this.poolSize(beat);
    return d.order.length - d.at;
  }

  _newDeck(beat) {
    const ids = this.pools.get(beat).map(l => l.id);
    // Fisher–Yates from the tail, off the one seeded stream.
    for (let i = ids.length - 1; i > 0; i--) {
      const j = this.rng.below(i + 1);
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    // Seam rule: never open the new deck with the card that closed the old.
    if (ids.length > 1 && this.lastByBeat.get(beat) === ids[0]) {
      [ids[0], ids[1]] = [ids[1], ids[0]];
    }
    const deck = { order: ids, at: 0 };
    this.decks.set(beat, deck);
    return deck;
  }

  /** Deal the next variant for a situation. Returns the library line, or
   *  undefined for a situation the library doesn't hold. */
  next(beat) {
    const pool = this.pools.get(beat);
    if (!pool) return undefined;
    let deck = this.decks.get(beat);
    if (!deck || deck.at >= deck.order.length) deck = this._newDeck(beat);
    const id = deck.order[deck.at++];
    this.lastByBeat.set(beat, id);
    this.draws.push(id);
    return pool.find(l => l.id === id);
  }
  nextId(beat) { return this.next(beat)?.id; }

  /** Hash of every draw so far — two runs with the same seed and the
   *  same request sequence produce the same hash. */
  sequenceHash() { return hashIds(this.draws); }
}

/** Convenience: a rotation bound to the expansion library. */
export const createRotation = (seed) => new SituationRotation({ seed });

export { EXPANDED_SITUATIONS };
