# Unit 01 — Casino Floor (Oriole Classic + settlement gate)

Status: Done (2026-12-18)

## Goal
Phone-first floor wiring Oriole Classic through the real settlement
gate: commit hash shown before reveal, verdict, settle/refuse in the
open, Oriole SINGS/SILENT, evidence export/witness/tamper demo.

## Files in Scope
- floor/index.html, floor/floor.css, floor/floor.js
- floor/engine.js, floor/crypto-lite.js
- test/floor.test.js

## Dependencies
- src/ core semantics (mirrored, test-compared)
- Sandbox ephemeral verdict key, labeled everywhere

## Done Checklist
- [x] Commit -> reveal -> verdict -> settle/refuse in page
- [x] Exact RTP 93.74% on cabinet; honest partial-return labels
- [x] Loss limit + reality check every 20 spins; leave one tap
- [x] CSP, textContent-only, phone-width rules in tests
- [x] Tests green, exact counts reported
