import fs from 'node:fs'; import crypto from 'node:crypto'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'ASSET_MANIFEST.json'), 'utf8'));
let fail = 0;
for (const a of manifest.assets) {
  const buf = fs.readFileSync(path.join(root, a.file));
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  const okSha = sha === a.sha256, okFmt = buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP';
  const mod = fs.readFileSync(path.join(root, a.embeddedModule), 'utf8');
  const back = Buffer.from(mod.match(/base64,([A-Za-z0-9+/=]+)/)[1], 'base64');
  const okMod = crypto.createHash('sha256').update(back).digest('hex') === a.sha256;
  console.log(`${okSha && okFmt && okMod ? 'PASS' : 'FAIL'} ${a.id} sha=${okSha} webp=${okFmt} embedded=${okMod}`);
  if (!(okSha && okFmt && okMod)) fail++;
}
const dive = JSON.parse(fs.readFileSync(path.join(root, 'data/dive-profile.json'), 'utf8'));
console.log(dive.maxDepthFt === 390 && dive.zones.length === 5 ? 'PASS dive profile (390 ft, 5 zones)' : 'FAIL dive profile'); if (dive.maxDepthFt !== 390) fail++;
const ciphers = JSON.parse(fs.readFileSync(path.join(root, 'data/golden-ciphers.json'), 'utf8'));
console.log(ciphers.ciphers.length === 8 ? 'PASS 8 golden ciphers' : 'FAIL ciphers'); if (ciphers.ciphers.length !== 8) fail++;
const creatures = JSON.parse(fs.readFileSync(path.join(root, 'data/creatures.json'), 'utf8'));
console.log(creatures.creatures.length >= 5 ? `PASS creatures (${creatures.creatures.length})` : 'FAIL creatures'); if (creatures.creatures.length < 5) fail++;

// the playable game's in-engine renders, data, engine source and loader
for (const a of manifest.engineRenders || []) {
  const p = path.join(root, a.file); if (!fs.existsSync(p)) { console.log('FAIL missing', a.file); fail++; continue; }
  const ok = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex') === a.sha256; console.log(`${ok ? 'PASS' : 'FAIL'} render ${a.id}`); if (!ok) fail++;
}
for (const f of manifest.game_live?.engine_source || []) { const ok = fs.existsSync(path.join(root, '..', f)); console.log(`${ok ? 'PASS' : 'FAIL'} engine ${f}`); if (!ok) fail++; }
for (const f of ['data/ozark-deep.json', 'data/missouri-wildlife.json']) { JSON.parse(fs.readFileSync(path.join(root, f), 'utf8')); console.log('PASS', f); }
const L = await import(path.join(root, 'integration/load-assets.js'));
for (const a of manifest.engineRenders || []) if (!L.ENGINE_RENDERS[a.id]) { console.log('FAIL loader', a.id); fail++; }
if (Object.keys(L.PHOTO_ASSETS).length !== manifest.assets.length) { console.log('FAIL photo loader'); fail++; }
console.log(fail ? `FAIL (${fail})` : 'PACK VERIFIED — photoreal art, in-engine renders, data, engine source and loaders');
process.exit(fail ? 1 : 0);
