# Full-body campaign camera

The original camera was elevated 39 arena units with a 27-unit rear offset. Its overhead view made full-size character rigs read like miniatures. The new default uses a close, lower third-person composition and frames the nearby companion with the player. It adapts the distance to narrow screens; a separated or downed companion cannot pull the frame far away from the player.

The **View: Full body / View: Wide** button and **C** key toggle the close and original wide perspectives. The wide view preserves the original arena navigation and pointer-to-ground mapping. This is camera-only: the character models, rig scale, animation, dialogue, collision, mission rules, saves, and all nine episode definitions are unchanged. Paused Character view remains independent. The mobile radar moves away from the normal near-right companion framing. This is a stylized procedural development preview, not a photorealistic character asset.

## Verification
- Projection tests use actual character rig bounds at five aspect ratios, both roles, and original wide framing. Close framing measures at least 20% of the viewport height for both characters at the representative starting formation, versus about 5–6% in wide view.
- `camera_browser.py` verifies both roles at desktop and touch-emulated mobile sizes, including head-to-foot projected bounds, camera switching with exact simulation snapshots unchanged, paused inspection, and resumption. The release gate runs this test alongside the existing browser and core regressions.
- Live hardware, sustained frame rate, and full nine-episode manual playthroughs remain separate checks.
