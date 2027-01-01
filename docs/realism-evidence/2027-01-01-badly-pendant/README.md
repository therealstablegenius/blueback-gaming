# BADLY BROKEN — existing fictional indoor pendant contact
January 1, 2027 • reserve only • release HOLD

Parent is #630 at exact SHA `9b1df93bd28203290ca0a6f54c12188f15dc5ed8`, preserving its already-tested tabletop changes. The original CH4 light scene has a glowing sphere centered at y=2.40 with no socket, stem or mount; top of the bulb is 2.49 and both existing wall tops are 3.40. New original procedural mesh assembly supports it from a steel-colored beam seated on both existing side walls, a canopy, stem and socket. The light origin, intensity curve, warm color, room layout, table, character, dialogue and all story/save choices stay unchanged. No map coverage, terrain, boundaries, geospatial model or shared runtime change.

| Metric (nominal game meters; no survey claim) | Before | After |
|---|---:|---:|
| Mount parts | 0 | 4 |
| Unbridged support gap to wall top | 0.91 | <0.000001 (beam/wall contact) |
| Wall top contact | absent | two sides, ≥0.09 m horizontal overlap each |
| Beam-canopy gap | absent | 4.25e-9 m |
| Stem/canopy, stem/socket, socket/bulb | absent | intentional 0.01 m joins |
| Added indexed triangles / meshes | 0 | 156 / 4 |
| Existing original point-light origin | (0,2.30,-0.5) | unchanged |
| Full tabletop budget | 1,920 triangles / 160 instances | unchanged |

Material: one shared MeshStandardMaterial (roughness .66, metalness .45). All tiers use the same four deliberately low-poly shapes, 12-sided cylinders. No textures/downloads, additional lighting, shadow cost claims, frame-rate or physical structural certification. No real-world electrical model. Component arrangement checked against [SOLAIS' publicly available modular pendant reference](https://solais.com/wp-content/uploads/productdownloads/Solais-NDR-InstallInstructions.pdf#page=2) and [Barn Light Electric's stem mount reference](https://www.barnlight.com/var/attachments/product/61455/INS-0006_-_Stem_Mount_Pendant_Heavy_Duty_Canopy_-_Rev_C.pdf#page=1). These are informational references only; no source art, dimensions, CAD, branded design or protected text ingested. Design and dimensions are original from the existing fictional room; no actual structural/installation claims. Existing renderer supports THREE r170 PBR primitives; no shared AXIOM pipeline adoption.

Executed local Node against fetched original Three.js blob 6bc781491ae24ffd29ee22c8f019cdb67c2c61b7 and exact parent source: 11/11 existing groups baseline; 0/2 new tests on exact parent; 13/13 with candidate. Local recording-file test used RECORDING=1 because binary MP3s were not fetched. Independently compared every generated file name against the exact parent Git voice tree aa4c2df6c7d5cf10a5d5488be115b77bcf88598e: 1,148 expected/1,148 present nonempty, none extra or missing. File inventory is not listening or waveform evidence. Local Chromium launch failed (wrapper points to missing binary), so no local screenshots/gameplay claims. Paired read-only GitHub workflow uses the prior successful #630 fixture, exact parent with actual title-local assets and controls; includes original save/resume, character rig, refill, desktop/touch viewport and identical-camera close-up of lamp. Scoped CI outcome and images must be checked separately. Full hardware benchmarks, complete campaign, shared map boot, live readiness not claimed.

Read-only production review: main ebf488c9b438061f3b1434f9c0df81b0bfd8cd05; [report-only monitor](https://github.com/therealstablegenius/blueback-gaming/actions/runs/53167145780) updated Jan 1 10:41 CT showed HTTP 403 on featured routes/APIs, 31/200 sampled files reported missing, 0/5 browser checks pass, including Truth Ave. This means external probes failed, not proof of map failure/cause; edge rejection possible. No live write/rollback/deployment. Parent shared graphics gate failed; any release remains held. No paid service or cloud provisioning invoked.
