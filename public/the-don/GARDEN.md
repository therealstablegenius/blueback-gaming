# The Living Garden — headquarters vertical slice

The campaign home links to a new original 3D headquarters built around a luminous globe pavilion, landscaped water channels and large open bays. Walk using WASD/arrows, touch pad or gamepad left stick; interact using E or the existing-style primary controller button. Guided tours walk the player to the selected station and open its interaction. All stations remain optional and no original campaign episode is replaced.

| Station | Implemented interaction |
| --- | --- |
| Globe pavilion | Rotating holographic abstract globe and accomplishments |
| Orchard Mess | Enter the actual open-sided tent, sit beside the fictional companion, choose four original meals, view serving animation, recover simulated morale, trigger contextual original fictional dialogue |
| Blueback Cinema | Enter the tent, see continuously rotating local fictional bulletins reflected on an in-world screen, optionally open an explicitly authorized nonmusical YouTube video in its own in-tent viewing panel |
| Cloudline Hangar | Existing 21-vehicle fleet; original aircraft display geometry |
| Deepwatch Dock | Existing submarine operation, reuse original Deepwatch model |
| Lifeline Clinic | Rest, recover morale and review protected residents |
| Cipher Workshop | Four-symbol matching puzzle and persistent commendation |
| Skyshield Command | Launch the ground relief or remote pilot operation |
| Remembrance Garden | Landscaped reflection area and local accomplishment summary |
| Campaign Archive | Return to the original nine episodes |
| Expedition Portal | Access the existing cave vehicle operations |

The local Garden profile records visited stations, shared meals, morale, commendations, best vehicle course results, campaign secured civilians, and completed Skyshield relief results. Per-episode and per-course maxima avoid replay inflation. Profile is entirely browser-local; no account or live data service. The 20,000-member deterministic registry from Skyshield persists by stable index, and 24 named crew avatars roam the headquarters with a nearby name and dog tag shown. Duties are simulated from the client clock; this is not an actual conscious AI or a 24/7 running server.

## Entertainment viewing

The abstract game bulletin rotates locally on-screen whenever the Garden runs. No external video, audio or music is loaded by default. The optional YouTube panel validates HTTPS YouTube URLs and requires explicit permission confirmation for a nonmusical video, uses the privacy-enhanced embed domain and requests muted looping playback. Browser/provider policies, permissions and availability can prevent playback. The embedded panel is removed on exit/stop, and no actual always-on live service runs when the game is closed. External video playback was not tested; the local bulletin and invalid-link rejection were tested without retrieving any external media.

## Technical limits and next priorities

Existing Blueback Three.js module, original procedural PBR standard materials and shared fleet models. No bulk asset imports, no real world facility geometries, no new character likeness meshes, no synthetic speech or music. The dialogue is deterministic and contextual, clearly labeled fictional; no genuine sentience. A low-poly prototype, not photorealistic. Full collision-aware pedestrian navigation, bespoke interiors, additional transport craft, real device/controller and FPS benchmarks, professional narration and original soundtrack are outstanding. No production deployment.

## Verification

- Node tests: 30 groups passed, including all 11 stations, meal persistence/cooldown, role-aware conversational responses, 20,000 roster, validated video URL inputs, all vehicle and original campaign tests.
- Browser: `the-don-tests/garden_browser.py` exercises actual 3D guided walking, visiting the mess, meals, fictional dialogue, entertainment bulletin, unpermitted/invalid video rejection, reload persistence on a desktop and touch-emulated mobile viewport. Actual physical gamepads and devices not tested.
