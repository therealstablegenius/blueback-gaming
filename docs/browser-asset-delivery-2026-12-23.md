# Blueback game launch incident · December 23, 2026 · Central time

**Hold production.** [Issue 84](https://github.com/therealstablegenius/blueback-gaming/issues/84) and [issue 83](https://github.com/therealstablegenius/blueback-gaming/issues/83) concern availability. Distinguish two failure modes.

* At 15:45, the server reported a Durable Objects daily limit with HTTP 503 and retry instructions. The [earlier monitor](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51445586353) passed 25/35 requests. By 15:58, health and open tables responded, the anonymous session request returned an expected 401 and the WebSocket route requested an upgrade. These checks do not prove sustained capacity.
* The [15:50 monitor](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51446316486/job/158976270958) passed 35/35 HTTP checks. All five browser navigations started downloads, including the short links for Truth Ave and Killa City, guest solo, hallway and 3D walk. Browser failure did not fail the workflow. An independent public Chrome visit also aborted at the lobby.
* At 16:05–16:08, eight anonymous GETs below returned HTTP 200 with application/octet-stream and nosniff. At 16:07:33–45, [health](https://bluebackgaming.com/health) still returned JSON in DEMO_ONLY mode while [home](https://bluebackgaming.com/), [Solitaire](https://bluebackgaming.com/room?game=solitaire), [Estates JS](https://bluebackgaming.com/casino-floor/estates.js) and [build metadata](https://bluebackgaming.com/build.json) were still binary downloads. Live reported 7c337f40f235, different from the tested main 5d6081aba2c0. The release mechanism responsible is unconfirmed.

## Proposed static asset change

[Workers static header rules](https://developers.cloudflare.com/workers/static-assets/headers/) explicitly replace Content-Type by extension on the files the Worker forwards to ASSETS. Keep nosniff, CSP, cache policy, routes and server logic intact. No new runtime dependencies. The local build includes public/_headers. For a positive control, serve the same tiny HTML body as /nested/page.bin in a temporary Miniflare directory, then restart with just the HTML rule matched to /*.bin. Its type changed from application/octet-stream to text/html with UTF-8. Normal local file handling can already infer types, so local results alone cannot certify production.

## Reproduce

Run npm ci, npm run build:casino, npm run verify:saas and then the following with Playwright Chromium available. Set CHROMIUM_EXECUTABLE_PATH if using a system binary. Node 24.24.0 on Linux, headless Chrome 158 with software rendering. The first invocation sends web requests to the local Worker. The second only reads public URLs sequentially.

    node deploy/test-browser-assets.mjs --browser
    node deploy/test-browser-assets.mjs --live

Local build and verification passed with 250 root tests, 22 mock payment checks, 51 nested tests, demo checks, 150 release tests and 5 SaaS checks. Desktop 1280×720 and touch emulation 390×844 with reduced motion both reached the lobby, Solitaire rules and Estates menu. No wagers, ownership or private accounts. No physical-device, capacity or full-session claim.

### Local binding and browser results

```text
/ 200 text/html; charset=utf-8 nosniff 18200
/room?game=solitaire 200 text/html; charset=utf-8 nosniff 4891
/casino-floor/ 200 text/html; charset=utf-8 nosniff 53472
/casino-floor/estates.html 200 text/html; charset=utf-8 nosniff 5865
/casino-floor/estates.js 200 text/javascript; charset=utf-8 nosniff 100549
/casino-floor/estates.css 200 text/css; charset=utf-8 nosniff 13692
/room.js 200 text/javascript; charset=utf-8 nosniff 30232
/build.json 200 application/json; charset=utf-8 nosniff 9939
/casino-floor/stockfish-19-lite-single.wasm 200 application/wasm nosniff 1845971
/manifest.webmanifest 200 application/manifest+json nosniff 405
/casino-floor/i70-kit-road.glb 200 model/gltf-binary nosniff 1070636
/media/rooms.webp 200 image/webp nosniff 168804
/voice/alternate.mp3 200 audio/mpeg nosniff 21692
/casino-floor/tour-share.jpg 200 image/jpeg nosniff 94029
/casino-floor/diesel-icon-192.png 200 image/png nosniff 8603
/media/blueback-opening.mp4 200 video/mp4 nosniff 520068
/health 200 application/json; charset=utf-8 nosniff 30
desktop / rendered #lobby-tables a[href*="solitaire"]
desktop /room?game=solitaire rendered #setup-rules-content p
desktop /casino-floor/estates.html rendered #es-menu button
touch / rendered #lobby-tables a[href*="solitaire"]
touch /room?game=solitaire rendered #setup-rules-content p
touch /casino-floor/estates.html rendered #es-menu button
```

### Public results before any change

```text
/ 200 application/octet-stream nosniff 18401
/room?game=solitaire 200 application/octet-stream nosniff 4891
/casino-floor/ 200 application/octet-stream nosniff 53472
/casino-floor/estates.html 200 application/octet-stream nosniff 5865
/casino-floor/estates.js 200 application/octet-stream nosniff 100549
/casino-floor/estates.css 200 application/octet-stream nosniff 13692
/room.js 200 application/octet-stream nosniff 30232
/build.json 200 application/octet-stream nosniff 9939
```

### Release handoff

The availability owner should reconcile the served build, storage limits and asset upload path first. Avoid simultaneous deployments. Use the existing approved release path only after validating a matching preview, correct content types, all five browser launches and server recovery. Check that the monitor treats downloads as failures. Repeat the live test and browser journeys against the served manifest immediately after a release. Do not infer a working game from HTTP status alone.
