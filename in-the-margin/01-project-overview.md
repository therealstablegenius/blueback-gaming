# IN THE MARGIN — 01 · Project Overview

**Label:** Blueback Gaming (Howard Rice Media)
**Creator/Director:** Howard Rice
**Status:** Build 1 — local build only. NOT deployed, NOT pushed. Howard approves deployment later.
**Version tag in-game:** "Build 1"

## The Concept (Howard's words, condensed faithfully)

A paranormal game. Howard the Afro Guru, Keeper of the Ledger, lives atop the 9th of the
nine Mandingo Mountains and never leaves the mountains. In his huge library of old, real
books sits the Ledger, where he keeps all souls. The player must climb all 8 mountains
first — walking, running, flying, swimming, bicycling, zip-lining, crouching/stealth,
fighting, and leading a mission squad — before the 9th mountain opens. On the 9th, the
player writes their name in the margin of the Ledger next to their soul, and writes in
the margins why they should be spared. Their soul stays in the Ledger, saved — and then
they may leave.

Flight/aerospace segments draw on NASA/SpaceX-style aerospace simulation: real telemetry
readouts (altitude, velocity, vertical speed, g-load), flight-physics feel, and a
"transcription" motif — the Ledger transcribes the journey as it is lived.

## Design Pillars

1. **Realistic mountain climbing, aerospace-grade rigor** (Howard's direction, Dec 23):
   stamina that drains with exertion and altitude; grip/handhold management on steep
   faces; rope and anchor protection — a fall is *arrested by the rope* with a real
   distance/penalty, never a cartoon respawn; altitude simulation (thinner air, falling
   temperature, wind gusts); weather that can turn mid-climb; route choice with real
   risk/stamina trade-offs. Realistic systems, forgiving enough to finish; difficulty
   is communicated honestly in the HUD.
2. **The paranormal layer:** the mountains resist. Whispers, apparitions at altitude,
   shifting light. The Ledger is always transcribing.
3. **Howard the Afro Guru is a wise keeper, not a villain.** Reverent tone throughout.
4. **House style:** dark, sleek, gold accents — "classy hard." Phone-width playable.
   Play-credits/no-money: a story game. No gambling, no real money, no crypto, no payments.

## The Nine Mandingo Mountains

Peaks 1–3 are the REAL peaks of Howard's own Mandingo Range simulation kit —
they outrank the earlier working names. Peaks 4–8 carry working names in the same
sector-challenge pattern (Howard can rename any of them).

| # | Peak | Sector Challenge | Build 1 Status |
|---|------|------------------|----------------|
| 1 | **Fouta Massif** (1,500 m) | Harmattan crosswind shear · terraced sandstone | In the Range Expedition — beacon capture stamps it |
| 2 | **Nimba Iron Ridge** (1,750 m) | Magnetic scree μ=0.22 · sliding above 34° | In the Range Expedition |
| 3 | **Loma Mansa Summit** (1,945 m) | Hypoxic whiteout · ~18 m visibility · reduced stamina recovery | In the Range Expedition |
| 4 | Mount Axiom *(working name)* | Flight/glide sector, aerospace telemetry | Expedition not yet charted (placeholder) |
| 5 | Mount Oriole *(working name)* | Crouch/stealth night sector | Expedition not yet charted (placeholder) |
| 6 | Mount Afro *(working name)* | Squad mission sector (COD-style structure) | Expedition not yet charted (placeholder) |
| 7 | Mount Margin *(working name)* | Mixed gauntlet sector | Expedition not yet charted (placeholder) |
| 8 | Mount Ledger *(working name)* | The last gate climb | Expedition not yet charted (placeholder) |
| 9 | Mount Mandingo | **SEALED** — the Finale: the Ledger, the margin, the plea | Gate + finale interaction built; locked until 8 climbed |

**The engine is Howard's own supplied simulation stack** (10 systems, integrated as
source text — see 02-architecture.md and BUILD-REPORT.md): deterministic ridged-
multifractal terrain with the three real massifs, a custom slope/altitude shader,
sector-aware physics (wind shear, scree sliding, hypoxia, bracing), a 10-feature
ecosystem with colliders, grapple/piton/mantle vertical traversal, belay rappel,
synthesized WebAudio foley, summit beacons with a compass HUD, a paraglider flight
mode with ridge lift and thermals, wildlife, a full diurnal weather cycle with
storms, and a four-discipline skills progression layer.

Mountains 2–8 are honestly labeled placeholders in Build 1. They are NOT playable and
the game never claims they are.

## Structure

- **The Library (hub):** moody library interior screen — shelves of old books, the
  Ledger motif, and the mission board listing all nine mountains with lock states.
- **The Range Expedition (Mountains 1–3):** one continuous climb across Howard's
  Mandingo Range — Fouta → Nimba → Loma Mansa — on foot, by grapple and piton, by
  rappel, and by paraglider. Capturing a peak's summit beacon stamps that mountain
  in the Ledger margin (localStorage save).
- **The 9th (finale):** a locked gate in the hub. Approaching early summons Howard the
  Afro Guru, who turns the player back. When all 8 are climbed, the gate opens to the
  Ledger page: type your name, write your plea in the margin, and your soul is saved.
  Build 1 also carries a clearly-labeled DEV/TEST path to open the Ledger page for
  testing; the normal path respects the lock.

## Tech

Static web files (HTML/CSS/JS + Three.js r170 vendored from Howard's own Truth Ave
build). No build step, no server dependency, no external assets — all art is procedural,
all sound is WebAudio-generated. Later deploy target (Howard's approval required):
bluebackgaming.com and itch.io, same as his other titles.
