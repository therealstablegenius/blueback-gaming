# Spec 12 — Africa: A Full Continent in the Living World

**Status:** SPEC ONLY — written 2026-12-29 at Howard's direction ("add the entire continent of Africa to the map… with wildlife, with known tribes, everything that would make Africa fully immersive"). Nothing built, deployed, or live. Implementation starts only on Howard's go.

**Howard's bar for this build:** "the absolute best experience of any platform of its kind — something you'd be hard pressed to find anywhere else." The differentiators section below is written to that bar.

## What it is

The entire African continent as a playable region of the Blueback living world, on the same footing as the Kansas City map: real terrain, real geography, wildlife by biome, and the continent's known peoples in their real homelands — reachable from the existing world (fly/drive/sail gateways from KC-3D) and alive with the same systems: semi-soul citizens (statistical + wake-on-talk, never claimed sentient), companies, radio, and Howard's narration.

## Framework first (Howard's standing rule)

**Phase 1 — The land itself.** Real topography from open satellite elevation data (NASA SRTM / Copernicus DEM) and Natural Earth boundaries: Sahara, Sahel, Congo Basin, East African Rift Valley, the Nile from the Great Lakes to the Mediterranean, Kilimanjaro, the Atlas Mountains, the Kalahari and Namib, Madagascar as its own island world. Rivers as real water: Nile, Congo, Niger, Zambezi — and Victoria Falls rendered with water and sound.

**Phase 2 — Wildlife by biome.** Animals live where they actually live, moving like herds actually move: savanna (lion, elephant, giraffe, zebra, wildebeest — including the Great Migration as a seasonal, moving event, not a static spawn), Congo rainforest (gorilla, okapi, forest elephant), Sahara (oryx, fennec, camel caravans), wetlands (hippo, crocodile, flamingo at the soda lakes), Madagascar endemics (lemurs found nowhere else — because in reality they're found nowhere else). Predator/prey behavior at simulation level; animals are statistical herds that resolve to individuals when a player gets close — the semi-soul pattern applied to wildlife.

**Phase 3 — The peoples.** Known peoples in their real homelands, named correctly, speaking real languages on wake-on-talk: Maasai (Kenya/Tanzania), Zulu (KwaZulu-Natal), Yoruba and Igbo and Hausa (Nigeria), Ashanti (Ghana), Berber/Amazigh (the Maghreb and Sahara), San (Kalahari), Himba (Namibia), Oromo and Amhara (Ethiopia), Swahili coast cities, Dogon (Mali), Nubians (the Nile), Malagasy peoples (Madagascar) — and the great cities as living places: Lagos, Cairo, Nairobi, Johannesburg, Accra, Addis Ababa, Marrakech, Dakar, Kinshasa, Cape Town. Cultural content built from real research and real sources; dress, architecture, music, and markets researched per people, never generic "Africa" dressing. Review pass for cultural accuracy is a gate, not a polish step.

**Phase 3.5 — One million citizens (Howard's addition, 2026-12-29, approved by readback).** The continent carries **1,000,000 NPCs at Howard's semi-soul standard** — statistical in the mass, wake-on-talk to full conversation, never claimed as true sentience (same standard as Kansas City's 300,000). Divided by region and weighted by real population distribution, so Lagos is dense and the deep Sahara is sparse:

- North Africa — 180,000
- West Africa — 320,000
- Central Africa — 140,000
- East Africa — 260,000
- Southern Africa — 80,000
- Madagascar — 20,000

Every citizen is **instilled with the customs of their own area**: their people's language (wake-on-talk in that language, subtitled), greetings and forms of respect, dress, food, markets and trades, faith and calendar, music, and daily rhythms — researched per people and per region. No generic "Africa" dressing anywhere. The cultural accuracy review in Phase 3 gates this phase too: no region ships until its customs pass review.

**Phase 4 — The audio layer (Howard's addition, 2026-12-29, approved by readback).**

- **Regional music per region**, sourced through Hidden Hands: real artists opt in, artists keep their rights, DJ/artist split on the Connect model — the beacon network travels with the map. No unlicensed music.
- **Ambient sound true to each biome and place:** savanna wind and birdlife, rainforest, desert silence and wind, ocean coasts, river and waterfall water (Nile, Victoria Falls), and true city sound for the great cities (Lagos, Cairo, Nairobi, Johannesburg, Accra).
- **Regional languages in the soundscape:** market chatter, street calls, calls to prayer where that is the real sound of the place, drums where drums belong — matched to the region the player is standing in.
- **Narration under Rule A0:** Ziggy narrates every written part with feeling, emotion, and storytelling fervor; Ezmerelda hosts alongside, never alone. Howard's cast voice direction applies.

**Phase 5 — The living systems.** Blueback Radio / Mandingo Wave signals reach the continent; Truth Logistics routes (KC → Atlantic crossing → West Africa is a flagship run); Flight School long-haul routes; in-world time zones and a real day/night cycle per longitude; seasons flipped south of the equator, because the world is round and the map should know it.

## What makes it unmatched (Howard asked for these suggestions by name)

1. **One continuous world, KC to Kilimanjaro.** Nobody else's game lets you leave Kansas City in the morning and stand in the Serengeti by night in the *same* world, same character, same wallet of play credits, no loading-screen sequel. The crossing itself is gameplay — the Atlantic flight/sail is a route, not a menu.
2. **The Great Migration as a living calendar event.** Two million animals moving on a real seasonal loop, and the world tells you where the herds are this week. Players plan trips around it like real safari seasons. No static zoo map anywhere does this.
3. **Peoples who teach.** Wake-on-talk citizens who speak in their own languages (subtitled), tell their own histories, and run their own markets. Blueback World News youth reporters' model — Asia and Aila — applied at continental scale: learn by talking, never by quiz (Howard's high-end rule: action and conversation, no Q&A decks).
4. **Ziggy narrates, Ezmerelda hosts — in Africa too (Rule A0).** Every written part narrated with feeling; regional music licensed/commissioned per area (Hidden Hands artist network is the pipeline — real African artists opt in and get paid their split; the beacon model travels).
5. **Real sky.** Southern-hemisphere stars below the equator, real sun position by date, rainy/dry seasons driving river levels, herd movement, and road conditions. The continent changes when you come back.
6. **The diaspora bridge.** Kansas City's own story connects: Truth Ave citizens whose family histories trace to named African peoples and ports can find those threads in-world — handled with the same receipts-not-rumors care as the paper. This is the feature no other platform can copy, because no other platform is Howard's.
7. **Safari and field sims at SimKit standard.** Ranger patrol (ON THE BEAT pattern: anti-poaching patrol as a protection sim, non-graphic), river navigation, desert crossing with real navigation stakes — action sims, high-end only.

## Sources and libraries (verified available, mostly free/open)

- **Engine:** Three.js 0.170.0 — already the house engine (repo `graphics/`, `maps/`).
- **Terrain:** NASA SRTM + Copernicus DEM elevation tiles; Natural Earth vector boundaries — open data.
- **Wildlife models:** Quaternius and Kenney animated animal packs (glTF, open licenses); OpenGameArt / Poly Pizza for gaps. In-house rigging pattern already proven (Estates stallion).
- **People:** MakeHuman (open) base figures + per-people researched dress/architecture built in-house (Howard's ground-up rule: "what fun is it to buy something someone else made").
- **Water/sky:** Three.js water and sky shaders (already in the engine's example set).

## Gates and open calls (Howard's)

- Go / no-go and phasing order beyond framework-first.
- Cultural review: who reviews Phase 3 content before it ships (Howard to name; possibly community reviewers per people).
- Music licensing scope for regional artists (Hidden Hands terms apply).
- Performance budget: continent streams by region tiles (load near, statistical far) — the KC-3D outage lessons (boot gate, watchdog, feature isolation, rules 11–17) apply from day one; Africa never ships as one giant file.
- Nothing here changes the live map until Howard says build. This spec rides a side branch only.
