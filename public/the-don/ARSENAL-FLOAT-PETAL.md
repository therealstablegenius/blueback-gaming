# Float Petal — original rescue equipment promoted to playable utility

## December 26, 2026 — feature-branch milestone

The original orange-and-amber petal-shaped rescue buoy is now an equipable
fictional escort-group beacon in THE DON. It uses the existing locker,
loadout preference, campaign utility action, HUD, simulation clock and
original animated PBR model. It does not import assets, connect to a
camera/network, expose coordinates, alter survivor AI or add any real rescue
procedure. This is an abstract information-only arcade utility, not a
physical water-rescue simulation.

| Contract | Value |
| --- | --- |
| Catalog identity | `float`, Rescue, playable utility |
| Roles | The Don and coalition ally |
| Eligible episodes | 1, 4 and 7 (rescue/escort) |
| Charges per attempt | 2 |
| Active duration / recharge | 8 / 16 simulation seconds |
| Group separation | More than 6 fictional arena units from player |
| Ready state | At least one already-contacted, following survivor |
| Live readout | Following count, separated count or group-together status, safe arrivals/total |
| No spend | Wrong chapter, no active escort, all safe, player down, cooldown, exhausted or inactive |
| Input | Existing V / utility button / Blueback standard-pad utility contract |

The other six chapters remain selectable and playable; the utility can be
equipped in either role but is explicitly unavailable during a non-survivor
mission. It cannot contact or secure survivors, award bonus points, heal,
change mission progress, or reveal waiting survivor locations. After the
eight-second effect expires, its readout clears until the next charge can
be activated. A pause freezes the simulation clock.

## Asset and performance

The existing `float` model in `arsenal-models.js` is unchanged: orange
petal-buoy silhouette, PBR materials and animated beacon with synchronized
near/far pose. Native geometry measurements: 1,224 detailed triangles and
320 reduced triangles (73.9% fewer in the reduced tier). No new geometry,
textures, audio, model downloads, render loops, or graphics contexts.
The active HUD only counts the existing bounded civilian list. Catalog
remains 58 inspectable entries: 33 vehicles, 18 playable utilities,
2 standard-issue items and 5 inspection-only prototypes.

## Verification

- Pre-change: all 184 scoped Node test groups passed.
- Post-change: all 188 scoped Node test groups passed (four new groups).
- Verified both role contexts in all nine chapters: six eligible role/chapter
  combinations and twelve explicitly gated combinations; the real interaction
  function, simulation step, actor state, bounded charges, pause/expiry,
  native PBR model budgets and animated LOD poses.
- The actual arsenal UI handlers were exercised through their existing
  DOM-contract fixture; the new readout, action and accessibility labels
  agree with the activation rule. Existing campaign/mobility/control, preview
  and catalog regressions still pass.
- Tests used Node 24 and the existing pinned Three.js 0.170.0 from the
  local npm cache at its isolated fixture path. No dependency files changed.
- Added a loopback-only keyboard, touch, simulated-gamepad and ineligible
  chapter browser test; new/updated Python scripts compile. Playwright could
  not launch: its Chromium headless executable was missing and the system
  Chromium wrapper's executable was also missing. Consequently real WebGL,
  responsive layout, gamepad and phone checks, FPS and GPU times are not
  claimed. These are release-gate requirements.

## Integration boundaries

Inspected main, production and arsenal heads before development:
main `328bd0c99f74f2af645b2398b2fe8f80528cdeb6`; production
`3c733e5f91278e55f8f64594b7575380b902d237`; arsenal
`2ee119d962033f1127ad15e98f1b81a8919c5ae0`.
At that point arsenal was 85 commits ahead and 33 behind production.
This change stays on the existing arsenal feature lineage and modifies
catalog/runtime UI and related tests only; no production reconciliation,
character/facial/dialogue files, shared dependency, unrelated game,
payments or deployment changes. Coordinate a controlled integration with
the realism worker before release, then run browser and controller gates
on the integrated build.
