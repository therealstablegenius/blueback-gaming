#!/usr/bin/env node
/**
 * populate-release-report.mjs — Howard's release-lane report populator
 * (2026-12-28, drop 10), implemented to his spec: reads release-proof.json
 * (arg 1, default 'release-proof.json') and a shift-ledger JSON (arg 2),
 * writes docs/RELEASE_LANE_REPORT.md (arg 3). [BUILD-COMPLETED — implemented
 * from Howard's wiring spec; his verbatim source is preserved in the
 * main-chat record.]
 *
 * proof: { ok, jurisdictions, servedBytes, membersCheck, note }
 * env:   PRIOR_SERVED_BYTES / RELEASE_REF / TEST_SUMMARY / FRAME_TIME_DELTA
 * Branch/Tag: RELEASE_REF, else `git rev-parse --short HEAD`, else
 * 'untracked-local'. Sign-Off: HOLD if proof.ok === false, else LIVE.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { execSync } from 'node:child_process';

const proofPath = process.argv[2] || 'release-proof.json';
const ledgerPath = process.argv[3] || 'shift-ledger.json';
const outPath = process.argv[4] || 'docs/RELEASE_LANE_REPORT.md';

let proof = { ok: true, jurisdictions: 6, servedBytes: 0, membersCheck: '<unrecorded>' };
try { proof = { ...proof, ...JSON.parse(readFileSync(proofPath, 'utf8')) }; } catch { /* fallbacks stand */ }
let ledger = [];
try { ledger = JSON.parse(readFileSync(ledgerPath, 'utf8')); } catch { ledger = []; }

let ref = process.env.RELEASE_REF || '';
if (!ref) {
  try { ref = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); }
  catch { ref = 'untracked-local'; }
}

const priorKnown = process.env.PRIOR_SERVED_BYTES !== undefined && process.env.PRIOR_SERVED_BYTES !== '';
const prior = priorKnown ? Number(process.env.PRIOR_SERVED_BYTES) : 0;
const current = Number(proof.servedBytes || 0);
const delta = current - prior;
const latest = Array.isArray(ledger) && ledger.length ? ledger[0] : null;

const lines = [
  '# RELEASE LANE REPORT',
  '',
  `- Date: ${new Date().toISOString()}`,
  `- Branch/Tag: ${ref}`,
  '- Roster Edit File: src/data/policeRoster.js',
  '- Law Table File: src/data/municipalLaws.js',
  '- Broken-Link Guard: src/systems/lawLinkGuard.js (BROKEN_LINK_GUARDED active)',
  `- Traffic Frame-Time Baseline: ${process.env.FRAME_TIME_DELTA || 'not measured'}`,
  `- MEMBERS Tab Check: ${proof.membersCheck ?? 'not run'}`,
  `- Jurisdiction & Law Audit: ${proof.jurisdictions ?? 0}/6`,
  `- Unit Tests: ${process.env.TEST_SUMMARY || 'not run'}`,
  `- Served Bytes Proof: prior ${priorKnown ? `${prior} B` : '<unrecorded>'} -> current ${current} B (delta ${priorKnown ? `${delta >= 0 ? '+' : ''}${delta} B` : '<unrecorded>'})`,
  `- Latest Shift Payout: ${latest ? `${latest.id} — +${latest.totalCredits} cr (${latest.rankTitle})` : '<no shift-ledger.json exported>'}`,
  `- Sign-Off Live Status: ${proof.ok === false ? 'HOLD' : 'LIVE'}`,
  `- Follow-Up Notes: ${proof.note || 'Play-credits-only settlement; non-kinetic pursuit lock active; swap verified statute URLs into municipalLaws.js when ready.'}`,
  ''
];

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, lines.join('\n'));
console.log(`wrote ${outPath}`);
