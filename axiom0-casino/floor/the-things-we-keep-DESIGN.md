# THE THINGS WE KEEP — DESIGN NOTES (Stage 1)

## The form (Howard, 2026-12-25)
"Characters in rooms with the things that killed them, not just the narration —
create video and interactive play with everyone in every scene."
Escalated: "Explicit deep character play and sick cerebral imaging in 3d simulation."
Every tale is a visible 3D room: the dead, the thing that killed them, and
Chestnut, in one simulated space. The story is earned through play — talking,
questioning, handling, confronting — and only then does the KEEP IT / LEAVE IT /
DESTROY IT choice arrive as the tale's climax, feeding the Bag, the Haunting,
and the endings. Tales convert in order, one per stage. Tales not yet converted
stay playable in their story form; nothing breaks behind the conversion.

## The escalation law (Howard, word for word): "And worse."
Every tale is worse than the one before it — worse in the room, worse on the
body, worse in Chestnut's head. The per-tale values in `DAMAGE_MODEL`
(boa-room.js) — severity, blood, cerebral, sound, sentience — form a strictly
rising curve across all 13 tales, enforced by the harness. Tale 1 is the FLOOR
of the curve, not its peak. Tale 13 is worse than the worst house before it,
because everything kept is in his house with him.

## The damage model (per tale, in `DAMAGE_MODEL`, boa-room.js)
Each creature's feeding leaves a different body:
- **boa** — constriction crush, coil still on her, face half taken where the
  swallowing had begun (Tale 1).
- **spiders** — DIGESTED: liquefied from the inside, a drained collapsed husk,
  spiders still on it and in it (Tale 2 — recorded now, built at Stage 2).
- **gator** — death-roll mauling and dragging (Tale 3). **the collection** —
  harvested at the soft parts over days (Tale 4). And so on, per tale, in data.
- Where a creature fed on a male dead, the feeding was total there too —
  genital destruction recorded as corpse damage (gore, never erotic), staged
  with the same weight as the half-faces standard.
- `liveEvent` per tale: `aftermath` (he arrives too late) / `replay` (the room
  replays the killing in real time inside his head — Tale 1's mode) / `live`
  (it happens while he is in the room; he can intervene, back away, grab the
  thing, or freeze — and be remembered for it; whether acting can change the
  outcome is answered honestly per scene, never faked).
  Live houses on the curve: 3 (Gator), 5 (Rat Season), 8 (No Pets Allowed),
  10 (Little Brother), 11 (Forever Home), 13 (the finale). Replay houses:
  1, 7, 12. Aftermath houses: 2, 4, 6, 9.

## Sentience (fiction) / honesty (ours)
In the fiction, the things are SENTIENT — aware, deliberate, watching. The boa
knows Chestnut, tests him, remembers his flinch or his steadiness, and can
choose to show him her last minutes. Each tale's thing carries a `sentience`
profile (perceives / signals / wants) in the damage model, rising on the curve.
What is KEPT knows the Bag: kept items carry sentience weight into later rooms
and the finale (main engine: `SENTIENCE` / `keptWeight`).
In our own reporting we describe the systems truthfully: scripted, state-driven
behavior trees and memory flags. The software is not sentient; the characters are.

## Sound (Stage 1)
Howard's standard: "Bone crushing crunches, blood spurts." The scene's impact
layer is WebAudio-SYNTHESIZED in code (boa-audio.js) — layered crunch stacks,
wet spurts, scale rustle, room tone, a heartbeat that follows the cerebral
stage — fired on the player's actions and timed to the 3D events (the crunch
lands when the replay boa strikes). No music buries it. There are no audio
files and NO narration audio in Stage 1: Ziggy-narrated scene audio, produced
on the KC3D narration pipeline to the standing narration standard (feeling,
emotion, fervor; narration ducking under impacts), is the explicit next step.

## Video
The Tale 1 proof video (main chat) is the visual template. As of this stage it
had NOT landed in the workspace — recorded plainly as "video template pending";
the scene was built from repo assets. Match its framing when it lands.

## Warning card
Full-screen, before the title, requiring an explicit tap. It names the content
plainly: people, animals, gore; the dead mauled and eaten; faces half eaten;
bodies fed on completely; digestion; real-time gore in replays; bone-crunch
sound; aware things that watch back.
