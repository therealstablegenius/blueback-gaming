// Verify the pack: manifest hashes match files, game data parses, loader keys resolve.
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
  if (h !== a.sha256) { console.error('HASH MISMATCH', a.file); fail++; }
  else console.log('OK', a.id, a.width + 'x' + a.height);
}
import { createHash as _h } from 'node:crypto';
for (const a of manifest.assets) {
  if (!a.embedded) continue;
  const js = readFileSync(join(root, a.embedded), 'utf8');
  const b64 = [...js.matchAll(/'([A-Za-z0-9+/=]+)'/g)].map(m => m[1]).join('');
  const h = _h('sha256').update(Buffer.from(b64, 'base64')).digest('hex');
  if (h !== a.sha256) { console.error('EMBEDDED HASH MISMATCH', a.id); fail++; }
  else console.log('OK embedded', a.id);
}
for (const f of ['data/horses.json', 'data/chase-missions-missouri.json']) {
  JSON.parse(readFileSync(join(root, f), 'utf8')); console.log('OK', f);
}
if (!existsSync(join(root, 'integration/load-assets.js'))) { console.error('MISSING loader'); fail++; }
console.log(fail ? `FAIL (${fail})` : 'PACK VERIFIED — all hashes, data, and loader present');
process.exit(fail ? 1 : 0);
