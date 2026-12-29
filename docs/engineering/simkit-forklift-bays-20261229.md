# Forklift handling-bay QA — December 29, 2026

School release baseline `194eb8022aa24a0db9316f13481be3345e9e14d1`. This reserve branch is based on #476's independently Chromium-tested graphics recovery `141e5c92800c4f592e5b31fa4f274fe639786409`. Forklift had no completed roster checkpoint or focused bay-handling QA draft. Latest independent model pass: Dec 29. Next milestone: exact-head browser verification, physical device checks and a reviewed 3D cargo contact model.

## Requirement and verification

The baseline accepts pickup and release after the vehicle leaves the recorded checkpoint. The deterministic source-model replay moved 2 model units out of both bays, and both actions advanced progress. Its pallet ended at (8.8, 0, -7), 2.69 model units from (7, 0, -5). The candidate rejects both actions without altering run state and delivers the pallet at (7, 0, -5). The movement, action and export test uses the production school routes on loopback. Candidate browser evidence is pending until the exact commit jobs finish.

The original model remains an abstract classroom exercise. The bay criterion is a radius of 1.5 model units and the release is a virtual center-placement operation. Load distribution, fork contact, terrain and actual vehicle dynamics are unmodeled. No production update, release-branch write, shared game change or new provider.

## Standards applicability

| Domain | Status | Evidence and limits |
|---|---|---|
| NASA-STD-7009B, March 5 2024 | Researched; limited process use | [NASA public standard](https://standards.nasa.gov/standard/nasa/nasa-std-7009) informs traceable requirements and intended-use limits. Paired tests verify code. Measured equipment validation, physical uncertainty and NASA acceptance remain unverified. No document content was redistributed. |
| Multi-domain mechanical dynamics | Deferred | Keep existing original meshes and simple kinematic controls. Measured collision, clearance and load model require sourced dimensions and review. |
| Geospatial and scene interchange, distributed time, sensor calibration, autonomous agents, atmospheric models | Not used | Local manual sandbox. No formats, extensions, feeds or services adopted. |
| Hardware and performance | Unverified | Chromium SwiftShader checks action rendering and synthetic context recovery. Narration instruments requested speech. Mobile emulation supplies touch and layout evidence. Actual hardware, OS audio and professional certification remain unverified. |
