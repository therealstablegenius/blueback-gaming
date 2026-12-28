/**
 * Release Lane Verify — Howard's kit (2026-12-28: scripts/verify-release-lane.mjs).
 * Asserts the Law Enforcement Engine's roster and law table cover all six
 * jurisdictions with officers and limits; when a dist directory is passed, sums
 * its served bytes and warns if 'MEMBERS' is absent from the bundle text.
 * Prints a JSON ok line. Usage: node scripts/verify-release-lane.mjs [distDir]
 */
import { readdirSync, readFileSync, statSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
/* The floor's .js files are browser ES modules under a "type": "commonjs" package
   scope, so Node cannot import them in place — stage verbatim .mjs copies (the
   house pattern) and import those. The data/guard modules import nothing. */
const floorDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'axiom0-casino', 'floor');
const stageDir = mkdtempSync(join(tmpdir(), 'lee-verify-'));
const staged = async (name) => {
  const p = join(stageDir, name + '.mjs');
  writeFileSync(p, readFileSync(join(floorDir, name + '.js'), 'utf8'));
  return import(pathToFileURL(p).href);
};
const { POLICE_ROSTER, TACTICAL_SUPPORT_PROFILES } = await staged('kc-police-roster');
const { MUNICIPAL_LAWS, getEffectiveSpeedLimit } = await staged('kc-municipal-laws');
const { resolveLawLink } = await staged('kc-law-link-guard');

const JURISDICTIONS = ['kansas_city', 'st_louis', 'chicago', 'oklahoma_city', 'tulsa', 'corridor_hp'];
const problems = [];

for (const id of JURISDICTIONS) {
  const dept = POLICE_ROSTER[id];
  if (!dept) { problems.push(`roster missing jurisdiction: ${id}`); continue; }
  if (!dept.department || !dept.unitPrefix || !dept.vehicleId) problems.push(`roster incomplete: ${id}`);
  if (!Array.isArray(dept.officers) || !dept.officers.length) problems.push(`roster has no officers: ${id}`);
  for (const o of dept.officers || []) {
    if (!o.name || !o.badge || !o.voiceLines?.pullOver || !o.voiceLines?.warning || !o.voiceLines?.ticket || !o.voiceLines?.fleeEnd)
      problems.push(`officer missing fields: ${id}/${o.id || '?'}`);
  }
  const law = MUNICIPAL_LAWS[id];
  if (!law) { problems.push(`laws missing jurisdiction: ${id}`); continue; }
  for (const cls of ['local', 'arterial', 'highway']) {
    const lim = getEffectiveSpeedLimit(id, cls, true);
    if (!Number.isFinite(lim) || lim <= 0) problems.push(`bad limit: ${id}/${cls} = ${lim}`);
  }
  const link = resolveLawLink(law.lawRef);
  if (link.clickable) problems.push(`law link unexpectedly clickable (guard should hold): ${id}`);
  /* extension (Howard's tactical drop, 2026-12-28): support profiles for all six */
  const prof = TACTICAL_SUPPORT_PROFILES[id];
  if (!prof) { problems.push(`tactical profile missing: ${id}`); continue; }
  if (!prof.callsign || !prof.netChannel || !prof.telemetryLock) problems.push(`tactical profile incomplete: ${id}`);
  if (prof.airSupport?.available !== false || prof.airSupport?.mode !== 'NONE') problems.push(`airSupport must be NONE: ${id}`);
  const ap = prof.audioProfile || {};
  for (const k of ['sirenPattern', 'chirpHz', 'radioNoiseFloorDb', 'squelchTailMs', 'hudToneHz']) if (ap[k] === undefined) problems.push(`audioProfile missing ${k}: ${id}`);
}

let dist = null;
const distDir = process.argv[2];
if (distDir && !statSync(distDir, { throwIfNoEntry: false })?.isDirectory()) {
  console.error('WARN: dist dir not found, skipping served-bytes check: ' + distDir);
}
if (distDir && statSync(distDir, { throwIfNoEntry: false })?.isDirectory()) {
  let bytes = 0, files = 0, membersFound = false;
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name), st = statSync(p);
      if (st.isDirectory()) walk(p);
      else {
        bytes += st.size; files++;
        if (!membersFound && /\.(js|html|css|json)$/.test(name) && readFileSync(p, 'utf8').includes('MEMBERS')) membersFound = true;
      }
    }
  };
  walk(distDir);
  dist = { dir: distDir, files, bytes, membersFound };
  if (!membersFound) console.error('WARN: MEMBERS absent from the bundle text in ' + distDir);
}

const ok = problems.length === 0;
console.log(JSON.stringify({ ok, jurisdictions: JURISDICTIONS.length, problems, dist }, null, 2));
if (!ok) process.exit(1);
