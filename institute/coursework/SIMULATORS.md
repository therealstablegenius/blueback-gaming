# Howard Rice · Blueback simulation engineering

Howard Rice created the Blueback simulator program in Kansas City. His design connects browser-based worlds to repeatable exercises. Students state a prediction, change one condition, collect a measurement, then explain what the model can and cannot establish. The [campus lab directory](https://bluebackgaming.com/university-directory.html#labs) ties the experiences to assignments.

| Experience | Repository evidence | Example student question |
| --- | --- | --- |
| Operating Room | [Instrument paths and surface model](../../axiom0-casino/floor/operating-room-core.js) · [soft-tissue solver](../../axiom0-casino/floor/operating-room-mpm.js) | Does a faster run increase errors? |
| Skills lab | [Scoring interface](../../axiom0-casino/floor/osats.js) | Would two evaluators score the same trial consistently? |
| EKG and rhythm lab | [Waveform model](../../axiom0-casino/floor/ekg-core.js) · [interactive lab](../../axiom0-casino/floor/ekg.js) | How much does a missed peak affect an interval estimate? |
| Anatomy explorer | [Viewer](../../axiom0-casino/floor/anatomy.js) · [model manifest](../../axiom0-casino/floor/anatomy/manifest.json) | What remains fixed as the camera rotates? |
| Kansas City in 3D | [Scene](../../axiom0-casino/floor/kc-3d.js) | How would evening access differ between two study sites? |
| Trucks and freight | [Driving simulation](../../axiom0-casino/floor/diesel-core.js) | Which route assumption changes the recommendation? |
| Riverboat | [Vessel experience](../../axiom0-casino/floor/riverboat.js) | Why do vessel-relative labels survive a change in viewpoint? |
| Sky Run | [Paramotor model](../../axiom0-casino/floor/paramotor-core.js) · [broader aerospace kernel](../../axiom0-casino/floor/aerospace-core.js) | What would make a flight comparison fair? |
| Courtroom | [Interactive scene](../../axiom0-casino/floor/courtroom.js) | Which claims have supporting evidence? |

The [existing test suite](../../test-institute.mjs) checks model loading, soft-tissue behavior, motion, intervals and lab placement logic. The campus links to these tools. It does not turn game scores into academic credit.

## Attribution and limits

The soft-tissue implementation identifies the Taichi MPM88 and VR-Doh methods that informed it. The viewer uses BodyParts3D, © The Database Center for Life Science, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep the original credits, model manifest and library licenses with distributions. Creator credit describes the simulator program and its implementation. It does not claim ownership of external datasets, established mathematical methods or third-party components.

The EKG engine generates teaching strips. The Operating Room and skills lab model simulated behavior. None of these provides patient care, approved professional hours or an operating qualification.
