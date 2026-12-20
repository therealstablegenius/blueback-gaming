# Oracle — Truth Ave V2 shared visual layer

Source: the user's original Truth Ave KC V2 asset ZIP, SHA-256 recorded in
public/media/truth-ave-v2/manifest.json. Only derived runtime textures and mesh geometry
are included; the personal reference photograph and private source archive are not published.

City Hall and Ruby Jean's original, approximate exterior models replace existing decorative
tower meshes only upon a complete successful import and validated geometry bounds.
Their original obstacle radii, tower metadata and gameplay coordinates do not change.
The skyline sculpture is a neutral art-deco-inspired exterior annex outside the walking
boundary; skipped on the low tier. Howard uses the existing animated head pivot with
source head geometry/photo-derived face texture; his original rig, hands, gestures,
reading/audio logic and Kente accents remain. Walnut and wool maps reuse the pack.
External glTF images use same-origin URLs and ordinary PNG/JPEG, no CSP changes.

Approximately 4 MB of mobile-oriented 256px derived materials, partitioned geometry
buffers and a 512px face texture rather than the 238 MB full authoring archive.
The geometry is original approximation, not surveyed architecture or AAA scans.

## Testing and rollback
- `node --test test-oracle-visuals.mjs`: structural checks, source checks and footprint math.
- `npm run build:casino && npm run test:release && npm run test:saas`: project checks in CI.
- Browser gate: check mobile/desktop load, each original portal, chess, data hunt,
  Oracle readings/arms/deck, stage playback, presence and no missing resources.
- Immediate legacy path: `/casino-floor/?oracleVisuals=legacy#/walk`. This never requests
  the optional layer. If individual imports fail, original scene elements remain.
- No payment, account, RNG, ledger, routing, multiplayer or native engine changes.
