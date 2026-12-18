/**
 * Howard-supplied spec, 2026-12-18 — verbatim.
 * roomId is the Liveblocks room key; local state carries the same
 * shape until Howard approves wiring a real Liveblocks account.
 */
export type SlotState = "idle" | "active" | "agent-running" | "error";
export interface RackSlot {
  id: string;           // e.g. "rack-a:u04"
  roomId: string;       // Liveblocks room key
  unitIndex: number;    // 0..N virtualized rack units
  label: string;
  state: SlotState;
  agentPulseMs?: number;
}
