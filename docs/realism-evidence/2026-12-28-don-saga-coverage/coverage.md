# Blueback realism rotation — Don saga source qualification

2026-12-28 CST. **RESERVE / AUDIT ONLY — DO NOT MERGE OR DEPLOY.** Parent: `reserve/don-cuban-smoke-saga-20261228` at `7e0342c609dfb5aec25954746b663da9b797da63`. Current inspected main pinned at `2bdb50124eb4a26c51cd328601f798455ee346fe`, original `the-don-production` at `1c87fde006311308057cfebc6186f38cb372e8e6`. No game, renderer, assets, maps, audio, payments, account, curriculum, workflow, gallery or route modification. No new licensed asset or external aerospace code acquired.

## Verified portfolio inventory delta
The [previous reserve rotation](https://github.com/therealstablegenius/blueback-gaming/blob/2ca0270a4606e5b6372d89841e4ccc09bac3591f/docs/realism-evidence/2026-12-28-don-weathered-rock/coverage.md) had not confirmed source implementation of seven saga titles. This pass reads all nine pinned config blobs and verifies the reserve commit includes all nine entry pages, shared runtime, CSS and QA harness. Main includes the saga index and the first two campaign entry points/configs; the two config blob SHAs and shared engine blob SHA `07e0790bd77272a25084ae7abff46059d9c2bc24` match the reserve versions. Main saga index explicitly labels chapters 3–9 in reserve. This is source and prior CI evidence, not a new live playability check or deployment claim. All nine are now in the rotating ledger, separately from Warrior in the Garden. Main universe registry has 60 door entries, including indexes/components, not 60 independent playable games. Hell's Half Acre main entry and 23 source sequences separately confirmed; no play retest. Other portfolio candidates and unresolved Stratusphere/Heavell entries retain the preceding rotation's status.

## Executed independent source geometry audit
Parsed exact pinned JSON configs, reproduced the engine's 17×17 tile carving rule (bounded outer wall; original path widths and optional branches), and compared exact binary occupancy signatures. Four-neighbor BFS between each ordered goal center checks connectivity in integer tile space; it is not a continuous collision, speed, physical environment, or real-world route check.

| Chapter | Slug | Sequences | Unique occupancy maps | Goals | Distinct modes | Open cells range | Ordered route length range (cells) | Escort sequences | Source scope |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---|
| 1 | cuban-smoke | 13 | 13 | 27 | 10 | 60–127 | 17–29 | 1 | main source also present |
| 2 | truth-after-cuba | 13 | 13 | 29 | 8 | 63–119 | 18–31 | 1 | main source also present |
| 3 | river-of-glass | 13 | 13 | 26 | 9 | 63–123 | 18–26 | 2 | reserve only |
| 4 | echoes-of-sand | 13 | 13 | 27 | 8 | 24–113 | 18–31 | 0 | reserve only |
| 5 | abyssal-cipher | 13 | 13 | 27 | 10 | 23–125 | 20–35 | 1 | reserve only |
| 6 | whiteout-protocol | 13 | 13 | 28 | 8 | 66–122 | 19–31 | 2 | reserve only |
| 7 | nine-chairs | 13 | 13 | 28 | 7 | 69–126 | 20–37 | 1 | reserve only |
| 8 | garden-under-glass | 13 | 13 | 27 | 10 | 24–118 | 18–28 | 1 | reserve only |
| 9 | legacy-of-truth | 13 | 13 | 27 | 10 | 60–153 | 17–26 | 1 | reserve only |

- 117/117 distinct route IDs, titles, procedural sound seeds and exact occupancy maps.
- 246/246 ordered goal legs connected; 234/234 decorative prop centers in open cells, 14 crouch-required goals. These metrics exclude actual animated navigation, contact, collision clearance, and objective interaction timing.
- Global 13 interaction modes: sneak 7, listen 12, decode 17, interview 11, repair 16, wade 4, search 12, escort 10, chase 1, decision 9, race 5, swim 6, balance 7. Distinct map signatures and cue seeds do not mean unique game mechanics, independent full 3D worlds or cinematic recorded narration. These are first-person Canvas 2D raycast prototypes with device TTS and procedural nonmusical sound; the engine is not the opt-in AXIOM Three r170 renderer.
- **Highest-priority verified character realism gap for this saga:** all 10 escort sequences use the player's speed cap (1.9 tile units/s) and balance requirement, but no persistent moving companion entity. In pinned `engine.js`, `enter` initializes a player and optional pursuer only, `step` updates player motion and pursuer, and `render` draws static props/current goal markers and optional pursuer. Goal icons are not independent NPCs. Thus escorted subjects do not actually remain beside the player or navigate corridors. Two escort scenes are in the first two main-source games; eight in remaining reserve campaigns. Proposed follow-up: coordinate with saga owner and use a child reserve candidate limited to one fictional witness scene, with explicit position, collision radius, path-following, visible pause/catch-up, consent-preserving interaction and no alteration of unrelated scenes. Compare consistent-camera sprite contact and measure separation, obstacle clearance, gait/foot contact, and deterministic checkpoint/reset behavior; pair desktop and real emulated pointer-touch controls. Do not treat this audit as a fix.

## Existing CI checked read-only
[Exact reserve commit push workflow run 52314246536](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52314246536): completed successfully; job 161792286834 confirms Node logic test and Python Playwright smoke steps successful. The examined tests exercise all nine campaigns and their 13 scenes through an audit drive interface, on a 390×844 mobile browser viewport with voice disabled/reduced motion enabled, checking objective progression, seeded sound guide and running Web Audio state. This is earlier CI evidence, not executed again in this pass, not physical touch hardware, audible recording validation, identical-camera before/after evidence, or measured frame time. The execution environment failed initialization this pass, so no new Node/full repo build, desktop/touch browser, GPU or audio playback checks could run. No game changes were made in consequence.

## Exact source pins
All config paths relative to `public/the-don-saga`.
- `cuban-smoke/config.js`: `81d5c17e50d9bce2b87e8f1ea27a941fa9635c6c`
- `truth-after-cuba/config.js`: `253f5bd0285040ec5dcee7a0acb0cc8a2bc98865`
- `river-of-glass/config.js`: `0bc3d07fb7c8cc6d38335f4dc22b92120fab2411`
- `echoes-of-sand/config.js`: `dfb625d096b4cf3717afb8401b41635a69f7111c`
- `abyssal-cipher/config.js`: `cb8f98d72e768a40a21bb37288b9c78ad2078e39`
- `whiteout-protocol/config.js`: `78541eaf4127aa6e153d6dd2c3eac6cd218e3d4b`
- `nine-chairs/config.js`: `003f9c1163b4f043ca99b1793bd7ab07c4d98a46`
- `garden-under-glass/config.js`: `32615f3a023cb2341328f9dd3d01a35a6f9ae9af`
- `legacy-of-truth/config.js`: `66fbfabfa10f4844670f42b8cec0b0bfaf7a4f46`

## Reproduce independent occupancy checks
Run from a local checkout of the pinned saga parent. This JS reproduces the scoped source-only calculation; the current pass executed equivalent JS on the fetched contents (not a local Node process).

```js
import fs from 'node:fs';
const root='public/the-don-saga', N=17;
const slugs=['cuban-smoke','truth-after-cuba','river-of-glass','echoes-of-sand','abyssal-cipher','whiteout-protocol','nine-chairs','garden-under-glass','legacy-of-truth'];
function grid(s){
 const g=Array.from({length:N},()=>Array(N).fill(1));
 function clear(x,y,w){for(let j=y-w;j<=y+w;j++)for(let i=x-w;i<=x+w;i++)if(i>0&&j>0&&i<N-1&&j<N-1)g[j][i]=0}
 function carve(path,w){for(let k=0;k<path.length;k++){let [x,y]=path[k];clear(x,y,w);if(k){let [a,b]=path[k-1];while(a!==x||b!==y){a+=Math.sign(x-a);b+=Math.sign(y-b);clear(a,b,w)}}}}
 carve(s.path,s.width);if(s.branch)carve(s.branch,1);return g;
}
function distance(g,a,b){
 const q=[[a[0],a[1],0]],seen=new Set([a.slice(0,2).join(',')]);
 for(let k=0;k<q.length;k++){const [x,y,d]=q[k];if(x===b[0]&&y===b[1])return d;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const i=x+dx,j=y+dy,key=i+','+j;if(g[j]?.[i]===0&&!seen.has(key)){seen.add(key);q.push([i,j,d+1])}}}
 return Infinity;
}
let maps=new Set(),ids=new Set(),titles=new Set(),seeds=new Set(),goals=0,props=0,failed=0;
for(const slug of slugs){
 const c=JSON.parse(fs.readFileSync(root+'/'+slug+'/config.js','utf8').trim().replace(/^window\.DON_GAME=/,'').replace(/;$/,''));
 for(let i=0;i<c.data.length;i++){
  const s=c.data[i],g=grid(s);maps.add(g.map(r=>r.join('')).join(''));ids.add(s.route_id);titles.add(c.source[i].title);seeds.add(c.source[i].sound.seed);
  let prev=s.path[0];for(const goal of s.goals){goals++;if(!Number.isFinite(distance(g,prev,goal)))failed++;prev=goal}
  for(const p of s.props){props++;if(g[p[1]]?.[p[0]]!==0)failed++}
 }
}
console.log({maps:maps.size,ids:ids.size,titles:titles.size,seeds:seeds.size,goals,props,failed});
// expected: maps 117, ids 117, titles 117, seeds 117, goals 246, props 234, failed 0
```

## Coordination and release gate
The original dedicated DON remains untouched; [audio PR #105](https://github.com/therealstablegenius/blueback-gaming/pull/105) still at `b29972b48883e69d31aa88e2a543b91ae6cc2338`, 29 speech MP3 paths plus a separate score asset, no newly approved recording. Existing installed 29/230, 201 remain. The [weathered rock child #389](https://github.com/therealstablegenius/blueback-gaming/pull/389) remains browser-blocked and unmerged. Previous EKG #383, Prison #380, Mystery Reels #376, Kepler #374, Holler #370, Estates #367 continue independently. No new external software, source, texture, model, reference or music imported; existing AXIOM 7-asset / three-tier manifest inspected, adoption remains opt-in.

Workflow safety: the prior [Kepler #374 audit](https://github.com/therealstablegenius/blueback-gaming/pull/374) checked all 24 workflow sources at main `992dfea289b87ef71f1d5c8d1f72a3321579e101`; GitHub comparison to inspected main is 8 commits/61 changed files with no workflow changes. Comparison to the pinned saga parent is 6 commits/84 changed files with only added `.github/workflows/don-saga-reserve.yml`, which explicitly triggers only on the exact saga parent branch or dispatch, and has test-only jobs. This audit child branch is not that branch, not main or azure-*, and touches documentation only. No workflow manually initiated and no production activity authorized. Preserve reserve-only status. Next: restore browser workspace, coordinate one new saga escort candidate or finish #389 playable evidence; continue approved original Don narration priority and portfolio rotation.
