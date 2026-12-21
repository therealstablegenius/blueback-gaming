import fs from 'node:fs'; import crypto from 'node:crypto'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'ASSET_MANIFEST.json'), 'utf8'));
let fail = 0;
for (const a of manifest.assets) {
  const buf = fs.readFileSync(path.join(root, a.file));
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  const okSha = sha === a.sha256, okFmt = buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP';
  const back = Buffer.from(fs.readFileSync(path.join(root, a.embeddedModule), 'utf8').match(/base64,([A-Za-z0-9+/=]+)/)[1], 'base64');
  const okMod = crypto.createHash('sha256').update(back).digest('hex') === a.sha256;
  console.log(`${okSha && okFmt && okMod ? 'PASS' : 'FAIL'} ${a.id}`);
  if (!(okSha && okFmt && okMod)) fail++;
}
const route = JSON.parse(fs.readFileSync(path.join(root, 'data/route-gps.json'), 'utf8'));
const wps = route.legs[0].waypoints;
const kc = wps[0], stl = wps[wps.length - 1];
console.log(kc.lat > 39 && stl.lon > -90.3 && wps.length >= 10 ? `PASS route (${wps.length} GPS waypoints KC->STL)` : 'FAIL route'); if (wps.length < 10) fail++;
const tricks = JSON.parse(fs.readFileSync(path.join(root, 'data/tricks.json'), 'utf8'));
console.log(tricks.tricks.length >= 12 ? `PASS trick book (${tricks.tricks.length} tricks)` : 'FAIL tricks'); if (tricks.tricks.length < 12) fail++;
process.exit(fail ? 1 : 0);
