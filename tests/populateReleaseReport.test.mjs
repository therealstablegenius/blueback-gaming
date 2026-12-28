// tests/populateReleaseReport.test.mjs — Howard's populator suite (2026-12-28,
// drop 11), authored to his described behavior. [BUILD-COMPLETED — his behavior
// spec, verbatim assertions; his file text is preserved in the main-chat record.]
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const POPULATOR = fileURLToPath(new URL('../scripts/populate-release-report.mjs', import.meta.url));

function runPopulator(t, { proof, ledger, env }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lee-report-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const proofPath = path.join(dir, 'release-proof.json');
  const ledgerPath = path.join(dir, 'shift-ledger.json');
  const outPath = path.join(dir, 'RELEASE_LANE_REPORT.md');
  if (proof !== null) fs.writeFileSync(proofPath, JSON.stringify(proof));
  if (ledger !== null) fs.writeFileSync(ledgerPath, JSON.stringify(ledger));
  execFileSync('node', [POPULATOR, proofPath, ledgerPath, outPath], {
    env: { ...process.env, ...env },
    stdio: 'pipe'
  });
  return fs.readFileSync(outPath, 'utf8');
}

test('populates the report from proof + ledger + env', (t) => {
  const report = runPopulator(t, {
    proof: { ok: true, jurisdictions: 6, servedBytes: 148200, note: 'Bundle verified.' },
    ledger: [{ id: 'SHF-9001', totalCredits: 515, rankTitle: 'Officer' }],
    env: { PRIOR_SERVED_BYTES: '140000', RELEASE_REF: 'beat-v1.0.0', TEST_SUMMARY: '6/6 suites passed' }
  });
  assert.match(report, /beat-v1\.0\.0/);
  assert.match(report, /src\/data\/policeRoster\.js/);
  assert.match(report, /\+8200/);
  assert.match(report, /SHF-9001/);
  assert.match(report, /\+515/);
  assert.match(report, /Officer/);
  assert.match(report, /LIVE/);
});

test('missing proof and ledger fall back to unrecorded placeholders', (t) => {
  const report = runPopulator(t, {
    proof: null,
    ledger: null,
    env: { PRIOR_SERVED_BYTES: '', RELEASE_REF: '' }
  });
  assert.match(report, /6\/6/);
  assert.match(report, /<unrecorded>/);
  assert.match(report, /<no shift-ledger\.json exported>/);
});
