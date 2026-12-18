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
