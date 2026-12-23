# Killa City Arena: street light, contact shadows and building depth (December 23, 2026 CST)

Left is main (`53d03ea`), right is this branch, same positions, same frozen clock.

- [Close, desktop](desktop-close.jpg) · [Wide, desktop](desktop-wide.jpg) · [Rain and snow](weather.jpg) · [Phone](phone.jpg) · [numbers](results.json)

There is no daytime pair because the arena has no daytime: the game keeps it at night at every hour. Clear, rain and snow are shown instead.

## Drawing cost, whole frame, mean of eight fixed positions

| | Draw calls, main → branch | Triangles, main → branch |
|---|---|---|
| Desktop | 125 → 110 | 39,874 → 52,279 |
| Phone | 102 → 94 | 17,966 → 24,284 |
| `?quality=low` | 131 → 131 | 29,257 → 29,257 |

One position facing the empty south wall costs 4 more draw calls (desktop 29 → 33, phone 23 → 27). The other positions cost fewer. No lights were added. One more script file is downloaded: 32 KB, about 12 KB compressed. No image or model files.

The street is worked out once while loading: 0.9 s desktop and 0.55 s phone profile in this run, on a shared machine with no graphics card. That is a load-time pause, not a per-frame cost. Real devices were not measured.

## Checks

`deploy/test-killa-city-light.mjs`: a scripted 3,000-frame solo fight (moving, jumping, firing, reloading, grenades, weapon changes, 12 eliminations, wave 3, the boss) gives the same position, state chain, health, ammunition, bots, pickups and next random number as main at all 300 samples. `?quality=low`, `?kit-off=street`, `?kit-off=facades`, `?kit=off` and a forced build failure each give main's picture back exactly. Keyboard and touch stick move the runner. No page, shader or security-policy errors.

## What still looks fake

- Window light falls on the road only. It does not reach characters, cover blocks, neighbouring walls or the gun.
- Shop interiors are flat paintings behind the glass, six designs repeated, with the same shelves whatever the sign says. Nobody walks around inside.
- The far side of the street and the south end are still nearly black, and from the spawn point the change is small.
- Character shadows are soft blobs plus one stretched blob away from the nearest street lamp, not true silhouettes, and shop light does not cast them.
- Cover blocks are still plain boxes. Their glowing lids are now edge lines, which stops the full-screen white-out when you stand against one, but a bright cyan band and haze remain up close.
- Road paint is still oversized, and yellow lines close to a lit shop look bright. The pickup crate is still a plain green box.
- The mirrored windows are an approximation of a wet road: they show windows only, not lamps, signs, neon or people.
- Rooftop tanks and units exist but are hard to see against the black sky.

Not checked: real graphics cards, physical phones, frame rate, live co-op.
