# Spec 11 — Live Member Tracking for the Living Map (KC-3D)

**Status:** SPEC ONLY — written 2026-12-29 at Howard's direction ("write it up as a spec for the map group and push it to GitHub on a side branch; we'll look into it later"). Nothing here is built, deployed, or live. Do not implement without Howard's go.

**Origin:** Howard, voice call 2026-12-29 — he wanted Ziggy-style navigation for his own drive and asked how live tracking could be added for members of the live world who opt in.

## What it is

An opt-in feature that lets a Blueback Gaming member share their real-world drive, live, into the KC-3D living map: their vehicle appears on the map, on the real streets, moving in real time — and the game world can respond to the drive (navigation voice, convoy, play-credit miles).

## Features (in build order)

1. **Share My Drive (phone-first, no car hardware).** Member opens the game/members surface on their phone, taps "Share my drive," grants the browser location permission, and their vehicle renders live on the map. Position comes from the phone's GPS via the browser Geolocation API. Sharing exists only while the session is open; closing the page or tapping Stop ends it. No position history is stored — live position only, by design.

2. **Privacy controls (NPC Exchange pattern).** The consent model mirrors the NPC Text/Email Exchange Howard already approved: explicit opt-in with timestamp, a persistent "YOU ARE SHARING" indicator while live, one-tap stop, and audience circles — Everyone / Friends only / Just me (self-view only). Default is Just me. No member is ever visible by default; no background tracking; no tracking of non-members, ever.

3. **Convoy mode.** Members driving to the same destination see each other's vehicles and live ETAs on the map. Built for group trips (first use case: Howard's own KC → Coweta, OK run). Convoy membership is per-trip and dissolves on arrival or opt-out.

4. **Ezmerelda co-pilot navigation.** A member driving with the map open can take a route in-world; Ezmerelda's voice (Vox stack, Rule A0 — Ziggy narrates alongside, never Ezmerelda alone) calls turns timed to the live GPS feed. This is the in-game answer to standalone nav apps: navigation as a game feature. Routing uses the map's existing frozen route modules where they exist; off-network destinations fall back to a routing service (to be chosen at build time — Howard's call).

5. **Real miles earn in the world (play credits only).** Miles driven in the real city while sharing mirror into game systems: Truth Logistics runs, ON THE BEAT patrol miles. Play credits only — no real-money value, consistent with every other casino gate. Rates are Howard's call at build time.

## Technical shape (for the map group)

- **Client:** Geolocation API watch position (5–10s cadence, distance-filtered) from the member's phone browser/PWA. No app install, no OBD/car hardware in v1.
- **Pipe:** a small live endpoint — Cloudflare Worker + Durable Object (or the Azure path, when the casino migration lands) holding only current positions of currently-sharing members, fanned out over WebSocket/SSE to map viewers in that member's audience circle. Positions are ephemeral: held in memory, never written to disk, dropped on disconnect/timeout (60s stale = gone).
- **Render:** KC-3D already renders vehicles moving along routes (five switchable vehicles, Grand Circuit). A shared member is one more vehicle entity, driven by the live feed instead of a route module, rendered behind the existing safeFeature/boot-gate guards so a bad feed can never take the city down (rules 11–17 apply).
- **Identity:** member identity from the existing members system ("the game will remember you"). The live feed carries the member id only — no name/address shown on the map beyond the member's chosen display name and circle rules.
- **Abuse/safety:** rate caps per member, circle enforcement server-side (the endpoint, not the client, decides who may see whom), instant revoke, and a kill switch Howard controls.

## Gates and open calls (Howard's)

- Build / don't build — later, per his 2026-12-29 direction.
- Routing provider for off-network navigation (feature 4).
- Play-credit earn rates (feature 5).
- Whether convoy is members-only or guest-visible.
- Privacy policy / terms language for live location before any public launch (attorney review recommended — live location is sensitive data).

## Hard rules carried in

- Opt-in only, revocable in one tap, nothing stored, no non-member tracking. Ever.
- Play credits only; no real money anywhere in this feature.
- Additive only: lands behind the feature guards; the live city never goes down for this feature ("Repair without regression. Expand without destruction.").
- One writer deploys at a time on the shared live site.
