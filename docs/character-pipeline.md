# Character pipeline

Goal: characters stop looking like assembled shapes and read as living people and animals. This file tracks what is live, what is next, and how to rebuild it. Scores and evidence live in `graphics-quality-baseline.md`; asset sources in `graphics-asset-licenses.md`.

## How a human reaches a game

1. `tools/characters/shape_humans.py` — shapes six bodies from MakeHuman's CC0 base mesh and shape targets, puts them in the game's rest pose, tailors clothes and shoes, lays the scalp, and weights everything to the shared rig.
2. `tools/characters/build_humans.py` (Blender 4.5 LTS, headless) — three levels of detail, baked occlusion, layered hair, GLB export.
3. `tools/characters/paint_humans.py` — paints skin, pores, eyes and weave from the 3D shape. No photographs.
4. `axiom0-casino/floor/kc3d/humans.js` — swaps the skinned body onto the joints `buildHuman()` already made. Game code does not change: poses, aim, seats and accessories drive the same joints.

```
git clone --depth 1 https://github.com/makehumancommunity/makehuman mh
D=mh/makehuman/data; F=axiom0-casino/floor/kc3d
python3 tools/characters/shape_humans.py --mh $D --out /tmp/humans
blender -b --factory-startup --python-exit-code 1 --python tools/characters/build_humans.py -- --in /tmp/humans --out $F
python3 tools/characters/paint_humans.py --mh $D --out $F
```

The phone files are repacked from the finished ones (needs only Python), so run this after any body change:

```
python3 tools/characters/phone_bodies.py $F marcus strong
```

Body motion (needs only Python, numpy and scipy):

```
python3 tools/characters/retarget_motion.py --fetch --bvh /tmp/cmu --body axiom0-casino/floor/kc3d/human_marcus.glb.gz --out axiom0-casino/floor/kc3d/human_motion.json
```

`kc3d/human-motion.js` plays that file: `createMotion({ mesh, motion, ground })`, then `update(dt)` after the game has placed the body, and `rest()` before any other pose. It poses joints and never moves the body. The clips are motion capture; starts, stops, turns, foot planting and leaning are computed.

`she-devil-men.js` uses that player for She Devil's man on foot, on desktop and phone, and adds `createFighter(mesh, { group })` for the fist fight: stance, stepping feet, guard, punches, hit reactions and knockouts, posed from the fight's own timers. It never writes to the fight.

The same file's `createRider(mesh, vehicle, mode)` seats him on She Devil's car, motorcycle, truck, boat and plane. Its `SIT` table gives the place of the hips, feet and hands on each vehicle, in metres; the joints are solved from those every frame, so any body size fits. On the motorcycle he is attached to the part that leans, and his hands follow the turning bars. The shared `seated()` in `kc-vehicles.js` is unchanged; Paseo still uses it, and so do the two brothers in their pickup.

Rig (AXIOM bone names): `hips spine chest neck head jaw eyeL eyeR` and `upperArm foreArm hand upperLeg lowerLeg foot` + `L`/`R`. Metres, Y up, facing +Z, soles on y = 0. Rest pose: standing, arms hanging. The files have no finger bones.

**Hand shapes.** `kc3d/human-hands.js` works out a fist and a grip from the fingers already in the mesh, in the player's browser. A game that wants them calls `giveHands(human)` once `human.userData.humanReady` has given true, then `hands.set(i, { fist, grip })` with 0 for the right hand, 1 for the left, and values from 0 to 1. No value is the relaxed hand. Under a jacket it also leaves out the covered skin and shirt at the shoulders, which used to break through when an arm came up. It works on a copy that shares the vertex data, so the body files and every game that does not ask stay as they were. Only She Devil asks today. It needs a hand built like these (`marcus` and `strong` are tested); on any other figure it returns null and changes nothing.

| Tier | What a player gets |
|---|---|
| Desktop, or `?quality=high` / `ultra` | Skinned bodies. Detail levels switch at 6.5 m and 20 m |
| Phone, in a game that asks with `phoneBody: true` (only She Devil: the player and the two brothers) | Small skinned bodies: the middle and far detail levels, switching at 9 m, without the pore texture. Not with data saver on |
| Any other phone figure, `?quality=low`, `?kit-off=humans`, or any load failure | The original light figures, unchanged |

Bodies: `marcus`, `devon`, `elena`, `tasha` (the runners), `strong` (officers, crew, pilots, riders), `simone` (Simone, and She Devil's lead). Street crowds draw from these with their own colours.

## Backlog (rotate, so no area stalls)

| Area | Status | Next step |
|---|---|---|
| Base humans | **Live 2026-12-21**: six bodies in every game that uses `buildHuman` | Howard on this rig, keeping his exact face, mole and suit; then Ezmerelda; separate finger bones (today: a fist and a grip shape, She Devil only); long hair |
| Animation | **Estates player on foot (desktop), 2026-12-22**: captured CMU walk, run and idle with planted feet and leg IK. Every other figure and game keeps the procedural gait | Truth Ave's player and nearby walkers on the same player, then a toe joint, captured turns and stops, and hands |
| Faces | Blinks, small eye movements, slight smile on the closest detail level | Jaw + viseme shapes, offline lip sync from the existing voice files |
| Animals | Estate horse work is on `graphics/estates-mounted-rig-20261221` and `graphics/estate-horse-gait-20261221` (issue #25) | Review and land one of the two; seat a skinned rider with rein and stirrup IK |
| Werewolf | Not started | Original rigged wolf with fur shells, then the Stage 5 change in London |

## Known limits

- Hair is short styles only, and its hairline is still a clean edge. Clothes are one jacket, one trouser and one dress cut, recoloured.
- Clothes are skinned, not simulated. Deep knee and hip bends still pinch; there are no corrective shapes.
- Files are quantised, gzipped GLB. Meshopt and KTX2 wait for the shared pipeline in PR #31.
- Frame rate on real GPUs is unmeasured (issue #24).
