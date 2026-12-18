'use strict';
/**
 * RACK — virtualized rack units, Howard-supplied spec (2026-12-18).
 *
 * His type, verbatim semantics:
 *   type SlotState = "idle" | "active" | "agent-running" | "error";
 *   interface RackSlot {
 *     id: string;           // e.g. "rack-a:u04"
 *     roomId: string;       // Liveblocks room key
 *     unitIndex: number;    // 0..N virtualized rack units
 *     label: string;
 *     state: SlotState;
 *     agentPulseMs?: number;
 *   }
 * (Also saved as floor/rack-types.d.ts and specs/reference/RackRoomNode.tsx.)
 *
 * roomId is modeled as the Liveblocks room key now, but no Liveblocks
 * dependency/account is wired without Howard's go-ahead: local state
 * with the same shape, labeled honestly. Presence count is real local
 * presence only (1 = Howard); never a faked crowd.
 *
 * Virtualization constants match Howard's RackRoomNode component:
 * ROW_HEIGHT 36, VIEWPORT_HEIGHT 252 (7 visible), OVERSCAN 2.
 */
(function (global) {
  const ROW_HEIGHT = 36;
  const VIEWPORT_HEIGHT = 252;
  const OVERSCAN = 2;
  const SLOT_STATES = ['idle', 'active', 'agent-running', 'error'];

  // Legal transitions. Error can be entered from anywhere (a fault is
  // a fault) and cleared back to idle; agent-running is reached only
  // through active, and settles back through active or idle.
  const TRANSITIONS = {
    idle: ['active', 'error'],
    active: ['agent-running', 'idle', 'error'],
    'agent-running': ['active', 'idle', 'error'],
    error: ['idle'],
  };

  function createSlot({ id, roomId, unitIndex, label, state = 'idle', agentPulseMs }) {
    if (!id || typeof id !== 'string') throw new TypeError('RackSlot.id required');
    if (!roomId || typeof roomId !== 'string') throw new TypeError('RackSlot.roomId required');
    if (!Number.isInteger(unitIndex) || unitIndex < 0) throw new TypeError('RackSlot.unitIndex must be 0..N');
    if (!SLOT_STATES.includes(state)) throw new TypeError('invalid SlotState: ' + state);
    const slot = { id, roomId, unitIndex, label: label || id, state };
    if (agentPulseMs !== undefined) slot.agentPulseMs = agentPulseMs;
    return slot;
  }

  function transition(slot, next) {
    if (!SLOT_STATES.includes(next)) throw new TypeError('invalid SlotState: ' + next);
    if (slot.state === next) return slot;
    if (!TRANSITIONS[slot.state].includes(next)) {
      throw new Error(`illegal slot transition ${slot.state} -> ${next} (${slot.id})`);
    }
    slot.state = next;
    return slot;
  }

  /** Virtualization window: which rows to render for a scroll offset. */
  function visibleWindow(scrollTop, total) {
    const first = Math.floor(Math.max(0, scrollTop) / ROW_HEIGHT);
    const start = Math.max(0, first - OVERSCAN);
    const visibleCount = Math.ceil(VIEWPORT_HEIGHT / ROW_HEIGHT);
    const end = Math.min(total, first + visibleCount + OVERSCAN);
    return { start, end, offsetY: start * ROW_HEIGHT, totalHeight: total * ROW_HEIGHT };
  }

  function unitLabel(unitIndex) {
    return 'U' + String(unitIndex + 1).padStart(2, '0');
  }

  /**
   * The casino rack: agent presence across rooms. Ezmerelda, the
   * Oriole, ELI and the dealer occupy slots; the Ollama advisory slot
   * sits in error until an endpoint is configured — honestly, because
   * no endpoint is configured in the floor build.
   */
  function casinoRack() {
    const defs = [
      ['rack-a:u01', 'casino-floor', 'AXIOM0 verdict authority (sandbox)', 'agent-running', 900],
      ['rack-a:u02', 'casino-floor', 'Evidence chain writer', 'active', undefined],
      ['rack-a:u03', 'casino-floor', 'Oriole witness', 'agent-running', 1400],
      ['rack-a:u04', 'casino-floor', 'Ezmerelda host', 'agent-running', 1100],
      ['rack-a:u05', 'casino-floor', 'Howard — dealer', 'active', undefined],
      ['rack-a:u06', 'casino-floor', 'Ollama advisory (no endpoint configured)', 'error', undefined],
      ['rack-b:u01', 'tv-lounge', 'Blueback TV — Channel 2 live', 'agent-running', 2000],
      ['rack-b:u02', 'tv-lounge', 'Blueback Main rotation', 'idle', undefined],
      ['rack-b:u03', 'tv-lounge', 'Granicus committee clips', 'idle', undefined],
      ['rack-b:u04', 'tv-lounge', 'Stream-pending channels', 'idle', undefined],
      ['rack-c:u01', 'eli-studio', 'ELI demo pads', 'active', undefined],
      ['rack-c:u02', 'eli-studio', 'ELI meters', 'agent-running', 326],
      ['rack-c:u03', 'eli-studio', 'ELI transport 92 BPM', 'idle', undefined],
      ['rack-c:u04', 'eli-studio', 'Walkthrough renderer', 'idle', undefined],
    ];
    // Fill remaining units as honest idle capacity.
    const slots = defs.map(([id, roomId, label, state, agentPulseMs], i) =>
      createSlot({ id, roomId, unitIndex: i, label, state, agentPulseMs }));
    for (let i = slots.length; i < 24; i++) {
      slots.push(createSlot({
        id: 'rack-c:u' + String(i + 1).padStart(2, '0'),
        roomId: 'eli-studio', unitIndex: i,
        label: 'Open unit — capacity', state: 'idle',
      }));
    }
    return slots;
  }

  /** A signal edge is active only when an agent is genuinely running
   *  in one of the rooms it connects. Never decorative always-on. */
  function signalActive(slots, roomIds) {
    return slots.some((s) => roomIds.includes(s.roomId) && s.state === 'agent-running');
  }

  /**
   * Guardrail 1 (Howard, 2026-12-18): throttle presence broadcasts.
   * Coalesce cursor/slot-hover updates to ~16-33ms with trailing
   * delivery, so rooms don't saturate on rack scrubs. Local presence
   * carries the same shape Liveblocks will consume later.
   */
  function createPresenceCoalescer({ windowMs = 24, emit, schedule, cancel } = {}) {
    if (!(windowMs >= 16 && windowMs <= 33)) {
      throw new RangeError('presence throttle window must be 16-33ms');
    }
    const doSchedule = schedule || ((fn, ms) => setTimeout(fn, ms));
    const doCancel = cancel || ((id) => clearTimeout(id));
    let timer = null;
    let pending = null;
    let emitted = 0;
    return {
      push(presence) {
        pending = presence; // latest wins; intermediate scrubs collapse
        if (timer !== null) return;
        timer = doSchedule(() => {
          timer = null;
          if (pending !== null) { const p = pending; pending = null; emitted++; emit(p); }
        }, windowMs);
      },
      flush() {
        if (timer !== null) { doCancel(timer); timer = null; }
        if (pending !== null) { const p = pending; pending = null; emitted++; emit(p); }
      },
      get emittedCount() { return emitted; },
      get hasPending() { return pending !== null; },
    };
  }

  /**
   * Guardrail 2: scope animations to active rooms. Pause ping/pulse
   * animation when the node is outside the viewport, the document is
   * hidden, zoom is past the LOD threshold, or reduced motion is set.
   */
  const LOD_MIN_ZOOM = 0.45;
  function animationGate({ inViewport = true, documentHidden = false, zoom = 1, reducedMotion = false } = {}) {
    if (reducedMotion) return { animate: false, reason: 'reduced-motion' };
    if (documentHidden) return { animate: false, reason: 'document-hidden' };
    if (!inViewport) return { animate: false, reason: 'outside-viewport' };
    if (zoom < LOD_MIN_ZOOM) return { animate: false, reason: 'below-lod-zoom' };
    return { animate: true, reason: 'active' };
  }

  /**
   * Guardrail 3: preserve layout invariants. Slot-to-room assignments
   * are storage state; slot highlights are ephemeral local presence,
   * never persisted or broadcast as state. The store keeps them in
   * separate layers and assignment reads never see highlights.
   */
  function createRackStore(slots) {
    const assignments = new Map();
    slots.forEach((s) => assignments.set(s.id, Object.freeze({
      id: s.id, roomId: s.roomId, unitIndex: s.unitIndex,
    })));
    const presence = { highlightedSlotId: null, hoverSlotId: null, cursor: null };
    return {
      assignmentOf(id) { return assignments.get(id) || null; },
      assignmentsSnapshot() {
        return Array.from(assignments.values()).map((a) => Object.assign({}, a));
      },
      setHighlight(slotId) { presence.highlightedSlotId = slotId; },
      setHover(slotId, cursor) {
        presence.hoverSlotId = slotId;
        presence.cursor = cursor || null;
      },
      presenceSnapshot() { return Object.assign({}, presence); },
      // What would be persisted/broadcast as state: assignments only.
      persistedState() { return { assignments: this.assignmentsSnapshot() }; },
    };
  }

  /**
   * RackHighlightStore — Howard's guardrail #3 made code (2026-12-18).
   * SLOT_FOCUS/SLOT_CLEAR, per-slot Map<userId, ActiveHighlight> keyed
   * `${roomId}:${slotId}`, TTL default 2500ms, 1s sweeper prune,
   * slot+room subscriptions, removeUser cleanup. Highlights are
   * ephemeral presence, never storage state. roomId must not contain
   * ':' (key parsing splits on the first colon; rack-a:u04 is fine).
   */
  function createRackHighlightStore({ ttlMs = 2500, now = () => Date.now(),
    setIntervalImpl, clearIntervalImpl } = {}) {
    const bySlot = new Map();
    const slotListeners = new Map();
    const roomListeners = new Map();
    let sweeper = null;
    const doSet = setIntervalImpl || ((fn, ms) => setInterval(fn, ms));
    const doClear = clearIntervalImpl || ((id) => clearInterval(id));
    function key(roomId, slotId) {
      if (typeof roomId !== 'string' || roomId.includes(':')) {
        throw new Error("roomId must not contain ':'");
      }
      return roomId + ':' + slotId;
    }
    function highlightsForSlot(roomId, slotId) {
      const slot = bySlot.get(key(roomId, slotId));
      return slot ? Array.from(slot.values()) : [];
    }
    function highlightsForRoom(roomId) {
      const out = [];
      bySlot.forEach((slot, k) => {
        if (k.slice(0, k.indexOf(':')) === roomId) out.push(...slot.values());
      });
      return out;
    }
    function notify(roomId, slotId) {
      const slotSet = slotListeners.get(key(roomId, slotId));
      if (slotSet) slotSet.forEach((fn) => fn(highlightsForSlot(roomId, slotId)));
      const roomSet = roomListeners.get(roomId);
      if (roomSet) roomSet.forEach((fn) => fn(highlightsForRoom(roomId)));
    }
    function prune() {
      const t = now();
      const touched = new Set();
      bySlot.forEach((slot, k) => {
        slot.forEach((h, userId) => {
          if (h.expiresAt <= t) { slot.delete(userId); touched.add(k); }
        });
        if (!slot.size) bySlot.delete(k);
      });
      touched.forEach((k) => {
        const i = k.indexOf(':');
        notify(k.slice(0, i), k.slice(i + 1));
      });
      if (!bySlot.size && sweeper !== null) { doClear(sweeper); sweeper = null; }
      return touched.size;
    }
    function startSweeper() {
      if (sweeper === null) sweeper = doSet(prune, 1000);
    }
    return {
      dispatch(event) {
        const k = key(event.roomId, event.slotId);
        if (event.type === 'SLOT_FOCUS') {
          let slot = bySlot.get(k);
          if (!slot) { slot = new Map(); bySlot.set(k, slot); }
          slot.set(event.userId, {
            userId: event.userId, roomId: event.roomId, slotId: event.slotId,
            color: event.color, expiresAt: now() + ttlMs,
          });
          startSweeper();
        } else if (event.type === 'SLOT_CLEAR') {
          const slot = bySlot.get(k);
          if (slot) { slot.delete(event.userId); if (!slot.size) bySlot.delete(k); }
        } else {
          throw new TypeError('unknown highlight event: ' + event.type);
        }
        notify(event.roomId, event.slotId);
      },
      highlightsForSlot,
      highlightsForRoom,
      subscribeSlot(roomId, slotId, fn) {
        const k = key(roomId, slotId);
        if (!slotListeners.has(k)) slotListeners.set(k, new Set());
        slotListeners.get(k).add(fn);
        return () => { const s = slotListeners.get(k); if (s) s.delete(fn); };
      },
      subscribeRoom(roomId, fn) {
        if (!roomListeners.has(roomId)) roomListeners.set(roomId, new Set());
        roomListeners.get(roomId).add(fn);
        return () => { const s = roomListeners.get(roomId); if (s) s.delete(fn); };
      },
      removeUser(userId) {
        const touched = new Set();
        bySlot.forEach((slot, k) => {
          if (slot.delete(userId)) {
            touched.add(k);
            if (!slot.size) bySlot.delete(k);
          }
        });
        touched.forEach((k) => {
          const i = k.indexOf(':');
          notify(k.slice(0, i), k.slice(i + 1));
        });
      },
      prune,
      get size() { return bySlot.size; },
    };
  }

  /**
   * Presence transport adapter (Howard's use-rack-slot-highlights
   * semantics, 2026-12-18): optimistic local apply, trailing throttle
   * 33ms (~30fps) with latest-pending coalescing, TTL 2200ms on focus,
   * clear broadcasts immediately, disconnect cleanup via removeUser,
   * snapshot-stable reads. Local transport now (single user, honest
   * presence count 1); Liveblocks transport is a labeled stub that
   * activates only with Howard's Liveblocks key via environment —
   * no account created, no remote users faked.
   */
  function createLocalTransport() {
    const sent = [];
    return {
      kind: 'local',
      sent,
      broadcast(event) { sent.push(event); },
      activeUsers() { return 1; }, // Howard, locally. Honest count.
    };
  }
  function createLiveblocksTransport({ publicApiKey } = {}) {
    if (!publicApiKey) {
      return {
        kind: 'liveblocks-stub',
        active: false,
        reason: 'Liveblocks not wired: needs Howard\'s Liveblocks key via environment',
        broadcast() { throw new Error('Liveblocks transport inactive: no key configured'); },
        activeUsers() { return 1; },
      };
    }
    throw new Error('Liveblocks transport not implemented in floor build; key custody is Howard\'s call');
  }
  function createRackPresence({ userId = 'howard', color = '#fbbf24',
    transport, store, throttleMs = 33, ttlMs = 2200,
    now = () => Date.now(), schedule, cancel } = {}) {
    const doSchedule = schedule || ((fn, ms) => setTimeout(fn, ms));
    const doCancel = cancel || ((id) => clearTimeout(id));
    const highlightStore = store || createRackHighlightStore({ ttlMs });
    const tx = transport || createLocalTransport();
    let pending = null;
    let timer = null;
    let lastSent = -Infinity;
    const snapshotCache = new Map();

    function send(event) {
      highlightStore.dispatch(event); // optimistic local apply first
      const t = now();
      const wait = throttleMs - (t - lastSent);
      if (event.type === 'SLOT_CLEAR' || wait <= 0) {
        if (timer !== null) { doCancel(timer); timer = null; }
        pending = null;
        lastSent = t;
        tx.broadcast(event);
        return;
      }
      pending = event; // latest-pending coalescing
      if (timer === null) {
        timer = doSchedule(() => {
          timer = null;
          if (pending) {
            const e = pending; pending = null;
            lastSent = now();
            tx.broadcast(e);
          }
        }, wait);
      }
    }
    return {
      store: highlightStore,
      transport: tx,
      focusSlot(roomId, slotId) {
        send({ type: 'SLOT_FOCUS', roomId, slotId, userId, color });
      },
      clearSlot(roomId, slotId) {
        send({ type: 'SLOT_CLEAR', roomId, slotId, userId });
      },
      disconnect() {
        if (timer !== null) { doCancel(timer); timer = null; }
        pending = null;
        highlightStore.removeUser(userId);
      },
      activeUsers() { return tx.activeUsers(); },
      /** Snapshot-stable read: same reference when unchanged. */
      slotHighlights(roomId, slotId) {
        const next = highlightStore.highlightsForSlot(roomId, slotId);
        const cacheKey = roomId + ':' + slotId;
        const sig = next.map((h) => h.userId + '@' + h.expiresAt).join('|');
        const cached = snapshotCache.get(cacheKey);
        if (cached && cached.sig === sig) return cached.snapshot;
        snapshotCache.set(cacheKey, { sig, snapshot: next });
        return next;
      },
    };
  }

  /** RackSlotRow helpers (Howard spec): primary highlight + dot cap. */
  function primaryHighlight(highlights) {
    return highlights && highlights.length ? highlights[0] : null;
  }
  function presenceDots(highlights, max = 3) {
    return (highlights || []).slice(0, max);
  }

  const api = {
    ROW_HEIGHT, VIEWPORT_HEIGHT, OVERSCAN, SLOT_STATES, TRANSITIONS,
    createSlot, transition, visibleWindow, unitLabel, casinoRack, signalActive, createPresenceCoalescer, animationGate, LOD_MIN_ZOOM, createRackStore, createRackHighlightStore, createLocalTransport, createLiveblocksTransport, createRackPresence, primaryHighlight, presenceDots,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.Axiom0Rack = api;
})(typeof window !== 'undefined' ? window : globalThis);
