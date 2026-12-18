'use strict';
/**
 * CAUSAL RING — deterministic core staging (Howard Unit 05 spec).
 * JS equivalent of src/engine/causal-ring.ts: lanes hard/soft/
 * best-effort, CausalOp tick/originId/seq/lane/slotId/payload,
 * compareCausalOps topological order, fixed-capacity ring with
 * explicit overflow=false (no silent drops), drainSorted,
 * foldSlotState. Op-log staging for presence/settlement events;
 * settlement itself remains on the AXIOM0 evidence chain.
 */
const LANES = ['hard', 'soft', 'best-effort'];
const LANE_RANK = { hard: 0, soft: 1, 'best-effort': 2 };

function compareCausalOps(a, b) {
  if (a.tick !== b.tick) return a.tick - b.tick;
  const laneDiff = LANE_RANK[a.lane] - LANE_RANK[b.lane];
  if (laneDiff !== 0) return laneDiff;
  if (a.originId !== b.originId) return a.originId < b.originId ? -1 : 1;
  return a.seq - b.seq;
}

class CausalOpRing {
  constructor(capacity) {
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new TypeError('capacity must be a positive integer');
    }
    this.capacity = capacity;
    this.buffer = new Array(capacity);
    this.head = 0; // next write position
    this.count = 0;
  }
  get size() { return this.count; }
  /** Returns false on overflow — explicit, never a silent drop. */
  push(op) {
    if (!op || !LANES.includes(op.lane)) throw new TypeError('invalid CausalOp lane');
    if (this.count >= this.capacity) return false;
    this.buffer[this.head] = op;
    this.head = (this.head + 1) % this.capacity;
    this.count++;
    return true;
  }
  drainSorted() {
    const ops = [];
    for (let i = 0; i < this.count; i++) {
      ops.push(this.buffer[(this.head - this.count + i + this.capacity) % this.capacity]);
    }
    this.buffer = new Array(this.capacity);
    this.head = 0;
    this.count = 0;
    return ops.sort(compareCausalOps);
  }
}

/** Fold ops in fixed topological order into per-slot state. */
function foldSlotState(ops, initial = {}) {
  const state = Object.assign({}, initial);
  const sorted = ops.slice().sort(compareCausalOps);
  for (const op of sorted) {
    state[op.slotId] = Object.assign({}, state[op.slotId], op.payload, {
      lastTick: op.tick, lastOriginId: op.originId, lastSeq: op.seq,
    });
  }
  return state;
}

module.exports = { LANES, compareCausalOps, CausalOpRing, foldSlotState };
