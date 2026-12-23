# IN THE MARGIN — 07 · Build 2 Spec: The Living World

**Status: PLANNED — NOT STARTED.** Design only. No Build 2 code exists.
**Date:** 2026-12-23 · **Directives:** Howard Rice, 2026-12-23 (six directives, quoted per section)
**Depends on:** Build 1 (see BUILD-REPORT.md) and Howard's run approval for the supplied
stack — Build 2 systems sit on top of the expedition loop, so nothing in this spec can be
playtested until the Build 1 stack is allowed to run.

Build 1 made the range *climbable*. Build 2 makes it *inhabited, alive, explorable, and
worth living in* — Howard's words: "I'm going to be living here a lot. I need things to
explore." Every system below is specced against what Build 1 already has: Howard's twelve
supplied modules, the three persistence stores, the weather clock, the foley engine, and
the Library hub. A reuse-vs-new-code map closes the document (§8).

---

## 1. Five Thousand Inhabitants — the "Semi-Soul" Population

> Howard: *"Add 5000 sentient players with semi soul"*

### 1.1 What "semi-soul" means — mechanically, and only mechanically

**Honesty rule (Howard's own Truth Ave precedent):** these inhabitants are **not**
sentient, and the game, the docs, and the marketing never claim they are. "Semi-soul" is
Howard's name for a specific, buildable thing, defined here so the word never drifts:

A **semi-soul** is a persistent, individual *record of a person* that the world keeps
whether or not the player is looking:

1. **Identity** — a generated, stable person: name, home village and peak, family links
   to other inhabitants, a role (see §1.3), an age band, a temperament profile.
2. **A life that runs without the player** — a lightweight state simulation advances
   every inhabitant's day (where they are, what they're doing, their needs) on a slow
   tick, whether the player is near, far, or has the game closed (catch-up on load).
3. **Memory** — each inhabitant keeps a durable per-person memory of the player:
   deeds witnessed, gifts given or refused, summits the player has stamped, past
   conversations. Memory changes how they greet and help the player.
4. **A voice when woken** — an inhabitant near the player (or spoken to) *wakes* into
   the full interactive tier: a visible figure with a routine, reactions, and dialogue
   assembled from their identity + memory + current state. Asleep, they cost almost
   nothing; awake, they feel like someone.

That is the whole claim: **identity + ongoing life + memory + a voice when woken.**
Nothing in the design requires or pretends to inner experience. In-game, the Library
frames it in Howard's lore terms — *the Ledger holds every soul in the range; a
semi-soul is a name the Ledger is still writing* — which is story, and is labeled
as story wherever the mechanics are described.

### 1.2 The three tiers (this is the performance budget)

| Tier | Who | What runs | Rate |
|---|---|---|---|
| **Tier 0 — Ledger tier (all 5,000)** | Everyone, always | State record only: location (village/route node), activity, need levels, memory log. No mesh, no per-frame work. | Simulation tick: each inhabitant advances once per **2 game-minutes**, staggered — ~42 updates/sec average, batched. Full catch-up pass on save load, capped and chunked. |
| **Tier 1 — Present tier (~40–80)** | Inhabitants in the player's current area (village, trail segment, landmark) | Instanced low-poly figures on terrain, walking their routine between nodes, simple reactions (greet, flee wildlife, gather at events). Reuses the ecosystem's instancing pattern and the wildlife modules' proximity-update pattern. | Per-frame transform updates for the active set only; membership changes on area transitions, not per frame. |
| **Tier 2 — Awake tier (≤ 8 at once)** | Inhabitants the player engages (talk range / interact key) | Full dialogue: greeting by memory state, role services (guide, trader of supplies, lore-keeper), quest hooks, deed reactions. Conversation writes back into that inhabitant's memory record. | On-wake only. Hard cap 8 concurrent; nearest-first. |

**Frame budget rule:** Tier 0 never touches the render loop. Tier 1 is one instanced
draw call plus transform writes for ≤ 80 figures. Tier 2 is event-driven. The
expedition's existing per-frame cost (terrain, ecosystem, wildlife, serpents,
watershed) is unchanged; the population adds a bounded, capped increment — and the
tick is pausable under load (the sim degrades to slower ticks before the frame rate
is allowed to suffer; the HUD clock stays authoritative).

### 1.3 Population data model

Generated deterministically at first save creation (seeded, same discipline as the
terrain field — the same world every visit, no server):

```
Inhabitant {
  id, name, familyId, homeVillageId, homePeak (1–9),
  role: elder | keeper (lore) | guide | fisher | farmer | herder | smith |
        ferryman | child | pilgrim | mansion-staff (see §6),
  ageBand, temperament { courage, generosity, curiosity, piety }  // 0–1 each
  state { nodeId | route, activity, energy, hunger, spirit }     // Tier-0 sim
  memory {
    metPlayer: bool, playerDeedsSeen: [peak stamps, rescues, gifts],
    favor: -100..100, conversations: [ {day, topicTags, outcome} ],
    lastMetDay
  }
}
```

- **Distribution:** 9 villages/settlements — one in each peak's foothills/valley
  system, sized by terrain habitability (water access from the watershed module's
  tributaries and river, slope from the terrain field). The three charted peaks'
  villages are the largest; villages 4–8 exist as places even before their peak
  expeditions are charted; the 9th settlement is the Mansion household (§6).
  Indicative split: ~700 / 650 / 600 in the Fouta, Nimba, Loma valleys; ~450–550
  in each of villages 4–8; ~50 staff and household on Mount Mandingo. Total 5,000.
- **Routines:** each role has a daily schedule keyed to the weather module's 24 h
  clock (dawn: fields/shore; midday: shade/market; dusk: home; night: sleep).
  Tier 0 advances inhabitants along node graphs (home ↔ work ↔ gathering place);
  Tier 1 renders the ones in the player's area following the same nodes.
- **Deeds & favor:** the sim listens to game events that already exist — beacon
  captures (Ledger stamps), serpent/hippo encounters survived, rescues (a new
  event: guiding a Tier-1 inhabitant out of a hazard zone), gifts of gathered
  supplies (§3 landscaping yields harvestables). Witnessed deeds raise favor with
  witnesses and, by word-of-mouth on the tick, a diluted amount village-wide.
  High-favor inhabitants offer real help: route hints, stamina food, storm warnings
  (they read the weather module's state a beat before the HUD does).
- **Persistence:** a **fourth store**, distinct and labeled like the others:
  `inTheMargin.population.v1` (game code) — identities + state + memory for all
  5,000, stored compactly (typed arrays / packed records, not 5,000 loose objects;
  target < 4 MB). The three Build 1 stores are untouched. A population record is
  *data about fictional inhabitants* — no real person's data is ever in it.

### 1.4 What inhabitants are NOT

- Not multiplayer. "Players" in Howard's directive is read as *inhabitants of the
  world*; there is no networking in this spec, and none is implied.
- Not an LLM-per-NPC system. Dialogue is authored templates + identity/memory/state
  substitution — honest, offline, free to run, and consistent with the game's
  no-server architecture. (If Howard later wants a cloud-conversation tier, that is
  a separate decision with its own gates — the Ezmerelda cloud-seat precedent —
  and is **out of scope** here.)

---

## 2. Life in the Jungle — Ambient Life Systems

> Howard: *"Give things life into jungle"*

Build 1's fauna *react to the player*. Build 2 makes them *live when the player
isn't the point*: routines, a food chain, a sound ecology, and plants that grow.

### 2.1 Day/night animal routines (rides the weather clock)

The weather module already returns a 24 h clock and drives the sun. Each existing
species gets a daily activity curve keyed to it:

| Species (source) | Dawn | Day | Dusk | Night |
|---|---|---|---|---|
| Crowned Eagles (wildlife) | First thermals, low soaring | High soaring on the 5 thermal columns | Return toward ridge roosts | Roosting, still |
| Klipspringers (wildlife) | Grazing on open rock | Shade near boulders, alert | Grazing | Bedded in pairs |
| Rock Pythons (serpents) | Basking on ravine rock | Shade/coil in gallery forest | **Hunting** — patrol speed up, lunge range up | Hunting early, then still |
| Emerald Tree Boas (serpents) | Coiled, heads track | Coiled | Descend a branch tier | Active in canopy |
| Hippos (watershed) | Return to pools | Submerged, threat-yawn rules unchanged | **Leave the water to graze** the banks | Grazing ashore |
| Leopards (watershed) | Stalk ends, retreat to outcrops | Sleeping in basalt shade (findable!) | **Stalk begins** | Hunting the thickets |
| Mandrill troop (watershed) | Foraging file-out | Foraging clusters | File back to sleeping trees | Sleeping trees, quiet |
| Bongos (watershed) | Browsing thickets | Deep shade, still | Browsing | Browsing, wary |
| Turacos/hornbills (watershed) | Chorus — flock calls + flight | Canopy feeding hops | Chorus again | Roosting |
| Softshell turtles (watershed) | Bask on sandbars | Slide-in rule unchanged | Bask | In the water |

Implementation: one `activityCurve(species, hour)` lookup feeding the existing
modules' update loops as speed/visibility/behavior multipliers — the modules'
proximity AI stays exactly as Howard wrote it; routines bias *where and whether*
animals are active, never rewrite their behavior code.

### 2.2 Food chain — species interact with each other

New thin layer (`range-foodchain.js`, game code) that reads positions the existing
modules already maintain and applies cross-species rules — no module internals change:

- **Pythons hunt:** a python whose patrol crosses a klipspringer or mandrill cluster
  turns toward it (same turn-toward logic it uses for the player, weaker gain);
  prey scatter with their existing flee behavior. Kills are *implied, not gore*: a
  python that catches prey coils and rests (digest state, slow, for an hour of game
  time) and the prey count locally respawns at dawn at the population edge.
- **Leopards hunt bongos and mandrills** on their dusk/night stalk; prey species'
  existing flight responses do the rest. A leopard that has "fed" retreats to its
  outcrop for the day — which is *why* the daytime sleeper is findable (§2.1).
- **Eagles stoop:** occasionally an eagle leaves its thermal and stoops at a
  klipspringer on open rock; success or miss, it climbs back to the column.
- **Hippos clear the pools:** their presence suppresses turtle basking on the same
  stretch (turtles pick the far bank) — a visible, readable piece of ecology.
- **Inhabitants react too (§1):** Tier-1 villagers flee predators toward homes,
  gather for a python sighting, and elders' favor rises if the player drives a
  predator off — the food chain feeds the semi-soul memory system.

Balance rule (from 03-mechanics): the world is alive, never cheap. Predation targets
wildlife and atmosphere; the player's hazard rules from Build 1 are unchanged.

### 2.3 Sound ecology (rides the foley engine)

Howard's audio engine is synthesized buses driven by world state. Build 2 adds a
**biophony bus** on the same pattern (game code, `audio.js` house engine extended —
not a change to Howard's module): dawn/dusk bird chorus density from turaco flock
state, insect bed by temperature/altitude, frog ticks near plunge pools at night,
distant troop calls when the mandrills move. Every layer is a filtered-noise /
oscillator recipe like the existing whispers and wind — no audio files, mute
still gates everything, and the paranormal whisper layer stays on top at altitude:
*the higher you climb, the more the living sounds fall away and the Ledger's sounds
remain.* That gradient is the game's signature audio idea, stated here so it
survives implementation.

### 2.4 Plants that grow

- **Growth states:** gallery-forest undergrowth, orchard trees (§3), and garden
  terraces carry a growth value advanced on the Tier-0 tick (slow — visible across
  visits, not minutes): sapling → mature → fruiting, keyed to the weather module's
  season-less but storm-aware cycle (storms knock fruit down; the next dawn finds
  it on the ground, harvestable).
- **Regrowth:** harvested or storm-stripped plants regrow; trampled grass near
  paths stays worn (the landscaping in §3 literally emerges from use).
- All plant state folds into the population store's world section (same tick,
  same store discipline).

---

## 3. Open World & Full Landscaping

> Howard: *"I want open Mario's and full landscaping"*

**⚠ Interpretation flag:** "Mario's" is read as **open-world** — a free-roam world
with no corridor gating (the famous open-world plumber's modern adventures are the
obvious namesake) — **not** as any Nintendo content, character, or asset, none of
which will ever be used. If Howard meant something else, this section is the one to
correct; the landscaping half stands either way.

### 3.1 Open-world rule

- The range is **one continuous world** (it already is — one terrain field, one
  expedition). Build 2 removes remaining soft gating: any peak may be *attempted*
  in any order, any valley entered, any river swum, from the first minute.
- **The single hard gate in the game stays the 9th-mountain rule** — it is the
  story, not a corridor: Mount Mandingo's Ledger finale (and the Mansion, §6)
  opens only after 8 summits are stamped. Everything else is the player's choice
  of risk: an unstamped player on Loma's dome in a whiteout faces the real
  hypoxia math — the mountain is the gatekeeper, honestly, through physics
  Howard already supplied.
- Villages, landmarks, and explorables (§4) are discoverable in any order; the
  Library mission board remains the *record*, not a quest-lock.

### 3.2 The landscaping pass

Terrain dressing as *built places*, all placed against the terrain field and the
ecosystem's collider system (new placements register colliders the same way
baobabs and hoodoos do):

- **Trails:** a marked path network — foothill paths linking the 9 villages,
  switchback trails partway up each charted peak (they end where the climbing
  begins; the mountain is still climbed, not walked), riverside paths along the
  gorge. Worn-earth ribbons following terrain height, stone edging in villages.
- **Bridges:** rope-and-plank bridges over the three tributaries at village
  crossings and one stone bridge over the gorge river — real alternatives to the
  swim, with the current still audible below. Colliders make them walkable;
  the paraglider and grapple ignore them (you can still cross your own way).
- **Terraced gardens:** stepped terraces on the Fouta foothills (its sector is
  already terraced sandstone — the gardens make it inhabited), planted rows
  running the §2.4 growth system; villagers work them on their routines (§1.3).
- **Orchards & groves:** baobab groves formalized near villages (the ecosystem
  already places baobabs; Build 2 clusters a named grove per village), fruit
  orchards on the terraces, a bamboo stand in the Nimba foothills.
- **Clearings & gathering places:** a flat gathering circle with a fire pit per
  village (Tier-1 inhabitants gather at dusk — the social center of the sim),
  a market clearing in the three large villages (role-based stalls: smith,
  fisher, farmer — the Tier-2 services live here).
- **Named landmarks:** every bridge, grove, terrace, and clearing gets a Ledger
  name in the Liberian/West-African naming register of the range (e.g., *Kpelle
  Crossing*, *The Nine Benches*, *Grandmother Baobab*) — names are Howard's to
  approve or rename, working names until he does. Landmarks register on the
  topo minimap (extending the spec-built minimap) as they are discovered (§4).

### 3.3 The nine base villages — one at the foot of every mountain

> Howard: *"A village at the base of each of the nine mountains"* (2026-12-23)

§1.3 specced nine settlements for the population; this section makes them *places
the player uses*. Every peak — including the uncharted 4–8 and Mount Mandingo
itself — has a base village in its foothills with the same three services and its
own local character:

- **The supply storehouse:** before each climb, the player stocks **food**
  (stamina restoration on the mountain), **rope** (grapple/rappel consumable
  stock), **pitons** (replenishes the piton count the skills module caps and
  upgrades), and **medicine** (recovers hazard drains — constriction, hypoxia
  after-effects, falls arrested by rope). Stock is bought with gathered/traded
  goods and village favor (§1.3) — **no real money, no premium currency, ever**
  (standing hard rule). The storehouse is where the skills/inventory systems
  meet the world: what you carry up is a decision, and each village's stock
  reflects its peak (Fouta sells wind gear and terrace food; Nimba's smith
  village is the piton source; Loma's village stocks medicine and O₂ herbs).
- **Lodging & rest:** a rest house per village — sleep to a chosen hour (the
  weather clock advances honestly), restore stamina, and save (a lesser anchor
  than the Mansion save, §6.4: position + clock, in the village).
- **Local character:** each village has a head elder, a keeper of its lore stone,
  and one distinguishing trade or custom tied to its peak's sector challenge —
  the village teaches the mountain before the mountain teaches the player
  (a quiet on-ramp for §5's education layer). Placeholder names follow the
  range's naming register — e.g., *Bassa Foothold* (Fouta), *Ironroot* (Nimba),
  *Mansa's Rest* (Loma), *Cloudgate* (Mount Mandingo) — **all working names,
  Howard's to approve or replace**, same rule as the peak names and landmarks.
- Villages are Tier-1 population centers (§1.2): the gathering circle, market
  stalls, and routines in §1.3/§3.2 are these villages' daily life.

### 3.4 The Nightclub — the range's social heart

> Howard: *"A nightclub — it should always be socked"* (2026-12-23)

**⚠ Interpretation flag:** "socked" is read as **always stocked and packed —
lively every night**, a venue that never sits empty. (If Howard meant something
else — e.g., a name, *The Sock* — this section is easy to rename; the design
stands.) 

- **Where:** the main base village (Fouta's *Bassa Foothold*, the largest
  settlement and the expedition's natural start) — with a standing note that
  Howard may relocate it to the Mansion (§6) instead; the spec is written so
  either site works. Fouta is the default because a club belongs where the
  people are, and §1's population is densest there.
- **When:** open at **night on the weather module's clock** (doors at dusk,
  peak crowd after dark, last dance before dawn). Closed-by-day it's visibly a
  hall being readied — stools up, keeper sweeping — so the place lives on the
  same daily rhythm as everything else in §2.
- **Who:** the semi-soul population at leisure — Tier-1 crowd routines
  (arrive from home nodes, dance-floor clusters, wallflowers by temperament,
  couples, the elder who disapproves and comes anyway). Tier-2 awake at the
  bar and tables: this is the easiest place in the game to *meet* inhabitants,
  and meetings here write memory/favor like anywhere (§1.3) — plus one thing
  nowhere else does: **news.** Inhabitants recount range events (a python near
  Ironroot, a storm coming Thursday) — the food-chain and weather systems
  surfaced as gossip, which is how a living world tells you what it knows.
- **What it is not:** no gambling, no wagering, no adult content — a music-and-
  dancing social hub in a story game, under the same play-credits ethos as
  everything Howard builds. The club's music runs on §5.4's player.

---

## 4. Things to Explore

> Howard: *"I'm going to be living here a lot"* · *"I need things to explore"*

A world someone lives in needs *discovery density*: something found every few
minutes of wandering, most of it optional, all of it recorded.

### 4.1 Explorable types (target counts for the full range)

| Type | Count | What it is |
|---|---|---|
| **Ruins** | 9 | A ruined predecessor settlement per peak's valley — broken walls, a fallen gate, one lore stone each. The range was inhabited before the Ledger; the ruins ask by whom. |
| **Caves** | 12+ | Terrain-mouth cave interiors (short, hand-built shells): bat roosts (biophony), cave pools, two with python dens, one per peak region with a vista shaft of light. |
| **Hidden plunge pools** | 8 | Off-trail pools under falls beyond the three known tributaries — swimmable (§ watershed physics), some with turtle sandbars, one behind a waterfall you swim *through*. |
| **Lore stones** | 27 | Carved standing stones; reading one adds a Ledger lore entry (§5.3) — range history, Ma'at principles, the Guru's story, in Howard's voice register. |
| **Vista points** | 18 | Marked-by-discovery high places (caprock, hoodoo tops, ridge saddles): reaching one logs it, frames the view, and reveals nearby landmark names on the minimap. |
| **Species encounters** | per §5 | Every catalog species has at least one *reliable* wild place (the leopard's day outcrop, the hippos' grazing bank at dusk) — discovery through the §2 routines, not spawn luck. |

### 4.2 The Exploration Journal

- A **fifth store**, `inTheMargin.journal.v1` (game code): discovered landmarks,
  vistas, lore stones read, species cataloged (§5), pools found — each with the
  game-day and a one-line player-facing note.
- The Journal is a physical book in the Library hub (next to the mission board)
  and in the Mansion (§6) — same book, two desks. Progress is shown as the
  Ledger's own handwriting filling in: *the range transcribes the journey as it
  is lived* (the concept's transcription motif, made mechanical).
- Completion is per-category, honestly counted (e.g., "Lore stones 14/27"), never
  faked; nothing in the Journal gates the finale — exploration is its own reward,
  plus favor (§1.3) and the education layer (§5).

---

## 5. The Educational Layer

> Howard: *"Make this educational"*

The range is a real place-shaped fiction: the Fouta, Nimba, and Loma massifs are
real West African highlands, and the species are real. Build 2 teaches the real
thing inside the fiction, written for a general audience — a bright twelve-year-old
should follow every entry, and an adult should learn something.

### 5.1 Field Catalog — scanning becomes natural history

- **Observe action:** aim at a species at respectful range and hold the observe
  key (new input, game code) — or simply spend time near it — to *catalog* it.
  Cataloging writes to the Journal (§4.2) and unlocks the species' entry.
- **Each entry (all 12 present species + the 3 referenced-not-received, honestly
  marked "not yet seen in this range"):** what it is, where it really lives
  (the real Fouta Djallon / Nimba / Loma ranges), what it eats and what eats it
  (matching §2.2's in-game food chain, so the game teaches the same web it
  simulates), one behavior the player can watch for in-game, and conservation
  status in plain words. Facts checked against standard references at build
  time; no invented biology.
  Species: African Rock Python, Emerald Tree Boa, Crowned Eagle, Klipspringer,
  River Hippopotamus, West African Leopard, Mandrill, Bongo, Great Blue Turaco,
  Guinea Turaco/Hornbill (as modeled), Giant African Softshell Turtle, plus the
  ecosystem's baobab and gallery forest as *habitat* entries.
- The watershed's **referenced-but-not-received** three (crocodile, silverback,
  elephant) get catalog entries marked as *reported in the range, not yet
  confirmed* — the honest label becomes a teaching moment about evidence, which
  is the AXIOM0 discipline in miniature and very much Howard's house style.

### 5.2 Geology of the range

Library shelf + lore-stone sidebars: how a massif rises, why Nimba is iron
(the real Mount Nimba is an iron-ore ridge — the game's magnetic scree is a
true fact wearing fiction), laterite soils, how waterfalls cut plunge pools,
what a Harmattan wind actually is. Short entries, same standard: accurate,
plain, sourced at build time.

### 5.3 Ma'at & the Ledger — the lore shelf

The Library gains a third furniture piece beside the mission board and Journal:
the **Lore Shelf** — entries unlocked by lore stones (§4.1) and Mansion visits:
the 42 Principles of Ma'at in plain language (one per entry, Howard's ministry
register, reverent and non-preachy in-game), the Keeper's story, and the meaning
of writing in a margin. Howard reviews this text before it ships — it is his
voice and his ministry; the build drafts, he approves, per standing rule.

### 5.4 The persistent music player — Howard's playlist

> Howard: *"A music player with Howard's playlist playing all the time"* (2026-12-23)

- **The player:** an in-game music player that runs **persistently across the
  whole game** — Library, villages, trails, the club (§3.4), and the Mansion —
  with a compact HUD control (play/pause, skip, volume) reachable at phone
  width, alongside the existing mute. It ducks under dialogue and under the
  paranormal whisper layer at altitude (the §2.3 gradient still wins on the
  high peaks — the mountain gets quiet where the Ledger is close; the player
  can override, it's his music).
- **The playlist — OPEN ITEM, Howard's to provide:** the player is specced with
  a **playlist slot** that accepts Howard's actual playlist when he supplies it
  (a Spotify playlist link or a plain track list — either works; the slot is a
  data file, `playlist.json`, not code). **Until then, the slot ships with a
  placeholder fallback:** synthesized ambient/groove beds generated by the
  house WebAudio engine (the same no-files discipline as all game audio) —
  clearly a placeholder, labeled as such in the HUD ("House ambient — Howard's
  playlist not yet loaded"). No third-party tracks are bundled, scraped, or
  shipped; if Howard's playlist is licensed music, the deploy-time question of
  how it streams (e.g., a Spotify embed in the web build, which plays through
  the listener's own account) is a Build-2-implementation decision to make
  with the playlist in hand — flagged here, not pre-decided.
- **The club (§3.4) plays from the same player** — louder, with the crowd
  reacting to track changes (a small thing that makes the room feel run by
  someone). The Guru's household has opinions about the playlist. Of course
  they do — they have memory (§1.3), and favorites get written into it.

### 5.5 Where education lives (and doesn't)

Entries live in the Catalog, Journal, and Lore Shelf — pulled up by the player,
never interrupting play with pop-up lessons. The teaching is the reward for
looking closely: *observe → catalog → read.* Difficulty, hazards, and the finale
are untouched by this layer.

---

## 6. The Guru's Mansion — Howard's Home on Mount Mandingo

> Howard: *"Add a high level jungle mansion for me"*

### 6.1 The place

High on Mount Mandingo, **above the jungle canopy** — the only building on the
9th mountain, at the elevation where the biophony fades and the whispers begin
(§2.3). Howard the Afro Guru's residence: he never leaves the mountains; this is
where he lives when he is not at the Ledger. Architecture in the game's register:
dark stone and timber, gold trim, wide verandas — classy hard, grown out of the
mountain rather than dropped on it. Procedurally built like everything else
(terrain-anchored shell, collider-registered, in the ecosystem's placement
discipline).

### 6.2 Rooms & grounds

| Space | What it's for |
|---|---|
| **Great Veranda** | The arrival. Vista over all nine peaks; the Guru's greeting happens here; the fast-travel overlook (§6.4). |
| **Ledger Reading Room** | A second desk of the Ledger: review your margin entry, re-read your plea, read every stamp. The transcription motif completed — the journey, written. |
| **Library Wing** | The Lore Shelf and Field Catalog in full (§5) — the mansion copy of the hub's books, plus entries only found here. |
| **Guest Quarters** | **The player's rooms.** A bed (rest → save + advance the clock to a chosen hour), the Journal desk, a wardrobe of expedition kit skins (cosmetic only). Howard said he's "going to be living here a lot" — the mansion is specced as the player's long-term base, not a cutscene. |
| **Kitchen & Store Room** | Cook gathered supplies (favor/gift economy, §1.3); store harvest between expeditions. |
| **Terrace Gardens** | Terraced gardens (§3.2 system) at mansion altitude — cloud-level planting, the §2.4 growth system at its strangest and most beautiful; mansion staff tend them. |
| **The Household** | ~50 inhabitants (§1.3) — staff, keepers, pilgrims in residence — Tier-2 awake, with the deepest memory/favor implementation in the game. The Guru himself is the final Tier-2 conversation: after the finale, he *talks* — about the Ledger, the range, and what the player wrote. |

### 6.3 How the player reaches it

- **Locked by the story's one rule:** the Mansion path opens when the Ledger
  finale is complete — 8 summits stamped, name and plea written. Not before,
  not by DEV/TEST (the Build 1 dev path opens the Ledger *page* for testing;
  the Mansion is a place, and its lock is the reward structure — flagged here
  as a design decision for Howard to overrule if he wants a test door).
- **The Ascent:** a single ceremonial route — the Pilgrim Stair from the 8th
  peak's saddle, through the cloud bank, to the Great Veranda. Walked once,
  in full, the first time: it is the game's victory lap, lined with the 27
  lore stones' last nine and a vista per peak climbed.
- **After the first arrival:** the Mansion is the fast-travel hub (§6.4) and the
  player's home base for the open world of §3 — which is when Build 2's living
  world becomes the game you live in.

### 6.4 What the player can do there

- **Save point:** resting in the Guest Quarters is the game's deliberate save
  (autosaves continue as in Build 1; the Mansion save is the *anchored* one —
  position, clock choice, world state, all four other stores flushed).
- **Journal & Catalog desk:** full Journal, Catalog, and Lore Shelf (§§4–5).
- **Fast travel:** from the Great Veranda's overlook — to any *discovered*
  village or landmark (§4) and any *stamped* peak's beacon. Undiscovered places
  are not on the list: travel rewards exploration, never replaces it. Travel
  is diegetic — a paraglider descent rendered with Howard's paraglider module
  (ridge lift and thermals already exist) — not a loading screen teleport,
  except village-to-village caravan travel from gathering circles, which is a
  fade with the clock advancing honestly by the route's travel time.
- **The Guru's table:** periodic shared meals (clock-scheduled) where awake
  household inhabitants recount *the player's own deeds back* from their memory
  records — the semi-soul system (§1) made visible as story. This is the
  emotional payoff of the memory design, and it costs nothing but the records
  already kept.

### 6.5 The household animals & the vehicle fleet — new traversal family

> Howard (2026-12-23): *"a Presa Canario dog… horses — stallions — with a stable…
> a garage with jeeps… an airplane and a helicopter."*

The Mansion is a working household, and it moves the way a household at altitude
would: animals for the mountain, wheels for the trails, aircraft for the range.

**The Presa Canario.** The Guru's dog — a big, calm, mastiff presence on the
veranda and at the stair. Mechanically a **semi-soul lite**: a single persistent
record on the §1 pattern (identity, temperament, a memory of the player — how
often you've greeted him, whether you've ever run from a python near him) at a
fraction of an inhabitant's cost. Behaviors: **follow** (accompanies the player
on the Mansion grounds and the Pilgrim Stair), **guard** (plants himself between
the player and a serpent/hippo threat and barks it down — predators keep the
outer edge of his radius, which makes him a real, readable safety mechanic on
low routes when he travels with you, if Howard wants him range-wide), and
**home** (returns to the veranda on his own routine; sleeps by the Reading
Room door). He is never a weapon and cannot be harmed — same fairness rule as
everything else: the world threatens the *run*, not the dog.

**The stable — stallions.** A stable yard off the terrace gardens with a small
string of stallions (each named, each with a temperament on the household
record). **Horseback is a new traversal mode in the existing family:** walk /
trot / gallop gaits, the horse's own **stamina bar** that drains at gallop and
on steep grades and recovers at rest and water — the player's stamina logic,
mirrored, because that's how this game's systems stay consistent. Horses use
trails, bridges, and village roads (§3.2) at real speed; they refuse the
climbing faces (dismount at the climbing line, the horse waits — and a waited
horse is a reason the return trip feels like coming home). River crossings use
the watershed's water data: fordable at shallows, refused at whitewater.

**The garage — jeeps.** A garage under the veranda level with expedition jeeps.
**Driving is the ground-vehicle mode:** trails and village roads only (the
terrain solver already knows slope — a jeep obeys a stricter slope limit than
a horse and a much stricter one than a climber), headlights on the weather
clock, room for supplies (the §3.3 storehouse stock travels), and a winch that
is, honestly, a grapple with better PR — same raycast-and-tether pattern as
Howard's traversal module, vehicle-scaled. Jeeps are how the late game moves
cargo and people between villages; they do not climb, fly, or ford deep water.

**The aircraft — airplane & helicopter.** A hangar pad on the Mansion's lee
side: one **airplane** (a rugged bush plane, short-field) and one **executive
helicopter in the Sikorsky S-76 style** — sleek, twin-engine, the household's
long-range aircraft. **Both are flyable traversal modes in the paraglider's
flight-model family:** the same airspeed/sink/energy discipline Howard's
paraglider already implements, scaled up — throttle and collective instead of
a wing, but lift, bank, altitude, and weather consequences (Harmattan shear
and Loma whiteout are *flight* hazards now, on the same sector data) all read
from the systems already in the game. Aircraft are range-wide fast travel the
player *flies* — distinct from §6.4's paraglider descents — with real takeoffs,
landings at village clearings and the Mansion pad, and fuel as a storehouse
supply (§3.3). Flight is gated like the Mansion itself: the fleet is the
household's, and the keys come with the finale. Howard's original concept
promised aerospace rigor (NASA/SpaceX-style telemetry); the aircraft HUD is
where that promise fully lands — altitude, velocity, vertical speed, heading,
fuel — the telemetry core from the range kit, promoted to a cockpit.

*Design guardrail for all of §6.5:* every new mode **extends the traversal
family; none replaces the climb.** The eight summits are still stamped on
foot, by beacon capture, under the player's own power — vehicles move you
*between* mountains, never *up* them. If a vehicle could summit, the Ledger
would be a parking lot, and it is not.

---

## 7. Build Order (phases, each independently shippable & testable)

| Phase | Scope | Why this order |
|---|---|---|
| **B2.0 — Gate** | Build 1 run approval + first playtest + rendered phone check | Everything below sits on the running stack. Non-negotiable first. |
| **B2.1 — Population core** | Tier-0 sim + data model + `population.v1` store + villages placed (no figures yet) | The tick and the records are the foundation for routines, favor, and the Mansion household. Invisible but provable (state advances, memory writes). |
| **B2.2 — Present & awake** | Tier-1 instanced villagers + routines; Tier-2 dialogue for village roles | The world visibly lives; favor/help loop closes. |
| **B2.3 — Jungle life** | §2 routines + food chain + biophony bus + plant growth | Rides B2.1's tick; touches Howard's modules only via multipliers/reads. |
| **B2.4 — Landscaping & villages** | Trails, bridges, terraces, groves, clearings, named landmarks + minimap registration; the nine base villages (§3.3) with storehouse/lodging services wired to skills/inventory | Places for B2.1's people and B2.5's discoveries to live in; villages need B2.1–B2.2's population to inhabit them. |
| **B2.5 — Exploration & education** | Explorable placements, Journal store/UI, Catalog + observe action, geology + lore shelves (text drafted for Howard's approval) | Content layer on B2.4's map. |
| **B2.6 — The Mansion** | Mansion build, Pilgrim Stair, household (reuses B2.2 Tier-2), the Presa Canario (semi-soul lite), save/rest, fast travel | The capstone; needs population, journal, and travel targets to already exist. |
| **B2.7 — Fleet & social** | Stable + horseback mode, garage + jeeps, aircraft (bush plane + S-76-style helicopter) on the paraglider flight family; the Nightclub (§3.4) with crowd routines; the persistent music player (§5.4) with its empty playlist slot | All three ride finished systems (traversal family, Tier-1 crowds, house audio) — deliberately last, each independently droppable without breaking B2.1–B2.6. |

Mountains 4–8 expedition charting (Build 1's older "Build 2 candidates") is **not**
in this spec — Howard's six directives supersede that list for Build 2. Charting
remains a future build's scope (see updated 05-build-plan.md); note the population,
villages, ruins, and lore for peaks 4–8 are specced here *now*, so when those
expeditions are charted the world around them already lives.

## 8. Reuse Map — Howard's Supplied Modules vs New Code

| Build 2 system | Reuses (Howard's supplied) | New game code |
|---|---|---|
| Semi-soul population (§1) | Weather clock (routines), terrain `sample()` (placement), ecosystem instancing pattern | Population sim, data model, dialogue, `population.v1` store |
| Animal routines (§2.1) | Wildlife, serpents, watershed modules — **unmodified**; multipliers fed into their updates | `activityCurve` table + scheduler |
| Food chain (§2.2) | Position/behavior logic already inside wildlife/serpent/watershed modules | Thin cross-species layer reading positions |
| Sound ecology (§2.3) | Foley engine's bus pattern; weather state | Biophony bus in the house audio engine |
| Plant growth (§2.4) | Ecosystem placements | Growth state on the Tier-0 tick |
| Landscaping (§3.2) | Ecosystem collider discipline; terrain field; watershed water data | Placement sets: trails, bridges, terraces, landmarks |
| Minimap landmarks (§3.2) | — (minimap is spec-built game code from Build 1) | Landmark registration layer |
| Exploration (§4) | Watershed swim physics (hidden pools); paraglider (vistas) | Explorable placements, `journal.v1` store + UI |
| Education (§5) | — | Catalog/observe system, entry text (Howard-approved) |
| Mansion (§6) | Paraglider module (fast-travel descents); weather (cloud bank); beacons (travel targets) | Mansion geometry/interiors, Pilgrim Stair, household dialogue, anchored save |
| Base villages (§3.3) | Skills module (piton caps/inventory hooks); weather clock (rest); population (§1) | Village placement sets, storehouse stock/service logic, lodging |
| Nightclub (§3.4) | Weather clock (night hours); population Tier-1/Tier-2; music player (§5.4) | Venue build, crowd routine set, gossip/event surface |
| Music player (§5.4) | House WebAudio engine (placeholder beds, ducking) | Player UI + `playlist.json` slot; playlist content is Howard-supplied, not code |
| Dog / horses / jeeps / aircraft (§6.5) | §1 record pattern (dog); player-stamina pattern (horse); traversal tether pattern (jeep winch); **paraglider flight model family** + range-kit telemetry (aircraft) | Animal behaviors, vehicle controllers, stable/garage/hangar builds |

**Nothing in Build 2 modifies Howard's supplied modules' internals.** New systems
read their state, feed their documented inputs (multipliers, modifiers — the same
pattern Build 1 used for skills → solver), or sit beside them. If implementation
ever seems to require editing a supplied module, that is a stop-and-ask-Howard
moment, per the standing rule for his code.

## 9. Open Decisions for Howard (from this spec)

1. **"Mario's" interpretation** (§3.1) — open-world free roam, as specced?
2. **Mansion lock** (§6.3) — finale-only, no dev/test door, as specced?
3. **Village & landmark names** (§§1.3, 3.2) — working names until he approves.
4. **Lore Shelf text** (§5.3) — drafted for his approval before it ships, always.
5. **Infinite Queen** — Howard directed pulling its player-skills package and
   armory into this game "as well." That source has **not been received** (not in
   the workspace, not in his reachable GitHub) as of this spec. When it arrives,
   it lands as an addendum to this spec: its skills mapped beside the four
   Mandingo disciplines, its armory as expedition kit — integrated as source,
   run only on his approval, same as every other supplied system.
6. **Run approval** (Build 1's, still first) — B2.0 gates everything above.
7. **The playlist** (§5.4) — Howard to supply his playlist (Spotify link or track
   list). The player ships with the labeled placeholder until he does.
8. **Nightclub calls** (§3.4) — the "socked" reading (stocked/packed), and the
   site: Fouta base village (specced default) or the Mansion.
9. **Village names & character** (§3.3) — placeholder names stand until Howard
   approves or replaces them.
