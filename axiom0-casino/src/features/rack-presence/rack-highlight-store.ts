/**
 * Howard-supplied reference, 2026-12-18:
 * src/features/rack-presence/rack-highlight-store.ts
 * Reconstructed faithfully from Howard's pasted spec: RackHighlightStore
 * with SLOT_FOCUS/SLOT_CLEAR events, per-slot Map<userId, ActiveHighlight>
 * keyed `${roomId}:${slotId}`, TTL default 2500ms with 1s sweeper prune,
 * slot+room subscriptions, removeUser cleanup, singleton export.
 * Guardrail #3 made code: highlights are ephemeral presence, never
 * storage state. Note: roomId must not contain ':' (key parsing splits
 * on the first colon; slotIds like rack-a:u04 are fine).
 * Floor equivalent: createRackHighlightStore in floor/rack.js.
 */
export interface ActiveHighlight {
  userId: string;
  roomId: string;
  slotId: string;
  color: string;
  expiresAt: number;
}

export type HighlightEvent =
  | { type: "SLOT_FOCUS"; roomId: string; slotId: string; userId: string; color: string }
  | { type: "SLOT_CLEAR"; roomId: string; slotId: string; userId: string };

type Listener = (highlights: ActiveHighlight[]) => void;

export class RackHighlightStore {
  private bySlot = new Map<string, Map<string, ActiveHighlight>>();
  private slotListeners = new Map<string, Set<Listener>>();
  private roomListeners = new Map<string, Set<Listener>>();
  private sweeper: ReturnType<typeof setInterval> | null = null;

  constructor(private ttlMs = 2500) {}

  private key(roomId: string, slotId: string) {
    if (roomId.includes(":")) throw new Error("roomId must not contain ':'");
    return `${roomId}:${slotId}`;
  }

  dispatch(event: HighlightEvent) {
    const key = this.key(event.roomId, event.slotId);
    if (event.type === "SLOT_FOCUS") {
      let slot = this.bySlot.get(key);
      if (!slot) { slot = new Map(); this.bySlot.set(key, slot); }
      slot.set(event.userId, {
        userId: event.userId, roomId: event.roomId, slotId: event.slotId,
        color: event.color, expiresAt: Date.now() + this.ttlMs,
      });
      this.startSweeper();
    } else {
      const slot = this.bySlot.get(key);
      if (slot) { slot.delete(event.userId); if (!slot.size) this.bySlot.delete(key); }
    }
    this.notifyListeners(event.roomId, event.slotId);
  }

  highlightsForSlot(roomId: string, slotId: string): ActiveHighlight[] {
    return Array.from(this.bySlot.get(this.key(roomId, slotId))?.values() ?? []);
  }

  highlightsForRoom(roomId: string): ActiveHighlight[] {
    const out: ActiveHighlight[] = [];
    for (const [key, slot] of this.bySlot) {
      if (key.slice(0, key.indexOf(":")) === roomId) out.push(...slot.values());
    }
    return out;
  }

  subscribeSlot(roomId: string, slotId: string, fn: Listener) {
    const key = this.key(roomId, slotId);
    if (!this.slotListeners.has(key)) this.slotListeners.set(key, new Set());
    this.slotListeners.get(key)!.add(fn);
    return () => this.slotListeners.get(key)?.delete(fn);
  }

  subscribeRoom(roomId: string, fn: Listener) {
    if (!this.roomListeners.has(roomId)) this.roomListeners.set(roomId, new Set());
    this.roomListeners.get(roomId)!.add(fn);
    return () => this.roomListeners.get(roomId)?.delete(fn);
  }

  removeUser(userId: string) {
    const touched = new Set<string>();
    for (const [key, slot] of this.bySlot) {
      if (slot.delete(userId)) {
        touched.add(key);
        if (!slot.size) this.bySlot.delete(key);
      }
    }
    for (const key of touched) {
      const i = key.indexOf(":");
      this.notifyListeners(key.slice(0, i), key.slice(i + 1));
    }
  }

  private notifyListeners(roomId: string, slotId: string) {
    const slot = this.highlightsForSlot(roomId, slotId);
    this.slotListeners.get(this.key(roomId, slotId))?.forEach((fn) => fn(slot));
    const room = this.highlightsForRoom(roomId);
    this.roomListeners.get(roomId)?.forEach((fn) => fn(room));
  }

  private startSweeper() {
    if (this.sweeper) return;
    this.sweeper = setInterval(() => {
      const now = Date.now();
      const touched = new Set<string>();
      for (const [key, slot] of this.bySlot) {
        for (const [userId, h] of slot) {
          if (h.expiresAt <= now) { slot.delete(userId); touched.add(key); }
        }
        if (!slot.size) this.bySlot.delete(key);
      }
      for (const key of touched) {
        const i = key.indexOf(":");
        this.notifyListeners(key.slice(0, i), key.slice(i + 1));
      }
      if (!this.bySlot.size && this.sweeper) {
        clearInterval(this.sweeper);
        this.sweeper = null;
      }
    }, 1000);
  }
}

export const rackHighlightStore = new RackHighlightStore();
