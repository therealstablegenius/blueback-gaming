// Exact map release gate: inspect the finished artifact before one authorized deploy.
// Never fetch site bytes into the build, overwrite an asset, or invoke a deploy.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const FILES = ['kc-3d.js', 'kc-3d.html'];
const MAX_BYTES = 8 * 1024 * 1024;
const hex = /^[a-f0-9]{64}$/;
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

export function validatePins(pins) {
  for (const f of FILES) {
    if (!hex.test(pins[f] || '')) throw Error('Missing or invalid reviewed SHA-256: ' + f);
  }
}
export function inspectCandidate(files, pins) {
  validatePins(pins);
  const js = files['kc-3d.js'].toString('utf8');
  const html = files['kc-3d.html'].toString('utf8');
  const required = [
    ['Visiphone wiring', /visiphone/i, js],
    ['live KC weather', /createKCSky/, js],
    ['Big Blue dock', /openBigBlue/, js],
    ['ON THE BEAT', /createOnTheBeat/, js],
    ['city entry', /kc-3d\.js/, html],
  ];
  for (const [label, marker, content] of required) {
    if (!marker.test(content)) throw Error('Map release blocked: missing ' + label);
  }
  for (const f of FILES) {
    if (sha256(files[f]) !== pins[f]) throw Error('Map release blocked: reviewed artifact hash mismatch: ' + f);
  }
}
export async function hashResponse(response) {
  if (response.status !== 200 || !response.body) throw Error('Unexpected live HTTP status ' + response.status);
  const hash = createHash('sha256');
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.byteLength;
    if (size > MAX_BYTES) throw Error('Live map asset exceeds safe streaming limit');
    hash.update(chunk);
  }
  if (size === 0) throw Error('Empty live map asset');
  return hash.digest('hex');
}
export async function verifyPublished(base, pins, get = fetch) {
  validatePins(pins);
  for (const f of FILES) {
    const url = new URL('/casino-floor/' + f, base);
    url.searchParams.set('pincheck', String(Date.now()));
    const res = await get(url, { redirect: 'error', credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(30000) });
    const digest = await hashResponse(res);
    if (digest !== pins[f]) throw Error('Live map hash mismatch: ' + f);
  }
}
async function main() {
  const pins = {'kc-3d.js': process.env.EXPECTED_MAP_JS_SHA256, 'kc-3d.html': process.env.EXPECTED_MAP_HTML_SHA256};
  if (process.argv[2] === '--live') {
    let last;
    for (let i = 0; i < 6; i++) {
      try { await verifyPublished('https://bluebackgaming.com', pins); console.log('Live city artifact pins verified.'); return; }
      catch (err) { last = err; if (i < 5) await new Promise(r => setTimeout(r, 5000)); }
    }
    throw last;
  }
  const root = resolve('dist-casino/casino-floor');
  const files = Object.fromEntries(await Promise.all(FILES.map(async f => [f, await readFile(resolve(root, f))])));
  inspectCandidate(files, pins);
  console.log('Reviewed city artifacts and required integrations verified.');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
