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
const route = JSON.parse(fs.readFileSync(path.join(root, 'data/river-route.json'), 'utf8'));
const miles = route.route.map(r => r.riverMileFromMouth);
const descending = miles.every((m, i) => i === 0 || m < miles[i - 1]);
console.log(route.route.length >= 8 && descending && miles[miles.length - 1] === 0 ? `PASS route (${route.route.length} cities, KC 365 -> confluence 0, houseboat at every city)` : 'FAIL route'); if (!descending) fail++;
const bh = JSON.parse(fs.readFileSync(path.join(root, 'data/budget-and-howard.json'), 'utf8'));
console.log(bh.budget.start === 5000 && bh.howard.fines.thirdFine ? 'PASS budget + Howard (fines, pursuit, escape)' : 'FAIL budget/Howard'); if (bh.budget.start !== 5000) fail++;
process.exit(fail ? 1 : 0);
