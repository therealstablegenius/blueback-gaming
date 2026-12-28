/**
 * Runs Howard's Law Enforcement Engine suite (tests/lawEnforcementEngine.test.mjs,
 * byte-verbatim) against the engine as integrated in the floor.
 *
 * Why staging exists: the floor's .js files are browser ES modules living under
 * axiom0-casino's "type": "commonjs" package scope, so Node cannot import them
 * in place (the house's other suites stage copies as .mjs for the same reason).
 * This runner assembles Howard's kit layout (src/data, src/systems, tests) in a
 * temp ESM package — data/guard files copied verbatim, the engine copied with
 * ONLY its three import specifiers pointed at the kit layout — and runs
 * node --test there. The test file itself is never modified.
 */
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const floor = join(root, 'axiom0-casino', 'floor');
const tmp = mkdtempSync(join(tmpdir(), 'lee-kit-'));
for (const d of ['src/data', 'src/systems', 'tests']) mkdirSync(join(tmp, d), { recursive: true });
writeFileSync(join(tmp, 'package.json'), '{"type":"module","private":true}');
writeFileSync(join(tmp, 'src/data/policeRoster.js'), readFileSync(join(floor, 'kc-police-roster.js'), 'utf8'));
writeFileSync(join(tmp, 'src/data/municipalLaws.js'), readFileSync(join(floor, 'kc-municipal-laws.js'), 'utf8'));
writeFileSync(join(tmp, 'src/systems/lawLinkGuard.js'), readFileSync(join(floor, 'kc-law-link-guard.js'), 'utf8'));
writeFileSync(join(tmp, 'src/systems/lawEnforcementEngine.js'),
  readFileSync(join(floor, 'kc-law-enforcement-engine.js'), 'utf8')
    .replace("'./kc-police-roster.js'", "'../data/policeRoster.js'")
    .replace("'./kc-municipal-laws.js'", "'../data/municipalLaws.js'")
    .replace("'./kc-law-link-guard.js'", "'./lawLinkGuard.js'"));
writeFileSync(join(tmp, 'src/systems/tacticalAudioEngine.js'), readFileSync(join(floor, 'kc-tactical-audio.js'), 'utf8'));
writeFileSync(join(tmp, 'src/systems/tacticalSupportMatrix.js'), readFileSync(join(floor, 'kc-tactical-support.js'), 'utf8'));
writeFileSync(join(tmp, 'tests/lawEnforcementEngine.test.mjs'), readFileSync(join(root, 'tests/lawEnforcementEngine.test.mjs'), 'utf8'));
writeFileSync(join(tmp, 'tests/tacticalAudioAndSupport.test.mjs'), readFileSync(join(root, 'tests/tacticalAudioAndSupport.test.mjs'), 'utf8'));

const run = spawnSync('node', ['--test', 'tests/lawEnforcementEngine.test.mjs', 'tests/tacticalAudioAndSupport.test.mjs'], { cwd: tmp, stdio: 'inherit' });
process.exit(run.status ?? 1);
