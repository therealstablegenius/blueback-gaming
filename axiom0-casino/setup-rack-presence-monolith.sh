#!/usr/bin/env bash
# setup-rack-presence-monolith.sh — Howard's Unit 03 scaffold,
# reconstructed 2026-12-18 from his canonical pastes (three
# rack-presence TS files + specs/03-rack-slots.md; truncated final
# bullet completed from his full Unit 03 spec paste).
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p "$(dirname 'src/features/rack-presence/rack-highlight-store.ts')"
cat > 'src/features/rack-presence/rack-highlight-store.ts' <<'EOF_STORE'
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
EOF_STORE
mkdir -p "$(dirname 'src/features/rack-presence/use-rack-slot-highlights.ts')"
cat > 'src/features/rack-presence/use-rack-slot-highlights.ts' <<'EOF_HOOK'
/**
 * Howard-supplied reference, 2026-12-18:
 * src/features/rack-presence/use-rack-slot-highlights.ts
 * Reconstructed faithfully from Howard's pasted spec: Liveblocks sync
 * hook — useBroadcastEvent/useEventListener/useOthers/useSelf,
 * optimistic local highlight, trailing throttle 33ms (~30fps) with
 * latest-pending coalescing, TTL 2200ms on focus, disconnect cleanup
 * via removeUser, useSlotHighlights via useSyncExternalStore with
 * snapshot caching (stable reference when unchanged).
 * Floor equivalent: transport adapter in floor/rack.js — local
 * transport now, Liveblocks adapter stub behind Howard's key.
 */
import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import {
  useBroadcastEvent,
  useEventListener,
  useOthers,
  useSelf,
} from "@liveblocks/react";
import { rackHighlightStore, type HighlightEvent } from "./rack-highlight-store";

const THROTTLE_MS = 33; // ~30fps
const FOCUS_TTL_MS = 2200;

export function useRackSlotHighlights(roomId: string, color: string) {
  const broadcast = useBroadcastEvent();
  const self = useSelf();
  const others = useOthers();
  const pending = useRef<HighlightEvent | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSent = useRef(0);

  useEventListener(({ event }) => {
    const e = event as HighlightEvent;
    if (e.type === "SLOT_FOCUS" || e.type === "SLOT_CLEAR") {
      rackHighlightStore.dispatch(e);
    }
  });

  // Disconnect cleanup: drop my highlights everywhere.
  useEffect(() => {
    const userId = self?.id;
    return () => { if (userId) rackHighlightStore.removeUser(userId); };
  }, [self?.id]);

  const send = useCallback((event: HighlightEvent) => {
    // Optimistic local apply first; broadcast trails behind throttle.
    rackHighlightStore.dispatch(event);
    const now = Date.now();
    const wait = THROTTLE_MS - (now - lastSent.current);
    if (event.type === "SLOT_CLEAR" || wait <= 0) {
      // Clears broadcast immediately; focus respects the throttle.
      if (timer.current) { clearTimeout(timer.current); timer.current = null; }
      pending.current = null;
      lastSent.current = now;
      broadcast(event);
      return;
    }
    pending.current = event; // latest-pending coalescing
    if (!timer.current) {
      timer.current = setTimeout(() => {
        timer.current = null;
        if (pending.current) {
          lastSent.current = Date.now();
          broadcast(pending.current);
          pending.current = null;
        }
      }, wait);
    }
  }, [broadcast]);

  const focusSlot = useCallback((slotId: string) => {
    if (!self) return;
    send({ type: "SLOT_FOCUS", roomId, slotId, userId: self.id, color });
  }, [send, roomId, self, color]);

  const clearSlot = useCallback((slotId: string) => {
    if (!self) return;
    send({ type: "SLOT_CLEAR", roomId, slotId, userId: self.id });
  }, [send, roomId, self]);

  return { focusSlot, clearSlot, activeUsers: others.length + 1, ttlMs: FOCUS_TTL_MS };
}

const EMPTY: never[] = [];
export function useSlotHighlights(roomId: string, slotId: string) {
  const cache = useRef<{ key: string; snapshot: ReturnType<typeof rackHighlightStore.highlightsForSlot> }>({
    key: "", snapshot: EMPTY,
  });
  return useSyncExternalStore(
    (onChange) => rackHighlightStore.subscribeSlot(roomId, slotId, onChange),
    () => {
      const next = rackHighlightStore.highlightsForSlot(roomId, slotId);
      const key = next.map((h) => h.userId + "@" + h.expiresAt).join("|");
      if (cache.current.key !== key) cache.current = { key, snapshot: next };
      return cache.current.snapshot; // stable reference when unchanged
    },
  );
}
EOF_HOOK
mkdir -p "$(dirname 'src/features/rack-presence/rack-slot-row.tsx')"
cat > 'src/features/rack-presence/rack-slot-row.tsx' <<'EOF_ROW'
"use client";
/**
 * Howard-supplied reference, 2026-12-18:
 * src/features/rack-presence/rack-slot-row.tsx
 * Reconstructed faithfully from Howard's pasted spec: RackSlotRow —
 * hover/move fires onHover, leave fires onLeave, primary highlight
 * sets borderColor + 1px boxShadow ring in user color, up to 3
 * presence dots (animate-pulse, user colors), translate3d
 * positioning, transition-shadow 150ms.
 * Floor equivalent in floor/rooms.js; touch tap = focus highlight.
 */
import type { RackSlot } from "./rack-types";
import type { ActiveHighlight } from "./rack-highlight-store";

export interface RackSlotRowProps {
  slot: RackSlot;
  highlights: ActiveHighlight[];
  onHover: (slot: RackSlot) => void;
  onLeave: (slot: RackSlot) => void;
  onSelect?: (slot: RackSlot) => void;
}

export const ROW_HEIGHT = 36;

export default function RackSlotRow({
  slot, highlights, onHover, onLeave, onSelect,
}: RackSlotRowProps) {
  const primary = highlights[0];
  return (
    <button
      onMouseEnter={() => onHover(slot)}
      onMouseMove={() => onHover(slot)}
      onMouseLeave={() => onLeave(slot)}
      onClick={() => onSelect?.(slot)}
      className="absolute left-0 flex w-full items-center gap-2 px-3 text-left text-sm transition-shadow duration-150"
      style={{
        height: ROW_HEIGHT,
        transform: `translate3d(0, ${slot.unitIndex * ROW_HEIGHT}px, 0)`,
        border: "1px solid transparent",
        ...(primary
          ? { borderColor: primary.color, boxShadow: `0 0 0 1px ${primary.color}` }
          : {}),
      }}
    >
      <span className="font-mono text-xs text-zinc-400">
        U{String(slot.unitIndex + 1).padStart(2, "0")}
      </span>
      <span className="truncate">{slot.label}</span>
      <span className="ml-auto flex gap-1">
        {highlights.slice(0, 3).map((h) => (
          <span
            key={h.userId}
            className="h-2 w-2 animate-pulse rounded-full"
            style={{ backgroundColor: h.color }}
          />
        ))}
      </span>
    </button>
  );
}
EOF_ROW
mkdir -p "$(dirname 'specs/03-rack-slots.md')"
cat > 'specs/03-rack-slots.md' <<'EOF_SPEC'
# Unit 03: Rack Slot Highlights & Liveblocks Presence Sync

Status: In Progress (active unit, 2026-12-18)
Source: Howard-supplied spec, 2026-12-18 03:18 CST.

## Goal

Real-time rack slot highlights synced across users via Liveblocks
presence events, with ephemeral highlight state that never becomes
storage state.

## Invariants

- No React Flow `setNodes` on presence updates — presence must not
  churn the graph.
- Scoped subscriptions with referential equality on
  userId/color/expiresAt — only affected rows re-render.
- Single bridge mount at workspace level.
- TTL + disconnect stale-state safety: highlights expire, departed
  users are cleaned up within one cycle.

## Files in Scope

- `src/features/rack-presence/rack-highlight-store.ts`
- `src/features/rack-presence/use-rack-slot-highlights.ts`
- `src/features/rack-presence/rack-slot-row.tsx`
- `06-progress-tracker` (context/06-progress-tracker.md)

## Out of Scope

- Persistent assignments / CRUD / Prisma
- SLOT_LOCK protocols
- Viewport LOD culling
- Clerk auth

## Dependencies

- Liveblocks (transport; local adapter until Howard's key/go-ahead)
- React Flow (@xyflow/react) for the reference implementation

## Event / Hook Contract

- 33ms trailing throttle (~30fps), latest-pending coalescing
- Optimistic local apply before broadcast
- useOthers diffing cleanup (removeUser on disconnect)
- TTL 2200ms on focus; store TTL default 2500ms, 1s sweeper
- SLOT_CLEAR broadcasts immediately

## Done Checklist

- [ ] ≤30 broadcasts/sec under scrub load
- [ ] Targeted row rendering only
- [ ] Disconnect cleanup within one cycle
- [ ] TTL prune, no leaks (timers cleaned on teardown)
- [ ] Typecheck / lint / build (reference React implementation)

## Acceptance in this build (honest adaptation)

Local transport now; Liveblocks adapter stub pending Howard's key and
go-ahead. Vanilla floor equivalents in floor/rack.js + floor/rooms.js.
Tests prove throttle ceiling, targeted updates, disconnect cleanup,
TTL prune + timer cleanup. LOD/offscreen animation pausing is out of
scope for Unit 03 per this spec; it remains a recorded guardrail in
context/03-code-standards.md for a later unit.
EOF_SPEC
echo "rack-presence scaffold complete: src/features/rack-presence/{rack-highlight-store.ts,use-rack-slot-highlights.ts,rack-slot-row.tsx} + specs/03-rack-slots.md"
