# THE DON — original civilian shirt, reserve only

**Parent:** 56c5326cb0ec4652f7a94e7fad7770bd46568c6e (#779). The civilian rig used a separate armor oval covering the cloth torso and matching armored forearm material. That visual construction was inherited from coalition characters and obscured civilian clothing. The new original sculpt uses one connected indexed torso shell with the prior authored proportions and front silhouette, subtle vertex-color placket, and matching rough cloth forearms. Hero geometry/material and movement hierarchy remain unchanged.

Measured from the same rig and Three r170 source:
| Metric | Parent | Candidate |
|---|---:|---:|
| Direct torso surface meshes | 2 | 1 |
| Torso vertices | 494 | 429 |
| Torso triangles | 792 | 704 |
| Forearm roughness | 0.73 | 0.88 |
| Separate torso armor oval | 1 | 0 |
| Added textures or bones | 0 | 0 |

One fewer mesh; 65 fewer vertices (13.2%), 88 fewer triangles (11.1%). Existing shader MeshStandardMaterial; no texture imports, normal maps, reflections, LOD changes or geometry calibration. Arena scale is inherited and is not claimed to equal real-world meters. Original stylized procedural garment, no third-party image or proprietary asset, static color seam rather than physical stitching. Existing silhouette, pelvis, bones, arms, head, gameplay and maps unchanged. No shared engine changes: the candidate uses the existing renderer and same quality budget in all tiers.

Local evidence: 183/183 existing tests at exact parent; 185/185 candidate; both new checks fail at the parent and pass at candidate. 29/29 source-matched original MP3 decoded waveform checks pass; 201 prepared cues remain unrecorded. Parent/candidate hero hash lists agree for both roles (transforms, geometry attributes/index and material color/roughness/metalness). This is not a measurement of full-game or hardware frame rate. The paired browser workflow uses isolated snapshots of both variants, identical camera closeups and playable episode 7 desktop/touch movement, survivor interaction, original audible PCM, pause, save and memory comparisons. Local Playwright chromium executable absent; system wrapper points at missing binary. No local screenshot or browser claim. The draft reserve workflow is read-only and no release gate is attested.

Main inspected c30a470454d7ce2f0fb72bb35321fe2757ae5e0c; dedicated branch 1c87fde006311308057cfebc6186f38cb372e8e6. Current read-only monitor run 53184022606 found 22/34 checks pass, 403s including Truth Ave Relay and 37/200 sampled files reported missing; browser smoke skipped. This is an access/check failure, not proof of a map crash. No production changes, rollback, expansion, new geography, spending, or deployment. See coverage.md.

Workflow review: candidate parent has nine workflows; push is restricted to main, azure-**, or voices; scheduled/dispatch workflows not invoked. Three pre-existing DON reserve test workflows target other specific branches. Main workflows were also reviewed: none use pull_request_target; production casino deploy is manual dispatch, and this PR is directed at the isolated parent rather than main.
