#!/usr/bin/env bash
# setup-deterministic-core-monolith.sh — Howard Unit 05 scaffold (2026-12-18).
# Reconstructed from Howard's canonical contents; writes the spec,
# TS reference, and vitest reference. Safe to re-run: overwrites
# only these three scaffold files.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p specs src/engine tests
cat > specs/05-deterministic-core.md <<'EOF_UNIT05'
# Unit 05: Deterministic Core — Causal Op Ring

Status: QUEUED — scaffold landed 2026-12-18 (Howard-supplied). Unit 03 remains the active unit.

## Goal
A deterministic op-log core for presence/settlement event staging: ops
arrive out of order from multiple origins and fold, in fixed
topological order, to identical state on every replica.

## Contract (Howard-supplied)
- Lane: "hard" | "soft" | "best-effort" (deadline classes from the
  architecture principles: hard/soft/best-effort DAG lanes).
- CausalOp: tick, originId, seq, lane, slotId, payload.
- compareCausalOps: total order — tick, then lane rank
  (hard < soft < best-effort), then originId, then seq.
- CausalOpRing: fixed capacity; push returns false on overflow —
  explicit rejection, no silent drops, ever.
- drainSorted: empties the ring in causal order.
- foldSlotState: folds ops into per-slot state in causal order.

## Invariants
- Same op set, any arrival order → identical folded state
  (convergence test).
- Overflow is signaled, never swallowed (overflow test).
- Settlement itself stays on the AXIOM0 evidence chain; this ring is
  staging for presence/settlement events, not a second settlement path.

## Files in Scope
- src/engine/causal-ring.ts (canonical reference, Howard-supplied)
- tests/causal-ring.test.ts (vitest reference, Howard-supplied)
- src/causal-ring.js (JS equivalent, running in this build)
- test/core.test.js (node port of the two vitest cases — what ran)

## Done Checklist
- [x] Convergence: out-of-order ops fold to identical state (node port, green)
- [x] Wraparound/overflow: explicit false, no silent drops (node port, green)
- [ ] Vitest/TS run of the reference files (no TS toolchain in build VM)
- [ ] Wire ring into presence transport (later unit, with Liveblocks go-ahead)
EOF_UNIT05
cat > src/engine/causal-ring.ts <<'EOF_UNIT05'
// Howard-supplied reference implementation (Unit 05, 2026-12-18).
// Reconstructed faithfully from his spec relay; canonical semantics:
// lanes, compareCausalOps order, explicit overflow=false.
// The JS equivalent that runs in this build is src/causal-ring.js.

export type Lane = "hard" | "soft" | "best-effort";

export interface CausalOp {
  tick: number;
  originId: string;
  seq: number;
  lane: Lane;
  slotId: string;
  payload: Record<string, unknown>;
}

const LANE_RANK: Record<Lane, number> = {
  hard: 0,
  soft: 1,
  "best-effort": 2,
};

export function compareCausalOps(a: CausalOp, b: CausalOp): number {
  if (a.tick !== b.tick) return a.tick - b.tick;
  const laneDiff = LANE_RANK[a.lane] - LANE_RANK[b.lane];
  if (laneDiff !== 0) return laneDiff;
  if (a.originId !== b.originId) return a.originId < b.originId ? -1 : 1;
  return a.seq - b.seq;
}

export class CausalOpRing {
  private buffer: (CausalOp | undefined)[];
  private head = 0;
  private count = 0;

  constructor(private capacity: number) {
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new TypeError("capacity must be a positive integer");
    }
    this.buffer = new Array(capacity);
  }

  get size(): number {
    return this.count;
  }

  /** Returns false on overflow — explicit, never a silent drop. */
  push(op: CausalOp): boolean {
    if (this.count >= this.capacity) return false;
    this.buffer[this.head] = op;
    this.head = (this.head + 1) % this.capacity;
    this.count++;
    return true;
  }

  drainSorted(): CausalOp[] {
    const ops: CausalOp[] = [];
    for (let i = 0; i < this.count; i++) {
      const idx =
        (this.head - this.count + i + this.capacity) % this.capacity;
      ops.push(this.buffer[idx] as CausalOp);
    }
    this.buffer = new Array(this.capacity);
    this.head = 0;
    this.count = 0;
    return ops.sort(compareCausalOps);
  }
}

export function foldSlotState(
  ops: CausalOp[],
  initial: Record<string, Record<string, unknown>> = {},
): Record<string, Record<string, unknown>> {
  const state: Record<string, Record<string, unknown>> = { ...initial };
  for (const op of [...ops].sort(compareCausalOps)) {
    state[op.slotId] = {
      ...state[op.slotId],
      ...op.payload,
      lastTick: op.tick,
      lastOriginId: op.originId,
      lastSeq: op.seq,
    };
  }
  return state;
}
EOF_UNIT05
cat > tests/causal-ring.test.ts <<'EOF_UNIT05'
// Howard-supplied vitest reference (Unit 05, 2026-12-18).
// These two cases are ported to the node test runner in
// test/core.test.js, which is what actually ran in this build VM
// (no vitest/TS toolchain here). Semantics identical.
import { describe, it, expect } from "vitest";
import {
  CausalOpRing,
  foldSlotState,
  type CausalOp,
} from "../src/engine/causal-ring";

const ops: CausalOp[] = [
  { tick: 2, originId: "b", seq: 1, lane: "soft", slotId: "rack-a:u04", payload: { state: "active" } },
  { tick: 1, originId: "a", seq: 2, lane: "hard", slotId: "rack-a:u04", payload: { state: "idle" } },
  { tick: 2, originId: "a", seq: 1, lane: "hard", slotId: "rack-a:u04", payload: { state: "agent-running" } },
  { tick: 3, originId: "a", seq: 3, lane: "best-effort", slotId: "rack-c:u02", payload: { state: "active" } },
];

describe("causal ring", () => {
  it("out-of-order ops converge to identical state", () => {
    const forward = foldSlotState(ops);
    const reversed = foldSlotState([...ops].reverse());
    expect(reversed).toEqual(forward);
    const ring = new CausalOpRing(8);
    [...ops].reverse().forEach((op) => expect(ring.push(op)).toBe(true));
    expect(foldSlotState(ring.drainSorted())).toEqual(forward);
  });

  it("wraparound and overflow rejection, no silent drops", () => {
    const ring = new CausalOpRing(3);
    const op = (seq: number): CausalOp => ({
      tick: seq, originId: "a", seq, lane: "hard", slotId: "s", payload: {},
    });
    expect(ring.push(op(1))).toBe(true);
    expect(ring.push(op(2))).toBe(true);
    expect(ring.push(op(3))).toBe(true);
    expect(ring.push(op(4))).toBe(false);
    expect(ring.size).toBe(3);
    expect(ring.drainSorted().map((o) => o.seq)).toEqual([1, 2, 3]);
    expect(ring.push(op(5))).toBe(true);
  });
});
EOF_UNIT05
echo "deterministic-core scaffold complete: specs/05-deterministic-core.md, src/engine/causal-ring.ts, tests/causal-ring.test.ts"
