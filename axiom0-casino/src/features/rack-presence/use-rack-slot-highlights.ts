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
