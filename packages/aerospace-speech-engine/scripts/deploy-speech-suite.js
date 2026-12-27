/**
 * scripts/deploy-speech-suite.js
 * Automated Multi-Repo Verification & Deployment Script for `aerospace-speech-engine`
 *
 * Usage:
 *   node scripts/deploy-speech-suite.js ../game-repo-1 ../game-repo-2
 *   (Or set TARGET_REPOS in deploy.config.json)
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

// FIXED EDITION: reconciled against the actual final tree (27 files,
// counted 2026-12-27): every src module incl. the v4 record, the
// normalizer and the arbitrator, plus server/, demo/, docs/, README,
// FIXLOG and the deploy config. Compiled CMU bins sync separately
// (public/assets, below); cmudict.dict is a build input and stays home.
const PACKAGE_MANIFEST = [
  'package.json',
  'README.md',
  'FIXLOG.md',
  'deploy.config.json',
  'src/index.js',
  'src/index.d.ts',
  'src/AerospaceSpeechSuite.js',
  'src/AerospaceSpeechSuite.v4.js',
  'src/AviationTextNormalizer.js',
  'src/SpeechArbitrator.js',
  'src/ARKitFacialRigDriver.js',
  'src/VoiceCloneCalibrator.js',
  'src/TelemetryGestureBridge.js',
  'src/SpatialCrowdChatterDirector.js',
  'src/WebRTCSpatialVoiceRelay.js',
  'src/WebRTCMeshVoiceClient.js',
  'src/SpatialAcousticOcclusion.js',
  'src/AerospaceAudioHUD.js',
  'vite.config.js',
  'scripts/build-cmu-trie.js',
  'scripts/deploy-speech-suite.js',
  'server/voice-signaling.js',
  'demo/mission-control.html',
  'public/workers/kokoro-adapter.js',
  'tests/determinism-harness.js',
  'tests/test-determinism.mjs',
  'docs/speech-wiring-chart.md'
];

function resolveTargetRepos() {
  const cliArgs = process.argv.slice(2);
  if (cliArgs.length > 0) {
    return cliArgs.map((p) => path.resolve(process.cwd(), p));
  }
  const configPath = path.join(ROOT_DIR, 'deploy.config.json');
  if (fs.existsSync(configPath)) {
    const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    if (Array.isArray(cfg.targetRepos)) {
      return cfg.targetRepos.map((p) => path.resolve(ROOT_DIR, p));
    }
  }
  return [];
}

function runDeterminismGate() {
  const harnessPath = path.join(ROOT_DIR, 'tests/determinism-harness.js');
  if (!fs.existsSync(harnessPath)) {
    console.warn('[WARN] Determinism harness not found; skipping pre-deploy gate.');
    return;
  }
  console.log('[GATE] Running JPL Power-of-Ten zero-allocation & WCET verification...');
  execFileSync(process.execPath, ['--expose-gc', harnessPath], { stdio: 'inherit' });
}

function deployToRepo(repoPath) {
  if (!fs.existsSync(repoPath)) {
    console.error(`[SKIP] Target repository does not exist: ${repoPath}`);
    return false;
  }

  const destBase = path.join(repoPath, 'packages', 'aerospace-speech-engine');
  fs.mkdirSync(destBase, { recursive: true });

  let copiedCount = 0;
  for (const relFile of PACKAGE_MANIFEST) {
    const srcFile = path.join(ROOT_DIR, relFile);
    if (!fs.existsSync(srcFile)) {
      console.warn(`  [MISSING] Source file omitted: ${relFile}`);
      continue;
    }
    const dstFile = path.join(destBase, relFile);
    fs.mkdirSync(path.dirname(dstFile), { recursive: true });
    fs.copyFileSync(srcFile, dstFile);
    copiedCount++;
  }

  // Copy compiled binary CMU dictionary assets if present
  const assetsDir = path.join(ROOT_DIR, 'public', 'assets');
  if (fs.existsSync(assetsDir)) {
    const destAssets = path.join(repoPath, 'public', 'assets');
    fs.mkdirSync(destAssets, { recursive: true });
    for (const binFile of ['cmu_trie.bin', 'cmu_pool.bin']) {
      const srcBin = path.join(assetsDir, binFile);
      if (fs.existsSync(srcBin)) {
        fs.copyFileSync(srcBin, path.join(destAssets, binFile));
        copiedCount++;
      }
    }
  }

  // Inject workspace dependency into target repo's package.json if not already present
  const targetPkgPath = path.join(repoPath, 'package.json');
  if (fs.existsSync(targetPkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(targetPkgPath, 'utf8'));
    pkg.dependencies = pkg.dependencies || {};
    const expectedRef = 'file:./packages/aerospace-speech-engine';
    if (pkg.dependencies['aerospace-speech-engine'] !== expectedRef) {
      pkg.dependencies['aerospace-speech-engine'] = expectedRef;
      fs.writeFileSync(targetPkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
      console.log(`  [PKG] Linked aerospace-speech-engine in ${targetPkgPath}`);
    }
  }

  console.log(`[OK] Deployed ${copiedCount} files -> ${destBase}`);
  return true;
}

// --- Execution Entry ---
const targets = resolveTargetRepos();
if (targets.length === 0) {
  console.error('Usage: node scripts/deploy-speech-suite.js <path-to-repo-1> [path-to-repo-2 ...]');
  process.exit(1);
}

runDeterminismGate();

let successCount = 0;
for (const target of targets) {
  if (deployToRepo(target)) successCount++;
}

console.log(`\nDeployment complete: ${successCount}/${targets.length} repositories updated.`);
