# Portal builds

Standalone browser games packaged for game stores. Each folder under `portal/` is one game that runs entirely in the browser: no server, no accounts, no AfroKoin, no real-money features, no real business names.

```bash
npm run build:portals          # test, then build every game for every store
node tools/build-portals.mjs solitaire
```

Zips land in `dist/portals/` (ignored by git), one per store, with `index.html` at the zip root:

| Zip | SDK added | Notes |
|---|---|---|
| `<game>-web.zip` | none | itch.io, Newgrounds, your own sites |
| `<game>-playgama.zip` | Playgama Bridge | Needs `portal/<game>/playgama-bridge-config.json`, made once in the Playgama config editor |
| `<game>-crazygames.zip` | CrazyGames SDK v3 | Submit through the CrazyGames developer portal |

`platform.js` is the only file that talks to a store SDK. Every call is guarded, so the game still runs if an SDK is missing or changes. Break ads only show between games, at most once every 3 minutes.

## Games

| Game | Status |
|---|---|
| `solitaire` (Silver Solitaire) | Ready. Klondike, draw 1 or 3, drag or tap, undo, hints, auto-finish, saves progress. Rules tested in `test/`. |

## Before each store upload

1. `npm run build:portals` passes with no warnings.
2. Open the web zip's `index.html` through a local server and play one full game on a phone.
3. Check the store's SDK test tool or QA preview shows `game_ready` and ads closing cleanly.
