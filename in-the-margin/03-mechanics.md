# IN THE MARGIN — 03 · Mechanics & Controls

## Controls

**Desktop:** WASD / arrows move · mouse drag looks · **Shift** run (stationary: brace;
on rappel: friction brake) · **E / LMB** grapple · **F** piton climb · **G** belay
rappel · **R** release rope · **V** paraglider · **T** time-warp · **Z** Surveyor's
Flare · **X** Updraft Pulse · **C** Adrenaline Surge · **TAB** skills matrix ·
**Space** jump / vault release / wall kick-off · **1/2/3** sector warp · **M** mute.
**Phone (touch):** left virtual joystick moves · drag looks · on-screen buttons:
RUN, CROUCH (brace), GRAPPLE (= E), PITON (= F), mute top-right. All controls are
reachable at phone width; the HUD wraps. (Keyboard-only systems — rappel, paraglider,
abilities — are desktop-first in Build 1 and labeled as such.)

## The Range Expedition — Mountains 1–3 (Howard's simulation stack)

One continuous climb across the Mandingo Range, south to north. The terrain is
Howard's deterministic ridged-multifractal field; each sector is a different
realistic-climbing problem:

### Sector 1 · Fouta Massif (Mountain 1)
Terraced sandstone plateaus and gorges under **Harmattan crosswind shear** — gusts
push you sideways; brace (stationary Shift / touch CROUCH) to cut it. Waterfalls
roar on the eastern flank (you'll hear them before you see them). Summit beacon at
the massif crest: capture it and Fouta is stamped in the Ledger.

### Sector 2 · Nimba Iron Ridge (Mountain 2)
Razor ironstone crest, **magnetic scree at μ = 0.22** — the lowest friction in the
range. Above **34°** the slope itself starts moving: scree sliding is in the physics,
not scripted. This is where the grapple (75 m), piton climbing, and rappel earn
their keep, and where Crag & Ironcraft Tier 2 (scree grip bonus) changes the math.

### Sector 3 · Loma Mansa Summit (Mountain 3)
The granite dome. **Hypoxic whiteout**: fog closes to ~18 m visibility, stamina
recovery is throttled by the sector's O₂ drain, storms build and lightning walks
the peak. The beacon pillar is your guide. Capture it at 1,945 m and the third
stamp lands in the margin.

### Vertical & Air Systems (all sectors)
- **Grapple:** raycast anchor up to 75 m (95 m at Crag Tier 3) onto ecosystem
  colliders or terrain; catenary rope with real sag; reel-in costs stamina;
  release preserves momentum (Space = vault release).
- **Piton climbing:** F near a face drives a piton (synthesized strike + ring);
  W/S climb, A/D shimmy; stamina drains; zero stamina = you come off the wall.
- **Ledge mantle:** top out on basalt columns and hoodoo caprock.
- **Belay rappel:** G plants a stake; S feeds up to 120 m of rope, W jumars up,
  Shift is the friction brake, Space kicks off the wall; wind swings the pendulum;
  the tether is a true radial constraint; safe ground auto-detaches.
- **Paraglider (FLY):** V deploys. Airspeed/sink polar curve, bank steering,
  orographic ridge lift off windward slopes, five thermal columns over the basins.
  The HUD VARIO readout is the live climb rate. Touchdown auto-stows; while
  deployed, ground/climb/rappel physics stand down.
- **Skills:** four disciplines earn XP from real play; tiers change the physics
  (grip, range, lift, wind resistance, hypoxia) and unlock Flare (Z), Updraft
  Pulse (X), and Adrenaline Surge (C). TAB opens the kit matrix.

### The Danger Layer & the Waters (low routes)
- **Jungle serpents (Howard's danger layer):** 14 giant African Rock Pythons
  (11.5–16.3 m, 42 articulated spine segments, scale/saddle-blotch shader with
  sun glint, flicking forked tongues) patrol the gallery-forest ravines. Inside
  **24 m** they turn and lunge; inside **3.2 m** they knock you back and drain
  stamina — the constriction threat. 10 Emerald Tree Boas coil in the canopy,
  heads tracking you. Serpents are the **ravine threat**, complementing the
  peaks' environmental hazards (wind, scree, whiteout): the low routes are
  faster and more dangerous; the high routes are slower and exposed.
- **Watershed & swim:** three tributaries (Fouta Creek, Nimba Torrent, Loma Run)
  drain into the main gorge river with whitewater shaders and plunge pools.
  **Swimming is real physics**: buoyancy + downstream drag push you toward the
  river — crossing a tributary is a traversal choice with a current cost, not a
  wade. Fauna: hippo pod (threat-yawn inside 18 m, shove inside 4.5 m), leopards
  (stalk/flee), mandrill troop, bongos, turaco/hornbill flocks, softshell
  turtles that slide into the water as you approach.
- *Referenced but not received:* Howard's intro text mentions crocodiles,
  silverbacks, and elephants as existing — they are **not** in any module
  received so far and are not in this build.

### Summit = Beacon Capture
There is no "reach the top" trigger separate from the beacons: Howard's beacon
system *is* the summit event. Capture radius + altitude window, chime, SYNCED pip
on the compass — and the game stamps the peak into the Ledger margin.

## The 9th Mountain — Gate & Finale
- In the Library, the 9th card is **SEALED**. Selecting it summons **Howard the Afro
  Guru** (stylized robed figure, canvas-drawn) who turns you back: *"The margin is not
  yet yours to write in."*
- With all 8 mountains climbed, the seal breaks and the card opens the **Ledger page**:
  type your name in the margin beside your soul, write your plea — why you should be
  spared — and seal it. The entry is saved; your soul stays in the Ledger; you may leave.
- **Build 1 testing:** a clearly-labeled "DEV/TEST — open the Ledger page" button sits
  under the mission board so the finale can be tested before Mountains 2–8 exist.
  The normal path respects the lock; the test path is labeled as a test path in-game.

## Difficulty & Fairness
Realistic numbers, forgiving outcomes: stamina and grip can stop you, slow you, and
drop you onto your rope — they cannot kill the run. Every hazard is telegraphed in the
HUD (gust warning, grip bar, rope status, weather state). The design rule: the mountain
is hard; it is never cheap.
