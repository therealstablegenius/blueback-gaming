# Scream V4 graphics verification

Install the repository dependencies, then run these commands from the repository root.

    npm install --no-save @playwright/test@1.66.1 esbuild@0.28.2
    npx playwright install chromium
    node --test graphics/tests/surreal-resource.test.mjs
    npx playwright test -c playwright.scream.config.mjs tests/playwright-webgl-smoke.spec.mjs

BROWSER_PATH can select a locally installed Chromium. The test server binds only to loopback. The audit hook is available at /?audit=1 on that server. It is excluded from the production page. The JSON report is attached to the test result. Rebuild the opt-in cinematic module with node tests/build-scream-cinematic.mjs after changing the pipeline. Three.js addon code is covered by the bundled Three.js MIT license.

The adapter mounts the opening street background and nine Scream world builders with their surreal props in an isolated renderer. It adds a procedural material probe to each world. It uses the same Three.js revision as the game. This is a graphics fixture, not a continuous campaign replay. The generic harness also accepts other room IDs and hooks. THE GAY AREA needs its own room adapter.

Warm up the PMREM environment and composer before baseline. Record mount, first rendered frame, and cleanup. Compare geometry and texture counts per scene and overall. Program counts are advisory. Compile standard, depth and distance variants for the silhouette meshes. No physical GPU memory or device-specific assurance is implied.
