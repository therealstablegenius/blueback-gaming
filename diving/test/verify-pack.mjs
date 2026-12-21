// Verify the pack: manifest hashes match the renders, game data parses, the engine source exists, the loader resolves.
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let fail = 0;
const manifest = JSON.parse(readFileSync(join(root, 'ASSET_MANIFEST.json'), 'utf8'));
for (const a of manifest.assets) {
  const p = join(root, a.file);
  if (!existsSync(p)) { console.error('MISSING', a.file); fail++; continue; }
  const h = createHash('sha256').update(readFileSync(p)).digest('hex');
  if (h !== a.sha256) { console.error('HASH MISMATCH', a.file); fail++; } else console.log('OK', a.id, a.width + 'x' + a.height);
}
for (const f of manifest.engine_source) { if (!existsSync(join(root, '..', f))) { console.error('MISSING engine source', f); fail++; } else console.log('OK', f); }
for (const f of ['data/ozark-deep.json', 'data/missouri-wildlife.json']) { const d = JSON.parse(readFileSync(join(root, f), 'utf8')); console.log('OK', f, Object.keys(d).length, 'keys'); }
const { DIVING_ASSETS } = await import(join(root, 'integration/load-assets.js'));
for (const a of manifest.assets) if (!DIVING_ASSETS[a.id]) { console.error('LOADER MISSING', a.id); fail++; }
console.log(fail ? `FAIL (${fail})` : 'PACK VERIFIED — renders, data, engine source and loader present');
process.exit(fail ? 1 : 0);
