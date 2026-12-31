# THE HOLLER — Unity scene setup
## Character rig
- CharacterController: height 1.8 m, radius .35 m, center (0,.9,0); controller slope limit 45°, step offset .3 m.
- Child CameraPivot (0,1.65,0), Camera at local origin. First-person flashlight pivot at eye/hand position; assign amber Spot Light and camera pivot.
- Assign groundLayers to level geometry; exclude player. Tag mud/puddle trigger volumes MudZone (add tag first).
- Add HollerCharacterController and set Animator/flashlight references.
- Set Player Settings > Active Input Handling to Input Manager (Old) or Both; script uses Unity legacy Input.
## Animation
Blend idle/walk/run with float Speed. Animator receives horizontal CharacterController velocity in metres/second, smoothed over .12 seconds.
## Lighting and grading
Apply HollerAtmosphereProfile to a scene root; assign the flashlight. Use #131716 (wet shadows), #5A6E6C (cold mist), #C98A4B (beam), #6E4A36 (rust). Exponential-squared fog density .045 in built-in pipeline; HDRP uses its own volume fog and requires manual profile conversion.
- URP/HDRP Volume: subtle vignette, film grain and lifted slate shadows; ACES tonemapping as appropriate.
- Corrugated-rust.json is the canonical physical material configuration. The shader in assets/holler-atmosphere.glsl is authored GLSL for Three.js, not a Unity ShaderLab shader; use its formula in an HLSL custom function or translate separately for Unity.
- Real Unity project import/scene wiring and C# compilation are not tested in this package; no scenes, animations or graphics packages are installed into an existing Unity project.

## Rig architecture and Animation Rigging (Unity 6)
Install the Animation Rigging package via Package Manager. Use this hierarchy:
```
CharacterRoot (CharacterController, HollerCharacterController, HollerRigController)
├── ModelRig (Animator, RigBuilder)
│   ├── Armature / Pelvis ... Head / Hands / Feet
│   └── Rig_Atmosphere (Rig)
│       ├── Head_MultiAim (Multi-Aim Constraint)
│       ├── RightHand_Grip (Two Bone IK Constraint)
│       ├── LeftFoot_IK (Two Bone IK Constraint)
│       └── RightFoot_IK (Two Bone IK Constraint)
├── CameraPivot (Camera, independent FlashlightReference)
└── RigTargets
    ├── HeadLookTarget
    ├── FlashlightGripTarget / RightElbowHint
    └── LeftFootTarget / RightFootTarget / LeftKneeHint / RightKneeHint
```
For independent layer weights, split head, flashlight and feet into three Rig components and add all three to RigBuilder.layers. Import FBX with Humanoid Avatar for bipeds, or Generic for creature rigs. Disable Animator Apply Root Motion: the CharacterController drives motion. Use independent target transforms and references, not constrained descendants. Bind the head Multi-Aim source and hand/leg Two Bone IK targets/hints. Bend hints forward and outward relative to joint axes. Use an upper-body Avatar Mask for fear flinches and raised-light states, while base locomotion continues.
The driver animates dread-weighted head tracking, flashlight grip, breathing and raycasted foot targets. LateUpdate is the supplied target-update approach; verify frame timing with your RigBuilder graph. If a graph evaluates before target updates and visibly lags, schedule target sampling before graph evaluation or explicitly evaluate the graph after targets are set. Add per-foot contact curves and pelvis adjustment for production locomotion; the basic shared-weight foot profile is a setup scaffold, not a full foot-lock solver.

## Creature / generic rigs
Set the creature FBX rig import to Generic. Each Two Bone IK limb gets independently assigned root/mid/tip, a target and a non-collinear bend hint. GenericCreatureRigDriver allows independent base weights and a common engagement state for arbitrary limb counts. Inspect each limb in isolation before enabling the full rig. This is a rig driver, not a supplied creature FBX.
## Dedicated cave foot IK
Add CaveFootIKSolver to the root, connect animated foot bones to the sibling target group and assign a dedicated Ground mask. Its contact grace interval, clamped step-height/slope and exponential interpolation reduce flicker on jagged terrain; check at ledges and while moving. Leave HollerRigController.useDedicatedFootIK enabled so only the dedicated solver owns the targets. Validate evaluation order in your Animation Rigging graph and use foot contact curves to avoid sliding during swing phases.
## Humanoid-to-ragdoll handoff (Unity 6)
Create ragdoll bodies and correctly sized limb colliders with properly limited joints. Ragdoll bodies start kinematic and colliders disabled; keep root CharacterController active. Set collision layers so the character and rigs do not self-interfere. Assign the components and explicit ragdoll body/collider arrays to HorrorRagdollBlend. On death call TriggerDeath(impactForce, impactPoint): movement and IK drivers stop, rig weights fade, animation freezes in its current pose, root collider disables, ragdoll collision takes over and inherited velocity is assigned. Avoid assigning the root controller's collider to ragdollColliders. The component targets Unity 6 Rigidbody.linearVelocity; older Unity uses Rigidbody.velocity. This is a rig transition scaffold; collision and constraint calibration, impact testing, and actual Unity compile are outstanding.
The named HorrorRagdollBlend component replaces the earlier handoff scaffold and uses the supplied TriggerDeath API. It captures each rig layer's starting weight independently, supports an optional local Animator hit-stop, and applies the impulse at the closest non-null rigidbody. Use only one death-handoff component per character. Explicitly assign the root movement and IK-driver references so other scripts cannot continue writing to the skeleton after death.

## Soundscape
Import The-Holler-Soundscape.mp3 (or the separately delivered original WAV) as one AudioClip. Add two AudioSources to a scene audio root and assign them to HollerSoundscapeMixer. Keep both as nonspatial environment audio, and route through an environment AudioMixer group. Use dedicated voice and action-Foley mixer groups for dialogue and localized chains/footsteps. Call SetRegion() on scene transitions. Crossfade takes 1.15 seconds in this Unity scaffold; the web game uses 1.25 seconds and a gain adjustment per region. Inspect segment seams and levels with an actual Unity audio test before production. No Unity runtime audio test has been conducted.
