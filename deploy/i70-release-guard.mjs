// Do No Harm: publish the existing corridor unchanged and verify exact deployed bytes.
import {createHash} from 'node:crypto';
import {copyFileSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

export const CORRIDOR_FILES = Object.freeze([
  'i70-corridor/cab-adapter.js', 'i70-corridor/corridor-config.js',
  'i70-corridor/corridor-data.js', 'i70-corridor/corridor-items.js',
  'i70-corridor/corridor-landmarks.js', 'i70-corridor/corridor-traffic.js',
  'i70-corridor/i70-run-upgrade.js', 'i70-corridor/items-ledger-seed.json',
  'simkit-replay.js', 'simkit-dead-reckoning.js',
]);
export const I70_CRITICAL_FILES = Object.freeze([
  'i70.html', 'i70.css', 'i70.js', 'i70-route.js', 'i70-exits.js',
  'i70-downtown.js', 'i70-skyline.js', 'i70-kit.js', 'simkit-core.js',
  ...CORRIDOR_FILES,
]);
const HASH = b => createHash('sha256').update(b).digest('hex');
const read = f => { const b = readFileSync(f); if (!b.length) throw Error('Empty required I-70 file: ' + f); return b; };
const manifestPath = 'i70-release.json';

export function copyI70Corridor(sourceFloor, targetFloor) {
  // Validate all source files before writing. Never remove existing assets.
  for (const p of CORRIDOR_FILES) read(join(sourceFloor, p));
  for (const p of CORRIDOR_FILES) {
    const to = join(targetFloor, p);
    mkdirSync(dirname(to), {recursive:true});
    copyFileSync(join(sourceFloor,p),to);
  }
}
export function writeI70Manifest(sourceFloor, out) {
  const target = join(out,'casino-floor');
  for (const p of CORRIDOR_FILES) {
    if (HASH(read(join(sourceFloor,p))) !== HASH(read(join(target,p))))
      throw Error('I-70 corridor build changed source bytes: ' + p);
  }
  const build = JSON.parse(read(join(out,'build.json')));
  const sha256 = Object.fromEntries(I70_CRITICAL_FILES.map(p => ['/casino-floor/'+p, HASH(read(join(target,p)))]));
  const manifest = {schema:1, commit:build.commit, buildId:build.id, sha256};
  writeFileSync(join(out,manifestPath), JSON.stringify(manifest,null,2)+'\n');
  return manifest;
}
export async function verifyI70Live(manifest, base, fetchImpl=fetch) {
  if (!/^[0-9a-f]{40}$/i.test(manifest.commit || '')) throw Error('Local I-70 build has no exact commit');
  const load = async p => {
    const url = new URL(p,base); url.searchParams.set('release_check',manifest.buildId);
    const res = await fetchImpl(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)});
    if (!res.ok) throw Error(p + ': HTTP ' + res.status);
    return Buffer.from(await res.arrayBuffer());
  };
  const build = JSON.parse(await load('/build.json'));
  if (build.commit !== manifest.commit || build.id !== manifest.buildId) throw Error('Live build revision does not match tested commit');
  const live = JSON.parse(await load('/'+manifestPath));
  if (live.commit !== manifest.commit || live.buildId !== manifest.buildId || live.schema !== manifest.schema) throw Error('Live I-70 manifest revision mismatch');
  for (const p of I70_CRITICAL_FILES.map(p=>'/casino-floor/'+p)) {
    const expected = manifest.sha256[p];
    if (!expected || live.sha256?.[p] !== expected) throw Error('Missing or changed live manifest entry: '+p);
    if (HASH(await load(p)) !== expected) throw Error('Live bytes differ: '+p);
  }
  return I70_CRITICAL_FILES.length;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const repo = resolve(dirname(fileURLToPath(import.meta.url)),'..');
  if (process.argv[2] !== '--live') throw Error('Use --live to verify built bytes against production');
  const manifest = JSON.parse(read(join(repo,'dist-casino',manifestPath)));
  const n = await verifyI70Live(manifest,process.env.MONITOR_BASE || 'https://bluebackgaming.com');
  console.log('Verified I-70 live revision '+manifest.commit+' and '+n+' exact files');
}
