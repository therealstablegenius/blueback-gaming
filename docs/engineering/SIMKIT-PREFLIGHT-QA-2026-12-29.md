# Aircraft walkaround specialist QA • December 29, 2026

## Selection and requirements
The roster and December 26 evidence selected airplane-preflight as the next eligible previously unaudited track. The school action-room source was pinned to 194eb8022aa24a0db9316f13481be3345e9e14d1. The classroom must let a learner see the two discrepancies on the actual fictional samples, select those samples and perform the six existing physical inspection and reporting actions. It must retain the locally exported exercise state.

Baseline rendered a generic detached floor marker for each fault. Its wheel was intact and the intact lamp face pointed away from the focused camera. The patch places a hatched strip on both sides of the existing wheel mesh and a branched seam on the front of the existing lamp lens. Text after inspection describes the same geometry. No geometry or task changes apply to the CDL wheel or lamp, the original parked airplane, other model factories or the detailed airframe bonus room. The same six tasks, evidence order and access paths still apply.

## Paired evidence
`qa-preflight.mjs` uses the pinned school Worker's legacy routing, a localhost-only asset server, Three 0.170.0 and Chromium 158.0.8127.0 with SwiftShader. The desktop run used 1152 × 860 and keyboard operation, with mouse model picking. The 390 × 844 emulated mobile run used touch activation and touch model picking. Each of the four runs completed six actions and physically picked both samples, rejected the incorrect first selection, kept the same task log through WebGL loss, and exercised JSON downloads while disconnected. No external request or JavaScript page error was recorded. The export contained fictional run state with no identity or account fields. No radio or quiz form appeared.

The screenshots and geometry probes showed 0 model-attached discrepancy meshes on the baseline versus 8 wheel strips and 6 lens branches on the candidate. A pixel comparison changed 237 desktop and 203 mobile wheel pixels, and 1,670 desktop and 1,290 mobile lamp pixels. Differences were confined to each close-up model and its old markers. Snapshot hashes, projected pixel bounds, world-local marker bounds and draw counts are in the two JSON evidence files. These pixel measurements characterize this test setup only.

48 school Worker, immersive and Doctor Academy Node tests passed. The exact school-only build completed with 71 files, with both restricted source-track modules absent. Its catalog contains 23 specialist rooms and five additional simulator configurations. At the recorded school head [the isolated school browser job passed and repository integration stopped at Azure tests](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52068503543).

## Open blockers and scope
The driver fired both loss and restoration events during all four paired runs. The app retained the completed exercise but its WebGL2 draw count stayed flat after successful driver restoration and the UI still said to reload. This reproduces the existing shared practice-room graphics recovery issue. The preflight geometry change leaves lifecycle ownership to the shared renderer repair. Hold release until a real redraw and post-recovery interaction are independently demonstrated. Software rendering and touch emulation cover neither device GPU performance nor spoken playback on hardware. Narration and subject-matter review remain unverified. No production or main changes were made.

## Standards applicability
[NASA-STD-7009B, active public revision B](https://standards.nasa.gov/standard/nasa/nasa-std-7009) informed requirements traceability, baseline pairing and disclosure of uncertainty. This is a limited intended-use evidence record and has no formal certification. The visual witnesses use the existing MIT-licensed Three 0.170.0 dependency. Geometry dimensions use renderer-local model units and illustrative offsets to avoid coplanarity. They represent neither manufacturer measurements nor inspection limits. Network standards, geospatial interchange, physical solvers, autonomous agents, environmental models, and sensor calibration do not apply to these stationary fictional samples. Graphical performance characterization and physical accessibility review are still due.

## Replay
With Node 24, the installed repository dependencies and Playwright Chromium, run these commands from the repo root. `CHROMIUM_PATH` can point to an installed Chromium binary. Default baseline selection reads the exact school head from Git history. A verified baseline directory can also be supplied as `PREFLIGHT_BASELINE_DIR`.

```sh
node school-simulators/build.mjs
node --test school-simulators/worker.test.mjs school-simulators/immersive.test.mjs school-simulators/doctor-academy.test.mjs
node school-simulators/qa-preflight.mjs
```

The wider local assembled-room browser suite recorded the first three action passes and then stopped in the helicopter 1.5-second lift assertion. This is a separate device-timing or control investigation. Its baseline and cause were outside this preflight pass. The paired walkaround tests continue to provide focused evidence for the two model changes.
