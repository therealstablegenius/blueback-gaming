// verify_bridge_cjs_interop.cjs
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

async function main() {
  const bridgeUrl = pathToFileURL(path.resolve(__dirname, 'kc_voice_bridge.js')).href;
  const mod = await import(bridgeUrl);

  assert.equal(typeof mod.createVoiceBridge, 'function');
  assert.equal(mod.VOICE_BRIDGE_META.externalNetwork, false);

  const bridge = mod.createVoiceBridge();
  const status = bridge.getStatus();
  assert.equal(status.routeRegistered, false);
  bridge.dispose();

  console.log('PASS CJS->ESM interop check');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
