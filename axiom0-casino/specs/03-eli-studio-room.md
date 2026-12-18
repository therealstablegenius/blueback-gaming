# Unit 03 — ELI Recording Studio Room

Status: Done (2026-12-18)

## Goal
Virtual recording studio room featuring ELI: demo pads with real
WebAudio sound, animated meters, transport, link to eliworkstation.com.

## Files in Scope
- floor/rooms.js (pads/meters), floor/index.html (studio section)

## Dependencies
- WebAudio; tap-for-sound gesture (iPhone rule)
- eliworkstation.com for the full instrument

## Done Checklist
- [x] 16 demo pads labeled demo; no fake DAW claims
- [x] Meters animate; reduced-motion respected
- [x] Link out to the real ELI

## Howard-supplied spec additions (2026-12-18)

- RackSlot type + RackRoomNode component: virtualized rack viewport
  (ROW_HEIGHT 36, VIEWPORT_HEIGHT 252, OVERSCAN 2), reference saved at
  specs/reference/RackRoomNode.tsx, types at floor/rack-types.d.ts,
  vanilla implementation floor/rack.js. roomId modeled as Liveblocks
  room key; no Liveblocks account wired without Howard's go-ahead.
- RackSignalEdge: smooth-step connectors, amber #fbbf24 r=4 pulse,
  animateMotion 1.4s when genuinely active; reference at
  specs/reference/RackSignalEdge.tsx.
- Guardrails adopted in context/03-code-standards.md: presence
  throttling, animation scoping/LOD, layout invariants.
