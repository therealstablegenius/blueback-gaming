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
