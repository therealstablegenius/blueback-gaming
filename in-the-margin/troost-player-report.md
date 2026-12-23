# Troost / Truth Ave Music Player — Port Report for In the Margin

Found. Howard's "playlist and music player from Troost" is the Truth Ave music system:
two JavaScript modules, byte-identical copies now in `~/workspace/in-the-margin/vendor/troost-player/`.

## 1. Where the player code lives

Canonical source (the Truth Ave fork Howard maintains):

- `~/workspace/truth-ave-truth-fork/bb-music.js` — the playlist data + a standalone "Jukebox" player (7,653 bytes, md5 `691ddf3c2e5118094b6943959074561f`)
- `~/workspace/truth-ave-truth-fork/truth-ave-radio.js` — the in-game car radio player (21,469 bytes, md5 `034ec0be866b31cf77264048b555c383`)

Identical copies (same md5) also exist at:

- `~/workspace/itch-uploads/truth-ave/bb-music.js` and `~/workspace/itch-uploads/truth-ave/truth-ave-radio.js`
- `~/workspace/itch-uploads/i70-run/bb-music.js` (bb-music only)

Supporting pieces in the fork:

- `~/workspace/truth-ave-truth-fork/index.html` line 227: host element `<div id="car-radio" aria-label="Car radio — now playing"></div>`
- `~/workspace/truth-ave-truth-fork/truth-ave.css` lines 180–198: `#car-radio` / `.car-radio-frame` card styling
- `~/workspace/truth-ave-truth-fork/ez-copilot.css` lines 19–23: `.bb-jukebox` card styling (needed by the Jukebox in bb-music.js)
- `~/workspace/truth-ave-truth-fork/truth-ave.js` — the wiring: line 24 imports `CarRadio, DEFAULT_CAR_RADIO`; line 54 imports `ARTISTS, pickFor`; line 408 constructs `new CarRadio(document.getElementById('car-radio'), audio)`; lines 739 and 2490 call `radio.setLinks([...(CITY.radio || DEFAULT_CAR_RADIO), ...extraLinks])`
- `~/workspace/truth-ave-truth-fork/truth-ave-city.js` lines 11, 604: London/overseas cities set `radio: overseasLinks()` from bb-music.js
- Dependencies of truth-ave-radio.js: `./three.module.js` (only used for the in-car OLED head-unit texture) and `./bb-store.js` (`STORE` flag — store edition forces local files/beat instead of YouTube)

Not found in `~/workspace/blueback-gaming-live/` (incl. `axiom0-casino/`) or `~/workspace/blueback-gaming-repo/`: no file there references `bb-music`, `CarRadio`, or `DEFAULT_CAR_RADIO`. The fork + itch uploads are the only homes of this code in the workspace.

## 2. The playlist (verbatim)

There are **no local audio files** for this playlist. Every track is a YouTube stream, stored as a video ID or a watch/playlist URL. Song titles are **not** stored in code (except where noted in comments) — YouTube supplies titles at runtime, and the radio reads the live title from the player (`videoData.title`). Where a comment in the code names a song, that title is given below.

### 2a. Artist library — `ARTISTS` in bb-music.js

| Key | Artist (as in code) | YouTube video IDs | Playlist ID |
|---|---|---|---|
| techN9ne | Tech N9ne | `UL0kGnOzd_4`, `WAyQE1unp7E`, `79Gqv7FQVaE` | `PLeKoILF7azzDxEoY_P33Q9MkdFUZtq1XZ` ("5816 Forest") |
| rich | Rich The Factor | `9leLs9ZzsrA`, `xIGX62qrXFk`, `lVdqOmo5jPg` | `PLuJocgg9WiJHRsqlQtB3xNmL6bc-ZopFg` |
| fatTone | Fat Tone | `gY9wKHUYWgU`, `2VCStoUxBQQ`, `Hh89lPLugOk`, `qSOZeONkTw0` | — |
| popper | The Popper | `U24Nqbh86jo`, `EfGOJcLFbyk` | — |
| nelly | Nelly | `Y5qKNlcUwKs`, `GeZZr_p6vB8`, `RtSDWq6HsJE`, `mNaMR8AyeWc`, `BfzsMQGqrt0`, `HNGaa5Opfmc`, `70o_F6Yo7ck` | — |
| zeus | Zeus Rebel Waters | `NxNiGfPbCeg`, `d9r788ZZ678` | — |
| e40 | E-40 | `2GZbaXdK8Js` ("Tell Me When To Go"), `mPtXW7L0dfQ` ("Choices (Yup)") | — |
| boosie | Lil Boosie | `7UR3FCSFAN8` ("Set It Off"), `2rKpDn-r6aQ` ("Wipe Me Down") | — |
| ugk | UGK | `WG3qnNkmqvU` | — |
| tooShort | Too $hort | `CBJtzEKetBM` | — |
| paseo | Tech N9ne — The P.A.S.E.O. | `I9FjIHSRvMs` ("The P.A.S.E.O. (The Poem Aaron Saw Extra Ordinary)") | — |
| amy | Amy Winehouse | `TJAfLE39ZZ8` ("Back To Black"), `KUmZp8pR1uc` ("Rehab") | — |
| devilsRejects | The Devil's Rejects soundtrack | `MQNRKX8GwPo` (Lynyrd Skynyrd — "Free Bird") | — |

Place picks (`PLACE_PICKS`): Kansas City → Tech N9ne / Rich The Factor; St. Louis → Nelly / Zeus Rebel Waters; Columbia & Jefferson City & sky → Amy Winehouse; horseback chase → Devil's Rejects; London/Dubai/World Tour/overseas → the overseas mix (rich, techN9ne, popper, nelly, zeus, e40, boosie, fatTone, ugk, tooShort, one song per artist in rotation via `overseasLinks()`).

### 2b. Car radio default links — `DEFAULT_CAR_RADIO` in truth-ave-radio.js (verbatim, in order)

```
https://youtu.be/gY9wKHUYWgU
https://www.youtube.com/watch?v=2VCStoUxBQQ
https://www.youtube.com/watch?v=Hh89lPLugOk
https://www.youtube.com/watch?v=qSOZeONkTw0
https://www.youtube.com/watch?v=UL0kGnOzd_4
https://www.youtube.com/watch?v=WAyQE1unp7E
https://www.youtube.com/watch?v=79Gqv7FQVaE
https://www.youtube.com/watch?v=U24Nqbh86jo
https://www.youtube.com/watch?v=EfGOJcLFbyk
https://www.youtube.com/watch?v=9leLs9ZzsrA
https://www.youtube.com/watch?v=xIGX62qrXFk
https://www.youtube.com/watch?v=lVdqOmo5jPg
https://www.youtube.com/watch?v=TJAfLE39ZZ8
https://www.youtube.com/watch?v=KUmZp8pR1uc
https://www.youtube.com/playlist?list=PLeKoILF7azzDxEoY_P33Q9MkdFUZtq1XZ
https://m.youtube.com/playlist?list=PLuJocgg9WiJHRsqlQtB3xNmL6bc-ZopFg
https://youtube.com/playlist?list=RDEMcmqCHy0z18MfDQPGnmOuaw
https://youtube.com/playlist?list=RDEMskUiRx_t72QG6T-Xul_KWg
```

(Groups, per the code comments: Fat Tone ×4, Tech N9ne ×3, The Popper ×2, Rich The Factor ×3, Amy Winehouse ×2, then 4 playlists/Mixes — Tech N9ne "5816 Forest", Rich The Factor, and two artist Mixes `RDEMcmqCHy0z18MfDQPGnmOuaw` / `RDEMskUiRx_t72QG6T-Xul_KWg`. Players can also paste extra YouTube links in the pause menu; those are appended to this list at runtime and are not stored in source.)

## 3. How the player works

Two players, one shared mechanism: a hidden **youtube-nocookie iframe embed** driven by the YouTube iframe postMessage API (`loadPlaylist`, `playVideo`, `pauseVideo`, `setVolume`, `unMute`, `setLoop`), created inside a user gesture (START click) so browsers permit sound. If YouTube refuses (embed-blocked, iPhone autoplay rules), the code says so on the card — it never fakes playback.

**A. `Jukebox` (bb-music.js)** — the simple, portable one, for pages without the car radio:
- `createJukebox()` builds the DOM itself: `<div class="bb-jukebox"><span class="bbj-label"></span><button class="bbj-off">✕</button></div>` appended to `document.body`; the iframe (class `bb-jukebox-frame`) is added by `warmUp()` on first play. Styling: `.bb-jukebox` block in ez-copilot.css (fixed bottom-left card, 168×95 player).
- Controls: `play(artistKey, volume=55)` loads that artist's ID list as a looping playlist at a random start index; `stop()` pauses; the ✕ button stops and disables. No next/prev buttons — track advance is YouTube's playlist order; the label shows `♪ EZ PICK · <artist name>` (or "YouTube won't play here" on error).
- Selection logic: `pickFor(place)` / `PLACE_PICKS` choose the artist by location; `placeForMile(mile)` maps I-70 mile markers to KC / mid-state / St. Louis.

**B. `CarRadio` (truth-ave-radio.js)** — the full in-game radio:
- Host DOM: an empty `<div id="car-radio">` in index.html; the iframe (class `car-radio-frame`) is injected into it. Card styling in truth-ave.css (`#car-radio`, fixed bottom-right, gold border, "♪ CAR RADIO" caption; `.tap` state enlarges it with "TAP ▶ ONCE FOR MUSIC" when a tap is needed to unlock sound).
- Behaviour: cruising NPC cars carry the radio — volume follows the distance to the nearest radio car (audible under 95 units, `100 × (1 − dist/95)^1.6`); each car that rolls up loads the next source (single-track pool first, then each playlist/Mix in turn). In-car mode adds a station tuner: `stations()` (YouTube sources as FM frequencies from 98.7 up, plus "89.9 AM · MY MP3s" and "106.9 FM · KC BEAT (BUILT-IN)"), keys R = power, [ / ] = tune (with a static burst), M = mute; a canvas OLED head-unit texture is drawn on the car's rear deck, and `headUnit()` feeds the HUD line (frequency · station · now-playing title).
- Fallbacks (class `LocalDeck`, same file): (1) the player's own MP3/WAV files, decoded locally via WebAudio (loaded from the pause menu, never uploaded); (2) a built-in procedural "KC beat" (808/hats/snare, ~125 BPM half-time) synthesized on the game's AudioContext. The deck takes over automatically when YouTube errors out or never starts.

Tracks are **streams, not files**: no audio files for the playlist exist anywhere in the workspace (searched `~/workspace` for .mp3/.ogg/.wav/.m4a — the only hits are unrelated narration/trailer audio). The only downloadable-media path is the user-supplied-files deck.

## 4. What to copy into In the Margin

Copied byte-identical into `~/workspace/in-the-margin/vendor/troost-player/`:

- `bb-music.js` — **copy this one for the playlist + player.** It is self-contained (no imports), exports `ARTISTS`, `OVERSEAS`, `overseasLinks()`, `PLACE_PICKS`, `placeForMile()`, `pickFor()`, `Jukebox`, and `createJukebox()`. This is the piece that matches the Build 2 spec's "persistent music player with Howard's playlist": `ARTISTS` is the playlist, `createJukebox()` is the player UI, `pickFor(place)` maps naturally to Margin locations (peaks/villages instead of KC/StL).
- `truth-ave-radio.js` — copied for reference/completeness. Port it only if the Margin wants the full car-radio experience (distance-based volume, in-car tuner, OLED head unit). It is **not** drop-in: it imports `./three.module.js` and `./bb-store.js`, expects a game `audio` object (`audio.ctx`, `audio.master`) for LocalDeck, and its `stations()`/OLED code is car-specific.

Also needed if the Jukebox card should look like Truth Ave's: the `.bb-jukebox` CSS block, ez-copilot.css lines 19–23 in the fork (not copied — it's 5 rules inside a larger stylesheet; lift the block, not the file). For the CarRadio card: truth-ave.css lines 180–198.

Suggested minimal port: `bb-music.js` + the 5 `.bb-jukebox` CSS rules + call `createJukebox()` from a user gesture, then `jukebox.play(pickFor(<margin place key>))`. No game files were modified by this report; nothing was run.
