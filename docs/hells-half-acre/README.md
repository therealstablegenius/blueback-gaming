# Hell's Half Acre — cinematic 23-sequence web release

Player page: /hells-half-acre (redirects to /hells-half-acre/index.html). Original standalone horror game alongside The Holler. Satan resides in The Holler; optional cave evidence in sequence 12 and ledger in sequence 20. No cross-game loading is enabled. 23 sequences, 46 objectives. New local save namespace, no data migration or tracking.

The game ships separate JS/CSS for the existing strict same-origin CSP. The checked-in public audio guides are 128 kbps 48 kHz MP3 web derivatives of the owner-provided original synthetic WAV recipes. All 20 original 24-bit stereo WAV masters are reproducible from build_hha_audio_pack.py; the hashes and format checks are in wav_inventory.csv / verification.json. Retain those masters for the DAW; the game uses 15 compressed guide assets, only some mapped to scene entry, plus original procedural Foley and ambience. No recognizable film scores or soundtrack samples are included. The source 13-scene story, visual and sound plans are preserved in production-source.

The 23-sequence standalone raycast prototype completed the automated route and checkpoint tests (local-playthrough-result.txt). Production-grade 3D physics, real Foley, voice actors, reciprocal game portal, final mastering, and physical mobile/audio hardware validation remain future work. This release publishes only the standalone game and one Misfits Theatre card. It does not alter the Living City, other games, or existing save namespaces.

Use `node --test tests/hells-half-acre/release.test.mjs` for the scoped repository integration gate.
