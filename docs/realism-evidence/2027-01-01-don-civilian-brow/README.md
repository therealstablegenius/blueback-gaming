# THE DON — original attached civilian eyebrows (reserve only)

January 1, 2027 CST. Exact parent `97b0761b66b7af4031cdfd210dbc86656bd903dc`, [#797](https://github.com/therealstablegenius/blueback-gaming/pull/797). Dedicated `the-don-production` remains `1c87fde006311308057cfebc6186f38cb372e8e6`. Main inspected at `0b0791649e497dce1f701a9b913b22928375fb3b`. This original fictional character improvement is strictly title-local. No geography, acquired model, texture, audio, map or asset expansion.

## Defect and isolated change

Previous native renderer's matched portrait from #797 showed two raised oval primitive eyebrows. Six expression/injury states confirmed excessive depth relative to the actual existing civilian scalp: 2,175 first-hit eyebrow samples more than .015 head-local units away from skin, maximum .07898. Replace only the two civilian brow meshes with original tapered five-row indexed strips using the existing Don front-triangle sampler; edges tucked into skin, shorter taper and modest arch original to the civilian. The original civilian color is retained; roughness .72→.88, metalness 0. Civilian non-morphing scalp's triangle positions are cached once; feature sampling, normals and bounds update only when its authored expression transform changes. Hero brows and partner legacy geometry unchanged; no other civilian mesh or transform changed.

| Per civilian / 6 poses | Exact parent | Candidate |
|---|---:|---:|
| Meshes | 2 | 2 |
| Brow vertices | 442 | 170 (-61.5%) |
| Brow triangles | 704 | 256 (-63.6%) |
| Rays sampled | 5,148 | 5,148 |
| Visible samples (> .0005 skin lift) | 2,490 | 1,455 |
| High-relief samples (> .015) | 2,175 | 0 |
| Skin profile misses | 0 | 0 |
| Maximum measured relief | .07898 | .00570 |
| Tested edge/centre contact vertices | not applicable to sphere | 180 |

All six candidate poses retain 242–245 visible samples, with edge embed .0018 and centre relief .00316–.00570. Units are head-local stylized units, not human anatomical measurements. Existing high/medium/mobile quality use identical original rig budgets; two mesh objects, no added texture bytes or collision and no new dependencies. Per-frame CPU cost of sampling/normals not measured; fewer vertices/triangles is not an FPS claim.

## Executed locally

- 117/156 remote fixture files verified by exact Git blob SHA; 39 absent prior browser scripts, no missing Node test or title asset. Shared Three r170 and input copies match pinned blobs. No changes to them.
- Negative control new tests 0/2; candidate 2/2, inherited hero brow cases 2/2. Full available title Node suites: 192/192 parent → 194/194 candidate. Existing hero/partner and civilian non-brow geometry/material/transform fingerprints unchanged across 363 paired animation states with 15 exact full fingerprints.
- All 32 narration file hashes match the dedicated branch; 29/29 original MP3 waveform/speech-envelope checks passed. 201 catalog cues await approved original recording per reconciliation audit. No new audio or claimed phoneme sync.
- Local Chromium launch failed, missing executable (exit 127). The newly scoped, read-only PR-only exact-head workflow requests paired real Chromium WebGL desktop and touch-emulation episode 7 interactions, original audio signal, survivor following, save/memory preservation, fixed-camera front/oblique screenshots and render budgets. All harness requests are constrained to loopback. Until current CI returns, browser/visual results are pending; previous #797 native run 53245054454 and prior #799 run 53250693613 passed independently, not this candidate.

## Current read-only protection

Current main's Universe manifest remains `24d6e66064967d93da08f8e8ffebeee7adb0f383` (60 registered doors; not necessarily distinct playable games), current route code `62d15661d39fcb756c95bfb179682bcd2225a79d`. Reviewed actual main floor/lobby routes plus character and AXIOM pipeline documentation; do not claim this title adopted the opt-in AXIOM renderer. No shared resource changed. Five live HTML routes returned HTTP 200, and KC 3D JS (152,400 bytes) exactly matched current main Git blob `e95f20eb0adda20410dd90ad291aec64fec1e292`. HTTP is not full boot or playability certification. Latest main monitor job reported success, but not proof of all browser checks; latest Azure action failed. Map worker remains disabled_manually. No rollback, main write, deployment, purchase, map expansion or release.

See [coverage](coverage.md), [asset provenance](asset-provenance.json) and the proof logs. **HOLD / DO NOT MERGE OR RELEASE.**
