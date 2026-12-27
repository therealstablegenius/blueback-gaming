/**
 * [STAGED / GENERATED — NOT AUTHOR'S ORIGINAL CODE]
 * Disposable CI check: reads kc_voice_bridge.js into a temp .mjs artifact,
 * executes ESM verification against it, and removes the artifact on exit.
 * Does NOT modify axiom0-casino/package.json or floor package scope.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SOURCE_BRIDGE = path.resolve(process.cwd(), 'kc_voice_bridge.js');

async function run() {
  const scratchDir = await fs.mkdtemp(path.join(os.tmpdir(), 'kc-voice-bridge-ci-'));
  const tempMjs = path.join(scratchDir, 'kc_voice_bridge.test.mjs');

  try {
    const sourceCode = await fs.readFile(SOURCE_BRIDGE, 'utf8');
    const header =
      '// [EPHEMERAL CI ARTIFACT — DO NOT COMMIT]\n' +
      `// Source: ${SOURCE_BRIDGE}\n\n`;

    await fs.writeFile(tempMjs, header + sourceCode, 'utf8');

    const mod = await import(pathToFileURL(tempMjs).href);
    assert.equal(typeof mod.createVoiceBridge, 'function', 'Missing createVoiceBridge export');
    assert.equal(mod.VOICE_BRIDGE_META?.externalNetwork, false, 'Expected externalNetwork === false');
    assert.equal(mod.VOICE_BRIDGE_META?.routeRegistered, false, 'Expected routeRegistered === false');

    const bridge = mod.createVoiceBridge();
    const status = bridge.getStatus();
    assert.equal(status.externalNetwork, false);
    assert.equal(status.audioBusArmed, false);

    const cue = await bridge.playCue({ cueId: 'KC-M-0001', line: 'CI scratch check', holdMs: 5 });
    assert.equal(cue.mode, 'silent-hold');
    assert.equal(cue.cueId, 'KC-M-0001');

    bridge.stop();
    const stopped = await bridge.playCue({ cueId: 'KC-M-0002', line: 'Ignored', holdMs: 5 });
    assert.equal(stopped.mode, 'stopped');

    bridge.dispose();

    console.log(
      JSON.stringify({
        status: 'PASS',
        mode: 'DISPOSABLE_MJS_SCRATCH',
        sourceBridge: SOURCE_BRIDGE,
        tempArtifactCleaned: true,
        meta: status,
      })
    );
  } finally {
    await fs.rm(scratchDir, { recursive: true, force: true }).catch(() => {});
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
