# Spec 10 — Photorealistic art layer (I-70 · Estates · Truth Ave)

Howard, 2026-12-20: "Go make it all look photorealistic — don't break anything."

## What
Surface the photorealistic packs already on main (`truth-and-i70/`, `horses-estates/`)
inside the three screens they belong to, as embedded data-URI modules in `floor/`
(the repo's portrait pattern):
- `i70.html` menu: I-70 key art hero + Truth Logistics rig; stop panel: Missouri
  weigh station; end panel: Columbia night chase.
- `estates.html` menu: player-estate hero; photo row: black stallion, Clydesdale
  pair, Missouri horseback chase.
- `truth-ave.html` intro: I-70 key art hero (the road between Truth Ave cities).

## Invariants (don't break anything)
- Decoration only. No game logic, state, records, settlement, or audio touched.
- Images ship `hidden`; `floor/photo-art.js` unhides one only after its module
  loads and starts with `data:image/`. Any failure = page exactly as before.
- `?photo=off` disables the layer per page.
- CSP already allows `img-src data:` and same-origin module scripts on these pages.
- New files are on the `deploy/build-casino.mjs` floorFiles allowlist, or the
  release build would silently drop them.

## Gate
`npm test` in axiom0-casino (incl. the new floor test), `node src/demo.js`,
root `npm run build:casino` succeeds, and the built bundle carries the heroes.
Live deploy is a separate Howard-approved release step (deploy/FULL-RELEASE.md).

## Follow-on (same day): IN the game worlds
Howard: "Put it in the game — make it look real."
- `i70.js`: five photoreal roadside boards at real miles (6 key art, 61 Truth rig,
  98 horseback chase, 126 Columbia night chase, 193 Warrenton weigh station),
  pushed into the existing `boards[]` so the game's own proximity visibility
  drives them. Dynamic import + try/catch, placeholder face until texture lands.
- `estate-world.js`: photoreal panels on every estate — stallion + Clydesdales
  on the stable front, the estate hero board at the gate.
- Same rules: decoration only, `?photo=off`, failure = world exactly as before.

## Follow-on 2 (same night): Sunken Town becomes a real 3D dive + the dry cave
Howard: "Make this into that" (a real 3D dive like Ozark Deep), then his design:
the cave is DRY inside; monsters run you down screaming "WHEN I GET YOU I'M GONNA
EAT YOU"; bites cost health; the Oovermob can bite your leg off and it grows back
over 20 s at half speed; a tight squeeze you must crouch through; mud in the
tunnel current repels you; and the Golden Sauce at the back of the dry cave is
the way home — win now requires 8 ciphers AND the sauce at the surface.
All in sunken-town-3d.js (Three.js, lazily loaded on the DIVE IN 3D tap), sharing
the page HUD. Story mode untouched.
